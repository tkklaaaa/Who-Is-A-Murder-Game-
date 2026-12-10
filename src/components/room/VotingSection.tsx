"use client";

import { Vote } from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import type { PlayerPrivateView, PublicRoomView } from "@/lib/types";

interface VotingSectionProps {
  room: PublicRoomView;
  me: PlayerPrivateView | null;
  onVote: (targetPlayerId: string) => void;
}

export function VotingSection({ room, me, onVote }: VotingSectionProps) {
  const { t } = useLanguage();

  return (
    <section className="rounded-3xl border border-emerald-500/30 bg-emerald-950/15 p-6 backdrop-blur-xl">
      <div className="mb-4 flex items-center gap-2 text-emerald-300">
        <Vote className="h-5 w-5" />
        <h2 className="text-lg font-bold">{t.voteTitle}</h2>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
        {room.players.map((p) => {
          const isSelf = me?.id === p.id;
          const isSelected = me?.voted_for_id === p.id;
          return (
            <button
              key={p.id}
              disabled={!me || isSelf}
              onClick={() => onVote(p.id)}
              className={`rounded-2xl border p-4 text-left transition ${
                isSelected
                  ? "border-emerald-400 bg-emerald-500/20"
                  : "border-white/10 bg-black/40 hover:border-white/25"
              } disabled:opacity-45`}
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-white">{p.name}</span>
                {p.has_voted && (
                  <span className="text-[11px] text-emerald-400">{t.votedBadge}</span>
                )}
              </div>
              <div className="mt-1 text-xs text-zinc-400">
                {p.role} • {p.item}
              </div>
              {isSelected && (
                <div className="mt-2 text-xs font-semibold text-emerald-300">
                  {t.youChoseThis}
                </div>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}
