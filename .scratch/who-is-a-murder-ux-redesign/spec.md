Status: ready-for-agent

# Who Is a Murder — Mobile-First UX/UI Redesign

## Problem Statement

Players and Hosts in `who-is-a-murder` face a dense, vertically stacked interface that is hard to scan and navigate, especially on mobile phones. In a single room view, the navigation bar, room header, always-visible voice channel bar, full host settings panel with QR code, mid-game banners, stacked gameplay cards, voting/reveal sections, and floating chat all compete for screen space simultaneously. Key controls and timers are duplicated across sections, the interactive location map hijacks vertical scrolling inside the timeline tab, and routine phase popups interrupt players while reading or taking notes.

## Solution

Redesign `HomePage` and `RoomPage` with a mobile-first, progressive-disclosure architecture that surfaces only what is needed for the current `Room Status` or `Phase`, while expanding cleanly into a two-column workspace on desktop and tablet screens:

- **Streamlined Entry (`HomePage`)**: Replace the long vertical stack with a segmented `Join Room` / `Create Room` tab switcher and collapsible how-to-play guide so players can enter a room within one mobile viewport.
- **Sticky Game Bar**: Consolidate the room header, countdown timer, and a compact `VoiceChannel` status pill (tap-to-expand peer list and audio controls) into a single sticky top bar, removing duplicate timers elsewhere.
- **Context-Aware Host Controls**: In `LOBBY`, move room settings and the QR invite into dedicated sheets/modals so the player roster and primary `Start Game` action sit front and center. During active `Phase`s, collapse host controls into a single-line Host Bar (`Next Phase` + `⋯` overflow menu).
- **4-Tab Gameplay Navigation**: Split gameplay into four focused tabs—`Case` (`Case Victim` summary, timeline, global clues), `Map` (dedicated full-width interactive blueprint), `Secret` (master privacy toggle + collapsible dossier accordion + suspect roster), and `Notes`—using a thumb-friendly Bottom Tab Bar on mobile and Top Tabs on desktop.
- **Desktop Two-Column Layout**: On large screens (`>= lg`), pin `Notes` and `Chat` in a persistent right-hand column alongside the active left-hand view.
- **Phase-Focused View & Smart Interruptions**: Switch the primary stage directly to `VotingSection` or `RevealSection` during `VOTING` and `REVEAL` (with a quick shortcut back to `Case`/`Map`/`Secret`/`Notes`), use non-blocking toasts for routine `Phase` transitions, and reserve modals for major events (`PRIVATE_CLUES`, `Silenced Player` / mid-game kill, `VOTING`, `REVEAL`).

## User Stories

