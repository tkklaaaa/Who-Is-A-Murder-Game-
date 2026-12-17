import os from "os";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  deleteRoomByCode,
  getRoomByCode,
  getStorageMode,
  listPlayersByRoomId,
  updateRoomByCode,
} from "@/lib/store";
import { GAME_DIFFICULTIES, GAME_TONES, PublicPlayerView, PublicRoomView } from "@/lib/types";

const UpdateRoomSettingsSchema = z.object({
  location: z.string().trim().min(1).max(100).optional(),
  difficulty: z.enum(GAME_DIFFICULTIES).optional(),
  tone: z.enum(GAME_TONES).optional(),
  duration_minutes: z.number().int().min(5).max(120).optional(),
});

function getLanIp(): string | null {
  const nets = os.networkInterfaces();
  let fallback: string | null = null;
  for (const [name, addrs] of Object.entries(nets)) {
    if (!addrs) continue;
    for (const addr of addrs) {
      if (addr.family !== "IPv4" || addr.internal) continue;
      if (name.toLowerCase().includes("wi-fi") || name.toLowerCase().includes("wlan")) {
        return addr.address;
      }
      if (!fallback && addr.address.startsWith("192.168.") && !addr.address.startsWith("192.168.56.")) {
        fallback = addr.address;
      }
    }
  }
  return fallback;
}

const GLOBAL_CLUE_VISIBLE_STATUSES = new Set(["FINAL_CLUE", "VOTING", "REVEAL"]);

export async function GET(
  _request: Request,
  context: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await context.params;
    const room = await getRoomByCode(code);
    if (!room) {
      return NextResponse.json({ error: "ไม่พบห้องนี้" }, { status: 404 });
    }

    const players = await listPlayersByRoomId(room.id);
    const isReveal = room.status === "REVEAL";
    const showGlobalClues = GLOBAL_CLUE_VISIBLE_STATUSES.has(room.status);

    const publicPlayers: PublicPlayerView[] = players.map((p) => {
      const profile = room.public_case?.public_profiles?.find(
        (prof) => prof.player_name.trim().toLowerCase() === p.name.trim().toLowerCase()
      );
      return {
        id: p.id,
        name: p.name,
        role: p.role,
        item: p.item,
        gender: profile?.gender,
        public_personality: profile?.public_personality,
        has_voted: Boolean(p.voted_for_id),
        score: p.score ?? 0,
        ...(isReveal
          ? {
              is_murderer: p.is_murderer,
              voted_for_id: p.voted_for_id,
              private_clue: p.private_clue,
            }
          : {}),
      };
    });

    const view: PublicRoomView = {
      code: room.code,
      location: room.location,
      tone: room.tone,
      difficulty: room.public_case?.difficulty_override ?? room.difficulty ?? "medium",
      duration_minutes: room.duration_minutes,
      status: room.status,
      phase_started_at: room.phase_started_at,
      phase_ends_at: room.phase_ends_at,
      game_ends_at: room.game_ends_at,
      players: publicPlayers,
      victim: room.public_case?.victim ?? null,
      location_map: room.public_case?.location_map ?? null,
      map_image_url: room.public_case?.map_image_url ?? null,
      timeline: room.public_case?.timeline ?? [],
      global_clues: showGlobalClues ? room.public_case?.global_clues ?? [] : [],
      chat_messages: room.public_case?.chat_messages ?? [],
      midgame_kill: room.public_case?.midgame_kill ?? null,
      voting_state: room.public_case?.voting_state ?? null,
      killers_know_each_other: room.public_case?.killers_know_each_other ?? true,
      solution:
        isReveal && room.solution
          ? { ...room.solution, direct_messages: undefined }
          : null,
      storage_mode: getStorageMode(),
      lan_ip: getLanIp(),
    };

    return NextResponse.json(view);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to load room";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await context.params;
    const hostToken = request.headers.get("x-host-token");
    const room = await getRoomByCode(code);
    if (!room) {
      return NextResponse.json({ error: "Room not found" }, { status: 404 });
    }
    if (!hostToken || hostToken !== room.host_token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    await deleteRoomByCode(code);
    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to delete room";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await context.params;
    const hostToken = request.headers.get("x-host-token");

    const room = await getRoomByCode(code);
    if (!room) {
      return NextResponse.json({ error: "Room not found" }, { status: 404 });
    }
    if (!hostToken || hostToken !== room.host_token) {
      return NextResponse.json({ error: "Host only" }, { status: 403 });
    }
    if (room.status !== "LOBBY") {
      return NextResponse.json(
        { error: "Can only change settings in LOBBY" },
        { status: 400 }
      );
    }

    const body = await request.json();
    const parsed = UpdateRoomSettingsSchema.parse(body);

    const nextDifficultyUpdate =
      parsed.difficulty !== undefined
        ? {
            difficulty: parsed.difficulty === "extreme" ? ("hard" as const) : parsed.difficulty,
            public_case: {
              ...(room.public_case ?? {}),
              difficulty_override: parsed.difficulty === "extreme" ? ("extreme" as const) : undefined,
            },
          }
        : {};

    await updateRoomByCode(code, {
      ...(parsed.location !== undefined ? { location: parsed.location } : {}),
      ...(parsed.tone !== undefined ? { tone: parsed.tone } : {}),
      ...(parsed.duration_minutes !== undefined
        ? { duration_minutes: parsed.duration_minutes }
        : {}),
      ...nextDifficultyUpdate,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to update settings";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
