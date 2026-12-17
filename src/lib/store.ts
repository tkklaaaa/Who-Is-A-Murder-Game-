import { createClient, SupabaseClient } from "@supabase/supabase-js";
import type { PlayerRecord, RoomRecord } from "./types";

interface MemoryStore {
  rooms: Map<string, RoomRecord>;
  players: Map<string, PlayerRecord>;
}

const globalForStore = globalThis as unknown as {
  __broadgameMemoryStore?: MemoryStore;
};

function getMemoryStore(): MemoryStore {
  if (!globalForStore.__broadgameMemoryStore) {
    globalForStore.__broadgameMemoryStore = {
      rooms: new Map(),
      players: new Map(),
    };
  }
  return globalForStore.__broadgameMemoryStore;
}

function getSupabaseAdmin(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (
    !url ||
    !serviceKey ||
    url.includes("your-project") ||
    serviceKey.includes("your-service-role-key")
  ) {
    return null;
  }
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function getStorageMode(): "supabase" | "memory" {
  return getSupabaseAdmin() ? "supabase" : "memory";
}

const ROOM_TTL_MS = 24 * 60 * 60 * 1000;

export async function cleanupExpiredRooms(maxAgeMs = ROOM_TTL_MS): Promise<void> {
  const cutoffIso = new Date(Date.now() - maxAgeMs).toISOString();
  const sb = getSupabaseAdmin();
  if (sb) {
    await sb.from("rooms").delete().lt("created_at", cutoffIso);
    return;
  }

  const store = getMemoryStore();
  const expiredIds = new Set<string>();
  for (const [code, room] of store.rooms.entries()) {
    if (room.created_at < cutoffIso) {
      expiredIds.add(room.id);
      store.rooms.delete(code);
    }
  }
  if (expiredIds.size > 0) {
    for (const [pid, player] of store.players.entries()) {
      if (expiredIds.has(player.room_id)) store.players.delete(pid);
    }
  }
}

export async function deleteRoomByCode(code: string): Promise<void> {
  const normalized = code.trim().toUpperCase();
  const sb = getSupabaseAdmin();
  if (sb) {
    const { error } = await sb.from("rooms").delete().eq("code", normalized);
    if (error) throw new Error(error.message);
    return;
  }

  const store = getMemoryStore();
  const existing = store.rooms.get(normalized);
  if (!existing) return;
  store.rooms.delete(normalized);
  for (const [pid, player] of store.players.entries()) {
    if (player.room_id === existing.id) store.players.delete(pid);
  }
}

export async function createRoom(room: Omit<RoomRecord, "id" | "created_at">): Promise<RoomRecord> {
  cleanupExpiredRooms().catch(() => {});
  const sb = getSupabaseAdmin();
  if (sb) {
    const { data, error } = await sb.from("rooms").insert(room).select().single();
    if (error) throw new Error(error.message);
    return data as RoomRecord;
  }

  const record: RoomRecord = {
    ...room,
    id: crypto.randomUUID(),
    created_at: new Date().toISOString(),
  };
  getMemoryStore().rooms.set(record.code, record);
  return record;
}

export async function getRoomByCode(code: string): Promise<RoomRecord | null> {
  const normalized = code.trim().toUpperCase();
  const sb = getSupabaseAdmin();
  if (sb) {
    const { data, error } = await sb
      .from("rooms")
      .select("*")
      .eq("code", normalized)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return (data as RoomRecord) ?? null;
  }
  return getMemoryStore().rooms.get(normalized) ?? null;
}

export async function updateRoomByCode(
  code: string,
  patch: Partial<RoomRecord>
): Promise<RoomRecord> {
  const normalized = code.trim().toUpperCase();
  const sb = getSupabaseAdmin();
  if (sb) {
    const { data, error } = await sb
      .from("rooms")
      .update(patch)
      .eq("code", normalized)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as RoomRecord;
  }

  const store = getMemoryStore();
  const existing = store.rooms.get(normalized);
  if (!existing) throw new Error("Room not found");
  const updated = { ...existing, ...patch };
  store.rooms.set(normalized, updated);
  return updated;
}

export async function listPlayersByRoomId(roomId: string): Promise<PlayerRecord[]> {
  const sb = getSupabaseAdmin();
  if (sb) {
    const { data, error } = await sb
      .from("players")
      .select("*")
      .eq("room_id", roomId)
      .order("created_at", { ascending: true });
    if (error) throw new Error(error.message);
    return (data as PlayerRecord[]) ?? [];
  }

  return Array.from(getMemoryStore().players.values())
    .filter((p) => p.room_id === roomId)
    .sort((a, b) => a.created_at.localeCompare(b.created_at));
}

export async function createPlayer(
  player: Omit<PlayerRecord, "id" | "created_at">
): Promise<PlayerRecord> {
  const sb = getSupabaseAdmin();
  if (sb) {
    const { data, error } = await sb.from("players").insert(player).select().single();
    if (error) throw new Error(error.message);
    return data as PlayerRecord;
  }

  const record: PlayerRecord = {
    ...player,
    id: crypto.randomUUID(),
    created_at: new Date().toISOString(),
  };
  getMemoryStore().players.set(record.id, record);
  return record;
}

export async function getPlayerByToken(
  roomId: string,
  playerToken: string
): Promise<PlayerRecord | null> {
  const sb = getSupabaseAdmin();
  if (sb) {
    const { data, error } = await sb
      .from("players")
      .select("*")
      .eq("room_id", roomId)
      .eq("player_token", playerToken)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return (data as PlayerRecord) ?? null;
  }

  return (
    Array.from(getMemoryStore().players.values()).find(
      (p) => p.room_id === roomId && p.player_token === playerToken
    ) ?? null
  );
}

export async function updatePlayerById(
  playerId: string,
  patch: Partial<PlayerRecord>
): Promise<PlayerRecord> {
  const sb = getSupabaseAdmin();
  if (sb) {
    const { data, error } = await sb
      .from("players")
      .update(patch)
      .eq("id", playerId)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as PlayerRecord;
  }

  const store = getMemoryStore();
  const existing = store.players.get(playerId);
  if (!existing) throw new Error("Player not found");
  const updated = { ...existing, ...patch };
  store.players.set(playerId, updated);
  return updated;
}

export async function deletePlayerById(playerId: string): Promise<void> {
  const sb = getSupabaseAdmin();
  if (sb) {
    const { error } = await sb.from("players").delete().eq("id", playerId);
    if (error) throw new Error(error.message);
    return;
  }

  getMemoryStore().players.delete(playerId);
}
