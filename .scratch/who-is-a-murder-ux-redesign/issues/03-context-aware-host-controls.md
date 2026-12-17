# 03: Context-aware Host controls (Lobby Settings Sheet and In-Game Host Bar)

**What to build:** Split `HostPanel` by `Room Status` and `Phase`: in `LOBBY`, present a compact Invite bar with QR modal trigger, a Settings Sheet/Drawer for all game options, and a prominent `Start Game` CTA above the player roster; during active `Phase`s, collapse controls into a single-line Host Bar with `Next Phase` and a `⋯` overflow menu.

**Blocked by:** 02: Sticky Game Bar and expandable VoiceChannel pill

**Status:** ready-for-agent

- [ ] In `LOBBY`, Host sees the player roster immediately without scrolling past configuration buttons
- [ ] In `LOBBY`, room settings (location, difficulty, tone, murderer count, killer knowledge mode, duration) open in a Settings Sheet/Drawer, and the QR code opens in a modal
- [ ] During active `Phase`s, Host sees a single-line Host Bar with `Next Phase` and a `⋯` menu containing Auto-phase, Midgame Kill, Kick, and Reset Scores
- [ ] Playwright E2E verifies Host `LOBBY` and in-game Host Bar flows on mobile and desktop viewports
- [ ] `npx tsc --noEmit` and `npm run build` pass without errors
