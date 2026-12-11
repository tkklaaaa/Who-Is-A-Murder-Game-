import { NextResponse } from "next/server";
import { z } from "zod";
import {
  deletePlayerById,
  getRoomByCode,
  listPlayersByRoomId,
  updatePlayerById,
  updateRoomByCode,
} from "@/lib/store";
import { GAME_STATUSES } from "@/lib/types";

const PhaseSchema = z.object({
  status: z.enum(GAME_STATUSES).optional(),
  reset_scores: z.boolean().optional(),
  kick_player_id: z.string().uuid().optional(),
});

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
    const { status, reset_scores, kick_player_id } = PhaseSchema.parse(body);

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
      await Promise.all(
        players.map((p) => updatePlayerById(p.id, { score: 0 }))
      );
      if (!status) {
        return NextResponse.json({ ok: true, reset_scores: true });
      }
    }

    if (!status) {
      return NextResponse.json({ error: "Missing status" }, { status: 400 });
    }

    if (status === "LOBBY") {
      // Reset room for play again while keeping joined players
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
        public_case: room.public_case?.public_profiles
          ? { public_profiles: room.public_case.public_profiles }
          : null,
        solution: null,
      });
    } else if (status === "REVEAL" && room.status !== "REVEAL") {
      const players = await listPlayersByRoomId(room.id);
      const voteCounts: Record<string, number> = {};
      for (const p of players) {
        voteCounts[p.id] = 0;
      }
      for (const p of players) {
        if (p.voted_for_id && voteCounts[p.voted_for_id] !== undefined) {
          voteCounts[p.voted_for_id] += 1;
        }
      }

      const maxVotes = Math.max(0, ...Object.values(voteCounts));
      const topVotedPlayers =
        maxVotes > 0 ? players.filter((p) => voteCounts[p.id] === maxVotes) : [];
      const murderers = players.filter((p) => p.is_murderer);
      const murdererIdSet = new Set(murderers.map((m) => m.id));
      const murdererCaught = Boolean(
        murderers.length > 0 &&
          maxVotes > 0 &&
          topVotedPlayers.some((p) => murdererIdSet.has(p.id))
      );

      await Promise.all(
        players.map((p) => {
          let delta = 0;
          if (murdererCaught) {
            if (!p.is_murderer && p.voted_for_id && murdererIdSet.has(p.voted_for_id)) {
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
              top_voted_names: topVotedPlayers.map((p) => p.name),
              vote_counts: voteCounts,
            },
          }
        : null;

      await updateRoomByCode(code, {
        status: "REVEAL",
        phase_started_at: new Date().toISOString(),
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
