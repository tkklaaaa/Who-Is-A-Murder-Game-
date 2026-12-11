import { NextResponse } from "next/server";
import { z } from "zod";
import {
  deletePlayerById,
  getRoomByCode,
  listPlayersByRoomId,
  updatePlayerById,
  updateRoomByCode,
} from "@/lib/store";
import { GAME_STATUSES, type VotingState } from "@/lib/types";

const PhaseSchema = z.object({
  status: z.enum(GAME_STATUSES).optional(),
  reset_scores: z.boolean().optional(),
  kick_player_id: z.string().uuid().optional(),
  trigger_midgame_kill: z.boolean().optional(),
  force_reveal: z.boolean().optional(),
});

function buildSuddenKillStory(playerName: string, role: string, location: string): string {
  const templates = [
    `ไฟใน${location}กระพริบดับวูบลงเพียง 10 วินาที เมื่อแสงไฟกลับมา ทุกคนพบร่างของ ${playerName} (${role}) หมดสติและเสียชีวิตอยู่มุมห้อง พร้อมร่องรอยการต่อสู้สั้นๆ — ฆาตกรยังคงลงมือต่อหน้าต่อตาทุกคน!`,
    `เสียงของหนักหล่นดังสนั่นมาจากห้องข้างๆ ใน${location} เมื่อทุกคนรีบวิ่งไปดู ก็พบว่า ${playerName} (${role}) ถูกสังหารอย่างเงียบเชียบในจังหวะที่ทุกคนกำลังโต้เถียงกัน!`,
    `ระหว่างที่ทุกคนกำลังถกเถียงอย่างตึงเครียด ${playerName} (${role}) หายตัวไปจากวงเพียงไม่กี่นาที ก่อนจะมีคนพบร่างไร้วิญญาณบริเวณทางเดินของ${location} คดีนี้ยังไม่จบ!`,
  ];
  return templates[Math.floor(Math.random() * templates.length)];
}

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
      return NextResponse.json({ error: "เฉพาะ Host เท่านั้น" }, { status: 403 });
    }

    const body = await request.json();
    const { status, reset_scores, kick_player_id, trigger_midgame_kill, force_reveal } =
      PhaseSchema.parse(body);

    if (kick_player_id) {
      if (room.status !== "LOBBY") {
        return NextResponse.json(
          { error: "ลบผู้เล่นได้เฉพาะตอนอยู่ใน Lobby เท่านั้น" },
          { status: 400 }
        );
      }
      await deletePlayerById(kick_player_id);
      if (!status && !reset_scores) {
        return NextResponse.json({ ok: true, kicked: kick_player_id });
      }
    }

    if (reset_scores) {
      const players = await listPlayersByRoomId(room.id);
      await Promise.all(players.map((p) => updatePlayerById(p.id, { score: 0 })));
      if (!status) {
        return NextResponse.json({ ok: true, reset_scores: true });
      }
    }

    if (trigger_midgame_kill) {
      const players = await listPlayersByRoomId(room.id);
      if (players.length < 8) {
        return NextResponse.json(
          { error: "ระบบสุ่มฆ่ากลางเกมใช้สำหรับห้องที่มีผู้เล่น 8-10 คนขึ้นไป" },
          { status: 400 }
        );
      }
      if (room.public_case?.midgame_kill) {
        return NextResponse.json(
          { error: "มีการสุ่มฆ่าผู้เล่นกลางเกมในรอบนี้ไปแล้ว" },
          { status: 400 }
        );
      }
      const innocents = players.filter((p) => !p.is_murderer);
      if (innocents.length === 0) {
        return NextResponse.json({ error: "ไม่พบผู้บริสุทธิ์ให้สุ่ม" }, { status: 400 });
      }
      const target = innocents[Math.floor(Math.random() * innocents.length)];
      const incidentText = buildSuddenKillStory(target.name, target.role, room.location);

      await updateRoomByCode(code, {
        public_case: {
          ...(room.public_case ?? {}),
          midgame_kill: {
            player_id: target.id,
            player_name: target.name,
            incident_text: incidentText,
            last_words: null,
            killed_at: new Date().toISOString(),
          },
        },
      });
      return NextResponse.json({ ok: true, killed: target.name });
    }

    if (!status) {
      return NextResponse.json({ error: "Missing status" }, { status: 400 });
    }

    if (status === "LOBBY") {
      const players = await listPlayersByRoomId(room.id);
      await Promise.all(
        players.map((p) =>
          updatePlayerById(p.id, {
            is_murderer: false,
            private_clue: null,
            murderer_alibi: null,
            voted_for_id: null,
            notes: "",
          })
        )
      );
      await updateRoomByCode(code, {
        status: "LOBBY",
        phase_started_at: null,
        phase_ends_at: null,
        game_ends_at: null,
        public_case:
          room.public_case?.public_profiles || room.public_case?.difficulty_override
            ? {
                ...(room.public_case.public_profiles
                  ? { public_profiles: room.public_case.public_profiles }
                  : {}),
                ...(room.public_case.difficulty_override
                  ? { difficulty_override: room.public_case.difficulty_override }
                  : {}),
              }
            : null,
        solution: null,
      });
    } else if (status === "VOTING" && room.status !== "VOTING") {
      const players = await listPlayersByRoomId(room.id);
      const murdererCount = players.filter((p) => p.is_murderer).length;
      await Promise.all(players.map((p) => updatePlayerById(p.id, { voted_for_id: null })));

      const initialVotingState: VotingState = {
        round: 1,
        total_rounds: murdererCount >= 2 ? 2 : 1,
        is_tiebreaker: false,
        tiebreaker_ends_at: null,
        eliminated_ids: [],
        eliminated_names: [],
      };

      await updateRoomByCode(code, {
        status: "VOTING",
        phase_started_at: new Date().toISOString(),
        public_case: {
          ...(room.public_case ?? {}),
          voting_state: initialVotingState,
        },
      });
    } else if (status === "REVEAL" && room.status !== "REVEAL") {
      const players = await listPlayersByRoomId(room.id);
      const murderers = players.filter((p) => p.is_murderer);
      const murdererIdSet = new Set(murderers.map((m) => m.id));
      const killedId = room.public_case?.midgame_kill?.player_id;

      const currentVoting: VotingState = room.public_case?.voting_state ?? {
        round: 1,
        total_rounds: murderers.length >= 2 ? 2 : 1,
        is_tiebreaker: false,
        tiebreaker_ends_at: null,
        eliminated_ids: [],
        eliminated_names: [],
      };

      const eliminatedSet = new Set(currentVoting.eliminated_ids);
      const voteCounts: Record<string, number> = {};
      for (const p of players) {
        voteCounts[p.id] = 0;
      }
      for (const p of players) {
        const targetId = p.voted_for_id;
        if (!targetId || voteCounts[targetId] === undefined) continue;
        if (eliminatedSet.has(targetId) || targetId === killedId) continue;
        if (
          currentVoting.is_tiebreaker &&
          currentVoting.candidates &&
          !currentVoting.candidates.includes(targetId)
        ) {
          continue;
        }
        voteCounts[targetId] += 1;
      }

      const maxVotes = Math.max(0, ...Object.values(voteCounts));
      const topVotedPlayers =
        maxVotes > 0 ? players.filter((p) => voteCounts[p.id] === maxVotes) : [];

      // Case 1: Tie detected -> open 3-minute tie-breaker runoff vote (unless force_reveal)
      if (!force_reveal && room.status === "VOTING" && topVotedPlayers.length > 1) {
        await Promise.all(players.map((p) => updatePlayerById(p.id, { voted_for_id: null })));
        const tieEndsAt = new Date(Date.now() + 3 * 60 * 1000).toISOString();
        const nextVoting: VotingState = {
          ...currentVoting,
          is_tiebreaker: true,
          tiebreaker_ends_at: tieEndsAt,
          candidates: topVotedPlayers.map((p) => p.id),
          last_round_message: `คะแนนเสมอกัน (${maxVotes} เสียง) ระหว่าง ${topVotedPlayers
            .map((p) => p.name)
            .join(", ")} — เปิดโหวตชี้ขาด 3 นาที!`,
        };
        await updateRoomByCode(code, {
          status: "VOTING",
          public_case: {
            ...(room.public_case ?? {}),
            voting_state: nextVoting,
          },
        });
        return NextResponse.json({ ok: true, status: "VOTING", tiebreaker: true });
      }

      // Add top voted player to eliminated list
      const nextEliminatedIds = [...currentVoting.eliminated_ids];
      const nextEliminatedNames = [...currentVoting.eliminated_names];
      if (topVotedPlayers.length === 1) {
        const picked = topVotedPlayers[0];
        if (!eliminatedSet.has(picked.id)) {
          nextEliminatedIds.push(picked.id);
          nextEliminatedNames.push(picked.name);
        }
      }

      // Case 2: 2-Murderer game Round 1 finished -> proceed to Round 2 vote (unless force_reveal)
      if (
        !force_reveal &&
        room.status === "VOTING" &&
        currentVoting.total_rounds === 2 &&
        currentVoting.round === 1 &&
        topVotedPlayers.length === 1
      ) {
        await Promise.all(players.map((p) => updatePlayerById(p.id, { voted_for_id: null })));
        const nextVoting: VotingState = {
          round: 2,
          total_rounds: 2,
          is_tiebreaker: false,
          tiebreaker_ends_at: null,
          candidates: undefined,
          eliminated_ids: nextEliminatedIds,
          eliminated_names: nextEliminatedNames,
          last_round_message: `รอบที่ 1 โหวตออก: ${topVotedPlayers[0].name} — เปิดโหวตรอบที่ 2 เพื่อหาฆาตกรอีกคน!`,
        };
        await updateRoomByCode(code, {
          status: "VOTING",
          public_case: {
            ...(room.public_case ?? {}),
            voting_state: nextVoting,
          },
        });
        return NextResponse.json({ ok: true, status: "VOTING", next_round: 2 });
      }

      // Case 3: Final tally -> check win condition (if 2 murderers, BOTH must be voted out!)
      const finalEliminatedSet = new Set(nextEliminatedIds);
      const murdererCaught = Boolean(
        murderers.length > 0 &&
          (murderers.length >= 2
            ? murderers.every((m) => finalEliminatedSet.has(m.id))
            : maxVotes > 0 &&
              (murderers.some((m) => finalEliminatedSet.has(m.id)) ||
                topVotedPlayers.some((p) => murdererIdSet.has(p.id))))
      );

      await Promise.all(
        players.map((p) => {
          let delta = 0;
          if (murdererCaught) {
            if (!p.is_murderer) {
              delta = 1;
            }
          } else if (p.is_murderer) {
            delta = 2;
          }
          if (delta === 0) return Promise.resolve(p);
          return updatePlayerById(p.id, { score: (p.score ?? 0) + delta });
        })
      );

      const updatedSolution = room.solution
        ? {
            ...room.solution,
            vote_result: {
              murderer_caught: murdererCaught,
              max_votes: maxVotes,
              top_voted_names:
                nextEliminatedNames.length > 0
                  ? nextEliminatedNames
                  : topVotedPlayers.map((p) => p.name),
              vote_counts: voteCounts,
            },
          }
        : null;

      await updateRoomByCode(code, {
        status: "REVEAL",
        phase_started_at: new Date().toISOString(),
        public_case: {
          ...(room.public_case ?? {}),
          voting_state: {
            ...currentVoting,
            eliminated_ids: nextEliminatedIds,
            eliminated_names: nextEliminatedNames,
            is_tiebreaker: false,
            tiebreaker_ends_at: null,
          },
        },
        solution: updatedSolution,
      });
    } else {
      await updateRoomByCode(code, {
        status,
        phase_started_at: new Date().toISOString(),
      });
    }

    return NextResponse.json({ ok: true, status });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to update phase";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
