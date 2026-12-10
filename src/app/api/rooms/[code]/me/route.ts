import { NextResponse } from "next/server";
import { z } from "zod";
import { getPlayerByToken, getRoomByCode, updatePlayerById } from "@/lib/store";
import { PlayerPrivateView } from "@/lib/types";

const PRIVATE_CLUE_VISIBLE_STATUSES = new Set([
  "PRIVATE_CLUES",
  "INVESTIGATION_2",
  "FINAL_CLUE",
  "VOTING",
  "REVEAL",
]);

const NotesSchema = z.object({
  notes: z.string().max(4000),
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
    const { notes } = NotesSchema.parse(body);
    await updatePlayerById(player.id, { notes });

    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to save notes";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
