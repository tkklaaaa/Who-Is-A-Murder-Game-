"use client";

import { BookOpen, Eye, EyeOff, FileText, KeyRound, ShieldAlert, Skull } from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import type { PlayerPrivateView, PublicRoomView } from "@/lib/types";

interface GameTabsViewProps {
  room: PublicRoomView;
  me: PlayerPrivateView | null;
  activeTab: "secret" | "timeline" | "notes";
  setActiveTab: (tab: "secret" | "timeline" | "notes") => void;
  revealSecretCard: boolean;
  setRevealSecretCard: (fn: (v: boolean) => boolean) => void;
  notesDraft: string;
  setNotesDraft: (v: string) => void;
  notesSaved: boolean;
  onSaveNotes: () => void;
}

export function GameTabsView({
  room,
  me,
  activeTab,
  setActiveTab,
  revealSecretCard,
  setRevealSecretCard,
  notesDraft,
  setNotesDraft,
  notesSaved,
  onSaveNotes,
}: GameTabsViewProps) {
  const { t } = useLanguage();

  return (
    <div className="space-y-6">
      {me && (
        <div className="flex gap-1.5 rounded-2xl border border-white/10 bg-zinc-900/70 p-1.5 backdrop-blur-xl">
          <button
            onClick={() => setActiveTab("timeline")}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-semibold transition sm:text-sm ${
              activeTab === "timeline"
                ? "bg-white/10 text-white"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            <BookOpen className="h-4 w-4" />
            {t.tabTimeline}
          </button>
          <button
            onClick={() => setActiveTab("secret")}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-semibold transition sm:text-sm ${
              activeTab === "secret"
                ? "bg-rose-600 text-white shadow-sm shadow-rose-600/30"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            <KeyRound className="h-4 w-4" />
            {t.tabSecret}
          </button>
          <button
            onClick={() => setActiveTab("notes")}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-semibold transition sm:text-sm ${
              activeTab === "notes"
                ? "bg-white/10 text-white"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            <FileText className="h-4 w-4" />
            {t.tabNotes}
          </button>
        </div>
      )}

      {me && activeTab === "secret" && (
        <section className="rounded-3xl border border-white/10 bg-zinc-900/60 p-6 backdrop-blur-xl">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-bold text-white">
              {t.secretFolder} ({me.name})
            </h2>
            <button
              onClick={() => setRevealSecretCard((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-white/10"
            >
              {revealSecretCard ? (
                <>
                  <EyeOff className="h-3.5 w-3.5" /> {t.hideScreen}
                </>
              ) : (
                <>
                  <Eye className="h-3.5 w-3.5" /> {t.tapToReveal}
                </>
              )}
            </button>
          </div>

          {!revealSecretCard ? (
            <div
              onClick={() => setRevealSecretCard(() => true)}
              className="cursor-pointer rounded-2xl border border-dashed border-white/15 bg-black/40 p-12 text-center text-sm text-zinc-400 transition hover:border-rose-500/40"
            >
              {t.tapSecretBox}
            </div>
          ) : (
            <div className="space-y-4">
              <div
                className={`rounded-2xl border p-5 ${
                  me.is_murderer
                    ? "border-rose-500/40 bg-rose-950/30"
                    : "border-emerald-500/30 bg-emerald-950/20"
                }`}
              >
                <div className="flex items-center gap-2.5 text-lg font-bold">
                  {me.is_murderer ? (
                    <>
                      <Skull className="h-6 w-6 text-rose-400" />
                      <span className="text-rose-300">{t.youAreMurderer}</span>
                    </>
                  ) : (
                    <>
                      <ShieldAlert className="h-6 w-6 text-emerald-400" />
                      <span className="text-emerald-300">{t.youAreInnocent}</span>
                    </>
                  )}
                </div>
                {me.is_murderer && me.murderer_alibi && (
                  <div className="mt-3 rounded-xl border border-rose-500/20 bg-black/40 p-3.5 text-sm leading-relaxed text-rose-100">
                    <span className="font-semibold text-rose-300">{t.suggestedAlibi} </span>
                    {me.murderer_alibi}
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-indigo-400/25 bg-indigo-950/20 p-5">
                <div className="mb-1.5 text-xs font-semibold tracking-wider text-indigo-300 uppercase">
                  {t.yourPrivateClue}
                </div>
                {me.private_clue ? (
                  <p className="text-sm leading-relaxed text-zinc-100">{me.private_clue}</p>
                ) : (
                  <p className="text-sm text-zinc-400">{t.noPrivateClueYet}</p>
                )}
              </div>
            </div>
          )}
        </section>
      )}

      {me && activeTab === "notes" && (
        <section className="rounded-3xl border border-white/10 bg-zinc-900/60 p-6 backdrop-blur-xl">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-bold text-white">{t.notesTitle}</h2>
            {notesSaved && <span className="text-xs text-emerald-400">{t.saved}</span>}
          </div>
          <textarea
            rows={7}
            value={notesDraft}
            onChange={(e) => setNotesDraft(e.target.value)}
            onBlur={onSaveNotes}
            placeholder={t.notesPlaceholder}
            className="w-full rounded-2xl border border-white/10 bg-black/40 p-4 text-sm text-white placeholder-zinc-600 focus:border-rose-500/50 focus:outline-none"
          />
          <button
            onClick={onSaveNotes}
            className="mt-3 rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-xs font-semibold text-white hover:bg-white/10"
          >
            {t.saveNotes}
          </button>
        </section>
      )}

      {(!me || activeTab === "timeline") && (
        <div className="space-y-6">
          {room.victim && (
            <section className="rounded-3xl border border-rose-500/25 bg-zinc-900/60 p-6 backdrop-blur-xl">
              <div className="mb-2 flex items-center gap-2 text-rose-400">
                <Skull className="h-5 w-5" />
                <h2 className="text-lg font-bold text-white">
                  {t.victimLabel} <span className="text-rose-400">{room.victim.name}</span>
                </h2>
              </div>
              <p className="text-sm text-zinc-300">{room.victim.description}</p>
              <div className="mt-4 grid gap-3 text-xs sm:grid-cols-3">
                <div className="rounded-2xl border border-white/5 bg-black/40 p-3.5">
                  <div className="text-zinc-400">{t.deathTimeLabel}</div>
                  <div className="mt-1 font-mono text-sm font-bold text-rose-300">
                    {room.victim.time_of_death}
                  </div>
                </div>
                <div className="rounded-2xl border border-white/5 bg-black/40 p-3.5">
                  <div className="text-zinc-400">{t.discoveryTimeLabel}</div>
                  <div className="mt-1 font-mono text-sm font-bold text-white">
                    {room.victim.discovery_time}
                  </div>
                </div>
                <div className="rounded-2xl border border-white/5 bg-black/40 p-3.5">
                  <div className="text-zinc-400">{t.bodyConditionLabel}</div>
                  <div className="mt-1 leading-relaxed font-medium text-zinc-200">
                    {room.victim.body_condition}
                  </div>
                </div>
              </div>
            </section>
          )}

          {room.global_clues.length > 0 && (
            <section className="rounded-3xl border border-amber-400/25 bg-amber-500/[0.04] p-6 backdrop-blur-xl">
              <h2 className="mb-4 text-lg font-bold text-amber-200">{t.globalCluesTitle}</h2>
              <div className="grid gap-3 sm:grid-cols-3">
                {room.global_clues.map((c, idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl border border-amber-400/15 bg-black/40 p-4"
                  >
                    <div className="text-sm font-bold text-amber-200">{c.title}</div>
                    <p className="mt-1.5 text-xs leading-relaxed text-zinc-300">{c.detail}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {room.timeline.length > 0 && (
            <section className="rounded-3xl border border-white/10 bg-zinc-900/60 p-6 backdrop-blur-xl">
              <h2 className="mb-5 text-lg font-bold text-white">{t.timelineTitle}</h2>
              <div className="relative space-y-4 border-l border-white/10 pl-5">
                {room.timeline.map((item, idx) => (
                  <div key={idx} className="relative">
                    <span className="absolute -left-[25px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-[#09090d] bg-rose-500" />
                    <div className="flex flex-wrap items-baseline gap-2">
                      <span className="font-mono text-xs font-bold text-rose-400">
                        {item.time}
                      </span>
                      <span className="text-[11px] text-zinc-500">{item.day_label}</span>
                    </div>
                    <p className="mt-0.5 text-sm leading-relaxed text-zinc-200">{item.event}</p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
