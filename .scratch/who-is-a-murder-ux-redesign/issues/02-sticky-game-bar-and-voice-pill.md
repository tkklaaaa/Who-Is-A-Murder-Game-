# 02: Sticky Game Bar and expandable VoiceChannel pill

**What to build:** Consolidate the `RoomPage` header, single `TimerDisplay`, room info/invite trigger, and a compact `VoiceChannel` status pill into one Sticky Game Bar at the top of the room, and remove the duplicate `TimerDisplay` from `VotingSection`.

**Blocked by:** 01: Playwright E2E harness and HomePage segmented entry

**Status:** ready-for-agent

- [ ] `RoomPage` renders a single Sticky Game Bar displaying current `Room Status` or `Phase`, one `TimerDisplay`, and the compact `VoiceChannel` status pill
- [ ] Tapping the `VoiceChannel` pill expands a popover/drawer showing online peers, speaking indicators, and Mute/Deafen/Leave controls without breaking WebRTC P2P or Supabase Realtime heartbeat
- [ ] `VotingSection` no longer renders a duplicate `TimerDisplay` during `VOTING` or tiebreakers
- [ ] Playwright E2E verifies Sticky Game Bar and voice popover behavior on mobile (`390x844`) and desktop (`1280x800`), plus Dark/Light mode and `th`/`en`/`zh` labels
- [ ] `npx tsc --noEmit` and `npm run build` pass without errors
