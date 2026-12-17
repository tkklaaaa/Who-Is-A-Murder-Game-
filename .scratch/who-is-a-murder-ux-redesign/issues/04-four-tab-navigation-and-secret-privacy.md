# 04: 4-tab mobile Bottom Tab Bar and Secret privacy controls

**What to build:** Refactor `GameTabsView` from 3 tabs into 4 focused tabs (`Case`, `Map`, `Secret`, `Notes`) using a thumb-friendly Bottom Tab Bar on mobile and Top Tabs on desktop, give `LocationMap` its own dedicated `Map` tab, and add a Master Privacy Toggle plus collapsible `CharacterDossier` accordion on `Secret`.

**Blocked by:** 02: Sticky Game Bar and expandable VoiceChannel pill

**Status:** ready-for-agent

- [ ] Gameplay navigation renders 4 tabs (`Case`, `Map`, `Secret`, `Notes`) as a fixed Bottom Tab Bar on mobile (`< lg`) and Top Tabs on desktop (`>= lg`)
- [ ] `Case` displays `Case Victim` summary, `Timeline` (with TTS controls), and `Global Clues`; `Map` renders the full-width `LocationMap` without scroll hijacking
- [ ] `Secret` defaults to masked secret role and `CharacterDossier` behind a single Master Privacy Toggle, with dossier sections arranged as an accordion
- [ ] Playwright E2E verifies tab switching, `Map` isolation, and `Secret` privacy masking/unmasking on mobile and desktop viewports
- [ ] `npx tsc --noEmit` and `npm run build` pass without errors
