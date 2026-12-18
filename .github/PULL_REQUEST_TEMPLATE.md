## What and why

<!-- One or two sentences. Link the issue if there is one. -->

## Checklist

- [ ] `pnpm typecheck` and `pnpm test` pass
- [ ] Added a changeset (`pnpm changeset`) if `@unfold-ui/core` or `@unfold-ui/react` changed
- [ ] UI changes follow [docs/DESIGN.md](../docs/DESIGN.md): tokens only, no new colors, fonts or glows
- [ ] Checked in dark and light themes, and at 390px wide
- [ ] Checked with reduced motion on (System Settings → Accessibility → Reduce motion)
- [ ] Streaming is correct: no provisional numbers on screen, geometry reserved early (watch it with "Replay in slow motion")
- [ ] For UI changes: attached a short GIF or clip (`pnpm record <clip>` can make one)
