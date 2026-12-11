import { NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { createPlayer, getRoomByCode, listPlayersByRoomId, updateRoomByCode } from "@/lib/store";
import { PLAYER_GENDERS } from "@/lib/types";

const JoinSchema = z.object({
  name: z.string().trim().min(1).max(30),
  role: z.string().trim().min(1).max(50),
  item: z.string().trim().min(1).max(50),
  gender: z.enum(PLAYER_GENDERS).optional().default("male"),
  personality: z.string().trim().max(80).optional().default(""),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ code: string }> }
) {
  try {
    const ip = getClientIp(request);
    const rate = checkRateLimit(`join_room:${ip}`, 30, 60_000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: `ส่งคำขอถี่เกินไป กรุณารอ ${rate.retryAfterSec} วินาที` },
        { status: 429 }
      );
    }

    const { code } = await context.params;
    const room = await getRoomByCode(code);
    if (!room) {
      return NextResponse.json({ error: "ไม่พบห้องนี้" }, { status: 404 });
    }
    if (room.status !== "LOBBY") {
      return NextResponse.json(
        { error: "เกมเริ่มไปแล้ว ไม่สามารถเข้าร่วมกลางคันได้" },
        { status: 400 }
      );
    }

    const body = await request.json();
    const parsed = JoinSchema.parse(body);

    const existing = await listPlayersByRoomId(room.id);
    if (existing.length >= 10) {
      return NextResponse.json(
        { error: "ห้องเต็มแล้ว (รองรับผู้เล่นสูงสุด 10 คน)" },
        { status: 400 }
      );
    }
    if (existing.some((p) => p.name.toLowerCase() === parsed.name.toLowerCase())) {
      return NextResponse.json(
        { error: "มีคนใช้ชื่อนี้ในห้องแล้ว กรุณาใช้ชื่ออื่น" },
        { status: 400 }
      );
    }

    const player_token = crypto.randomUUID();
    const player = await createPlayer({
      room_id: room.id,
      player_token,
      name: parsed.name,
      role: parsed.role,
      item: parsed.item,
      is_murderer: false,
      private_clue: null,
      murderer_alibi: null,
      notes: "",
      voted_for_id: null,
      score: 0,
    });

    if (parsed.personality || parsed.gender) {
      const existingProfiles = room.public_case?.public_profiles ?? [];
      const filtered = existingProfiles.filter(
        (prof) => prof.player_name.toLowerCase() !== parsed.name.toLowerCase()
      );
      await updateRoomByCode(code, {
        public_case: {
          ...(room.public_case ?? {}),
          public_profiles: [
            ...filtered,
            {
              player_name: parsed.name,
              public_personality: parsed.personality,
              gender: parsed.gender,
            },
          ],
        },
      });
    }

    return NextResponse.json({
      player_id: player.id,
      player_token: player.player_token,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to join room";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
