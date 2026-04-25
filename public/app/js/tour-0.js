/* ════════════════════════════════════════════════════════════════
   LESSON TEACHER — SPOTLIGHT HELP TOUR v3
   ─────────────────────────────────────────────
   Real coached tour: dims page, draws a glowing ring around the
   actual on-page element being explained, with a tooltip arrow
   pointing at it. Like Notion / Stripe / Linear onboarding tours.

   • Per-section step lists with CSS selectors targeting REAL
     elements (timer, score chip, exam buttons, AI tools, etc.)
   • SVG-mask spotlight cutout — only the target stays bright
   • Animated glow ring pulses around the target
   • Auto-positioned tooltip (above/below/left/right) with arrow
   • Auto-scrolls target into view before showing
   • Steps whose target is missing are skipped automatically
   • Keyboard: ESC closes, ← → navigate
   • Persistent "don't show again" per kind (localStorage)
   • Backward compatible: openLtTour, maybeShowLtTour, hideLtHelpFab
   • Floating Help button toggle in bottom-left
   ════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';

  var STORAGE_PREFIX = 'lt_help_seen_v3_';

  /* ───────── GUIDES ─────────
     Each step:
     • selector  – CSS selector of the element to spotlight (REQUIRED)
     • title     – short headline shown in the tooltip
     • body      – 1-2 sentences explaining the feature
     • placement – 'auto' | 'top' | 'bottom' | 'left' | 'right' (default 'auto')
     • optional  – if true, the whole step is skipped silently when the
                   selector doesn't resolve (e.g. timer when not in exam mode)
  */
  var GUIDES = {

    /* ═══════════ CLASSROOM (welcome screen) ═══════════ */
    classroom: {
      title: 'Welcome to your Classroom',
      sub: 'A 1-minute walk through your study space',
      accent: '#3b82f6',
      steps: [
        {
          selector: '#sidebar, .sidebar',
          title: 'Your subject sidebar',
          body: 'All your subjects, topics, exam prep and tools live here. On mobile, tap the ☰ button to open it.',
          placement: 'right'
        },
        {
          selector: '#sbSubjectsBody',
          title: 'My Subjects',
          body: 'Pick any subject to start a lesson. Topics for that subject appear right below.',
          placement: 'right'
        },
        {
          selector: '.wc-subj-grid, #wcSubjGrid',
          title: 'Your subject cards',
          body: 'These big cards on the welcome screen also start a lesson. Each opens at your current school week.',
          placement: 'top',
          optional: true
        },
        {
          selector: '.wc-stats',
          title: 'Your live progress',
          body: 'XP earned, your daily streak, topics done, and your school week — all updated as you study.',
          placement: 'bottom',
          optional: true
        },
        {
          selector: '#xpBadge, .xp-badge',
          title: 'XP badge',
          body: 'Your score so far. You earn XP for finishing topics, passing quizzes, and exam practice.',
          placement: 'bottom'
        },
        {
          selector: '#voiceBtn',
          title: 'Voice toggle',
          body: 'Turn this on so the tutor reads lessons and answers aloud — perfect for revision walks.',
          placement: 'bottom'
        },
        {
          selector: '#themeBtn',
          title: 'Light / dark mode',
          body: 'Switch between dark mode (easy on your eyes at night) and bright mode for daytime study.',
          placement: 'bottom'
        },
        {
          selector: '#aiOpenBtn',
          title: 'Ask the Tutor',
          body: 'Tap here any time to ask your AI tutor anything — speak it, type it, or paste a question.',
          placement: 'top'
        }
      ]
    },

    /* ═══════════ LESSON (inside a topic) ═══════════ */
    lesson: {
      title: 'How your Lesson works',
      sub: 'Quick tour of the tools around your lesson',
      accent: '#3b82f6',
      steps: [
        {
          selector: '#lessonBody, #lessonContent',
          title: 'Your lesson, written for you',
          body: 'The full lesson — definitions, Nigerian examples, worked questions — appears here, level-matched to your class.',
          placement: 'right'
        },
        {
          selector: '.ai-tools-row',
          title: 'Quick tutor tools',
          body: 'Tap Explain, Example, WAEC Q, Worked, or Again to instantly act on the current paragraph — no typing needed.',
          placement: 'left',
          optional: true
        },
        {
          selector: '#chatInp',
          title: 'Ask anything',
          body: 'Type any question about this topic. The tutor knows the lesson and your class level — answers stay relevant.',
          placement: 'top',
          optional: true
        },
        {
          selector: '#micBtn',
          title: 'Speak instead of type',
          body: 'Tap the mic and ask out loud. Great when you are walking, eating, or your hands are busy.',
          placement: 'top',
          optional: true
        },
        {
          selector: '#quizArea',
          title: 'End-of-lesson quiz',
          body: 'A short quiz appears here when the lesson ends. Score well to mark the topic complete and earn XP.',
          placement: 'top',
          optional: true
        },
        {
          selector: '#dlBtn',
          title: 'Download notes',
          body: 'Tap to save the full lesson as a clean PDF you can read offline — great for revision before class.',
          placement: 'top',
          optional: true
        },
        {
          selector: '.ctx-right',
          title: 'Move between topics',
          body: 'Use Prev / Next to jump between topics. Your progress is saved automatically.',
          placement: 'top',
          optional: true
        }
      ]
    },

    /* ═══════════ EXAM CENTRE (board picker) ═══════════ */
    'exam-centre': {
      title: 'Welcome to the Exam Centre',
      sub: 'WAEC · NECO · JAMB · BECE · CE',
      accent: '#f59e0b',
      steps: [
        {
          selector: '#ecBody',
          title: 'Your exam home',
          body: 'Everything for past-paper practice lives here — boards, subjects, papers, and timed mock exams.',
          placement: 'top'
        },
        {
          selector: '.ec-board-grid',
          title: 'Pick your exam board',
          body: 'Choose WAEC, NECO, JAMB, BECE or Common Entrance. Each board has its own format and questions.',
          placement: 'top'
        },
        {
          selector: '.ec-board-waec',
          title: 'Most students start here',
          body: 'WAEC / WASSCE — the main O\'Level qualification. Past papers from 2015 right up to the latest year.',
          placement: 'right'
        },
        {
          selector: '.ec-board-jamb',
          title: 'For university admission',
          body: 'JAMB / UTME runs in CBT (computer-based) format. Pick this when you are preparing for university entry.',
          placement: 'left'
        },
        {
          selector: '#ecSubjSearch',
          title: 'Find subjects fast',
          body: 'After picking a board, this search bar helps you jump straight to your subject — Maths, English, Bio, etc.',
          placement: 'bottom',
          optional: true
        }
      ]
    },

    /* ═══════════ EXAM ROOM (during an objective exam) ═══════════ */
    objective: {
      title: 'How to use Objective Mode',
      sub: 'Real WAEC/NECO/JAMB exam booklet',
      accent: '#10b981',
      steps: [
        {
          selector: '.ep-booklet, #examContent',
          title: 'The real exam booklet',
          body: 'This is laid out exactly like a real WAEC/NECO/JAMB question booklet — same headers, paper code, particulars and watermark.',
          placement: 'top'
        },
        {
          selector: '.epb-q-text, .epb-q-area',
          title: 'Read the question carefully',
          body: 'The question appears here. Read every word — distractors are written to catch students who skim.',
          placement: 'top'
        },
        {
          selector: '.epb-options, #epOptions',
          title: 'Tap your answer',
          body: 'Tap option A, B, C, D (or E for NECO/BECE). In Practice mode you see right/wrong instantly — in Exam mode you see results at the end.',
          placement: 'top'
        },
        {
          selector: '#examTimer',
          title: 'The exam timer',
          body: 'In Exam mode you are timed exactly like the real paper. Pace yourself — about 1 minute per question is the usual rule.',
          placement: 'bottom',
          optional: true
        },
        {
          selector: '#examScoreChip',
          title: 'Live score chip',
          body: 'Your running percentage and answered/total updates here as you progress — no surprises at the end.',
          placement: 'bottom',
          optional: true
        },
        {
          selector: '.ttk-tools, #theoryToolkitTools',
          title: 'Subject toolkit',
          body: 'Subject-specific helpers (calculator for Maths, periodic table for Chem, formulas for Physics) appear here automatically.',
          placement: 'bottom',
          optional: true
        },
        {
          selector: '.ec-home-btn',
          title: 'Exit safely',
          body: 'Need to stop? Tap here — you will be asked to confirm so you do not lose your answers by mistake.',
          placement: 'bottom'
        }
      ]
    },

    /* ═══════════ HOMEWORK HELPER ═══════════ */
    homework: {
      title: 'Homework Helper Guide',
      sub: 'Snap, paste, type — get a teaching answer',
      accent: '#10b981',
      steps: [
        {
          selector: '.hw-class-pill',
          title: 'Set your class first',
          body: 'Tap here to tell the helper your class. JSS 1 explanations differ from SS 3 — this keeps it level-matched.',
          placement: 'bottom'
        },
        {
          selector: '#hwSubjGrid',
          title: 'Pick the subject',
          body: 'Choose what subject the homework is about so the tutor uses the right method and vocabulary.',
          placement: 'right',
          optional: true
        },
        {
          selector: '#hwUploadZone',
          title: 'Upload your homework',
          body: 'Drag a file here, or tap to upload — PDFs, Word docs, photos. The AI reads typed and handwritten work.',
          placement: 'right',
          optional: true
        },
        {
          selector: '.hw-media-btn',
          title: 'Or snap a photo / paste a screenshot',
          body: 'These two buttons let you take a picture of your homework page or paste a screenshot from your clipboard.',
          placement: 'right',
          optional: true
        },
        {
          selector: '#hwChatMsgs',
          title: 'Read the teaching answer',
          body: 'You get the answer plus a clear explanation in tutor style — never just the final answer. Ask follow-ups in chat.',
          placement: 'left',
          optional: true
        }
      ]
    },

    /* ═══════════ ESSAY / THEORY PRACTICE ═══════════ */
    essay: {
      title: 'How to use Theory & Essay Mode',
      sub: 'Real exam writing — marked to WAEC criteria',
      accent: '#f59e0b',
      steps: [
        /* ── Rules screen (before they begin) ── */
        {
          selector: '.erc-mode-row',
          title: 'Pick your answer mode',
          body: 'Continuous Writing for one essay (45 min) · Structured Theory for parts (a)(b)(c) · Full Paper for a complete mock.',
          placement: 'bottom',
          optional: true
        },
        {
          selector: '.erc-rules-col',
          title: 'Real exam rules',
          body: 'Copy/paste disabled. Tab switching deducts marks. 3 violations = automatic termination. Trains you for real exam conditions.',
          placement: 'right',
          optional: true
        },
        {
          selector: '#essayTopicGrid',
          title: 'Choose your question',
          body: 'Pick the past-paper question you want to attempt. The timer starts the moment you tap Begin.',
          placement: 'top',
          optional: true
        },
        {
          selector: '#essayAgree',
          title: 'Confirm before you begin',
          body: 'Tick the agreement box — the green Begin Exam button unlocks once you do.',
          placement: 'top',
          optional: true
        },

        /* ── Writing screen (during the exam) ── */
        {
          selector: '.tqc-body, #tqcBody',
          title: 'Read the question here',
          body: 'The exact past-paper question stays visible while you write. Re-read it often — answering off-topic loses marks.',
          placement: 'right',
          optional: true
        },
        {
          selector: '#essayTimer, .ttb-timer',
          title: 'The exam timer',
          body: 'Counts down your full exam time. Plan: read 5 min · write 35 min · review 5 min for a 45-min essay.',
          placement: 'bottom',
          optional: true
        },
        {
          selector: '#tbBold, .theory-toolbar',
          title: 'Format your text',
          body: 'Bold, italic, underline, highlight. Use these to make key terms stand out — examiners notice clear structure.',
          placement: 'bottom',
          optional: true
        },
        {
          selector: '[onclick*="toggleSymbolPicker"], .tb-btn-wide',
          title: 'Math, Greek & symbols',
          body: 'Insert ∑, π, α, β, →, °C, m/s² and any other symbol you need — full picker with Math, Greek, Chemistry, Arrows and Units tabs.',
          placement: 'bottom',
          optional: true
        },
        {
          selector: '[onclick*="insertListMarker(\'letter\')"]',
          title: 'WAEC-style parts',
          body: 'Tap (a) to add lettered parts (a)(b)(c) — exactly how WAEC and NECO want structured theory answers laid out.',
          placement: 'bottom',
          optional: true
        },
        {
          selector: '#tbPlan',
          title: 'Rough work pad',
          body: 'Plan your answer before writing — this scratchpad is NOT submitted, so brainstorm freely.',
          placement: 'bottom',
          optional: true
        },
        {
          selector: '#tbGhost',
          title: 'AI Suggest (autocomplete)',
          body: 'Toggle on for ghost-text suggestions as you write. Helps you keep flow when you forget a word — accept with Tab.',
          placement: 'bottom',
          optional: true
        },
        {
          selector: '.tap-add-bar',
          title: 'Add structured blocks',
          body: 'Insert ready-made answer blocks: Points, Steps, Definition, Example, Table, Equation, Diagram, Quote, Ledger.',
          placement: 'top',
          optional: true
        },
        {
          selector: '[onclick*="addBlock(\'diagram\')"], .tap-add-btn-diagram',
          title: 'Draw a diagram',
          body: 'For Bio/Chem/Physics — sketch a labelled diagram right inside your answer. Real exams reward drawn diagrams.',
          placement: 'top',
          optional: true
        },
        {
          selector: '#tapWordCount, #essayWordCount',
          title: 'Word counter',
          body: 'WAEC essays usually need 450 words minimum. The counter updates live so you stay on target.',
          placement: 'top',
          optional: true
        },
        {
          selector: '#essayViolations',
          title: 'Violation counter',
          body: 'Counts copy/paste attempts and tab-switches. 3 = automatic termination, exactly like a real CBT exam.',
          placement: 'bottom',
          optional: true
        },
        {
          selector: '#theoryNextBtn, .tf-submit-btn',
          title: 'Next question or Submit',
          body: 'Move between questions, or submit all your answers when done. The AI marks immediately to WAEC criteria.',
          placement: 'top',
          optional: true
        }
      ]
    },

    /* ═══════════ PARENT HUB ═══════════ */
    parent: {
      title: 'Parent Hub Guide',
      sub: 'Active tools for active parents',
      accent: '#fbbf24',
      steps: [
        {
          selector: '#phTabs',
          title: 'All your parent tools',
          body: 'Dashboard, progress monitor, exam scores, schedule, AI counsellor, message templates, wellbeing & guides — pick a tab to open.',
          placement: 'bottom'
        },
        {
          selector: '.ph-tab[data-tab="dashboard"]',
          title: 'Start with Dashboard',
          body: 'See your child\'s overall progress at a glance — XP, streaks, subjects studied, and topics completed this week.',
          placement: 'bottom'
        },
        {
          selector: '.ph-tab[data-tab="progress"]',
          title: 'Track topic-by-topic',
          body: 'Drill into each subject to see exactly which topics are mastered and which need more practice.',
          placement: 'bottom'
        },
        {
          selector: '.ph-tab[data-tab="counsellor"]',
          title: 'Ask the AI Counsellor',
          body: 'Get personalised parenting advice — Nigerian context, real strategies for school stress, motivation, and exam prep.',
          placement: 'bottom'
        },
        {
          selector: '.ph-tab[data-tab="templates"]',
          title: 'Ready-made messages',
          body: 'Copy-paste templates for messaging teachers, requesting meetings, or following up on your child\'s progress.',
          placement: 'bottom'
        }
      ]
    },

    /* ═══════════ CAREER GUIDANCE ═══════════ */
    guidance: {
      title: 'Career Guidance Tour',
      sub: 'Universities, courses, scholarships',
      accent: '#2563eb',
      steps: [
        {
          selector: '#guidSidebar',
          title: 'All your career tools',
          body: 'Career paths, Nigerian universities, subject combinations, scholarships, and a counsellor to ask anything.',
          placement: 'right'
        },
        {
          selector: '.sb-item.on',
          title: 'Start with Overview',
          body: 'Your personal map — strengths, suggested careers, and recommended next steps based on your subjects.',
          placement: 'right',
          optional: true
        },
        {
          selector: '.sb-item:nth-of-type(2)',
          title: 'Explore career paths',
          body: 'Browse careers — what they pay in Nigeria, what subjects you need, and which universities offer the courses.',
          placement: 'right',
          optional: true
        },
        {
          selector: '#guidContent',
          title: 'Your guidance space',
          body: 'Each section opens here. Reading material, comparisons, and AI-generated advice tailored to you.',
          placement: 'left'
        }
      ]
    },

    /* ═══════════ KIDS MODE ═══════════ */
    kids: {
      title: 'Kids Mode — for grown-ups',
      sub: 'How to set up your child',
      accent: '#ec4899',
      steps: [
        {
          selector: '#kSidebar, .kz-sb',
          title: 'Choose what to learn',
          body: 'Phonics, animals, numbers, colours, body parts, Nigerian foods — tap any category to start a fun lesson.',
          placement: 'right'
        },
        {
          selector: '.kz-stars-card',
          title: 'Stars motivate kids',
          body: 'Children earn stars for completed lessons and quizzes. The total grows here — watch the smiles.',
          placement: 'right',
          optional: true
        },
        {
          selector: '.kz-cat-tabs',
          title: 'Quick category jump',
          body: 'On phones, this scrolling row lets little fingers swipe between subjects without opening a menu.',
          placement: 'bottom',
          optional: true
        }
      ]
    },

    /* ═══════════ LANGUAGES ═══════════ */
    languages: {
      title: 'Languages Tour',
      sub: 'Yoruba · Igbo · Hausa · Pidgin',
      accent: '#10b981',
      steps: [
        {
          selector: '#pg-languages h1',
          title: 'Learn a Nigerian language',
          body: 'Greetings, conversations, cultural context, and the everyday words you actually need at home and in the market.',
          placement: 'bottom'
        },
        {
          selector: '#pg-languages .grid, [onclick*="langOpen(\'yoruba\')"]',
          title: 'Pick a language to begin',
          body: 'Tap any card — Yoruba, Igbo, Hausa, or Nigerian Pidgin. Each one opens its own lesson library.',
          placement: 'top'
        }
      ]
    }
  };

  /* ───────── STYLES ───────── */
  function injectStyles(){
    if (document.getElementById('lt-help-styles-v3')) return;
    var s = document.createElement('style');
    s.id = 'lt-help-styles-v3';
    s.textContent = [
      /* SVG mask backdrop — covers viewport with a hole over the target */
      '.lth-svg{position:fixed;inset:0;z-index:99996;width:100vw;height:100vh;pointer-events:none}',
      '.lth-svg .lth-mask-fill{fill:rgba(2,6,15,.78);transition:opacity .3s}',
      '.lth-svg .lth-ring{fill:none;stroke:var(--lth-accent,#3b82f6);stroke-width:2.5;filter:drop-shadow(0 0 12px var(--lth-accent,#3b82f6));pointer-events:none;transition:all .45s cubic-bezier(.22,1,.36,1)}',
      '.lth-svg .lth-ring-pulse{fill:none;stroke:var(--lth-accent,#3b82f6);stroke-width:2;opacity:.55;pointer-events:none;animation:lthRingPulse 2.2s ease-out infinite;transition:all .45s cubic-bezier(.22,1,.36,1)}',
      /* Click capture above mask but below tooltip — so clicks on the dimmed area close */
      '.lth-click-catch{position:fixed;inset:0;z-index:99997;background:transparent;cursor:pointer}',

      /* TOOLTIP */
      '.lth-tip{position:fixed;z-index:99999;width:320px;max-width:calc(100vw - 24px);background:linear-gradient(160deg,rgba(20,28,46,.98),rgba(10,16,30,.99));border:1px solid rgba(255,255,255,.1);border-radius:18px;padding:0;color:#fff;font-family:"Plus Jakarta Sans","Inter",system-ui,sans-serif;box-shadow:0 24px 70px rgba(0,0,0,.55),0 0 60px var(--lth-glow,rgba(59,130,246,.18)),inset 0 0 0 1px rgba(255,255,255,.04);transition:transform .35s cubic-bezier(.22,1,.36,1),opacity .25s;animation:lthTipIn .35s cubic-bezier(.16,1,.3,1)}',
      '.lth-tip::before{content:"";position:absolute;top:0;left:0;right:0;height:3px;background:linear-gradient(90deg,transparent,var(--lth-accent,#3b82f6),var(--lth-accent2,#8b5cf6),var(--lth-accent,#3b82f6),transparent);background-size:200% 100%;border-radius:18px 18px 0 0;animation:lthTipShimmer 4s linear infinite;pointer-events:none}',

      /* TOOLTIP ARROW (CSS triangle, position varies) */
      '.lth-tip-arrow{position:absolute;width:14px;height:14px;background:linear-gradient(135deg,rgba(20,28,46,.98),rgba(10,16,30,.99));border:1px solid rgba(255,255,255,.1);transform:rotate(45deg);z-index:-1}',
      '.lth-tip[data-place="top"] .lth-tip-arrow{bottom:-7px;left:50%;margin-left:-7px;border-top:none;border-left:none}',
      '.lth-tip[data-place="bottom"] .lth-tip-arrow{top:-7px;left:50%;margin-left:-7px;border-bottom:none;border-right:none}',
      '.lth-tip[data-place="left"] .lth-tip-arrow{right:-7px;top:50%;margin-top:-7px;border-left:none;border-bottom:none}',
      '.lth-tip[data-place="right"] .lth-tip-arrow{left:-7px;top:50%;margin-top:-7px;border-right:none;border-top:none}',

      /* TOOLTIP HEADER */
      '.lth-tip-h{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:14px 16px 8px}',
      '.lth-tip-counter{display:flex;align-items:center;gap:8px;font-family:"JetBrains Mono",monospace;font-size:.66rem;color:var(--lth-accent,#3b82f6);font-weight:700;letter-spacing:.12em;text-transform:uppercase}',
      '.lth-tip-counter::before{content:"";width:6px;height:6px;border-radius:50%;background:var(--lth-accent,#3b82f6);box-shadow:0 0 10px var(--lth-accent,#3b82f6);animation:lthDotPulse 1.6s ease-in-out infinite}',
      '.lth-tip-close{background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.08);color:rgba(255,255,255,.7);width:26px;height:26px;border-radius:8px;cursor:pointer;font-size:.85rem;display:flex;align-items:center;justify-content:center;transition:all .2s;font-family:inherit}',
      '.lth-tip-close:hover{background:rgba(255,255,255,.12);color:#fff;transform:rotate(90deg)}',

      /* TOOLTIP BODY */
      '.lth-tip-body{padding:0 16px 12px}',
      '.lth-tip-title{font-family:"Bricolage Grotesque",sans-serif;font-weight:800;font-size:1rem;line-height:1.25;margin:0 0 6px;color:#fff;letter-spacing:-.005em}',
      '.lth-tip-text{font-size:.85rem;line-height:1.55;color:rgba(255,255,255,.72)}',

      /* TOOLTIP DOTS */
      '.lth-tip-dots{display:flex;gap:4px;padding:0 16px 12px}',
      '.lth-tip-dot{flex:1;height:3px;border-radius:100px;background:rgba(255,255,255,.08);overflow:hidden;position:relative;transition:background .2s}',
      '.lth-tip-dot.done{background:var(--lth-accent,#3b82f6);opacity:.45}',
      '.lth-tip-dot.active{background:rgba(255,255,255,.08)}',
      '.lth-tip-dot.active::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,var(--lth-accent,#3b82f6),var(--lth-accent2,#8b5cf6));animation:lthFill .55s cubic-bezier(.16,1,.3,1) forwards;border-radius:100px;width:0%}',

      /* TOOLTIP FOOTER */
      '.lth-tip-foot{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 14px 14px;border-top:1px solid rgba(255,255,255,.06);background:linear-gradient(180deg,transparent,rgba(0,0,0,.18));border-radius:0 0 18px 18px}',
      '.lth-tip-skip{background:none;border:none;color:rgba(255,255,255,.45);font-size:.74rem;cursor:pointer;font-weight:600;padding:6px 8px;border-radius:8px;font-family:inherit;transition:color .2s}',
      '.lth-tip-skip:hover{color:rgba(255,255,255,.85)}',
      '.lth-tip-btns{display:flex;gap:6px}',
      '.lth-tip-btn{font-family:"Bricolage Grotesque",sans-serif;font-weight:700;font-size:.78rem;padding:8px 14px;border-radius:100px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.04);color:#fff;cursor:pointer;transition:all .2s;display:inline-flex;align-items:center;gap:4px}',
      '.lth-tip-btn:hover:not(:disabled){background:rgba(255,255,255,.1);border-color:rgba(255,255,255,.2)}',
      '.lth-tip-btn:disabled{opacity:.3;cursor:not-allowed}',
      '.lth-tip-btn-primary{background:linear-gradient(135deg,var(--lth-accent,#3b82f6),var(--lth-accent2,#8b5cf6));border-color:transparent;box-shadow:0 6px 18px var(--lth-glow,rgba(59,130,246,.4))}',
      '.lth-tip-btn-primary:hover:not(:disabled){filter:brightness(1.12);transform:translateY(-1px)}',

      /* INTRO SCREEN (first card before targets exist) */
      '.lth-intro-back{position:fixed;inset:0;z-index:99998;display:flex;align-items:center;justify-content:center;padding:20px;background:radial-gradient(ellipse at center,rgba(15,23,42,.85),rgba(2,6,15,.95));-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);animation:lthFadeIn .3s ease}',
      '.lth-intro-back.closing{animation:lthFadeOut .25s ease forwards}',
      '.lth-intro-card{position:relative;width:100%;max-width:420px;background:linear-gradient(160deg,rgba(20,28,46,.98),rgba(10,16,30,.99));border:1px solid rgba(255,255,255,.08);border-radius:22px;padding:26px 24px 20px;color:#fff;font-family:"Plus Jakarta Sans",sans-serif;box-shadow:0 28px 80px rgba(0,0,0,.55),0 0 80px var(--lth-glow,rgba(59,130,246,.2));animation:lthIntroIn .4s cubic-bezier(.16,1,.3,1)}',
      '.lth-intro-card::before{content:"";position:absolute;top:0;left:0;right:0;height:3px;background:linear-gradient(90deg,transparent,var(--lth-accent,#3b82f6),var(--lth-accent2,#8b5cf6),var(--lth-accent,#3b82f6),transparent);background-size:200% 100%;animation:lthTipShimmer 4s linear infinite;border-radius:22px 22px 0 0}',
      '.lth-intro-icon{width:54px;height:54px;border-radius:16px;background:linear-gradient(135deg,var(--lth-accent,#3b82f6),var(--lth-accent2,#8b5cf6));display:flex;align-items:center;justify-content:center;font-size:1.6rem;margin-bottom:14px;box-shadow:0 10px 30px var(--lth-glow,rgba(59,130,246,.4))}',
      '.lth-intro-title{font-family:"Bricolage Grotesque",sans-serif;font-weight:800;font-size:1.2rem;margin:0 0 6px;letter-spacing:-.01em}',
      '.lth-intro-sub{font-size:.85rem;color:rgba(255,255,255,.6);line-height:1.5;margin-bottom:18px}',
      '.lth-intro-meta{display:flex;align-items:center;gap:12px;padding:10px 14px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.06);border-radius:12px;margin-bottom:18px;font-size:.78rem;color:rgba(255,255,255,.65)}',
      '.lth-intro-meta-num{display:inline-flex;align-items:center;justify-content:center;min-width:24px;height:24px;padding:0 8px;border-radius:100px;background:linear-gradient(135deg,var(--lth-accent,#3b82f6),var(--lth-accent2,#8b5cf6));color:#fff;font-weight:800;font-size:.74rem;font-family:"JetBrains Mono",monospace}',
      '.lth-intro-foot{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}',

      /* HELP FAB (toggle button bottom-left) */
      '.lth-fab{position:fixed;bottom:22px;left:22px;z-index:99995;width:54px;height:54px;border-radius:50%;border:none;cursor:pointer;display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,var(--lth-accent,#3b82f6),var(--lth-accent2,#8b5cf6));color:#fff;font-size:1.4rem;font-weight:900;font-family:"Bricolage Grotesque",sans-serif;box-shadow:0 10px 30px var(--lth-glow,rgba(59,130,246,.4)),inset 0 0 0 1px rgba(255,255,255,.12);transition:transform .3s cubic-bezier(.16,1,.3,1),box-shadow .3s,background .3s;animation:lthFabIn .5s cubic-bezier(.16,1,.3,1)}',
      '.lth-fab:hover{transform:translateY(-3px) scale(1.06);box-shadow:0 15px 40px var(--lth-glow,rgba(59,130,246,.55))}',
      '.lth-fab:active{transform:translateY(-1px) scale(.98)}',
      '.lth-fab.open{transform:rotate(45deg);background:linear-gradient(135deg,#475569,#64748b)}',
      '.lth-fab.open:hover{transform:rotate(45deg) scale(1.06)}',
      '.lth-fab::before,.lth-fab::after{content:"";position:absolute;inset:-2px;border-radius:50%;border:2px solid var(--lth-accent,#3b82f6);opacity:.55;animation:lthHalo 2.4s ease-out infinite;pointer-events:none}',
      '.lth-fab::after{border-color:var(--lth-accent2,#8b5cf6);opacity:.4;animation-delay:1.2s}',
      '.lth-fab.open::before,.lth-fab.open::after{display:none}',
      '.lth-fab-tip{position:fixed;bottom:34px;left:84px;z-index:99994;font-size:.78rem;color:rgba(255,255,255,.85);background:rgba(15,23,42,.95);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);padding:6px 12px;border-radius:8px;border:1px solid rgba(255,255,255,.1);box-shadow:0 6px 20px rgba(0,0,0,.4);font-family:"Plus Jakarta Sans",sans-serif;font-weight:600;pointer-events:none;opacity:0;transform:translateX(-6px);transition:all .25s;white-space:nowrap}',
      '.lth-fab-tip::before{content:"";position:absolute;left:-5px;top:50%;transform:translateY(-50%);border:5px solid transparent;border-right-color:rgba(15,23,42,.95);border-left:none}',
      '.lth-fab:hover ~ .lth-fab-tip{opacity:1;transform:translateX(0)}',

      /* Animations */
      '@keyframes lthFadeIn{from{opacity:0}to{opacity:1}}',
      '@keyframes lthFadeOut{from{opacity:1}to{opacity:0}}',
      '@keyframes lthIntroIn{from{opacity:0;transform:translateY(20px) scale(.96)}to{opacity:1;transform:translateY(0) scale(1)}}',
      '@keyframes lthTipIn{from{opacity:0;transform:scale(.94)}to{opacity:1;transform:scale(1)}}',
      '@keyframes lthTipShimmer{0%{background-position:200% 0}100%{background-position:-200% 0}}',
      '@keyframes lthFill{from{width:0%}to{width:100%}}',
      '@keyframes lthRingPulse{0%{stroke-width:2;opacity:.55;transform:scale(1)}70%{stroke-width:1;opacity:0;transform:scale(1.04)}100%{opacity:0;transform:scale(1.04)}}',
      '@keyframes lthDotPulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.4;transform:scale(.85)}}',
      '@keyframes lthHalo{0%{transform:scale(1);opacity:.55}100%{transform:scale(1.6);opacity:0}}',
      '@keyframes lthFabIn{from{opacity:0;transform:scale(0) rotate(-180deg)}to{opacity:1;transform:scale(1) rotate(0)}}',

      /* Mobile */
      '@media (max-width:560px){',
      '.lth-tip{width:calc(100vw - 24px);max-width:340px}',
      '.lth-tip-title{font-size:.95rem}',
      '.lth-tip-text{font-size:.82rem}',
      '.lth-fab{width:48px;height:48px;font-size:1.25rem;bottom:16px;left:16px}',
      '.lth-fab-tip{display:none}',
      '.lth-intro-card{padding:22px 20px 18px}',
      '}',

      /* Reduce motion */
      '@media (prefers-reduced-motion:reduce){',
      '.lth-tip,.lth-intro-card,.lth-fab,.lth-svg .lth-ring,.lth-svg .lth-ring-pulse{animation:none !important;transition:none !important}',
      '.lth-tip::before,.lth-intro-card::before{animation:none}',
      '.lth-fab::before,.lth-fab::after{display:none}',
      '}'
    ].join('');
    document.head.appendChild(s);
  }

  /* ───────── State & helpers ───────── */
  var state = { kind:null, guide:null, steps:[], idx:0, raf:0, scrollTimer:0, resizeBound:null, scrollBound:null };

  function escapeHtml(str){
    return String(str).replace(/[&<>"']/g, function(c){
      return ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' })[c];
    });
  }

  function hexToRgba(hex, alpha){
    if (!hex || hex.charAt(0) !== '#') return 'rgba(59,130,246,'+alpha+')';
    var h = hex.substring(1);
    if (h.length === 3) h = h.charAt(0)+h.charAt(0)+h.charAt(1)+h.charAt(1)+h.charAt(2)+h.charAt(2);
    return 'rgba('+parseInt(h.substring(0,2),16)+','+parseInt(h.substring(2,4),16)+','+parseInt(h.substring(4,6),16)+','+alpha+')';
  }

  function lighten(hex, amt){
    if (!hex || hex.charAt(0) !== '#') return hex;
    var h = hex.substring(1);
    if (h.length === 3) h = h.charAt(0)+h.charAt(0)+h.charAt(1)+h.charAt(1)+h.charAt(2)+h.charAt(2);
    function c(s){ var n = Math.min(255, Math.max(0, parseInt(s,16) + amt)); return ('0'+n.toString(16)).slice(-2); }
    return '#' + c(h.substring(0,2)) + c(h.substring(2,4)) + c(h.substring(4,6));
  }

  function findTarget(selector){
    if (!selector) return null;
    // Try each selector in a comma-separated list, return first visible match
    var sels = selector.split(',').map(function(x){return x.trim();}).filter(Boolean);
    for (var i=0; i<sels.length; i++){
      var els = document.querySelectorAll(sels[i]);
      for (var j=0; j<els.length; j++){
        var el = els[j];
        if (!el) continue;
        var r = el.getBoundingClientRect();
        if (r.width === 0 && r.height === 0) continue;
        // Skip elements with visibility:hidden / display:none up the tree
        var cs = window.getComputedStyle(el);
        if (cs.display === 'none' || cs.visibility === 'hidden') continue;
        return el;
      }
    }
    return null;
  }

  /* Build the steps array with only steps whose target exists (or is non-optional) */
  function resolveSteps(guide){
    var out = [];
    for (var i=0; i<guide.steps.length; i++){
      var s = guide.steps[i];
      var el = findTarget(s.selector);
      if (el || !s.optional){
        out.push({ def: s, el: el });
      }
    }
    return out;
  }

  /* Compute placement + position for the tooltip given target rect */
  function positionTooltip(tip, rect, preferred){
    var pad = 14;
    var tipW = tip.offsetWidth || 320;
    var tipH = tip.offsetHeight || 180;
    var vw = window.innerWidth;
    var vh = window.innerHeight;

    var place = preferred || 'auto';
    if (place === 'auto'){
      // Pick the side with the most space
      var spaces = {
        bottom: vh - rect.bottom,
        top: rect.top,
        right: vw - rect.right,
        left: rect.left
      };
      var best = 'bottom', bestVal = -1;
      ['bottom','top','right','left'].forEach(function(k){
        if (spaces[k] > bestVal){ bestVal = spaces[k]; best = k; }
      });
      place = best;
    }

    // Fallbacks if chosen place won't fit
    var needs = { top: tipH+pad, bottom: tipH+pad, left: tipW+pad, right: tipW+pad };
    var avail = { top: rect.top, bottom: vh-rect.bottom, left: rect.left, right: vw-rect.right };
    if (avail[place] < needs[place]){
      var alt = ['bottom','top','right','left'].find(function(k){ return avail[k] >= needs[k]; });
      if (alt) place = alt;
    }

    var x, y;
    switch(place){
      case 'top':
        y = rect.top - tipH - pad;
        x = rect.left + rect.width/2 - tipW/2;
        break;
      case 'bottom':
        y = rect.bottom + pad;
        x = rect.left + rect.width/2 - tipW/2;
        break;
      case 'left':
        x = rect.left - tipW - pad;
        y = rect.top + rect.height/2 - tipH/2;
        break;
      case 'right':
      default:
        x = rect.right + pad;
        y = rect.top + rect.height/2 - tipH/2;
        place = place || 'right';
        break;
    }

    // Clamp inside viewport
    x = Math.max(8, Math.min(vw - tipW - 8, x));
    y = Math.max(8, Math.min(vh - tipH - 8, y));

    tip.style.transform = 'translate3d(' + Math.round(x) + 'px,' + Math.round(y) + 'px,0)';
    tip.setAttribute('data-place', place);

    // Position the arrow if center side runs off the visible target
    var arrow = tip.querySelector('.lth-tip-arrow');
    if (arrow){
      if (place === 'top' || place === 'bottom'){
        var targetCenterX = rect.left + rect.width/2;
        var arrowX = targetCenterX - x;
        arrowX = Math.max(14, Math.min(tipW - 14, arrowX));
        arrow.style.left = arrowX + 'px';
        arrow.style.marginLeft = '-7px';
      } else {
        var targetCenterY = rect.top + rect.height/2;
        var arrowY = targetCenterY - y;
        arrowY = Math.max(14, Math.min(tipH - 14, arrowY));
        arrow.style.top = arrowY + 'px';
        arrow.style.marginTop = '-7px';
      }
    }
  }

  /* Update SVG mask + ring to surround target rect */
  function updateMask(svg, rect){
    if (!svg) return;
    var pad = 8, radius = 12;
    var x = Math.max(0, rect.left - pad);
    var y = Math.max(0, rect.top - pad);
    var w = rect.width + pad*2;
    var h = rect.height + pad*2;

    var hole = svg.querySelector('#lth-hole');
    if (hole){
      hole.setAttribute('x', x);
      hole.setAttribute('y', y);
      hole.setAttribute('width', w);
      hole.setAttribute('height', h);
      hole.setAttribute('rx', radius);
      hole.setAttribute('ry', radius);
    }
    ['lth-ring','lth-ring-pulse'].forEach(function(cls){
      var el = svg.querySelector('.' + cls);
      if (el){
        el.setAttribute('x', x);
        el.setAttribute('y', y);
        el.setAttribute('width', w);
        el.setAttribute('height', h);
        el.setAttribute('rx', radius);
        el.setAttribute('ry', radius);
      }
    });
  }

  /* Render or update current step */
  function renderCurrent(){
    if (!state.guide) return;
    var step = state.steps[state.idx];
    if (!step){ close(); return; }

    var def = step.def;
    var el = step.el && document.body.contains(step.el) ? step.el : findTarget(def.selector);

    // If still no element and step is optional, skip; otherwise show floating "no target" tip in centre
    if (!el && def.optional){ go(1); return; }

    // Scroll into view first
    if (el){
      try { el.scrollIntoView({ behavior:'smooth', block:'center', inline:'center' }); } catch(e) { el.scrollIntoView(); }
    }

    // Wait a tick for scroll to settle, then position
    if (state.scrollTimer) clearTimeout(state.scrollTimer);
    state.scrollTimer = setTimeout(function(){ paintStep(el, def); }, el ? 320 : 0);
  }

  function paintStep(el, def){
    var svg = document.getElementById('lth-svg');
    var tip = document.getElementById('lth-tip');
    if (!svg || !tip) return;

    var rect = el ? el.getBoundingClientRect() : { left: window.innerWidth/2 - 60, top: window.innerHeight/2 - 30, width: 120, height: 60, right: 0, bottom: 0 };

    updateMask(svg, rect);

    // Update tooltip content
    var titleEl = tip.querySelector('.lth-tip-title');
    var textEl = tip.querySelector('.lth-tip-text');
    var counterEl = tip.querySelector('.lth-tip-counter');
    var prevBtn = tip.querySelector('.lth-tip-btn-prev');
    var nextBtn = tip.querySelector('.lth-tip-btn-next');
    if (titleEl) titleEl.textContent = def.title;
    if (textEl) textEl.textContent = def.body;
    if (counterEl) counterEl.textContent = 'Step ' + (state.idx+1) + ' / ' + state.steps.length;
    if (prevBtn) prevBtn.disabled = state.idx === 0;
    if (nextBtn) nextBtn.textContent = (state.idx === state.steps.length - 1) ? 'Got it ✓' : 'Next →';

    // Update progress dots
    var dots = tip.querySelectorAll('.lth-tip-dot');
    for (var i=0; i<dots.length; i++){
      dots[i].classList.remove('done','active');
      if (i < state.idx) dots[i].classList.add('done');
      else if (i === state.idx) dots[i].classList.add('active');
    }

    // Position tooltip after layout
    requestAnimationFrame(function(){
      positionTooltip(tip, rect, def.placement || 'auto');
    });
  }

  function go(dir){
    var ni = state.idx + dir;
    if (ni < 0) return;
    if (ni >= state.steps.length){
      finishAndClose();
      return;
    }
    state.idx = ni;
    renderCurrent();
  }

  function finishAndClose(){
    if (state.kind){
      try { localStorage.setItem(STORAGE_PREFIX + state.kind, '1'); } catch(e){}
    }
    close();
  }

  function close(){
    var ids = ['lth-svg','lth-click-catch','lth-tip','lth-intro'];
    ids.forEach(function(id){
      var el = document.getElementById(id);
      if (!el) return;
      el.style.transition = 'opacity .22s ease';
      el.style.opacity = '0';
      setTimeout(function(){ if (el.parentNode) el.parentNode.removeChild(el); }, 220);
    });
    if (state.scrollTimer){ clearTimeout(state.scrollTimer); state.scrollTimer = 0; }
    if (state.resizeBound){ window.removeEventListener('resize', state.resizeBound); state.resizeBound = null; }
    if (state.scrollBound){ window.removeEventListener('scroll', state.scrollBound, true); state.scrollBound = null; }
    document.removeEventListener('keydown', onKey);
    var fab = document.getElementById('lth-fab');
    if (fab) fab.classList.remove('open');
    state.kind = null; state.guide = null; state.steps = []; state.idx = 0;
  }

  function onKey(e){
    var open = document.getElementById('lth-svg') || document.getElementById('lth-intro');
    if (!open) return;
    if (e.key === 'Escape'){ e.preventDefault(); close(); }
    else if (e.key === 'ArrowRight' || e.key === 'Enter'){ e.preventDefault(); go(1); }
    else if (e.key === 'ArrowLeft'){ e.preventDefault(); go(-1); }
  }

  function buildOverlay(guide){
    var accent = guide.accent || '#3b82f6';
    var accent2 = guide.accent2 || lighten(accent, 30);
    var glow = hexToRgba(accent, 0.35);

    /* SVG mask */
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.id = 'lth-svg';
    svg.classList.add('lth-svg');
    svg.style.setProperty('--lth-accent', accent);
    svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    svg.innerHTML = ''
      + '<defs>'
      +   '<mask id="lth-cutout">'
      +     '<rect x="0" y="0" width="100%" height="100%" fill="white"/>'
      +     '<rect id="lth-hole" x="0" y="0" width="0" height="0" rx="12" ry="12" fill="black"/>'
      +   '</mask>'
      + '</defs>'
      + '<rect class="lth-mask-fill" x="0" y="0" width="100%" height="100%" mask="url(#lth-cutout)"/>'
      + '<rect class="lth-ring" x="0" y="0" width="0" height="0" rx="12" ry="12"/>'
      + '<rect class="lth-ring-pulse" x="0" y="0" width="0" height="0" rx="12" ry="12"/>';
    document.body.appendChild(svg);

    /* Click catcher (close on backdrop click) */
    var click = document.createElement('div');
    click.id = 'lth-click-catch';
    click.className = 'lth-click-catch';
    click.addEventListener('click', function(e){
      // Ignore clicks that are on the actual target (we let them through)
      // The catcher is a single transparent layer — clicks here = backdrop = close
      close();
    });
    document.body.appendChild(click);

    /* Build dots */
    var dotsHtml = '';
    for (var i=0; i<state.steps.length; i++) dotsHtml += '<div class="lth-tip-dot"></div>';

    /* Tooltip */
    var tip = document.createElement('div');
    tip.id = 'lth-tip';
    tip.className = 'lth-tip';
    tip.style.setProperty('--lth-accent', accent);
    tip.style.setProperty('--lth-accent2', accent2);
    tip.style.setProperty('--lth-glow', glow);
    tip.setAttribute('data-place', 'bottom');
    tip.innerHTML = ''
      + '<div class="lth-tip-arrow"></div>'
      + '<div class="lth-tip-h">'
      +   '<span class="lth-tip-counter">Step 1 / ' + state.steps.length + '</span>'
      +   '<button class="lth-tip-close" data-act="close" aria-label="Close">✕</button>'
      + '</div>'
      + '<div class="lth-tip-body">'
      +   '<div class="lth-tip-title"></div>'
      +   '<div class="lth-tip-text"></div>'
      + '</div>'
      + '<div class="lth-tip-dots">' + dotsHtml + '</div>'
      + '<div class="lth-tip-foot">'
      +   '<button class="lth-tip-skip" data-act="skip">Skip tour</button>'
      +   '<div class="lth-tip-btns">'
      +     '<button class="lth-tip-btn lth-tip-btn-prev" data-act="prev">← Back</button>'
      +     '<button class="lth-tip-btn lth-tip-btn-primary lth-tip-btn-next" data-act="next">Next →</button>'
      +   '</div>'
      + '</div>';
    document.body.appendChild(tip);

    tip.addEventListener('click', function(e){
      var t = e.target;
      var act = t && t.getAttribute && t.getAttribute('data-act');
      if (!act) return;
      if (act === 'close' || act === 'skip'){ close(); }
      else if (act === 'prev'){ go(-1); }
      else if (act === 'next'){ go(1); }
    });

    // Reposition on resize / scroll
    state.resizeBound = function(){
      if (state.guide && state.steps[state.idx]){
        var s = state.steps[state.idx];
        var el = s.el && document.body.contains(s.el) ? s.el : findTarget(s.def.selector);
        if (el) paintStep(el, s.def);
      }
    };
    state.scrollBound = state.resizeBound;
    window.addEventListener('resize', state.resizeBound);
    window.addEventListener('scroll', state.scrollBound, true);
    document.addEventListener('keydown', onKey);
  }

  /* ───────── INTRO CARD ─────────
     Shown for kinds where no targets are visible yet (e.g. user lands on
     classroom welcome but the classroom watcher fires immediately) — and
     also as a "what is this tour about" preface that opens into the spotlight.
  */
  function buildIntro(guide, onStart){
    var accent = guide.accent || '#3b82f6';
    var accent2 = guide.accent2 || lighten(accent, 30);
    var glow = hexToRgba(accent, 0.3);

    var back = document.createElement('div');
    back.id = 'lth-intro';
    back.className = 'lth-intro-back';
    back.style.setProperty('--lth-accent', accent);
    back.style.setProperty('--lth-accent2', accent2);
    back.style.setProperty('--lth-glow', glow);
    back.innerHTML = ''
      + '<div class="lth-intro-card" role="dialog" aria-modal="true">'
      +   '<div class="lth-intro-icon">' + escapeHtml(guide.icon || '✨') + '</div>'
      +   '<div class="lth-intro-title">' + escapeHtml(guide.title) + '</div>'
      +   '<div class="lth-intro-sub">' + escapeHtml(guide.sub || '') + '</div>'
      +   '<div class="lth-intro-meta">'
      +     '<span class="lth-intro-meta-num">' + state.steps.length + '</span>'
      +     '<span>I will highlight each tool on screen and explain what it does — about 30 seconds.</span>'
      +   '</div>'
      +   '<div class="lth-intro-foot">'
      +     '<button class="lth-tip-skip" data-act="skip">Maybe later</button>'
      +     '<button class="lth-tip-btn lth-tip-btn-primary" data-act="start">Start tour →</button>'
      +   '</div>'
      + '</div>';
    document.body.appendChild(back);

    back.addEventListener('click', function(e){
      var t = e.target;
      var act = t && t.getAttribute && t.getAttribute('data-act');
      if (act === 'start'){
        // Remove intro, then start the spotlight tour
        back.classList.add('closing');
        setTimeout(function(){ if (back.parentNode) back.parentNode.removeChild(back); }, 240);
        onStart();
      } else if (act === 'skip' || t === back){
        close();
      }
    });

    document.addEventListener('keydown', onKey);
  }

  /* ───────── PUBLIC: open a tour ───────── */
  window.openLtTour = function(kind, opts){
    var guide = GUIDES[kind];
    if (!guide) return;
    injectStyles();
    close();

    state.kind = kind;
    state.guide = guide;
    state.idx = 0;
    state.steps = resolveSteps(guide);

    // If after resolving, no steps remain → show a centered intro card with a friendly note
    if (!state.steps.length){
      // Build a fake single-step from the guide intro
      state.steps = [{ def: { title: guide.title, body: 'Open the section to see its tools — then tap the Help button again to start the tour.', selector: 'body', placement: 'auto', optional: false }, el: document.body }];
    }

    var fab = document.getElementById('lth-fab');
    if (fab) fab.classList.add('open');

    var skipIntro = opts && opts.skipIntro;
    if (skipIntro){
      buildOverlay(guide);
      renderCurrent();
    } else {
      buildIntro(guide, function(){
        buildOverlay(guide);
        renderCurrent();
      });
    }
  };

  /* ───────── PUBLIC: maybe show on first visit + always show FAB ───────── */
  window.maybeShowLtTour = function(kind){
    if (!GUIDES[kind]) return;
    buildFab(kind);
    var seen = false;
    try { seen = localStorage.getItem(STORAGE_PREFIX + kind) === '1'; } catch(e){}
    if (seen) return;
    setTimeout(function(){ window.openLtTour(kind); }, 500);
  };

  /* ───────── PUBLIC: just attach the FAB ───────── */
  window.showLtHelpFab = function(kind){
    if (!GUIDES[kind]) return;
    buildFab(kind);
  };

  /* ───────── PUBLIC: hide FAB & close any tour ───────── */
  window.hideLtHelpFab = function(){
    var el = document.getElementById('lth-fab');
    if (el) el.remove();
    var tip = document.getElementById('lth-fab-tip');
    if (tip) tip.remove();
    close();
  };

  /* ───────── FAB toggle button ───────── */
  function buildFab(kind){
    injectStyles();
    var existing = document.getElementById('lth-fab');
    if (existing) existing.remove();
    var existingTip = document.getElementById('lth-fab-tip');
    if (existingTip) existingTip.remove();

    var guide = GUIDES[kind];
    if (!guide) return;
    var accent = guide.accent || '#3b82f6';
    var accent2 = guide.accent2 || lighten(accent, 30);

    var btn = document.createElement('button');
    btn.id = 'lth-fab';
    btn.className = 'lth-fab';
    btn.title = 'Help — explain this section';
    btn.setAttribute('aria-label', 'Toggle help guide');
    btn.setAttribute('data-kind', kind);
    btn.style.setProperty('--lth-accent', accent);
    btn.style.setProperty('--lth-accent2', accent2);
    btn.style.setProperty('--lth-glow', hexToRgba(accent, 0.45));
    btn.innerHTML = '<span style="display:inline-block;line-height:1">?</span>';

    var tip = document.createElement('div');
    tip.id = 'lth-fab-tip';
    tip.className = 'lth-fab-tip';
    tip.textContent = 'Tour this section';

    btn.addEventListener('click', function(){
      var open = document.getElementById('lth-svg') || document.getElementById('lth-intro');
      if (open){ close(); }
      else { window.openLtTour(kind); }
    });

    document.body.appendChild(btn);
    document.body.appendChild(tip);
  }

  /* ───────── Page-aware FAB attachment ───────── */
  function detectActivePage(){
    var pages = document.querySelectorAll('.page.active');
    if (!pages.length) return null;
    return pages[0].id;
  }

  function pageToHelpKind(pageId){
    switch(pageId){
      case 'pg-classroom': return 'classroom';
      case 'pg-exam':      return 'exam-centre';
      case 'pg-homework':  return 'homework';
      case 'pg-essay':     return 'essay';
      case 'pg-parent':    return 'parent';
      case 'pg-guidance':  return 'guidance';
      case 'pg-kids':      return 'kids';
      case 'pg-languages': return 'languages';
      default: return null;
    }
  }

  function startPageWatcher(){
    var lastPage = detectActivePage();
    var lastKind = pageToHelpKind(lastPage);
    if (lastKind) buildFab(lastKind);

    setInterval(function(){
      var current = detectActivePage();
      if (current === lastPage) return;
      lastPage = current;
      var kind = pageToHelpKind(current);
      // If no kind for this page → remove FAB & close any tour
      if (!kind){
        var el = document.getElementById('lth-fab');
        if (el) el.remove();
        var tip = document.getElementById('lth-fab-tip');
        if (tip) tip.remove();
        close();
        lastKind = null;
        return;
      }
      // Don't override the lesson/objective FAB while still in classroom — they are more contextual
      var existing = document.getElementById('lth-fab');
      var existingKind = existing ? existing.getAttribute('data-kind') : null;
      if (current === 'pg-classroom' && (existingKind === 'lesson' || existingKind === 'objective')){
        return;
      }
      buildFab(kind);
      lastKind = kind;
    }, 600);
  }

  if (document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', startPageWatcher);
  } else {
    startPageWatcher();
  }

})();