1. As a mobile player on the home screen, I want a segmented toggle between `Join Room` and `Create Room`, so that I can join or create a game without scrolling past a long guide and stacked forms.
2. As a new player on the home screen, I want the how-to-play guide collapsed or accessible via a modal trigger, so that the primary actions stay above the fold.
3. As a player in a room on mobile, I want a single Sticky Game Bar at the top showing the current `Phase`, countdown timer, and compact voice status, so that header chrome does not consume half my screen.
4. As a player in a voice channel, I want to tap the compact voice pill in the Sticky Game Bar to expand the peer list and mute/deafen/leave controls, so that I can see who is speaking without keeping a permanent Discord-style bar open.
5. As a player in `VOTING`, I want only one countdown timer in the Sticky Game Bar, so that I am not distracted by duplicate timers inside the voting section.
6. As a Host in `LOBBY`, I want the player roster and `Start Game` button immediately visible at the top, so that I can track who has joined without scrolling past 20 configuration buttons.
7. As a Host in `LOBBY`, I want room settings (location, difficulty, tone, murderer count, killer knowledge mode, duration) inside a Settings Sheet/Drawer, so that configuration feels organized and non-intrusive.
8. As a Host or player in `LOBBY`, I want to copy the room code/link from a compact Invite bar and open the QR code in a modal when needed, so that sharing the room does not permanently occupy screen space.
9. As a Host during active `Phase`s, I want my controls collapsed into a single-line Host Bar with `Next Phase` and a `⋯` menu (for Auto-phase, Midgame Kill, Kick, and Reset Scores), so that host tools never crowd the gameplay area.
10. As a mobile player during investigation `Phase`s, I want a fixed Bottom Tab Bar with `Case`, `Map`, `Secret`, and `Notes`, so that I can switch views comfortably with one thumb.
11. As a player on `Case`, I want to see the `Case Victim` summary, `Timeline` (with TTS controls), and `Global Clues` cleanly organized without the interactive map blocking my scroll, so that reading the case feels effortless.
12. As a player on `Map`, I want a dedicated full-width view for the multi-floor `LocationMap` and pin placement, so that panning or tapping rooms does not conflict with page scrolling.
13. As a player on `Secret` in a shared physical room or screen-share, I want a single Master Privacy Toggle (hidden by default) at the top of the tab, so that I can reveal or hide my secret role and dossier in one tap.
14. As a player on `Secret`, I want my `CharacterDossier` sections (`secret_personality`, `initial_testimony`, `late_testimony`, `optional_secret`) arranged as a collapsible accordion, so that I only expand the testimony relevant to the current `Phase`.
15. As a desktop or tablet player (`>= lg`), I want a two-column layout where the left column shows the active tab/`VotingSection`/`RevealSection` and the right column pins `Notes` and `Chat`, so that I can take notes and message suspects without switching tabs.
16. As a mobile player, I want `FloatingChat` positioned cleanly above the Bottom Tab Bar with an unread badge, so that it never covers tab navigation.
17. As a player entering `VOTING` or `REVEAL`, I want the main view to switch automatically to the voting or reveal interface while keeping a quick shortcut to review `Case`, `Map`, `Secret`, and `Notes`, so that I never have to scroll to find the ballot or solution.
18. As a player reading clues or typing notes, I want routine `Phase` transitions (`BRIEFING`, `INVESTIGATION_1`, `INVESTIGATION_2`, `FINAL_CLUE`) to appear as non-blocking auto-dismissing toasts, so that my workflow is not interrupted.
19. As a player experiencing major game events (`PRIVATE_CLUES`, `Silenced Player` mid-game kill, `VOTING`, `REVEAL`), I want a clear modal announcement, so that critical turning points are never missed.
20. As a `Silenced Player` killed mid-game, I want a clear top banner explaining that my voice and chat are muted along with a focused `Last Words` input and read-only access to `Case` and `Map`, so that I understand my state and can still follow the mystery.
21. As an active player, I want a `Silenced` badge shown on any `Silenced Player` in the suspect roster and voting list, so that I know who can no longer speak or vote.
22. As a player in Thailand, English-speaking, or Chinese-speaking groups, I want all new UI labels, tabs, toasts, and privacy controls localized in `th`, `en`, and `zh` and styled for both Dark Noir and Light mode, so that existing theme and language support remains intact.

## Implementation Decisions

- **Preserve Existing Stack & Theme**: Build with Next.js App Router, React, TypeScript, Tailwind CSS v4, and `lucide-react` using the existing Dark Noir and Light mode (`html.light`) CSS variables and `th`/`en`/`zh` i18n dictionary.
- **Home Entry Refactor**: Refactor `HomePage` to use a segmented `Join Room` / `Create Room` tab control above the fold and collapse the 3-step guide behind a compact toggle or modal.
- **Sticky Game Bar & Voice Consolidation**: Merge the room header, single `TimerDisplay`, room info/invite trigger, and compact `VoiceChannel` pill into one sticky bar at the top of `RoomPage`. Keep WebRTC P2P + Supabase Realtime heartbeat logic intact, rendering the peer list and Mute/Deafen/Leave controls inside an expandable popover/drawer triggered from the voice pill. Remove the duplicate `TimerDisplay` from `VotingSection`.
- **Host Panel Split**: Refactor `HostPanel` into two distinct modes driven by `Room Status`:
  - `LOBBY` mode: compact invite/code bar + QR modal trigger + Settings Drawer/Sheet trigger + primary `Start Game` CTA.
  - Active `Phase` mode: single-line Host Bar with `Next Phase` button and a `⋯` overflow menu for Auto-phase, Midgame Kill, Kick, and Reset Scores.
