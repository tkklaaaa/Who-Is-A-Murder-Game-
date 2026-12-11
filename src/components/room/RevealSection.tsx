"use client";

import { Skull } from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import type { PublicRoomView } from "@/lib/types";

export function RevealSection({ room }: { room: PublicRoomView }) {
  const { t } = useLanguage();
  if (!room.solution?.ground_truth) return null;

  return (
    <section className="rounded-3xl border border-rose-500/40 bg-gradient-to-b from-rose-950/35 to-zinc-900/80 p-6 backdrop-blur-xl">
      {room.solution.vote_result && (
        <div
          className={`mb-5 rounded-2xl border p-4 ${
            room.solution.vote_result.murderer_caught
              ? "border-emerald-500/40 bg-emerald-950/30 text-emerald-200"
              : "border-rose-500/40 bg-rose-950/40 text-rose-200"
          }`}
        >
          <div className="text-lg font-bold">
            {room.solution.vote_result.murderer_caught ? t.innocentWin : t.murdererWin}
          </div>
          <div className="mt-1 text-xs opacity-90">
            {room.solution.vote_result.max_votes > 0
              ? `${t.topVotedPrefix} (${room.solution.vote_result.max_votes} ${t.votesUnit}): ${room.solution.vote_result.top_voted_names.join(", ")}`
              : t.noVotesCast}
          </div>
        </div>
      )}

      <div className="mb-4 flex items-center gap-2.5">
        <Skull className="h-6 w-6 text-rose-400" />
        <h2 className="font-serif text-2xl font-bold text-white">
          {t.revealPrefix}{" "}
          <span className="text-rose-400">{room.solution.ground_truth.murderer_name}</span>
        </h2>
      </div>

      <div className="space-y-3 text-sm text-zinc-200">
        <div className="rounded-2xl border border-white/10 bg-black/40 p-4">
          <div className="text-xs font-semibold text-rose-300 uppercase">{t.motiveLabel}</div>
          <p className="mt-1 leading-relaxed">
            {room.solution.ground_truth.motive_or_accident}
          </p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-black/40 p-4">
          <div className="text-xs font-semibold text-rose-300 uppercase">
            {t.howItHappenedLabel}
          </div>
          <p className="mt-1 leading-relaxed">
            {room.solution.ground_truth.how_it_happened}
          </p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-black/40 p-4">
          <div className="text-xs font-semibold text-amber-300 uppercase">
            {t.howCluesConnectLabel}
          </div>
          <p className="mt-1 whitespace-pre-line leading-relaxed">
            {room.solution.ground_truth.how_clues_connect}
          </p>
        </div>
      </div>

      <h3 className="mb-3 mt-6 font-bold text-white">{t.voteSummaryTitle}</h3>
      <div className="grid gap-3 sm:grid-cols-2">
        {room.players.map((p) => {
          const votedTarget = room.players.find((target) => target.id === p.voted_for_id);
          const receivedVotes = room.solution?.vote_result?.vote_counts[p.id] ?? 0;
          return (
            <div
              key={p.id}
              className={`rounded-2xl border p-4 text-sm ${
                p.is_murderer
                  ? "border-rose-500/40 bg-rose-950/30"
                  : "border-white/10 bg-black/40"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-white">
                  {p.name} {p.is_murderer && t.murdererTag}
                </span>
                <div className="flex items-center gap-2 text-xs">
                  <span className="rounded-lg border border-white/10 bg-white/5 px-2 py-0.5 text-amber-300">
                    {t.receivedVotes} {receivedVotes}
                  </span>
                  <span className="rounded-lg bg-emerald-500/15 px-2 py-0.5 font-semibold text-emerald-300">
                    {p.score} {t.pts}
                  </span>
                </div>
              </div>
              <div className="mt-1 text-xs text-zinc-400">
                {t.votedForLabel} {votedTarget ? votedTarget.name : t.notVoted}
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-zinc-300">
                {t.clueReceivedLabel} {p.private_clue}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
