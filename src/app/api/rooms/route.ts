import { NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { createRoom } from "@/lib/store";
import { GAME_DIFFICULTIES, GAME_TONES } from "@/lib/types";

const CreateRoomSchema = z.object({
  location: z.string().trim().min(1).max(100),
  tone: z.enum(GAME_TONES).default("chaotic_funny"),
  difficulty: z.enum(GAME_DIFFICULTIES).default("medium"),
  duration_minutes: z.number().int().min(5).max(120).default(40),
});

function generateRoomCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rate = checkRateLimit(`create_room:${ip}`, 10, 60_000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: `สร้างห้องถี่เกินไป กรุณารอ ${rate.retryAfterSec} วินาที` },
        { status: 429 }
      );
    }

    const body = await request.json();
    const parsed = CreateRoomSchema.parse(body);

    const code = generateRoomCode();
    const host_token = crypto.randomUUID();

    const isExtreme = parsed.difficulty === "extreme";
    const room = await createRoom({
      code,
      host_token,
      location: parsed.location,
      tone: parsed.tone,
      difficulty: isExtreme ? "hard" : parsed.difficulty,
      duration_minutes: parsed.duration_minutes,
      status: "LOBBY",
      phase_started_at: null,
      phase_ends_at: null,
      game_ends_at: null,
      public_case: isExtreme ? { difficulty_override: "extreme" } : null,
      solution: null,
    });

    return NextResponse.json({
      code: room.code,
      host_token: room.host_token,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to create room";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
