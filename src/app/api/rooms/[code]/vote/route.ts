import { NextResponse } from "next/server";
import { z } from "zod";
import {
  getPlayerByToken,
  getRoomByCode,
  listPlayersByRoomId,
  updatePlayerById,
} from "@/lib/store";

const VoteSchema = z.object({
  target_player_id: z.string().uuid(),
});

export async function POST(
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
    if (room.status !== "VOTING") {
      return NextResponse.json({ error: "ยังไม่เปิดให้โหวต" }, { status: 400 });
    }

    const player = await getPlayerByToken(room.id, playerToken);
    if (!player) {
      return NextResponse.json({ error: "ไม่พบผู้เล่น" }, { status: 404 });
    }

    const body = await request.json();
    const { target_player_id } = VoteSchema.parse(body);
    if (target_player_id === player.id) {
      return NextResponse.json({ error: "ไม่สามารถโหวตตัวเองได้" }, { status: 400 });
    }

    const players = await listPlayersByRoomId(room.id);
    if (!players.some((p) => p.id === target_player_id)) {
      return NextResponse.json({ error: "ไม่พบผู้เล่นเป้าหมาย" }, { status: 404 });
    }

    await updatePlayerById(player.id, { voted_for_id: target_player_id });
    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to vote";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
