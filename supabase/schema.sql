-- Who is a Murder? - Supabase PostgreSQL Schema

create table if not exists public.rooms (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  host_token text not null,
  location text not null,
  tone text not null check (tone in ('serious', 'chaotic_funny', 'horror')),
  difficulty text not null default 'medium' check (difficulty in ('easy', 'medium', 'hard')),
  duration_minutes integer not null default 40,
  status text not null default 'LOBBY' check (
    status in (
      'LOBBY',
      'GENERATING',
      'BRIEFING',
      'INVESTIGATION_1',
      'PRIVATE_CLUES',
      'INVESTIGATION_2',
      'FINAL_CLUE',
      'VOTING',
      'REVEAL'
    )
  ),
  phase_started_at timestamptz,
  phase_ends_at timestamptz,
  game_ends_at timestamptz,
  public_case jsonb,
  solution jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.players (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  player_token text not null,
  name text not null,
  role text not null,
  item text not null,
  is_murderer boolean not null default false,
  private_clue text,
  murderer_alibi text,
  notes text not null default '',
  voted_for_id uuid references public.players(id) on delete set null,
  score integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_rooms_code on public.rooms(code);
create index if not exists idx_players_room_id on public.players(room_id);

-- Security: Disable direct anon read/write so secret columns (is_murderer, private_clue, solution)
-- are never leaked. All client reads/writes go through Next.js API routes using SERVICE_ROLE_KEY.
alter table public.rooms enable row level security;
alter table public.players enable row level security;
