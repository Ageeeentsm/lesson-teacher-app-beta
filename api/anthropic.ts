// ─────────────────────────────────────────────────────────────────────────────
// Vercel Edge Function: /api/anthropic
// ─────────────────────────────────────────────────────────────────────────────
// Multi-tier fallback so lessons never fail:
//
//   Tier 1 (primary):    Anthropic with the requested model (claude-sonnet-4-5)
//   Tier 2 (retry):      Anthropic SAME model, after a short backoff
//                        (handles transient 529 / overloaded_error)
//   Tier 3 (downgrade):  Anthropic Haiku (claude-haiku-4-5) — cheap, fast,
//                        almost always available even under heavy load
//   Tier 4 (cross-vendor): OpenAI gpt-4o
//   Tier 5 (last-ditch):   OpenAI gpt-4o-mini
//
// At each tier we:
//   • Apply a 60-second per-attempt timeout (Edge functions have a 25s default
//     for synchronous responses; we use 28s here to leave headroom).
//   • Validate the response has actual content. If a "structured" lesson is
//     requested (system prompt mentions <<<OPENING>>> markers), we verify
//     the response contains those markers — otherwise we treat it as a soft
//     failure and try the next tier.
//
// Response includes header `x-served-by` so you can see which tier served:
//   anthropic | anthropic-retry | anthropic-haiku | openai-fallback | openai-mini-fallback
//
// Required env vars (set in Vercel project settings → Environment Variables):
//   • ANTHROPIC_API_KEY  (required — your primary)
//   • OPENAI_API_KEY     (recommended — used when Anthropic is fully down)
// Optional:
//   • OPENAI_FALLBACK_MODEL       (default 'gpt-4o')
//   • OPENAI_FALLBACK_MODEL_MINI  (default 'gpt-4o-mini')
//   • ANTHROPIC_FALLBACK_MODEL    (default 'claude-haiku-4-5')
//   • API_TIMEOUT_MS              (default 28000 — per attempt)
// ─────────────────────────────────────────────────────────────────────────────

export const config = { runtime: 'edge' };

const ANTHROPIC_URL = 'https://api.anthropic.com/v1/messages';
const OPENAI_URL = 'https://api.openai.com/v1/chat/completions';

interface AnthropicMessage {
  role: 'user' | 'assistant';
  content: string | AnthropicContentBlock[];
}
interface AnthropicContentBlock {
  type: 'text' | 'image' | 'document';
  text?: string;
  source?: { type: 'base64'; media_type: string; data: string };
}
interface AnthropicRequest {
  model: string;
  max_tokens: number;
  system?: string;
  messages: AnthropicMessage[];
  temperature?: number;
  stream?: boolean;
  [k: string]: unknown;
}

// ─────────────────────────────────────────────────────────────────────────────
// Detect if the request expects a strict structured format (lesson markers).
// If so, we'll validate the response before accepting it.
// ─────────────────────────────────────────────────────────────────────────────
function expectedMarkers(req: AnthropicRequest): string[] {
  const sys = (typeof req.system === 'string' ? req.system : '') || '';
  const allText = sys + JSON.stringify(req.messages || '');
  // Look for <<<MARKER>>> patterns in the prompt
  const matches = allText.match(/<<<([A-Z_0-9]+)>>>/g);
  if (!matches) return [];
  // Return unique markers that the assistant is told to produce
  return Array.from(new Set(matches));
}

function responseHasContent(text: string, expectedMs: string[]): { ok: boolean; reason?: string } {
  if (!text || text.trim().length < 20) return { ok: false, reason: 'empty_or_too_short' };
  if (expectedMs.length === 0) return { ok: true };
  // If the prompt named the markers, the response should contain at least
  // the first one (the structured format anchor).
  const required = expectedMs[0];
  if (!text.includes(required)) return { ok: false, reason: 'missing_marker:' + required };
  return { ok: true };
}

