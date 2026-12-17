"use client";

import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  Check,
  Clock,
  Copy,
  MoreHorizontal,
  Play,
  QrCode,
  RotateCcw,
  Settings2,
  Skull,
  Sparkles,
  X,
} from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import type { GameDifficulty, GameStatus, GameTone, PublicRoomView } from "@/lib/types";

interface HostPanelProps {
  room: PublicRoomView;
  roomUrl: string;
  isHost: boolean;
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
  onKickPlayer: (playerId: string) => void;
  onCloseRoom: () => void;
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
  isHost,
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
  onKickPlayer,
  onCloseRoom,
  onUpdateSettings,
}: HostPanelProps) {
  const { t } = useLanguage();
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showQr, setShowQr] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [showKickList, setShowKickList] = useState(false);

  const closeLabel = t.closeLabel;
  const hostMenuLabel = t.hostMenuLabel;

  function handleCopyLink() {
    if (!roomUrl) return;
    navigator.clipboard.writeText(roomUrl);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 1500);
  }

  if (room.status === "GENERATING") return null;

  if (room.status === "LOBBY") {
    return (
      <>
        <section className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-400/20 bg-gradient-to-br from-amber-500/[0.06] to-zinc-900/60 p-3.5 backdrop-blur-xl">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-200">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
              {t.hostPanel}
            </span>

            {roomUrl && (
              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-white/10"
              >
                {copiedUrl ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                    <span>{t.copiedLink}</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t.copyLink}</span>
                  </>
                )}
              </button>
            )}

            {roomUrl && (
              <button
                type="button"
                onClick={() => setShowQr(true)}
                aria-label="QR Code"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-white/10"
              >
                <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
                <span>QR</span>
              </button>
            )}

            {isHost && (
              <button
                type="button"
                onClick={() => setShowSettings(true)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-white/10"
              >
                <Settings2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.roomSettingsTitle}</span>
              </button>
            )}
          </div>

          {isHost && (
            <button
              type="button"
              onClick={onStartGame}
              disabled={busyAction || room.players.length < 3}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-rose-600 to-rose-500 px-4 py-2 text-xs font-semibold text-white shadow-md shadow-rose-600/20 transition hover:brightness-110 disabled:opacity-40"
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {busyAction ? t.startingGame : `${t.startGame} (${room.players.length}/3+)`}
              </span>
            </button>
          )}
        </section>

        {/* Settings Sheet / Modal */}
        {showSettings && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={t.roomSettingsTitle}
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4"
            onClick={() => setShowSettings(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="ui-pop-in max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-t-3xl border border-white/15 bg-[#12121a] p-5 shadow-2xl sm:rounded-3xl"
            >
              <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-white">{t.roomSettingsTitle}</span>
                  {settingsSaved && (
                    <span className="text-xs font-medium text-emerald-400">{t.settingsSaved}</span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setShowSettings(false)}
                  aria-label={closeLabel}
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-zinc-400 hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <div className="mb-1.5 text-xs font-medium text-zinc-300">{t.locationLabel}</div>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={locationDraft}
                      onChange={(e) => setLocationDraft(e.target.value)}
                      placeholder={t.locationPlaceholder}
                      className="w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-xs text-white focus:border-rose-500/50 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (locationDraft.trim()) {
                          onUpdateSettings({ location: locationDraft.trim() });
                        }
                      }}
                      className="shrink-0 rounded-xl border border-white/10 bg-white/10 px-3 py-2 text-xs font-medium text-white hover:bg-white/15"
                    >
                      {t.applySettings}
                    </button>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {t.presets.map((loc) => (
                      <button
                        key={loc}
                        type="button"
                        onClick={() => onUpdateSettings({ location: loc })}
                        className={`rounded-lg px-2.5 py-1 text-[11px] transition ${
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
                  <div className="mb-1.5 text-xs font-medium text-zinc-300">{t.difficultyLabel}</div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(["easy", "medium", "hard", "extreme"] as GameDifficulty[]).map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => onUpdateSettings({ difficulty: d })}
                        className={`rounded-xl border px-3 py-2 text-xs font-medium transition ${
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
                  <div className="mb-1.5 text-xs font-medium text-zinc-300">{t.toneLabel}</div>
                  <div className="flex gap-1.5">
                    {(["chaotic_funny", "serious", "horror"] as GameTone[]).map((toneKey) => (
                      <button
                        key={toneKey}
                        type="button"
                        onClick={() => onUpdateSettings({ tone: toneKey })}
                        className={`flex-1 rounded-xl border px-2 py-2 text-xs font-medium transition ${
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

                <div className="space-y-2 border-t border-white/10 pt-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs text-zinc-400">{t.murdererCountLabel}:</span>
                    <button
                      type="button"
                      onClick={() => setMurdererCount(1)}
                      className={`rounded-xl border px-3 py-1 text-xs font-medium transition ${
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
                      className={`rounded-xl border px-3 py-1 text-xs font-medium transition ${
                        murdererCount === 2 && room.players.length >= 8
                          ? "border-rose-500/70 bg-rose-500/15 text-rose-200"
                          : "border-white/10 bg-black/40 text-zinc-400 hover:text-zinc-200"
                      } disabled:opacity-40`}
                    >
                      {t.twoMurderers}
                    </button>
                  </div>

                  {murdererCount === 2 && (
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs text-zinc-400">{t.killerModeLabel}:</span>
                      <button
                        type="button"
                        onClick={() => setKillersKnowEachOther(true)}
                        className={`rounded-xl border px-2.5 py-1 text-xs font-medium transition ${
                          killersKnowEachOther
                            ? "border-indigo-400/70 bg-indigo-500/20 text-indigo-200"
                            : "border-white/10 bg-black/40 text-zinc-400 hover:text-zinc-200"
                        }`}
                      >
                        {t.killersKnowMode}
                      </button>
                      <button
                        type="button"
                        onClick={() => setKillersKnowEachOther(false)}
                        className={`rounded-xl border px-2.5 py-1 text-xs font-medium transition ${
                          !killersKnowEachOther
                            ? "border-rose-500/70 bg-rose-500/20 text-rose-200"
                            : "border-white/10 bg-black/40 text-zinc-400 hover:text-zinc-200"
                        }`}
                      >
                        {t.killersBlindMode}
                      </button>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 text-xs text-zinc-400">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      {t.durationLabel}:
                    </span>
                    {[15, 20, 30, 40, 45, 60].map((mins) => (
                      <button
                        key={mins}
                        type="button"
                        onClick={() => onUpdateSettings({ duration_minutes: mins })}
                        className={`rounded-xl border px-2.5 py-1 text-xs font-medium transition ${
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

                {room.players.some((p) => p.score > 0) && (
                  <div className="border-t border-white/10 pt-3">
                    <button
                      type="button"
                      onClick={onResetScores}
                      disabled={busyAction}
                      className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-xs font-medium text-zinc-300 transition hover:bg-white/10 disabled:opacity-40"
                    >
                      {t.resetScoresBtn}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* QR Invite Modal */}
        {showQr && roomUrl && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="QR Code"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 backdrop-blur-sm"
            onClick={() => setShowQr(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="ui-pop-in w-full max-w-sm rounded-3xl border border-white/15 bg-[#12121a] p-6 text-center shadow-2xl"
            >
              <div className="mb-4 flex items-center justify-between">
                <span className="text-sm font-bold text-white">{t.scanQrPrompt}</span>
                <button
                  type="button"
                  onClick={() => setShowQr(false)}
                  aria-label={closeLabel}
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-zinc-400 hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              <div className="mx-auto inline-block rounded-2xl bg-white p-3 shadow-lg">
                <QRCodeSVG value={roomUrl} size={168} />
              </div>
              <p className="mt-3 break-all rounded-xl bg-white/5 px-3 py-2 font-mono text-xs text-emerald-300">
                {roomUrl}
              </p>
              <button
                type="button"
                onClick={handleCopyLink}
                className="mt-3 inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
              >
                {copiedUrl ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                <span>{copiedUrl ? t.copiedLink : t.copyLink}</span>
              </button>
              <p className="mt-2.5 text-xs text-zinc-500">{t.hostCanJoinHint}</p>
            </div>
          </div>
        )}
      </>
    );
  }

  if (!isHost) return null;

  // In-game 1-line Host Bar
  const canMidgameKill =
    (room.status === "PRIVATE_CLUES" ||
      room.status === "INVESTIGATION_2" ||
      room.status === "BRIEFING") &&
    room.players.length >= 8 &&
    !room.midgame_kill;

  return (
    <section className="relative mb-4 flex items-center justify-between gap-2 rounded-2xl border border-amber-400/20 bg-gradient-to-r from-amber-500/[0.06] to-zinc-900/60 px-3.5 py-2 backdrop-blur-xl">
      <div className="flex items-center gap-2 text-xs font-semibold text-amber-200">
        <Sparkles className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
        <span className="hidden sm:inline">{t.hostPanel}</span>
      </div>

      <div className="flex items-center gap-2">
        {(room.status === "BRIEFING" || room.status === "INVESTIGATION_1") && (
          <button
            type="button"
            onClick={() => onSetPhase("PRIVATE_CLUES")}
            disabled={busyAction}
            className="min-h-[44px] rounded-xl border border-indigo-400/30 bg-indigo-500/20 px-3.5 py-1.5 text-xs font-semibold text-indigo-200 transition hover:bg-indigo-500/30"
          >
            {t.givePrivateClues}
          </button>
        )}

        {(room.status === "PRIVATE_CLUES" || room.status === "INVESTIGATION_2") && (
          <button
            type="button"
            onClick={() => onSetPhase("FINAL_CLUE")}
            disabled={busyAction}
            className="min-h-[44px] rounded-xl border border-amber-400/30 bg-amber-500/20 px-3.5 py-1.5 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/30"
          >
            {t.releaseGlobalClues}
          </button>
        )}

        {room.status === "FINAL_CLUE" && (
          <button
            type="button"
            onClick={() => onSetPhase("VOTING")}
            disabled={busyAction}
            className="min-h-[44px] rounded-xl border border-emerald-400/30 bg-emerald-500/20 px-3.5 py-1.5 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/30"
          >
            {t.openVoting}
          </button>
        )}

        {room.status === "VOTING" && (
          <button
            type="button"
            onClick={() => onSetPhase("REVEAL", false)}
            disabled={busyAction}
            className="min-h-[44px] rounded-xl bg-gradient-to-r from-rose-600 to-rose-500 px-3.5 py-1.5 text-xs font-semibold text-white shadow-md shadow-rose-600/20 transition hover:brightness-110"
          >
            {room.voting_state?.total_rounds === 2 && room.voting_state.round === 1
              ? t.closeVoteNext
              : t.closeVoteReveal}
          </button>
        )}

        {room.status === "REVEAL" && (
          <>
            <button
              type="button"
              onClick={() => onSetPhase("LOBBY")}
              disabled={busyAction}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-white/15"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.playAgain}</span>
            </button>
            <button
              type="button"
              onClick={onCloseRoom}
              disabled={busyAction}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-600/20 px-3.5 py-1.5 text-xs font-semibold text-rose-200 transition hover:bg-rose-600/35 disabled:opacity-40"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.closeRoomBtn}</span>
            </button>
          </>
        )}

        {room.status !== "REVEAL" && (
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowMenu((prev) => !prev)}
              aria-expanded={showMenu}
              aria-label={hostMenuLabel}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-white/10 bg-white/5 text-zinc-200 hover:bg-white/10"
            >
              <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
            </button>

            {showMenu && (
              <div className="ui-pop-in absolute right-0 top-full z-40 mt-2 w-56 rounded-2xl border border-white/15 bg-[#12121a] p-2 shadow-2xl">
                <button
                  type="button"
                  onClick={() => setAutoPhase(!autoPhase)}
                  className="flex min-h-[44px] w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium text-zinc-200 hover:bg-white/10"
                >
                  <span className="inline-flex items-center gap-2">
                    <Clock className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                    {autoPhase ? t.autoPhaseOn : t.autoPhaseOff}
                  </span>
                </button>

                {canMidgameKill && (
                  <button
                    type="button"
                    onClick={() => {
                      onTriggerMidgameKill();
                      setShowMenu(false);
                    }}
                    disabled={busyAction}
                    className="flex min-h-[44px] w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium text-rose-300 hover:bg-rose-500/15"
                  >
                    <Skull className="h-3.5 w-3.5" aria-hidden="true" />
                    {t.midgameKillBtn}
                  </button>
                )}

                {room.status !== "VOTING" && (
                  <button
                    type="button"
                    onClick={() => {
                      onSetPhase("VOTING");
                      setShowMenu(false);
                    }}
                    disabled={busyAction}
                    className="flex min-h-[44px] w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium text-emerald-300 hover:bg-emerald-500/15"
                  >
                    {t.openVoting}
                  </button>
                )}

                {room.status === "VOTING" && (
                  <button
                    type="button"
                    onClick={() => {
                      onSetPhase("REVEAL", true);
                      setShowMenu(false);
                    }}
                    disabled={busyAction}
                    className="flex min-h-[44px] w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium text-zinc-200 hover:bg-white/10"
                  >
                    {t.forceRevealBtn}
                  </button>
                )}

                {room.players.some((p) => p.score > 0) && (
                  <button
                    type="button"
                    onClick={() => {
                      onResetScores();
                      setShowMenu(false);
                    }}
                    disabled={busyAction}
                    className="flex min-h-[44px] w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium text-zinc-200 hover:bg-white/10"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    {t.resetScoresBtn}
                  </button>
                )}

                {room.players.length > 0 && (
                  <div className="border-t border-white/10 pt-1 mt-1">
                    <button
                      type="button"
                      onClick={() => setShowKickList((v) => !v)}
                      className="flex min-h-[44px] w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium text-zinc-300 hover:bg-white/10"
                    >
                      <span>{t.kickPlayerLabel}</span>
                      <span>{showKickList ? "−" : "+"}</span>
                    </button>
                    {showKickList && (
                      <div className="max-h-36 space-y-1 overflow-y-auto px-1 pb-1">
                        {room.players.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => {
                              onKickPlayer(p.id);
                              setShowMenu(false);
                            }}
                            className="flex min-h-[36px] w-full items-center justify-between rounded-lg px-2.5 py-1 text-left text-[11px] text-rose-300 hover:bg-rose-500/15"
                          >
                            <span className="truncate">{p.name}</span>
                            <span>{t.kickPlayerLabel}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