- **4-Tab Gameplay Architecture**: Refactor `GameTabsView` from 3 tabs (`timeline`, `secret`, `notes`) into 4 tabs (`case`, `map`, `secret`, `notes`). Render a fixed Bottom Tab Bar on mobile (`< lg`) and Top Tabs on desktop (`>= lg`).
- **Desktop Two-Column Workspace**: On `>= lg` viewports, render a two-column grid in `RoomPage` where the primary column hosts the active tab or `VotingSection`/`RevealSection`, and the secondary column pins `Notes` and `Chat` (`ChatBox`) inline, hiding the mobile `FloatingChat` FAB on desktop.
- **Secret Privacy Controls**: Add a Master Privacy Toggle (defaulting to hidden) at the top of the `secret` tab that masks both the secret role card and the `CharacterDossier` accordion until tapped.
- **Phase-Focused View & Notification Split**: When `Phase` is `VOTING` or `REVEAL`, render `VotingSection` or `RevealSection` as the primary view with a non-intrusive bar/drawer shortcut to inspect `Case`, `Map`, `Secret`, and `Notes`. Replace blocking `phasePopup` modals on `BRIEFING`, `INVESTIGATION_1`, `INVESTIGATION_2`, and `FINAL_CLUE` with non-blocking auto-dismissing toasts; keep modal overlays for `PRIVATE_CLUES`, `Silenced Player` mid-game kill, `VOTING`, and `REVEAL`.
- **Silenced Player State**: When `midgame_kill` targets the current player, lock voice/chat inputs, display a dedicated status banner + focused `Last Words` form, and keep `Case`/`Map` accessible in read-only mode.

## Testing Decisions

- **No Prior Art**: The `who-is-a-murder` project currently has no automated test suite (only `tsc --noEmit`, `next lint`, and `next build`).
- **Primary Test Seam (Browser E2E)**: Test external user-facing behavior at the highest seam—rendered `HomePage` and `RoomPage` in Playwright across mobile (`390x844`) and desktop (`1280x800`) viewports, intercepting/mocking room and player API responses rather than testing internal component state or CSS classes.
- **Key Behaviors to Verify**:
  - `HomePage` segmented `Join Room` / `Create Room` switching on mobile.
  - `RoomPage` Sticky Game Bar rendering a single timer and expandable `VoiceChannel` pill.
  - `LOBBY` Host Settings Sheet / QR Modal and In-Game 1-line Host Bar overflow menu.
  - 4-tab mobile Bottom Tab Bar (`Case`, `Map`, `Secret`, `Notes`) vs desktop 2-column pinned `Notes` + `Chat`.
  - Master Privacy Toggle masking/revealing secret role and dossier accordion.
  - Phase-focused switching to `VOTING` and `REVEAL` with clue-review shortcut, non-blocking toast vs modal behavior, and `Silenced Player` `Last Words` flow.
- **Static Verification**: Continue running `npx tsc --noEmit` and `npm run build` to ensure zero TypeScript or build regressions.

## Out of Scope

- Backend API contract changes, Supabase schema changes, or AI prompt/generation changes.
- Rewriting WebRTC P2P voice signaling or Supabase Realtime transport.
- Creating a new visual design system or removing Dark Noir / Light mode or `th`/`en`/`zh` support.

## Further Notes

- Domain terminology in this spec aligns with `GLOSSARY.md` (`Room Status`, `Phase`, `Case Victim`, `Silenced Player`).
- Implementation should verify all `html.light` overrides remain legible across the new Bottom Tab Bar, Sticky Game Bar, Settings Sheet, and Toast components.
