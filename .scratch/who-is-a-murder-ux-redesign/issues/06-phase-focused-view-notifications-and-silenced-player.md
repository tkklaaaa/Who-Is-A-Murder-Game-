# 06: Phase-focused view, Toast vs Modal notifications, and Silenced Player UX

**What to build:** Switch the primary stage directly to `VotingSection` or `RevealSection` during `VOTING` and `REVEAL` (with a quick shortcut to review `Case`/`Map`/`Secret`/`Notes`), replace routine `Phase` popups with non-blocking toasts while keeping modals for major events, and give a `Silenced Player` a focused `Last Words` banner with read-only `Case`/`Map` access and a `Silenced` roster badge.

**Blocked by:** 04: 4-tab mobile Bottom Tab Bar and Secret privacy controls, 05: Desktop two-column workspace and mobile FloatingChat placement

**Status:** ready-for-agent

- [ ] Entering `VOTING` or `REVEAL` switches the primary view immediately to voting or reveal while offering a non-intrusive shortcut to review `Case`, `Map`, `Secret`, and `Notes`
- [ ] Routine `Phase` changes (`BRIEFING`, `INVESTIGATION_1`, `INVESTIGATION_2`, `FINAL_CLUE`) show non-blocking auto-dismissing toasts; major events (`PRIVATE_CLUES`, `Silenced Player` kill, `VOTING`, `REVEAL`) show modals
- [ ] A `Silenced Player` sees a clear muted-status banner with a focused `Last Words` input and read-only `Case`/`Map` access, while other players see a `Silenced` badge in the suspect roster and voting list
- [ ] Playwright E2E verifies `VOTING`/`REVEAL` stage switching, toast vs modal behavior, and `Silenced Player` flow on mobile and desktop
- [ ] `npx tsc --noEmit` and `npm run build` pass without errors
