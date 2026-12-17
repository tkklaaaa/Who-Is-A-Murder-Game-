# Who is a Murder? — Project Context & Conventions

## Overview
- **Stack**: Next.js 15 (App Router) + TypeScript + Tailwind CSS v4 + Supabase + Gemini AI (`gemini-3.5-flash-lite`).
- **Live URL**: `https://who-is-a-murder-game.vercel.app`
- **GitHub**: `https://github.com/tkklaaaa/Who-Is-A-Murder-Game-.git`
- **Secrets**: Stored locally in `.env.local` (gitignored) and on Vercel Env Vars (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, `GEMINI_MODEL=gemini-3.5-flash-lite`). Never commit secrets.

## Architecture & Zero-Migration Supabase Pattern
The Supabase `rooms` table has a fixed schema (`supabase/schema.sql`) with `public_case jsonb` and `solution jsonb`. To avoid requiring manual SQL migrations on live Supabase:
- **Public room extensions** live in `rooms.public_case` (`jsonb`):
  - `public_profiles` (`player_name`, `public_personality`, `gender`)
  - `chat_messages` (public room chat)
  - `midgame_kill` (8–10 player sudden kill + 1-sentence `last_words`)
  - `voting_state` (2-round voting for 2-killer games + 3-minute tie-breaker runoff)
  - `killers_know_each_other` (Known vs Blind 2-killer mode)
  - `difficulty_override` (`"extreme"` stored here while `rooms.difficulty` column stays `"hard"` to satisfy the Postgres `CHECK (difficulty in ('easy', 'medium', 'hard'))` constraint)
- **Secret room extensions** live in `rooms.solution` (`jsonb`), stripped from `GET /api/rooms/[code]` until `REVEAL`:
  - `ground_truth`, `private_clues`, `player_dossiers` (5-layer Script Murder dossiers)
  - `direct_messages` (private 🔒 whisper DMs — stripped even on `REVEAL`, served per-player via `GET /api/rooms/[code]/me`)
  - `vote_result`

## Key Features Implemented
- **Custom Ruleset (3–10 players, 40-min default)**:
  - Max 10 players per room; `3–7` players = 1 killer, `8–10` players = 2 killers.
  - 2-killer mode toggle in Lobby: **Known Partners** (`ฆาตกรรู้กัน`) vs **Blind Killers** (`ฆาตกรไม่รู้กัน`).
  - **Mid-game Sudden Kill** (8–10 players): Triggers automatically at Min 20 (or manually by Host); victim can submit 1-sentence Last Words, then mic is force-muted in `VoiceChannel` and `FloatingChat` is locked until `REVEAL` (may still listen & vote).
  - **Auto-Phase Timer Progression**: Host runs an automatic timer scheduler (`autoPhase` toggleable in `HostPanel`) — Min 15 → `PRIVATE_CLUES`, Min 20 (8+p) → `midgame_kill`, Last 10 min → `FINAL_CLUE`, Last 5 min → `VOTING` (Host can still trigger any phase manually early).
  - **Voting**: 2-round voting for 2-killer games (must vote out BOTH killers to win); any tie automatically opens a 3-minute runoff vote among tied candidates.
- **AI Case Generator (`src/lib/ai-generator.ts`)**:
  - 4 difficulty tiers: `easy`, `medium`, `hard`, `extreme` (`ยากเหี้ยๆ (นรก)`).
  - Analyzes location first (`location_analysis`), enforces everyday logical deduction without academic/forensics jargon, bans lazy single-trait/item giveaways, and runs Pass 2 Rewriter on `hard`/`extreme` (syncing `late_testimony` back into `player_dossiers`).
  - Retries 3x on `429/500/502/503/504` with localized fallback cases (`fallback-clues.ts`, `fallback-i18n.ts`).
- **Multiplayer & Online Social Features**:
  - **Discord-style Voice Channel** (`src/components/room/VoiceChannel.tsx`): WebRTC P2P audio + Supabase Realtime Broadcast heartbeat (always shows live participants even before joining, green speaking ring, Mute/Deafen/Leave).
  - **Messenger-style Floating Chat** (`src/components/room/FloatingChat.tsx`): Public `# All` + Private `🔒` whispers + 1-click & auto-translate (`POST /api/translate`).
  - **UI/UX**: 3 languages (`th` / `en` / `zh` in `src/lib/i18n.tsx`), Light/Dark mode (`src/lib/theme.tsx` + `src/app/globals.css`), `HowToPlayModal.tsx` (custom 8-step rulebook + 4-card testimony guide), leave-room confirmation modal in `Navbar.tsx`.

## Important Gotchas (Do Not Break)
1. **Fonts**: Do NOT use `next/font/google` (crashed Vercel builds). Fonts (`Noto Sans Thai`, `Playfair Display`) are loaded via `<link>` in `src/app/layout.tsx`.
2. **Template Literals in `ai-generator.ts`**: Never put unescaped backticks inside JS template strings (caused Vercel compile errors).
3. **Light Mode (`html.light`)**: Any new dark modal/card classes must have matching `html.light` overrides in `src/app/globals.css`.
4. **Always run `npx tsc --noEmit`** before committing/pushing to Vercel.


## Agent skills

### Issue tracker

Issues and specs are tracked as local markdown files under `.scratch/`. See `docs/agents/issue-tracker.md`.

### Triage labels

Uses the default five canonical triage labels (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`). See `docs/agents/triage-labels.md`.

### Domain docs

Uses a single-context layout (`GLOSSARY.md` + `docs/adr/` at the repo root). See `docs/agents/domain.md`.
