# Research: premium design-system language (agent report, 2026-12-18)

Values pulled from live production CSS of vercel.com, linear.app, raycast.com, resend.com, framer.com (Dec 2026) and official docs.

- Vercel Geist: gray roles (100–300 backgrounds, 400–600 borders, 900–1000 text). Dark: bg #0a0a0a, hairline #2E2E2E, text #A1A1A1 / #EDEDED. Borders as box-shadow rings (`0 0 0 1px`), no layout shift. Menu shadow `0 0 0 1px #00000014, 0 1px 1px #00000005, 0 4px 8px -4px #0000000a, 0 16px 24px -8px #0000000f`. Focus ring `0 0 0 2px var(--bg), 0 0 0 4px var(--focus)`. Radii 6 controls / 12 menus / 16 fullscreen. Spacing 4px base. Heading tracking: −0.06em ≥40px, −0.04em 24–32px, −0.02em below. Rules: ≥2-layer shadows + semi-transparent borders, concentric radii, tabular-nums, color-scheme + theme-color meta, never transition: all, APCA.
- Linear: dark ladder #08090a → #0f1011 → #141516 → #191a1b (~+0.02–0.03 L, chroma ~0.003 cool). Text #f7f8f8 / #d0d6e0 / #8a8f98 / #62666d. Borders #ffffff0d / #ffffff14. Inter Variable cv01 ss03, weights 400/510/590/680. Body 15px/1.6 −0.011em; small 14px; mini 13px; titles −0.022em lh 1.0–1.1. Corner glow 3% white max. Gradient border via mask-composite. Scrollbar thumb #ffffff1a → #fff3 → #fff6. 2026 refresh: warmer/less saturated neutrals, dimmer sidebar, fewer dividers/icons.
- Raycast: signature `inset 0 1px #ffffff1a` top highlight; glass `blur(24px) saturate(1.5)`; chat list edge-fade `mask-image: linear-gradient(to bottom, transparent 0, #000 32px, #000 calc(100% - 28px), transparent)`; icons 16px stroke 1.5.
- Apple Liquid Glass HIG: "Don't use Liquid Glass in the content layer." Glass only for floating controls/navigation, never stacked; honor reduce-transparency/increase-contrast.
- Stripe: perceptual color space ramps. Josh Comeau: tint shadows toward surface hue; frosted glass recipe.
- Pattern: Linear/Raycast/Resend pair the sans with one editorial serif for hero moments.

Recipes: card = ring border via box-shadow + inset top highlight + near-invisible lift; glass only for composer dock/top bar/popovers with reduced-transparency fallback; animated gradient border only on the component currently streaming; edge-fade mask on thread; focus-visible 2px ring with 2px offset; brand-tinted ::selection; thin scrollbars + scrollbar-gutter stable; text-wrap balance/pretty; grain 2–3% only on hero gradient fields, never behind text.

Avoid: indigo/purple gradients; stock shadcn neutral theme (bg .145 → card .205 zero chroma); Lucide at default 2px stroke; glass on content; glow >8% alpha; dividers between every row; transition: all; pure #000.

Top 10: neutral does layout, color is information; dark elevation = lighter surface (+0.025 L) + 8% hairline + top inset highlight; borders as alpha rings; glass only for floating control layer; one sans 15/24 for chat, 13px labels, tracked headings, tabular-nums; radii 6/8/12/16/20 concentric; icons 16px stroke 1.5; states stronger than rest; glow budget 3–8%; ship invisible details.

Proposed tokens (OKLCH, shadcn-compatible; chart palette validated both modes on adjacent pairs):
- Dark: background oklch(0.145 0.004 265), card 0.18, surface-2 0.205, popover 0.23; fg 0.97; muted-fg 0.74; fg-subtle 0.62; fg-faint 0.45; border white/8%, border-strong 14%; brand oklch(0.68 0.17 252); chart-1..6 oklch(0.66 0.16 250) (0.68 0.12 182) (0.69 0.14 70) (0.64 0.19 8) (0.62 0.18 295) (0.67 0.16 150) = #3496ef #0eb09e #d28a21 #e64d76 #906ae5 #37b05d.
- Light: background white, fg oklch(0.21 0.006 265), muted-fg 0.44, fg-subtle 0.56; border black/8%; brand oklch(0.55 0.18 255); chart-1..6 = #026fd7 #008f7f #ce7600 #d03765 #7544cd #269143.
