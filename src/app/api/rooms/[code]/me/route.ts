import { NextResponse } from "next/server";
import { z } from "zod";
import {
  getPlayerByToken,
  getRoomByCode,
  listPlayersByRoomId,
  updatePlayerById,
} from "@/lib/store";
import { PlayerPrivateView } from "@/lib/types";

const PRIVATE_CLUE_VISIBLE_STATUSES = new Set([
  "PRIVATE_CLUES",
  "INVESTIGATION_2",
  "FINAL_CLUE",
  "VOTING",
  "REVEAL",
]);

const PatchMeSchema = z.object({
  notes: z.string().max(4000).optional(),
  name: z.string().trim().min(1).max(30).optional(),
  role: z.string().trim().min(1).max(50).optional(),
  item: z.string().trim().min(1).max(50).optional(),
});

export async function GET(
  request: Request,
  context: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await context.params;
    const playerToken = request.headers.get("x-player-token");
    if (!playerToken) {
      return NextResponse.json({ error: "Missing player token" }, { status: 401 });
    }

    const room = await getRoomByCode(code);
    if (!room) {
      return NextResponse.json({ error: "ไม่พบห้องนี้" }, { status: 404 });
    }

    const player = await getPlayerByToken(room.id, playerToken);
    if (!player) {
      return NextResponse.json({ error: "ไม่พบข้อมูลผู้เล่นในห้องนี้" }, { status: 404 });
    }

    const showPrivateClue = PRIVATE_CLUE_VISIBLE_STATUSES.has(room.status);

    const view: PlayerPrivateView = {
      id: player.id,
      name: player.name,
      role: player.role,
      item: player.item,
      is_murderer: player.is_murderer,
      private_clue: showPrivateClue ? player.private_clue : null,
      murderer_alibi: player.is_murderer ? player.murderer_alibi : null,
      notes: player.notes,
      voted_for_id: player.voted_for_id,
      score: player.score ?? 0,
    };

    return NextResponse.json(view);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to load player";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await context.params;
    const playerToken = request.headers.get("x-player-token");
    if (!playerToken) {
      return NextResponse.json({ error: "Missing player token" }, { status: 401 });
    }

    const room = await getRoomByCode(code);
    if (!room) {
      return NextResponse.json({ error: "ไม่พบห้องนี้" }, { status: 404 });
    }

    const player = await getPlayerByToken(room.id, playerToken);
    if (!player) {
      return NextResponse.json({ error: "ไม่พบผู้เล่น" }, { status: 404 });
    }

    const body = await request.json();
    const parsed = PatchMeSchema.parse(body);

    const isUpdatingProfile =
      parsed.name !== undefined || parsed.role !== undefined || parsed.item !== undefined;

    if (isUpdatingProfile) {
      if (room.status !== "LOBBY") {
        return NextResponse.json(
          { error: "เปลี่ยนชื่อหรือของได้เฉพาะก่อนเริ่มเกม (LOBBY) เท่านั้น" },
          { status: 400 }
        );
      }
      if (parsed.name !== undefined) {
        const allPlayers = await listPlayersByRoomId(room.id);
        const dup = allPlayers.some(
          (p) => p.id !== player.id && p.name.toLowerCase() === parsed.name!.toLowerCase()
        );
        if (dup) {
          return NextResponse.json(
            { error: "มีคนใช้ชื่อนี้ในห้องแล้ว กรุณาใช้ชื่ออื่น" },
            { status: 400 }
          );
        }
      }
    }

    await updatePlayerById(player.id, {
      ...(parsed.notes !== undefined ? { notes: parsed.notes } : {}),
      ...(parsed.name !== undefined ? { name: parsed.name } : {}),
      ...(parsed.role !== undefined ? { role: parsed.role } : {}),
      ...(parsed.item !== undefined ? { item: parsed.item } : {}),
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to save notes";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
