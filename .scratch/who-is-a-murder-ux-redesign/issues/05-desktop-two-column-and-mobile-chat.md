# 05: Desktop two-column workspace and mobile FloatingChat placement

**What to build:** Render a two-column workspace on desktop and tablet (`>= lg`) with the primary active view on the left and pinned `Notes` + `Chat` on the right (hiding the floating chat button), while positioning `FloatingChat` cleanly above the Bottom Tab Bar on mobile (`< lg`).

**Blocked by:** 04: 4-tab mobile Bottom Tab Bar and Secret privacy controls

**Status:** ready-for-agent

- [ ] On `>= lg` viewports, `RoomPage` displays a two-column layout with the active view on the left and pinned `Notes` + `Chat` on the right, hiding `FloatingChat` FAB
- [ ] On `< lg` viewports, `FloatingChat` FAB with unread badge sits above the Bottom Tab Bar without overlapping tab buttons
- [ ] Playwright E2E verifies desktop two-column pinning and mobile `FloatingChat` placement without overlap
- [ ] `npx tsc --noEmit` and `npm run build` pass without errors
