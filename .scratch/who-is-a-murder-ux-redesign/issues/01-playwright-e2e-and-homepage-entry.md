# 01: Playwright E2E harness and HomePage segmented entry

**What to build:** Set up the browser E2E testing harness (Playwright across mobile `390x844` and desktop `1280x800` viewports with API route mocking) and refactor `HomePage` so players can switch between `Join Room` and `Create Room` tabs above the fold with a collapsed how-to-play guide.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Playwright E2E runner is configured and passes a smoke test against mocked room APIs on mobile and desktop viewports
- [ ] `HomePage` renders a segmented `Join Room` / `Create Room` switcher above the fold on mobile (`390x844`)
- [ ] The 3-step how-to-play guide is collapsed or behind a modal trigger so primary entry forms fit without excessive scrolling
- [ ] All labels work in `th`, `en`, and `zh` and remain legible in both Dark Noir and Light mode
- [ ] `npx tsc --noEmit` and `npm run build` pass without errors
