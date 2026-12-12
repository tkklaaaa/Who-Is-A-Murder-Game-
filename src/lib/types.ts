import { z } from "zod";

export const GAME_STATUSES = [
  "LOBBY",
  "GENERATING",
  "BRIEFING",
  "INVESTIGATION_1",
  "PRIVATE_CLUES",
  "INVESTIGATION_2",
  "FINAL_CLUE",
  "VOTING",
  "REVEAL",
] as const;

export type GameStatus = (typeof GAME_STATUSES)[number];

export const GAME_TONES = ["serious", "chaotic_funny", "horror"] as const;
export type GameTone = (typeof GAME_TONES)[number];

export const GAME_DIFFICULTIES = ["easy", "medium", "hard", "extreme"] as const;
export type GameDifficulty = (typeof GAME_DIFFICULTIES)[number];

export const GAME_LANGUAGES = ["th", "en", "zh"] as const;
export type GameLanguage = (typeof GAME_LANGUAGES)[number];

export const PLAYER_GENDERS = ["male", "female", "other"] as const;
export type PlayerGender = (typeof PLAYER_GENDERS)[number];

export const CharacterDossierSchema = z.object({
  player_name: z.string(),
  public_personality: z.string(),
  secret_personality: z.string(),
  initial_testimony: z.string(),
  late_testimony: z.string(),
  optional_secret: z.string(),
});

export type CharacterDossier = z.infer<typeof CharacterDossierSchema>;

export const LocationMapRoomSchema = z.object({
  id: z.string(),
  name: z.string(),
  is_crime_scene: z.boolean(),
  note: z.string().optional().default(""),
  floor: z.number().int().min(1).max(5).optional(),
  floor_label: z.string().optional(),
});

export const LocationMapConnectionSchema = z.object({
  from: z.string(),
  to: z.string(),
  label: z.string().optional().default(""),
});

export const LocationMapSchema = z.object({
  rooms: z.array(LocationMapRoomSchema),
  connections: z.array(LocationMapConnectionSchema),
});

export type LocationMap = z.infer<typeof LocationMapSchema>;

export const GeneratedCaseSchema = z.object({
  location_analysis: z
    .object({
      setting_type: z.string(),
      sub_areas: z.array(z.string()),
      realistic_time_range: z.string(),
      possible_incidents: z.string(),
    })
    .optional(),
  location_map: LocationMapSchema.optional(),
  ground_truth: z.object({
    murderer_name: z.string(),
    motive_or_accident: z.string(),
    how_it_happened: z.string(),
    murderer_suggested_alibi: z.string(),
    how_clues_connect: z.string(),
  }),
  victim: z.object({
    name: z.string(),
    description: z.string(),
    time_of_death: z.string(),
    discovery_time: z.string(),
    body_condition: z.string(),
  }),
  timeline: z.array(
    z.object({
      day_label: z.string(),
      time: z.string(),
      event: z.string(),
    })
  ),
  player_dossiers: z.array(CharacterDossierSchema).optional(),
  private_clues: z.array(
    z.object({
      player_name: z.string(),
      clue: z.string(),
      is_misleading: z.boolean(),
    })
  ),
  global_clues: z.array(
    z.object({
      title: z.string(),
      detail: z.string(),
    })
  ),
});

export type GeneratedCase = z.infer<typeof GeneratedCaseSchema>;

export interface PublicProfile {
  player_name: string;
  public_personality: string;
  gender?: PlayerGender;
}

export interface ChatMessage {
  id: string;
  sender_name: string;
  recipient_name?: string | null;
  text: string;
  created_at: string;
}

export interface MidgameKill {
  player_id: string;
  player_name: string;
  incident_text: string;
  last_words?: string | null;
  killed_at: string;
}

export interface VotingState {
  round: 1 | 2;
  total_rounds: 1 | 2;
  is_tiebreaker: boolean;
  tiebreaker_ends_at?: string | null;
  candidates?: string[];
  eliminated_ids: string[];
  eliminated_names: string[];
  last_round_message?: string;
}

export interface PublicCaseData {
  victim?: GeneratedCase["victim"] | null;
  location_map?: LocationMap | null;
  map_image_url?: string | null;
  timeline?: GeneratedCase["timeline"];
  global_clues?: GeneratedCase["global_clues"];
  public_profiles?: PublicProfile[];
  chat_messages?: ChatMessage[];
  midgame_kill?: MidgameKill | null;
  voting_state?: VotingState | null;
  killers_know_each_other?: boolean;
  difficulty_override?: GameDifficulty;
}

export interface VoteResultSummary {
  murderer_caught: boolean;
  max_votes: number;
  top_voted_names: string[];
  vote_counts: Record<string, number>;
}

export interface SolutionData {
  ground_truth?: GeneratedCase["ground_truth"];
  private_clues?: GeneratedCase["private_clues"];
  player_dossiers?: CharacterDossier[];
  direct_messages?: ChatMessage[];
  vote_result?: VoteResultSummary;
}

export interface RoomRecord {
  id: string;
  code: string;
  host_token: string;
  location: string;
  tone: GameTone;
  difficulty: GameDifficulty;
  duration_minutes: number;
  status: GameStatus;
  phase_started_at: string | null;
  phase_ends_at: string | null;
  game_ends_at: string | null;
  public_case: PublicCaseData | null;
  solution: SolutionData | null;
  created_at: string;
}

export interface PlayerRecord {
  id: string;
  room_id: string;
  player_token: string;
  name: string;
  role: string;
  item: string;
  is_murderer: boolean;
  private_clue: string | null;
  murderer_alibi: string | null;
  notes: string;
  voted_for_id: string | null;
  score: number;
  created_at: string;
}

export interface PublicPlayerView {
  id: string;
  name: string;
  role: string;
  item: string;
  gender?: PlayerGender;
  public_personality?: string;
  has_voted: boolean;
  score: number;
  is_murderer?: boolean;
  voted_for_id?: string | null;
  private_clue?: string | null;
}

export interface PublicRoomView {
  code: string;
  location: string;
  tone: GameTone;
  difficulty: GameDifficulty;
  duration_minutes: number;
  status: GameStatus;
  phase_started_at: string | null;
  phase_ends_at: string | null;
  game_ends_at: string | null;
  players: PublicPlayerView[];
  victim: GeneratedCase["victim"] | null;
  location_map?: LocationMap | null;
  map_image_url?: string | null;
  timeline: GeneratedCase["timeline"];
  global_clues: GeneratedCase["global_clues"];
  chat_messages: ChatMessage[];
  midgame_kill?: MidgameKill | null;
  voting_state?: VotingState | null;
  killers_know_each_other?: boolean;
  solution: SolutionData | null;
  storage_mode: "supabase" | "memory";
  lan_ip?: string | null;
}

export interface PlayerPrivateView {
  id: string;
  name: string;
  role: string;
  item: string;
  gender?: PlayerGender;
  is_murderer: boolean;
  co_murderers?: string[];
  private_clue: string | null;
  murderer_alibi: string | null;
  dossier?: {
    public_personality: string;
    secret_personality: string;
    initial_testimony: string;
    late_testimony: string | null;
    optional_secret: string;
  } | null;
  notes: string;
  voted_for_id: string | null;
  score: number;
  direct_messages?: ChatMessage[];
}
