import { NextResponse } from "next/server";
import { z } from "zod";
import {
  getPlayerByToken,
  getRoomByCode,
  listPlayersByRoomId,
  updatePlayerById,
  updateRoomByCode,
} from "@/lib/store";
import { PLAYER_GENDERS, PlayerPrivateView } from "@/lib/types";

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
  gender: z.enum(PLAYER_GENDERS).optional(),
  personality: z.string().trim().max(80).optional(),
  last_words: z.string().trim().min(1).max(160).optional(),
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

    const rawDossier = room.solution?.player_dossiers?.find(
      (d) => d.player_name.trim().toLowerCase() === player.name.trim().toLowerCase()
    );

    let coMurderers: string[] | undefined;
    if (player.is_murderer && room.public_case?.killers_know_each_other !== false) {
      const allPlayers = await listPlayersByRoomId(room.id);
      const others = allPlayers
        .filter((p) => p.is_murderer && p.id !== player.id)
        .map((p) => p.name);
      if (others.length > 0) coMurderers = others;
    }

    const publicProfile = room.public_case?.public_profiles?.find(
      (prof) => prof.player_name.trim().toLowerCase() === player.name.trim().toLowerCase()
    );

    const view: PlayerPrivateView = {
      id: player.id,
      name: player.name,
      role: player.role,
      item: player.item,
      gender: publicProfile?.gender,
      is_murderer: player.is_murderer,
      co_murderers: coMurderers,
      private_clue: showPrivateClue ? player.private_clue : null,
      murderer_alibi: player.is_murderer ? player.murderer_alibi : null,
      dossier: rawDossier
        ? {
            public_personality: rawDossier.public_personality,
            secret_personality: rawDossier.secret_personality,
            initial_testimony: rawDossier.initial_testimony,
            late_testimony: showPrivateClue ? rawDossier.late_testimony : null,
            optional_secret: rawDossier.optional_secret,
          }
        : null,
      notes: player.notes,
      voted_for_id: player.voted_for_id,
      score: player.score ?? 0,
      direct_messages: (room.solution?.direct_messages ?? []).filter(
        (m) =>
          m.sender_name.toLowerCase() === player.name.toLowerCase() ||
          m.recipient_name?.toLowerCase() === player.name.toLowerCase()
      ),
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

    if (parsed.last_words !== undefined) {
      const kill = room.public_case?.midgame_kill;
      if (!kill || kill.player_id !== player.id) {
        return NextResponse.json(
          { error: "เฉพาะผู้เล่นที่ถูกสังหารกลางเกมเท่านั้นที่ส่งคำสั่งเสียได้" },
          { status: 403 }
        );
      }
      if (kill.last_words) {
        return NextResponse.json(
          { error: "คุณส่งคำสั่งเสียไปแล้ว (ส่งได้ 1 ประโยคเท่านั้น)" },
          { status: 400 }
        );
      }
      await updateRoomByCode(code, {
        public_case: {
          ...(room.public_case ?? {}),
          midgame_kill: {
            ...kill,
            last_words: parsed.last_words,
          },
        },
      });
      return NextResponse.json({ ok: true });
    }

    const isUpdatingProfile =
      parsed.name !== undefined ||
      parsed.role !== undefined ||
      parsed.item !== undefined ||
      parsed.gender !== undefined ||
      parsed.personality !== undefined;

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

    if (
      parsed.personality !== undefined ||
      parsed.name !== undefined ||
      parsed.gender !== undefined
    ) {
      const existingProfiles = room.public_case?.public_profiles ?? [];
      const oldProfile = existingProfiles.find(
        (prof) => prof.player_name.toLowerCase() === player.name.toLowerCase()
      );
      const nextName = parsed.name ?? player.name;
      const nextPersonality =
        parsed.personality !== undefined
          ? parsed.personality
          : oldProfile?.public_personality ?? "";
      const nextGender = parsed.gender ?? oldProfile?.gender;
      const filtered = existingProfiles.filter(
        (prof) => prof.player_name.toLowerCase() !== player.name.toLowerCase()
      );
      await updateRoomByCode(code, {
        public_case: {
          ...(room.public_case ?? {}),
          public_profiles:
            nextPersonality || nextGender
              ? [
                  ...filtered,
                  {
                    player_name: nextName,
                    public_personality: nextPersonality,
                    ...(nextGender ? { gender: nextGender } : {}),
                  },
                ]
              : filtered,
        },
      });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to save notes";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