// ─────────────────────────────────────────────────────────────────────────────
// Translate Anthropic request → OpenAI request
// ─────────────────────────────────────────────────────────────────────────────
function anthropicToOpenAI(req: AnthropicRequest, model: string) {
  const messages: any[] = [];
  if (req.system && typeof req.system === 'string') {
    messages.push({ role: 'system', content: req.system });
  }
  for (const m of req.messages || []) {
    if (typeof m.content === 'string') {
      messages.push({ role: m.role, content: m.content });
      continue;
    }
    const parts: any[] = [];
    for (const block of m.content as AnthropicContentBlock[]) {
      if (block.type === 'text' && block.text) {
        parts.push({ type: 'text', text: block.text });
      } else if (block.type === 'image' && block.source) {
        parts.push({
          type: 'image_url',
          image_url: { url: 'data:' + block.source.media_type + ';base64,' + block.source.data },
        });
      } else if (block.type === 'document' && block.source) {
        // OpenAI Chat Completions doesn't accept PDFs directly — skip with note.
        parts.push({ type: 'text', text: '[Document attached: ' + block.source.media_type + ' — content not visible to fallback model]' });
      }
    }
    messages.push({ role: m.role, content: parts.length === 1 && parts[0].type === 'text' ? parts[0].text : parts });
  }
  return {
    model,
    messages,
    max_tokens: Math.min(req.max_tokens || 1024, 16000),
    temperature: typeof req.temperature === 'number' ? req.temperature : 0.7,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Translate OpenAI response → Anthropic response shape
// ─────────────────────────────────────────────────────────────────────────────
function openAIToAnthropic(openAIData: any, model: string, servedTier: string) {
  const choice = openAIData?.choices?.[0];
  const text = choice?.message?.content || '';
  const finishReason = choice?.finish_reason || 'end_turn';
  const stopReason =
    finishReason === 'stop' ? 'end_turn' :
    finishReason === 'length' ? 'max_tokens' :
    finishReason;
  return {
    id: openAIData?.id || 'msg_fallback_' + Date.now(),
    type: 'message',
    role: 'assistant',
    model: model + ' (' + servedTier + ')',
    content: [{ type: 'text', text }],
    stop_reason: stopReason,
    stop_sequence: null,
    usage: {
      input_tokens: openAIData?.usage?.prompt_tokens || 0,
      output_tokens: openAIData?.usage?.completion_tokens || 0,
    },
  };
}

// Extract assistant text from an Anthropic-shaped response body
function extractAnthropicText(body: string): string {
  try {
    const parsed = JSON.parse(body);
    const blocks = parsed?.content || [];
    for (const b of blocks) {
      if (b?.type === 'text' && typeof b.text === 'string') return b.text;
    }
  } catch { /* ignore */ }
  return '';
}

// ─────────────────────────────────────────────────────────────────────────────
// fetch wrapper with timeout
// ─────────────────────────────────────────────────────────────────────────────
async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(t);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Decide whether to fall back from a given Anthropic response
// ─────────────────────────────────────────────────────────────────────────────
function shouldFallbackFromAnthropic(status: number, body: string): boolean {
  if (status === 0 || status >= 500) return true;
  if (status === 529 || status === 503) return true;
  if (status === 429) return true;
  // 408 = request timeout
  if (status === 408) return true;
  try {
    const parsed = JSON.parse(body);
    const t = parsed?.error?.type;
    if (t === 'overloaded_error' || t === 'api_error' || t === 'timeout_error') return true;
  } catch { /* ignore */ }
  return false;
}

// ─────────────────────────────────────────────────────────────────────────────
// Try Anthropic with a specific model (used for primary, retry, AND haiku tier)
// ─────────────────────────────────────────────────────────────────────────────
async function callAnthropic(
  apiKey: string,
  parsedReq: AnthropicRequest,
  overrideModel: string | null,
  timeoutMs: number
): Promise<{ ok: boolean; status: number; body: string; contentType: string }> {
  try {
    const body = overrideModel
      ? JSON.stringify({ ...parsedReq, model: overrideModel })
      : JSON.stringify(parsedReq);
    const upstream = await fetchWithTimeout(ANTHROPIC_URL, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body,
    }, timeoutMs);
    const text = await upstream.text();
    return {
      ok: upstream.ok,
      status: upstream.status,
      body: text,
      contentType: upstream.headers.get('content-type') || 'application/json',
    };
  } catch (e: any) {
    const isAbort = e?.name === 'AbortError';
    return {
      ok: false,
      status: isAbort ? 408 : 599,
      body: JSON.stringify({ error: { type: isAbort ? 'timeout_error' : 'network_error', message: String(e?.message || e) } }),
      contentType: 'application/json',
    };
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Try OpenAI with a specific model
// ─────────────────────────────────────────────────────────────────────────────
async function callOpenAI(
  openAIKey: string,
  parsedReq: AnthropicRequest,
  model: string,
  servedTier: string,
  timeoutMs: number
): Promise<{ ok: boolean; status: number; body: string }> {
  try {
    const openAIBody = anthropicToOpenAI(parsedReq, model);
    const upstream = await fetchWithTimeout(OPENAI_URL, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'authorization': 'Bearer ' + openAIKey,
      },
      body: JSON.stringify(openAIBody),
    }, timeoutMs);
    const text = await upstream.text();
    if (!upstream.ok) {
      return { ok: false, status: upstream.status, body: text };
    }
    let parsed: any;
    try { parsed = JSON.parse(text); } catch { parsed = null; }
    if (!parsed) {
      return { ok: false, status: 502, body: JSON.stringify({ error: { type: 'invalid_openai_response', message: 'Could not parse OpenAI response' } }) };
    }
    const translated = openAIToAnthropic(parsed, model, servedTier);
    return { ok: true, status: 200, body: JSON.stringify(translated) };
  } catch (e: any) {
    const isAbort = e?.name === 'AbortError';
    return {
      ok: false,
      status: isAbort ? 408 : 599,
      body: JSON.stringify({ error: { type: isAbort ? 'openai_timeout' : 'openai_network_error', message: String(e?.message || e) } }),
    };
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Main handler
// ─────────────────────────────────────────────────────────────────────────────
export default async function handler(req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        'access-control-allow-origin': '*',
        'access-control-allow-methods': 'POST, OPTIONS',
        'access-control-allow-headers': 'content-type',
      },
    });
  }
  if (req.method !== 'POST') {
    return new Response('Method Not Allowed', { status: 405 });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  const openAIKey = process.env.OPENAI_API_KEY;
  const openAIModel = process.env.OPENAI_FALLBACK_MODEL || 'gpt-4o';
  const openAIMiniModel = process.env.OPENAI_FALLBACK_MODEL_MINI || 'gpt-4o-mini';
  const anthropicHaikuModel = process.env.ANTHROPIC_FALLBACK_MODEL || 'claude-haiku-4-5';
  const timeoutMs = Number(process.env.API_TIMEOUT_MS) || 28000;

  if (!apiKey && !openAIKey) {
    return new Response(
      JSON.stringify({ error: { type: 'config_error', message: 'Neither ANTHROPIC_API_KEY nor OPENAI_API_KEY is set on the server.' } }),
      { status: 500, headers: { 'content-type': 'application/json' } }
    );
  }

  const bodyText = await req.text();
  let parsedReq: AnthropicRequest | null = null;
  try { parsedReq = JSON.parse(bodyText) as AnthropicRequest; } catch { /* will fail downstream */ }

  if (!parsedReq) {
    return new Response(
      JSON.stringify({ error: { type: 'invalid_request', message: 'Body is not valid JSON' } }),
      { status: 400, headers: { 'content-type': 'application/json' } }
    );
  }

  const expectedMs = expectedMarkers(parsedReq);
  const attempts: { tier: string; status: number; reason?: string }[] = [];
  const log = (tier: string, status: number, reason?: string) => attempts.push({ tier, status, reason });

  // ───────── TIER 1: Anthropic (requested model) ─────────
  if (apiKey) {
    const t1 = await callAnthropic(apiKey, parsedReq, null, timeoutMs);
    if (t1.ok) {
      const text = extractAnthropicText(t1.body);
      const v = responseHasContent(text, expectedMs);
      if (v.ok) {
        return new Response(t1.body, {
          status: 200,
          headers: {
            'content-type': t1.contentType,
            'x-served-by': 'anthropic',
            'x-tier': '1',
          },
        });
      }
      log('anthropic', 200, 'invalid_content:' + (v.reason || 'unknown'));
    } else {
      log('anthropic', t1.status);
      // If it's clearly a non-retryable client error (400 bad request, 401/403 auth),
      // return immediately — fallback won't help.
      if (t1.status === 400 || t1.status === 401 || t1.status === 403) {
        return new Response(t1.body, {
          status: t1.status,
          headers: { 'content-type': t1.contentType, 'x-served-by': 'anthropic', 'x-tier': '1', 'x-attempts': JSON.stringify(attempts) },
        });
      }
    }

    // ───────── TIER 2: Anthropic retry (same model, brief delay) ─────────
    if (shouldFallbackFromAnthropic(t1.status, t1.body) || !t1.ok) {
      await new Promise((r) => setTimeout(r, 600)); // brief backoff
      const t2 = await callAnthropic(apiKey, parsedReq, null, timeoutMs);
      if (t2.ok) {
        const text = extractAnthropicText(t2.body);
        const v = responseHasContent(text, expectedMs);
        if (v.ok) {
          return new Response(t2.body, {
            status: 200,
            headers: {
              'content-type': t2.contentType,
              'x-served-by': 'anthropic-retry',
              'x-tier': '2',
              'x-attempts': JSON.stringify(attempts),
            },
          });
        }
        log('anthropic-retry', 200, 'invalid_content:' + (v.reason || 'unknown'));
      } else {
        log('anthropic-retry', t2.status);
      }

      // ───────── TIER 3: Anthropic Haiku (cheaper, often more available) ─────────
      const t3 = await callAnthropic(apiKey, parsedReq, anthropicHaikuModel, timeoutMs);
      if (t3.ok) {
        const text = extractAnthropicText(t3.body);
        const v = responseHasContent(text, expectedMs);
        if (v.ok) {
          return new Response(t3.body, {
            status: 200,
            headers: {
              'content-type': t3.contentType,
              'x-served-by': 'anthropic-haiku',
              'x-tier': '3',
              'x-fallback-model': anthropicHaikuModel,
              'x-attempts': JSON.stringify(attempts),
            },
          });
        }
        log('anthropic-haiku', 200, 'invalid_content:' + (v.reason || 'unknown'));
      } else {
        log('anthropic-haiku', t3.status);
      }
    }
  }

  // ───────── TIER 4: OpenAI gpt-4o ─────────
  if (openAIKey) {
    const t4 = await callOpenAI(openAIKey, parsedReq, openAIModel, 'openai-fallback', timeoutMs);
    if (t4.ok) {
      const text = extractAnthropicText(t4.body);
      const v = responseHasContent(text, expectedMs);
      if (v.ok) {
        return new Response(t4.body, {
          status: 200,
          headers: {
            'content-type': 'application/json',
            'x-served-by': 'openai-fallback',
            'x-tier': '4',
            'x-fallback-model': openAIModel,
            'x-attempts': JSON.stringify(attempts),
          },
        });
      }
      log('openai-fallback', 200, 'invalid_content:' + (v.reason || 'unknown'));
    } else {
      log('openai-fallback', t4.status);
    }

    // ───────── TIER 5: OpenAI gpt-4o-mini (last-ditch) ─────────
    const t5 = await callOpenAI(openAIKey, parsedReq, openAIMiniModel, 'openai-mini-fallback', timeoutMs);
    if (t5.ok) {
      const text = extractAnthropicText(t5.body);
      // For the last tier we accept content even if the marker is missing —
      // the user has been waiting; better some answer than none.
      if (text && text.trim().length >= 20) {
        return new Response(t5.body, {
          status: 200,
          headers: {
            'content-type': 'application/json',
            'x-served-by': 'openai-mini-fallback',
            'x-tier': '5',
            'x-fallback-model': openAIMiniModel,
            'x-attempts': JSON.stringify(attempts),
          },
        });
      }
      log('openai-mini-fallback', 200, 'empty_content');
    } else {
      log('openai-mini-fallback', t5.status);
    }
  }

  // ───────── All tiers exhausted ─────────
  console.error('[api/anthropic] All tiers failed', attempts);
  return new Response(
    JSON.stringify({
      error: {
        type: 'all_tiers_failed',
        message: 'All AI providers are currently unavailable. Please try again in a moment.',
        attempts,
      },
    }),
    {
      status: 503,
      headers: {
        'content-type': 'application/json',
        'x-served-by': 'none',
        'x-attempts': JSON.stringify(attempts),
      },
    }
  );
}
