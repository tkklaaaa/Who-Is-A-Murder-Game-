import { NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { getPlayerByToken, getRoomByCode, updateRoomByCode } from "@/lib/store";

const ChatSchema = z.object({
  text: z.string().trim().min(1).max(300),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ code: string }> }
) {
  try {
    const ip = getClientIp(request);
    const rate = checkRateLimit(`chat:${ip}`, 30, 60_000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: `ส่งข้อความถี่เกินไป กรุณารอ ${rate.retryAfterSec} วินาที` },
        { status: 429 }
      );
    }

    const { code } = await context.params;
    const room = await getRoomByCode(code);
    if (!room) {
      return NextResponse.json({ error: "Room not found" }, { status: 404 });
    }

    const playerToken = request.headers.get("x-player-token");
    const hostToken = request.headers.get("x-host-token");

    let senderName: string | null = null;
    if (playerToken) {
      const player = await getPlayerByToken(room.id, playerToken);
      if (player) senderName = player.name;
    }
    if (!senderName && hostToken && hostToken === room.host_token) {
      senderName = "Host";
    }
    if (!senderName) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { text } = ChatSchema.parse(body);

    const existingMessages = room.public_case?.chat_messages ?? [];
    const nextMessages = [
      ...existingMessages,
      {
        id: crypto.randomUUID(),
        sender_name: senderName,
        text,
        created_at: new Date().toISOString(),
      },
    ].slice(-100);

    await updateRoomByCode(code, {
      public_case: {
        ...(room.public_case ?? {}),
        chat_messages: nextMessages,
      },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to send message";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
