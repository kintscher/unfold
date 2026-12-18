# Research: AI chat product teardown (agent report, 2026-12-18)

Caveat: products don't publish exact values; px values are from assistant-ui clone reconstructions or teardown sites (approximate).

## Standout moves
- ChatGPT: "Intelligent UI" (Oct 7, 2026, with GPT-6) — charts, forms, diagrams, calculators assembled progressively from prebuilt components by a compiler while the model writes; adjustable visual density (Digital Trends, TechCrunch). Composer "+" menu with scope chips. May 2026 near-pure-black dark mode drew eye-strain backlash.
  → Positioning: the closest proprietary equivalent of Unfold. Unfold = open, model-agnostic, embeddable version.
- Claude: inline custom visuals (Mar 12, 2026), temporary by default, interactive; clicking sends a follow-up prompt; Artifacts for lasting outputs. Model + effort on composer. Anthropic Sans/Serif. Coral glyph while thinking.
- Gemini: "Neural Expressive" (I/O May 2026) floating pill composer, gradient glow, top-half glow while thinking, bold lead sentence, inline timelines/visuals; Roboto Flex criticized as too thin.
- Perplexity: inline source chips (domain + "+N"), favicon stack, collapsible "Completed 2 steps".
- Grok: near-empty landing, pill composer, waveform→arrow button. Dark (clone): bg #141414, composer #212121, ring #2a2a2a.
- Dia: chat as homepage, @-mention tabs stack, page color bleeds into chrome.
- Notion AI: restraint ("You can't have every new tool screaming at you").
- Cursor 3: tiled agent panes, scroll-to-bottom button, fewer dropped frames when streaming.
- v0: best documented streaming motion (below); sidebar shows streaming/waiting/ready.
- Linear (Mar 2026): calmer interface, warmer less saturated greys, fewer/softer borders.

## Patterns with numbers
- Column: ChatGPT ~48rem (768px). Assistant: no bubble, no avatar. User bubble right-aligned: ChatGPT r22 max 70% pad 16×10; Gemini r24 75%; Claude r16 80%.
- Body: 16–17px, line-height ~1.5–1.65, prose ~680px.
- Action bar: 32px icon buttons r8, visible on hover/focus, tooltips.
- Composer: ChatGPT r28; Grok/Gemini full pill; Claude r16 card 1px border no shadow; two rows (text / tools); primary 36px circle: Dictate→Send→Stop (stop icon 12px r3); sticky bottom with gradient fade; empty state composer above vertical center, heading ~24px/400, 3–5 pills.
- Streaming (v0 iOS): word fade 500ms, staggered 32ms, batches of 2, max 4 fading at once; assistant message fades in 350ms after user message; user message pinned to top on send via spacer; no autoscroll while streaming, scroll-to-end button instead.
- Streamdown: per-word 150ms ease fade; blurIn for fast models; slideUp 4px; removed after stream; reduced motion → fade.
- Smashing (May 2026): rAF batching; "at bottom" if gap <60px; role="log" aria-live polite.
- Thinking: monochrome shimmer label ~2s sweep → collapses to "Thought for N s".
- ChatGPT Apps SDK rules for inline cards: ≤2 actions at bottom, no nested scroll, no tabs/drill-ins, system font/radii, no custom gradients/patterns, carousels 3–8 items.

## Dated vs fresh
Dated: avatars everywhere, SMS bubbles both sides, typewriter char-by-char + block cursor, bouncing dots/spinning logo, ✨ sparkles, indigo→purple gradients/blobs, cards in cards, uppercase mono eyebrows, emoji headings, permanently pulsing dots, pure #000 + pure white, autoscroll that fights the reader, raw model names as only labels, "new slop" oatmeal/serif/terracotta.
Fresh: word fade/blur-in decoupled from network; user message pinned on send; shimmer label → "Thought for 4s"; progressively assembling inline components with click-to-prompt; inline source chips; model on composer; morphing primary button; restraint.

## Top 10 rules for the Unfold chat UI
1 Prose column 720–768px; gen-UI may break out to ~880px; assistant no bubble/avatar; user bubble r20–22, max 75%, one surface step lighter; 32–40px between turns.
2 Composer: floating card r24–28, two rows, 36px morphing primary (send/stop) with scale .9→1 + opacity ~150ms; model pill on composer; sticky with mask-fade; focus = 1px ring brighten, no glow.
3 Streaming text: rAF buffer; per-word opacity 0→1, blur 4→0, y 4→0 over 200–300ms ease-out; ≤32ms between word starts; ≤4–6 animating; strip spans at end; reduced motion = opacity only.
4 Scroll: pin user message on send; no autoscroll if user scrolled >60px up; floating ↓ button; role="log" aria-live polite.
5 Thinking: one monochrome shimmer line describing the work (~1.8s sweep) → collapse to "Thought for 3s ›"; no dots/orbs/logos.
6 Signature: components build themselves — reserve final size from first token; frame → title/labels → axes/grid → data (path draw ~700ms) → KPI count-up (~1s, tabular) → sparklines; 40–60ms offsets; <1.5s total.
7 Component frame: r16, 1px border ~8% white, surface one step above bg, no drop shadow in dark; no nested scroll; ≤2 actions; click data point → sends a prompt.
8 Color: near-black tinted cool neutral (~oklch(0.17 0.005 260)), text ~L0.93; 3–4 elevation steps; ONE accent for data + primary action; no purple, no cream/terracotta; validate chart palette in both themes.
9 Type: deliberate grotesk (not Inter-default, not Claude serif); body 15–16px / 1.6–1.65; markdown headings ≤18–20px semibold; bold lead sentence; tabular-nums.
10 Restraint: ease-out cubic-bezier(0.23,1,0.32,1), UI <300ms, springs bounce ≤0.2, press scale .97; no animation on keyboard shortcuts; hover-only 32px actions; no emoji/sparkles/pulsing dots; dev hover tooltip with TTFT and tokens/sec.
