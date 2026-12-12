"use client";

import { useState } from "react";
import { Loader2, Scale, Skull, Vote } from "lucide-react";
import { TimerDisplay } from "@/components/TimerDisplay";
import { useLanguage } from "@/lib/i18n";
import type { PlayerPrivateView, PublicRoomView } from "@/lib/types";

interface VotingSectionProps {
  room: PublicRoomView;
  me: PlayerPrivateView | null;
  onVote: (targetPlayerId: string) => Promise<void> | void;
}

export function VotingSection({ room, me, onVote }: VotingSectionProps) {
  const { t, lang } = useLanguage();
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const votingState = room.voting_state;
  const killedId = room.midgame_kill?.player_id;
  const eliminatedSet = new Set(votingState?.eliminated_ids ?? []);
  const tieCandidates = votingState?.is_tiebreaker
    ? new Set(votingState.candidates ?? [])
    : null;

  const voteDelayHint =
    lang === "en"
      ? "Tap a suspect to cast your secret vote — please wait 1–2 seconds after clicking for the confirmation to appear."
      : lang === "zh"
      ? "点击嫌疑人进行秘密投票，点击后请稍候 1–2 秒等待状态更新。"
      : "แตะเลือกผู้ต้องสงสัยเพื่อโหวตลับ (กดแล้วรอประมาณ 1–2 วินาที ระบบจะอัปเดตสถานะโหวตให้ครับ)";

  const savingVoteLabel =
    lang === "en" ? "Submitting vote..." : lang === "zh" ? "正在提交投票..." : "กำลังบันทึกโหวต...";

  async function handleClick(targetId: string) {
    if (submittingId) return;
    setSubmittingId(targetId);
    try {
      await onVote(targetId);
    } finally {
      setSubmittingId(null);
    }
  }

  return (
    <section className="rounded-3xl border border-emerald-500/30 bg-emerald-950/15 p-6 backdrop-blur-xl">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-emerald-300">
          <Vote className="h-5 w-5" />
          <h2 className="text-lg font-bold">{t.voteTitle}</h2>
          {votingState && votingState.total_rounds === 2 && (
            <span className="rounded-lg border border-rose-500/30 bg-rose-500/15 px-2.5 py-0.5 text-xs font-semibold text-rose-200">
              {t.voteRoundLabel} {votingState.round} / {votingState.total_rounds}
            </span>
          )}
        </div>
        {votingState?.is_tiebreaker && votingState.tiebreaker_ends_at && (
          <TimerDisplay gameEndsAt={votingState.tiebreaker_ends_at} />
        )}
      </div>

      <p className="mb-4 text-xs text-zinc-400">{voteDelayHint}</p>

      {votingState?.is_tiebreaker && (
        <div className="mb-4 flex items-center gap-2 rounded-2xl border border-amber-400/40 bg-amber-500/15 px-4 py-3 text-xs font-semibold text-amber-200">
          <Scale className="h-4 w-4 shrink-0" />
          <span>{votingState.last_round_message || t.tiebreakerBanner}</span>
        </div>
      )}

      {!votingState?.is_tiebreaker && votingState?.last_round_message && (
        <div className="mb-4 rounded-2xl border border-indigo-400/30 bg-indigo-500/15 px-4 py-3 text-xs font-medium text-indigo-200">
          {votingState.last_round_message}
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
        {room.players.map((p) => {
          const isSelf = me?.id === p.id;
          const isSelected = me?.voted_for_id === p.id;
          const isSubmitting = submittingId === p.id;
          const isEliminated = eliminatedSet.has(p.id);
          const isKilled = p.id === killedId;
          const isNotTieCandidate = Boolean(tieCandidates && !tieCandidates.has(p.id));
          const disabled =
            !me ||
            isSelf ||
            isEliminated ||
            isKilled ||
            isNotTieCandidate ||
            Boolean(submittingId);

          return (
            <button
              key={p.id}
              disabled={disabled}
              onClick={() => handleClick(p.id)}
              className={`rounded-2xl border p-4 text-left transition ${
                isSelected || isSubmitting
                  ? "border-emerald-400 bg-emerald-500/20"
                  : isEliminated || isKilled
                  ? "border-rose-500/20 bg-rose-950/20 opacity-50"
                  : "border-white/10 bg-black/40 hover:border-white/25"
              } disabled:cursor-not-allowed disabled:opacity-45`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-white">{p.name}</span>
                {isEliminated ? (
                  <span className="rounded bg-rose-500/20 px-1.5 py-0.5 text-[10px] text-rose-300">
                    {t.eliminatedTag}
                  </span>
                ) : isKilled ? (
                  <span className="inline-flex items-center gap-1 rounded bg-rose-500/20 px-1.5 py-0.5 text-[10px] text-rose-300">
                    <Skull className="h-3 w-3" /> {t.killedTag}
                  </span>
                ) : (
                  p.has_voted && (
                    <span className="text-[11px] text-emerald-400">{t.votedBadge}</span>
                  )
                )}
              </div>
              <div className="mt-1 text-xs text-zinc-400">
                {p.role} • {p.item}
              </div>
              {isSubmitting ? (
                <div className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  <span>{savingVoteLabel}</span>
                </div>
              ) : (
                isSelected && (
                  <div className="mt-2 text-xs font-semibold text-emerald-300">
                    {t.youChoseThis}
                  </div>
                )
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}
