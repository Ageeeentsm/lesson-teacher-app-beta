// ─────────────────────────────────────────────────────────────────────────────
// Vercel Edge Function: /api/openai
// ─────────────────────────────────────────────────────────────────────────────
// Optional standalone OpenAI endpoint. Accepts the SAME request shape your
// front-end uses for /api/anthropic (Anthropic's messages format) and returns
// the SAME response shape — so any frontend code that calls /api/anthropic
// can be flipped to /api/openai with no other changes.
//
// Use cases:
//   • Test that the fallback path works without forcing Anthropic to fail
//   • Force a specific feature to use OpenAI (e.g. cost optimisation)
//
// Required env var:
//   • OPENAI_API_KEY
// Optional:
//   • OPENAI_DEFAULT_MODEL  (default 'gpt-4o')
// ─────────────────────────────────────────────────────────────────────────────

export const config = { runtime: 'edge' };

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
  [k: string]: unknown;
}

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
        parts.push({ type: 'text', text: '[Document attached: ' + block.source.media_type + ']' });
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

function openAIToAnthropic(openAIData: any, model: string) {
  const choice = openAIData?.choices?.[0];
  const text = choice?.message?.content || '';
  const finishReason = choice?.finish_reason || 'end_turn';
  const stopReason =
    finishReason === 'stop' ? 'end_turn' :
    finishReason === 'length' ? 'max_tokens' :
    finishReason;
  return {
    id: openAIData?.id || 'msg_openai_' + Date.now(),
    type: 'message',
    role: 'assistant',
    model: model,
    content: [{ type: 'text', text }],
    stop_reason: stopReason,
    stop_sequence: null,
    usage: {
      input_tokens: openAIData?.usage?.prompt_tokens || 0,
      output_tokens: openAIData?.usage?.completion_tokens || 0,
    },
  };
}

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

  const openAIKey = process.env.OPENAI_API_KEY;
  const model = process.env.OPENAI_DEFAULT_MODEL || 'gpt-4o';

  if (!openAIKey) {
    return new Response(
      JSON.stringify({ error: { type: 'config_error', message: 'OPENAI_API_KEY is not set on the server.' } }),
      { status: 500, headers: { 'content-type': 'application/json' } }
    );
  }

  let parsedReq: AnthropicRequest;
  try {
    parsedReq = JSON.parse(await req.text()) as AnthropicRequest;
  } catch {
    return new Response(
      JSON.stringify({ error: { type: 'invalid_request', message: 'Body is not valid JSON' } }),
      { status: 400, headers: { 'content-type': 'application/json' } }
    );
  }

  try {
    const openAIBody = anthropicToOpenAI(parsedReq, model);
    const upstream = await fetch(OPENAI_URL, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'authorization': 'Bearer ' + openAIKey,
      },
      body: JSON.stringify(openAIBody),
    });
    const text = await upstream.text();
    if (!upstream.ok) {
      return new Response(text, {
        status: upstream.status,
        headers: { 'content-type': 'application/json', 'x-served-by': 'openai' },
      });
    }
    const parsed = JSON.parse(text);
    const translated = openAIToAnthropic(parsed, model);
    return new Response(JSON.stringify(translated), {
      status: 200,
      headers: { 'content-type': 'application/json', 'x-served-by': 'openai', 'x-model': model },
    });
  } catch (e: any) {
    return new Response(
      JSON.stringify({ error: { type: 'network_error', message: String(e?.message || e) } }),
      { status: 599, headers: { 'content-type': 'application/json' } }
    );
  }
}
