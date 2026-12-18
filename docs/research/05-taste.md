# Research: taste / anti-AI-slop brief (agent report, 2026-12-18)

Main finding: "AI slop" has two layers. 1st order: purple/indigo gradients, Inter + unmodified shadcn, glass, centered hero + pill badge, colored left/top card borders, emoji icons, all-caps labels, italic serif accent word. 2nd order ("anti-slop slop", listed in Anthropic's frontend-design SKILL.md): cream #F4F1EA + serif + terracotta; near-black + single acid-green/vermilion accent; broadsheet hairlines with zero radius; tracked ALL-CAPS eyebrows; monospace for small data labels; "A · B · C" meta strings; "→" on links; fade-slide-up on every section; trend fonts Space Grotesk, Instrument Serif, Geist (Geist is the create-next-app default).
Chat/data tells: ✨ sparkles for AI (NN/g: ambiguous), rainbow borders/glow rings, default chart colors, donut on a card grid, centered "How can I help you today?" + 4 emoji chips, only the happy path designed.
Copy tells: Empower/Unlock/Transform/Seamless, "10,000+", "Welcome to…".

Sources: adriankrebs.ch/blog/design-slop (Apr 2026, ~1,590 Show HN sites), Anthropic skills frontend-design SKILL.md, Vercel Web Interface Guidelines, Linear 2026 refresh, Emil Kowalski, Smashing May 2026 (stable streaming interfaces), NN/g sparkles article.

## Craft signals
- tabular-nums for every KPI/axis/table; curly quotes, real ellipsis, non-breaking spaces in "10 MB"; text-wrap: balance on headings; tight negative tracking on display; no tracked-out labels.
- Name the palette (4–6 hex) before coding; tint borders/shadows toward background hue; hover/focus more contrast than rest; colorblind-safe data palette; never status by color alone. Linear 2026: less saturated, slightly warmer greys; fewer icons; softer dividers.
- Two-layer shadows (ambient + direct) + semi-transparent border; concentric radii; radius varies by hierarchy; ~1px optical nudges; static grain 2–4% (SVG noise).
- Motion: custom ease-out, <300ms, interruptible, transform/opacity only, reduced motion; one orchestrated moment beats scattered effects.
- Streaming: rAF-batched flush, pause auto-scroll >60px from bottom, role="log" aria-live polite, stopped → mark incomplete + retry, smoothStream pacing, skeletons match final size, loader delay 150–300ms min 300–500ms.
- Icons: commit to Lucide with fixed stroke/size, or Phosphor (MIT, 6 weights). No emoji, no sparkles.

## Fonts
- Recommended: Mona Sans (OFL-1.1, variable weight + width 75–125 + slant + optical size) + Martian Mono (OFL-1.1, weight + width) only for real machine output (tool calls/JSON/code). Shared width axis = the "unfold" motif. Caveat: Mona Sans is GitHub's brand face. Alternative: Archivo (OFL, width 62–125).
- Alt editorial: Schibsted Grotesk + Literata/Source Serif 4 for assistant prose only (not on cream).
- Avoid: Inter-only, Geist, Space Grotesk, Instrument Serif/Sans, Poppins, Newsreader, Bricolage Grotesque; Fontshare fonts (Satoshi, General Sans, Switzer) are not OSS-redistributable.

## Showcase
README: theme-aware <picture> hero, inline MP4/WebM, GIF fallback 5–15s ~720px <3MB, one sentence then quickstart. Demo: product is the hero; first 3 seconds already in motion (chart mid-unfold); LinkedIn 1:1 or 4:5, burned-in captions, <90s; record 2× DPR, crop ~1.3×, smooth cursor, seamless loop.

## Creative direction: "The answer arrives folded"
Generated UI doesn't fade in — it unfolds. Each component arrives as a hairline crease and opens on a hinge from its top edge (short scaleY/rotateX + crease shadow that dissolves), then contents resolve. Numerals settle from condensed to normal width on the variable width axis as values stream. Chrome achromatic: paper-white light hero theme (not cream), neutral graphite dark with high-contrast text. Color = meaning: validated categorical palette inside data; exactly one "live" hue (warm amber, like a camera tally light) marks what is streaming and drains when settled. No gradients/glass/glow; depth from two-layer shadows, hairlines, faint static grain. One variable grotesk; mono only where the machine speaks. One curve family, one spring; ≤300ms per element; children stagger 30–50ms; build follows the stream.

## Top 10 taste rules
1 One bold idea (the unfold), everything else quiet. 2 Color = meaning; no decorative gradients. 3 Ban defaults in code (Geist, Inter-only, indigo/violet/purple, rounded-2xl shadow-lg, transition-all, gradient text). 4 Every number tabular, typeset, real. 5 Hierarchy via contrast, not containers; concentric radii. 6 Motion explains cause/effect. 7 Streaming must be stable (designed waiting/streaming/stopped/failed states). 8 No AI iconography. 9 Write like a person. 10 Judgment pass: "Could a stranger tell which product this is?"
