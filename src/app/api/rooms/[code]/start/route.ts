import { NextResponse } from "next/server";
import { generateCaseWithAI } from "@/lib/ai-generator";
import {
  getRoomByCode,
  listPlayersByRoomId,
  updatePlayerById,
  updateRoomByCode,
} from "@/lib/store";

export async function POST(
  request: Request,
  context: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await context.params;
    const hostToken = request.headers.get("x-host-token");

    const room = await getRoomByCode(code);
    if (!room) {
      return NextResponse.json({ error: "ไม่พบห้องนี้" }, { status: 404 });
    }
    if (!hostToken || hostToken !== room.host_token) {
      return NextResponse.json({ error: "เฉพาะ Host เท่านั้นที่เริ่มเกมได้" }, { status: 403 });
    }
    if (room.status !== "LOBBY") {
      return NextResponse.json({ error: "เกมไม่ได้อยู่ในสถานะ LOBBY" }, { status: 400 });
    }

    const players = await listPlayersByRoomId(room.id);
    if (players.length < 3) {
      return NextResponse.json(
        { error: "ต้องมีผู้เล่นอย่างน้อย 3 คนจึงจะเริ่มเกมได้" },
        { status: 400 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const language =
      body?.language === "en" || body?.language === "zh" ? body.language : "th";
    const requestedMurderers =
      players.length >= 8 ? 2 : body?.murdererCount === 2 && players.length >= 8 ? 2 : 1;
    const killersKnowEachOther = body?.killersKnowEachOther !== false;

    await updateRoomByCode(code, { status: "GENERATING" });

    // Pick 1 or 2 random murderers
    const shuffled = [...players].sort(() => Math.random() - 0.5);
    const murderers = shuffled.slice(0, requestedMurderers);
    const murdererIds = new Set(murderers.map((m) => m.id));

    const customPersonalities: Record<string, string> = {};
    const customGenders: Record<string, "male" | "female" | "other"> = {};
    for (const prof of room.public_case?.public_profiles ?? []) {
      const key = prof.player_name.trim().toLowerCase();
      if (prof.public_personality) customPersonalities[key] = prof.public_personality;
      if (prof.gender) customGenders[key] = prof.gender;
    }

    const effectiveDifficulty =
      room.public_case?.difficulty_override ?? room.difficulty ?? "medium";

    try {
      const { generated, source } = await generateCaseWithAI(
        room.location,
        room.tone,
        effectiveDifficulty,
        players,
        murderers,
        language,
        customPersonalities,
        customGenders,
        killersKnowEachOther
      );

      await Promise.all(
        players.map((p) => {
          const dossierObj = generated.player_dossiers?.find(
            (d) => d.player_name.trim().toLowerCase() === p.name.trim().toLowerCase()
          );
          const clueObj = generated.private_clues.find(
            (c) => c.player_name.trim().toLowerCase() === p.name.trim().toLowerCase()
          );
          const isMurderer = murdererIds.has(p.id);
          return updatePlayerById(p.id, {
            is_murderer: isMurderer,
            private_clue:
              dossierObj?.late_testimony ??
              clueObj?.clue ??
              `คุณสังเกตเห็นความผิดปกติบางอย่างเกี่ยวกับ${generated.victim.name}ก่อนเกิดเหตุ`,
            murderer_alibi: isMurderer
              ? generated.ground_truth.murderer_suggested_alibi
              : null,
            voted_for_id: null,
            notes: "",
          });
        })
      );

      const now = new Date();
      const gameEndsAt = new Date(
        now.getTime() + room.duration_minutes * 60 * 1000
      ).toISOString();

      const publicProfiles = (generated.player_dossiers ?? []).map((d) => {
        const g = customGenders[d.player_name.trim().toLowerCase()];
        return {
          player_name: d.player_name,
          public_personality: d.public_personality,
          ...(g ? { gender: g } : {}),
        };
      });

      await updateRoomByCode(code, {
        status: "BRIEFING",
        phase_started_at: now.toISOString(),
        game_ends_at: gameEndsAt,
        public_case: {
          victim: generated.victim,
          location_map: generated.location_map ?? null,
          timeline: generated.timeline,
          global_clues: generated.global_clues,
          public_profiles: publicProfiles,
          killers_know_each_other: killersKnowEachOther,
          ...(effectiveDifficulty === "extreme" ? { difficulty_override: "extreme" } : {}),
        },
        solution: {
          ground_truth: generated.ground_truth,
          private_clues: generated.private_clues,
          player_dossiers: generated.player_dossiers,
        },
      });

      return NextResponse.json({ ok: true, source });
    } catch (genErr) {
      await updateRoomByCode(code, { status: "LOBBY" });
      throw genErr;
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to start game";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
