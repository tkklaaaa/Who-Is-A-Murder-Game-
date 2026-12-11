"use client";

import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Check, Clock, Copy, Play, RotateCcw, Skull, Sparkles } from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import type { GameDifficulty, GameStatus, GameTone, PublicRoomView } from "@/lib/types";

interface HostPanelProps {
  room: PublicRoomView;
  roomUrl: string;
  busyAction: boolean;
  locationDraft: string;
  setLocationDraft: (v: string) => void;
  settingsSaved: boolean;
  murdererCount: 1 | 2;
  setMurdererCount: (n: 1 | 2) => void;
  killersKnowEachOther: boolean;
  setKillersKnowEachOther: (v: boolean) => void;
  autoPhase: boolean;
  setAutoPhase: (v: boolean) => void;
  onStartGame: () => void;
  onSetPhase: (status: GameStatus, forceReveal?: boolean) => void;
  onTriggerMidgameKill: () => void;
  onResetScores: () => void;
  onUpdateSettings: (patch: {
    location?: string;
    difficulty?: GameDifficulty;
    tone?: GameTone;
    duration_minutes?: number;
  }) => void;
}

export function HostPanel({
  room,
  roomUrl,
  busyAction,
  locationDraft,
  setLocationDraft,
  settingsSaved,
  murdererCount,
  setMurdererCount,
  killersKnowEachOther,
  setKillersKnowEachOther,
  autoPhase,
  setAutoPhase,
  onStartGame,
  onSetPhase,
  onTriggerMidgameKill,
  onResetScores,
  onUpdateSettings,
}: HostPanelProps) {
  const { t } = useLanguage();
  const [copiedUrl, setCopiedUrl] = useState(false);

  function handleCopyLink() {
    if (!roomUrl) return;
    navigator.clipboard.writeText(roomUrl);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 1500);
  }

  return (
    <section className="mb-6 rounded-3xl border border-amber-400/20 bg-gradient-to-br from-amber-500/[0.06] to-zinc-900/60 p-5 backdrop-blur-xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-amber-200">
          <Sparkles className="h-4 w-4 text-amber-300" />
          <span>{t.hostPanel}</span>
          {room.status !== "LOBBY" && room.status !== "GENERATING" && room.status !== "REVEAL" && (
            <button
              type="button"
              onClick={() => setAutoPhase(!autoPhase)}
              className={`ml-1 inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[10px] font-semibold transition ${
                autoPhase
                  ? "border-emerald-400/50 bg-emerald-500/15 text-emerald-300"
                  : "border-white/15 bg-white/5 text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <Clock className="h-3 w-3" />
              <span>{autoPhase ? t.autoPhaseOn : t.autoPhaseOff}</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {room.status === "LOBBY" && room.players.some((p) => p.score > 0) && (
            <button
              onClick={onResetScores}
              disabled={busyAction}
              className="rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-zinc-300 transition hover:bg-white/10 disabled:opacity-40"
            >
              {t.resetScoresBtn}
            </button>
          )}

          {room.status === "LOBBY" && (
            <button
              onClick={onStartGame}
              disabled={busyAction || room.players.length < 3}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-rose-600 to-rose-500 px-4 py-2 text-xs font-semibold text-white shadow-md shadow-rose-600/20 transition hover:brightness-110 disabled:opacity-40"
            >
              <Play className="h-3.5 w-3.5" />
              {busyAction
                ? t.startingGame
                : `${t.startGame} (${room.players.length}/3+)`}
            </button>
          )}

          {(room.status === "BRIEFING" || room.status === "INVESTIGATION_1") && (
            <button
              onClick={() => onSetPhase("PRIVATE_CLUES")}
              disabled={busyAction}
              className="rounded-xl border border-indigo-400/30 bg-indigo-500/20 px-3.5 py-2 text-xs font-semibold text-indigo-200 transition hover:bg-indigo-500/30"
            >
              {t.givePrivateClues}
            </button>
          )}

          {(room.status === "PRIVATE_CLUES" ||
            room.status === "INVESTIGATION_2" ||
            room.status === "BRIEFING") &&
            room.players.length >= 8 &&
            !room.midgame_kill && (
              <button
                onClick={onTriggerMidgameKill}
                disabled={busyAction}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-600/20 px-3.5 py-2 text-xs font-semibold text-rose-200 transition hover:bg-rose-600/35"
              >
                <Skull className="h-3.5 w-3.5" />
                {t.midgameKillBtn}
              </button>
            )}

          {(room.status === "PRIVATE_CLUES" ||
            room.status === "INVESTIGATION_2" ||
            room.status === "BRIEFING") && (
            <button
              onClick={() => onSetPhase("FINAL_CLUE")}
              disabled={busyAction}
              className="rounded-xl border border-amber-400/30 bg-amber-500/20 px-3.5 py-2 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/30"
            >
              {t.releaseGlobalClues}
            </button>
          )}

          {room.status !== "LOBBY" &&
            room.status !== "GENERATING" &&
            room.status !== "VOTING" &&
            room.status !== "REVEAL" && (
              <button
                onClick={() => onSetPhase("VOTING")}
                disabled={busyAction}
                className="rounded-xl border border-emerald-400/30 bg-emerald-500/20 px-3.5 py-2 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/30"
              >
                {t.openVoting}
              </button>
            )}

          {room.status === "VOTING" && (
            <>
              <button
                onClick={() => onSetPhase("REVEAL", false)}
                disabled={busyAction}
                className="rounded-xl bg-gradient-to-r from-rose-600 to-rose-500 px-4 py-2 text-xs font-semibold text-white shadow-md shadow-rose-600/20 transition hover:brightness-110"
              >
                {room.voting_state?.total_rounds === 2 && room.voting_state.round === 1
                  ? t.closeVoteNext
                  : t.closeVoteReveal}
              </button>
              <button
                onClick={() => onSetPhase("REVEAL", true)}
                disabled={busyAction}
                className="rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-zinc-300 transition hover:bg-white/10"
              >
                {t.forceRevealBtn}
              </button>
            </>
          )}

          {room.status === "REVEAL" && (
            <button
              onClick={() => onSetPhase("LOBBY")}
              disabled={busyAction}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/15"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {t.playAgain}
            </button>
          )}
        </div>
      </div>

      {room.status === "LOBBY" && (
        <div className="mt-4 rounded-2xl border border-white/10 bg-black/30 p-4">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-300">
              {t.roomSettingsTitle}
            </span>
            {settingsSaved && (
              <span className="text-xs font-medium text-emerald-400">
                {t.settingsSaved}
              </span>
            )}
          </div>

          <div className="grid gap-3 md:grid-cols-3">
            <div className="md:col-span-1">
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={locationDraft}
                  onChange={(e) => setLocationDraft(e.target.value)}
                  placeholder={t.locationPlaceholder}
                  className="w-full rounded-xl border border-white/10 bg-black/40 px-3 py-1.5 text-xs text-white focus:border-rose-500/50 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (locationDraft.trim()) {
                      onUpdateSettings({ location: locationDraft.trim() });
                    }
                  }}
                  className="shrink-0 rounded-xl border border-white/10 bg-white/10 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/15"
                >
                  {t.applySettings}
                </button>
              </div>
              <div className="mt-1.5 flex flex-wrap gap-1">
                {t.presets.map((loc) => (
                  <button
                    key={loc}
                    type="button"
                    onClick={() => onUpdateSettings({ location: loc })}
                    className={`rounded-lg px-2 py-0.5 text-[11px] transition ${
                      room.location === loc
                        ? "bg-rose-600 text-white"
                        : "bg-white/5 text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    {loc}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-1 text-[11px] text-zinc-400">{t.difficultyLabel}</div>
              <div className="grid grid-cols-2 gap-1.5">
                {(["easy", "medium", "hard", "extreme"] as GameDifficulty[]).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => onUpdateSettings({ difficulty: d })}
                    className={`rounded-xl border px-2 py-1.5 text-[11px] font-medium transition ${
                      room.difficulty === d
                        ? d === "extreme"
                          ? "border-rose-500/80 bg-rose-600/20 text-rose-200"
                          : "border-amber-400/70 bg-amber-400/15 text-amber-200"
                        : "border-white/10 bg-black/40 text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    {t.difficulties[d].label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-1 text-[11px] text-zinc-400">{t.toneLabel}</div>
              <div className="flex gap-1.5">
                {(["chaotic_funny", "serious", "horror"] as GameTone[]).map((toneKey) => (
                  <button
                    key={toneKey}
                    type="button"
                    onClick={() => onUpdateSettings({ tone: toneKey })}
                    className={`flex-1 rounded-xl border px-2 py-1.5 text-[11px] font-medium transition ${
                      room.tone === toneKey
                        ? "border-rose-500/70 bg-rose-500/15 text-rose-200"
                        : "border-white/10 bg-black/40 text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    {t.tones[toneKey].label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] text-zinc-400">{t.murdererCountLabel}:</span>
              <button
                type="button"
                onClick={() => setMurdererCount(1)}
                className={`rounded-xl border px-3 py-1 text-[11px] font-medium transition ${
                  murdererCount === 1
                    ? "border-rose-500/70 bg-rose-500/15 text-rose-200"
                    : "border-white/10 bg-black/40 text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {t.oneMurderer}
              </button>
              <button
                type="button"
                disabled={room.players.length < 8}
                onClick={() => setMurdererCount(2)}
                className={`rounded-xl border px-3 py-1 text-[11px] font-medium transition ${
                  murdererCount === 2 && room.players.length >= 8
                    ? "border-rose-500/70 bg-rose-500/15 text-rose-200"
                    : "border-white/10 bg-black/40 text-zinc-400 hover:text-zinc-200"
                } disabled:opacity-40`}
              >
                {t.twoMurderers}
              </button>

              <span className="ml-2 text-[11px] text-zinc-400">{t.killerModeLabel}:</span>
              <button
                type="button"
                disabled={murdererCount !== 2}
                onClick={() => setKillersKnowEachOther(true)}
                className={`rounded-xl border px-2.5 py-1 text-[11px] font-medium transition ${
                  killersKnowEachOther && murdererCount === 2
                    ? "border-indigo-400/70 bg-indigo-500/20 text-indigo-200"
                    : "border-white/10 bg-black/40 text-zinc-400 hover:text-zinc-200"
                } disabled:opacity-40`}
              >
                {t.killersKnowMode}
              </button>
              <button
                type="button"
                disabled={murdererCount !== 2}
                onClick={() => setKillersKnowEachOther(false)}
                className={`rounded-xl border px-2.5 py-1 text-[11px] font-medium transition ${
                  !killersKnowEachOther && murdererCount === 2
                    ? "border-rose-500/70 bg-rose-500/20 text-rose-200"
                    : "border-white/10 bg-black/40 text-zinc-400 hover:text-zinc-200"
                } disabled:opacity-40`}
              >
                {t.killersBlindMode}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 text-[11px] text-zinc-400">
                <Clock className="h-3 w-3" />
                {t.durationLabel}:
              </span>
              {[15, 20, 30, 40, 45, 60].map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => onUpdateSettings({ duration_minutes: mins })}
                  className={`rounded-xl border px-2.5 py-1 text-[11px] font-medium transition ${
                    room.duration_minutes === mins
                      ? "border-amber-400/70 bg-amber-400/15 text-amber-200"
                      : "border-white/10 bg-black/40 text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  {mins} {t.minutes}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {room.status === "LOBBY" && roomUrl && (
        <div className="mt-4 flex flex-col items-center gap-4 rounded-2xl border border-white/10 bg-black/40 p-4 sm:flex-row">
          <div className="rounded-2xl bg-white p-2.5 shadow-lg">
            <QRCodeSVG value={roomUrl} size={104} />
          </div>
          <div className="flex-1 text-center sm:text-left">
            <p className="text-sm font-semibold text-white">{t.scanQrPrompt}</p>
            <div className="mt-2 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
              <span className="break-all rounded-lg bg-white/5 px-2.5 py-1 font-mono text-xs text-emerald-300">
                {roomUrl}
              </span>
              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-xs text-zinc-200 hover:bg-white/10"
              >
                {copiedUrl ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-400" /> {t.copiedLink}
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" /> {t.copyLink}
                  </>
                )}
              </button>
            </div>
            <p className="mt-2 text-xs text-zinc-500">{t.hostCanJoinHint}</p>
          </div>
        </div>
      )}
    </section>
  );
}
