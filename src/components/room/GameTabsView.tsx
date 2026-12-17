"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  BookOpen,
  Eye,
  EyeOff,
  FileText,
  KeyRound,
  MapPin,
  ShieldAlert,
  Skull,
  Square,
  Users,
  Volume2,
} from "lucide-react";
import { LocationMap } from "@/components/room/LocationMap";
import { useLanguage } from "@/lib/i18n";
import type { PlayerPrivateView, PublicRoomView } from "@/lib/types";

export type GameTabId = "case" | "map" | "secret" | "notes";

interface GameTabsViewProps {
  room: PublicRoomView;
  me: PlayerPrivateView | null;
  activeTab: GameTabId;
  setActiveTab: (tab: GameTabId) => void;
  notesDraft: string;
  setNotesDraft: (v: string) => void;
  notesSaved: boolean;
  onSaveNotes: () => void;
  hideNotesTab?: boolean;
}

export function GameTabsView({
  room,
  me,
  activeTab,
  setActiveTab,
  notesDraft,
  setNotesDraft,
  notesSaved,
  onSaveNotes,
  hideNotesTab = false,
}: GameTabsViewProps) {
  const { t, lang } = useLanguage();
  const [secretsVisible, setSecretsVisible] = useState(false);
  const [revealRole, setRevealRole] = useState(true);
  const [openCards, setOpenCards] = useState({
    secretPersonality: true,
    initialTestimony: true,
    lateTestimony: false,
    optionalSecret: false,
  });

  // Timeline Voice Narrator Bot (Server Thai/EN/ZH TTS Audio + Web Speech fallback)
  const [isReading, setIsReading] = useState(false);
  const [readingIdx, setReadingIdx] = useState<number | null>(null);
  const [readSpeed, setReadSpeed] = useState<number>(1);
  const readSessionIdRef = useRef(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const readSpeedRef = useRef<number>(1);

  useEffect(() => {
    readSpeedRef.current = readSpeed;
    if (audioRef.current) {
      audioRef.current.playbackRate = readSpeed;
    }
  }, [readSpeed]);

  const killCurrentAudio = useCallback(() => {
    readSessionIdRef.current += 1;
    if (audioRef.current) {
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current.pause();
      audioRef.current.src = "";
      audioRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  const stopReading = useCallback(() => {
    killCurrentAudio();
    setIsReading(false);
    setReadingIdx(null);
  }, [killCurrentAudio]);

  useEffect(() => {
    return () => {
      killCurrentAudio();
    };
  }, [killCurrentAudio]);

  const speakFromIndex = useCallback(
    (startIndex: number, includeVictimIntro = false) => {
      killCurrentAudio();
      const mySessionId = readSessionIdRef.current;
      setIsReading(true);

      const cleanForSpeech = (raw: string) =>
        raw
          .replace(/\s*\(r\d+\)/gi, "")
          .replace(/\s+/g, " ")
          .trim();

      const splitChunks = (text: string, maxLen = 175): string[] => {
        const cleaned = cleanForSpeech(text);
        if (cleaned.length <= maxLen) return cleaned ? [cleaned] : [];
        const chunks: string[] = [];
        let rest = cleaned;
        while (rest.length > maxLen) {
          let cut = rest.lastIndexOf(" ", maxLen);
          if (cut < 60) cut = maxLen;
          chunks.push(rest.slice(0, cut).trim());
          rest = rest.slice(cut).trim();
        }
        if (rest) chunks.push(rest);
        return chunks;
      };

      const queue: Array<{ idx: number; text: string }> = [];
      if (includeVictimIntro && room.victim) {
        const intro = `${t.victimLabel} ${room.victim.name} ${room.victim.description} ${t.deathTimeLabel} ${room.victim.time_of_death} ${t.discoveryTimeLabel} ${room.victim.discovery_time} ${t.bodyConditionLabel} ${room.victim.body_condition}`;
        for (const chunk of splitChunks(intro)) {
          queue.push({ idx: -1, text: chunk });
        }
      }
      for (let i = startIndex; i < room.timeline.length; i++) {
        const item = room.timeline[i];
        const line =
          lang === "th"
            ? `${item.day_label} เวลา ${item.time} ${item.event}`
            : `${item.day_label} ${item.time}. ${item.event}`;
        for (const chunk of splitChunks(line)) {
          queue.push({ idx: i, text: chunk });
        }
      }

      const playNext = (pos: number) => {
        if (readSessionIdRef.current !== mySessionId) return;
        if (pos >= queue.length) {
          setIsReading(false);
          setReadingIdx(null);
          return;
        }
        const entry = queue[pos];
        setReadingIdx(entry.idx);

        const audio = new Audio(
          `/api/tts?lang=${encodeURIComponent(lang)}&text=${encodeURIComponent(entry.text)}`
        );
        audio.playbackRate = readSpeedRef.current;
        audioRef.current = audio;

        audio.onended = () => {
          if (readSessionIdRef.current !== mySessionId) return;
          playNext(pos + 1);
        };
        audio.onerror = () => {
          if (readSessionIdRef.current !== mySessionId) return;
          if (typeof window !== "undefined" && "speechSynthesis" in window) {
            const utter = new SpeechSynthesisUtterance(entry.text);
            utter.lang = lang === "en" ? "en-US" : lang === "zh" ? "zh-CN" : "th-TH";
            utter.rate = readSpeedRef.current;
            utter.onend = () => {
              if (readSessionIdRef.current !== mySessionId) return;
              playNext(pos + 1);
            };
            utter.onerror = () => {
              if (readSessionIdRef.current !== mySessionId) return;
              setIsReading(false);
              setReadingIdx(null);
            };
            window.speechSynthesis.speak(utter);
          } else {
            setIsReading(false);
            setReadingIdx(null);
          }
        };

        audio.play().catch(() => {
          if (readSessionIdRef.current !== mySessionId) return;
          setIsReading(false);
          setReadingIdx(null);
        });
      };

      playNext(0);
    },
    [killCurrentAudio, lang, room.timeline, room.victim, t]
  );

  const readBtnLabel =
    lang === "en" ? "Read Timeline" : lang === "zh" ? "语音播报时间线" : "บอทอ่านไทม์ไลน์";
  const stopBtnLabel = lang === "en" ? "Stop" : lang === "zh" ? "停止播报" : "หยุดอ่าน";

  function toggleCard(key: keyof typeof openCards) {
    setOpenCards((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  return (
    <div className="space-y-5">
      <div
        role="tablist"
        aria-label="Game sections"
        className="fixed inset-x-0 bottom-0 z-30 flex gap-1 border-t border-white/10 bg-[#09090d]/95 px-2 pt-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))] backdrop-blur-xl lg:static lg:rounded-2xl lg:border lg:bg-zinc-900/80 lg:p-1.5 lg:shadow-lg"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "case"}
          onClick={() => setActiveTab("case")}
          className={`flex min-h-[52px] flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-2 py-1.5 text-[11px] font-semibold transition active:scale-[0.98] lg:min-h-[44px] lg:flex-row lg:gap-1.5 lg:text-sm ${
            activeTab === "case"
              ? "bg-white/10 text-white"
              : "text-zinc-400 hover:text-zinc-200"
          }`}
        >
          <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="truncate">{t.tabCase}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "map"}
          onClick={() => setActiveTab("map")}
          className={`flex min-h-[52px] flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-2 py-1.5 text-[11px] font-semibold transition active:scale-[0.98] lg:min-h-[44px] lg:flex-row lg:gap-1.5 lg:text-sm ${
            activeTab === "map"
              ? "bg-white/10 text-white"
              : "text-zinc-400 hover:text-zinc-200"
          }`}
        >
          <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="truncate">{t.tabMap}</span>
        </button>

        {me && (
          <>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "secret"}
              onClick={() => setActiveTab("secret")}
              className={`flex min-h-[52px] flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-2 py-1.5 text-[11px] font-semibold transition active:scale-[0.98] lg:min-h-[44px] lg:flex-row lg:gap-1.5 lg:text-sm ${
                activeTab === "secret"
                  ? "bg-rose-600 text-white shadow-sm shadow-rose-600/30"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <KeyRound className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{t.tabSecret}</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "notes"}
              onClick={() => setActiveTab("notes")}
              className={`flex min-h-[52px] flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-2 py-1.5 text-[11px] font-semibold transition active:scale-[0.98] lg:min-h-[44px] lg:flex-row lg:gap-1.5 lg:text-sm ${
                hideNotesTab ? "lg:hidden" : ""
              } ${
                activeTab === "notes"
                  ? "bg-white/10 text-white"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{t.tabNotes}</span>
            </button>
          </>
        )}
      </div>

      {me && activeTab === "secret" && (
        <div className="space-y-4">
          {/* 1. My Character Info (Always Visible) */}
          <section className="rounded-3xl border border-white/10 bg-zinc-900/60 p-5 backdrop-blur-xl">
            <div className="text-xs font-semibold tracking-wider text-zinc-400 uppercase">
              {t.myCharacterTitle}
            </div>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-lg font-bold text-white">{me.name}</span>
                {me.gender && (
                  <span className="ml-2 rounded-md border border-white/10 bg-white/5 px-1.5 py-0.5 text-[11px] text-zinc-300">
                    {t.genders[me.gender]}
                  </span>
                )}
                <span className="ml-2 text-sm text-zinc-300">({me.role})</span>
              </div>
              <span className="rounded-xl border border-amber-400/25 bg-amber-400/10 px-3 py-1 text-xs font-semibold text-amber-200">
                {t.itemLabel} {me.item}
              </span>
            </div>
            {me.dossier?.public_personality && (
              <p className="mt-2 text-xs leading-relaxed text-zinc-400">
                {me.dossier.public_personality}
              </p>
            )}
          </section>

          {/* Master Privacy Toggle for Role & Dossier */}
          <div className="flex items-center justify-between gap-2 rounded-2xl border border-rose-500/25 bg-rose-950/20 px-4 py-2.5">
            <span className="text-xs font-semibold text-rose-200">{t.secretFolder}</span>
            <button
              type="button"
              aria-pressed={secretsVisible}
              onClick={() => setSecretsVisible((v) => !v)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-white/15"
            >
              {secretsVisible ? (
                <>
                  <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.secretMaskAll}</span>
                </>
              ) : (
                <>
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.secretMaskAll}</span>
                </>
              )}
            </button>
          </div>

          {!secretsVisible ? (
            <button
              type="button"
              onClick={() => setSecretsVisible(true)}
              className="w-full rounded-3xl border border-dashed border-white/15 bg-black/40 p-8 text-center text-sm text-zinc-400 transition hover:border-rose-500/40 hover:text-zinc-200"
            >
              {t.secretMaskedHint}
            </button>
          ) : (
          <>
          {/* 2. Secret Role */}
          <section className="rounded-3xl border border-white/10 bg-zinc-900/60 p-5 backdrop-blur-xl">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-bold text-white uppercase tracking-wide">
                {t.secretRoleTitle}
              </h2>
              <button
                type="button"
                onClick={() => setRevealRole((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-white/10"
              >
                {revealRole ? (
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

            {!revealRole ? (
              <div
                onClick={() => setRevealRole(true)}
                className="cursor-pointer rounded-2xl border border-dashed border-white/15 bg-black/40 p-7 text-center text-sm text-zinc-400 transition hover:border-rose-500/40"
              >
                {t.tapRoleBox}
              </div>
            ) : (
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
                {me.is_murderer && me.co_murderers && me.co_murderers.length > 0 && (
                  <div className="mt-3 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-200">
                    <span className="font-semibold text-rose-300">{t.coMurdererLabel} </span>
                    <span className="font-bold text-white">{me.co_murderers.join(", ")}</span>
                  </div>
                )}
                {me.is_murderer && me.murderer_alibi && (
                  <div className="mt-3 rounded-xl border border-rose-500/20 bg-black/40 p-3.5 text-sm leading-relaxed text-rose-100">
                    <span className="font-semibold text-rose-300">{t.suggestedAlibi} </span>
                    {me.murderer_alibi}
                  </div>
                )}
              </div>
            )}
          </section>

          {/* 3. Private Dossier Cards (Each Independently Toggleable) */}
          <section className="space-y-3 rounded-3xl border border-indigo-400/20 bg-zinc-900/60 p-5 backdrop-blur-xl">
            <h2 className="text-sm font-bold tracking-wide text-indigo-300 uppercase">
              {t.yourPrivateClue}
            </h2>

            {me.dossier?.secret_personality && (
              <div className="rounded-2xl border border-rose-400/20 bg-rose-950/15 p-4">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <div className="text-[11px] font-semibold text-rose-300 uppercase">
                    {t.secretPersonalityLabel}
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleCard("secretPersonality")}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-zinc-200 hover:bg-white/10"
                  >
                    {openCards.secretPersonality ? (
                      <>
                        <EyeOff className="h-3 w-3" /> {t.hideScreen}
                      </>
                    ) : (
                      <>
                        <Eye className="h-3 w-3" /> {t.tapToReveal}
                      </>
                    )}
                  </button>
                </div>
                {openCards.secretPersonality ? (
                  <p className="text-sm leading-relaxed text-zinc-100">
                    {me.dossier.secret_personality}
                  </p>
                ) : (
                  <div
                    onClick={() => toggleCard("secretPersonality")}
                    className="cursor-pointer rounded-xl border border-dashed border-rose-400/25 bg-black/30 py-4 text-center text-xs text-zinc-400 hover:border-rose-400/50"
                  >
                    {t.tapToReveal}
                  </div>
                )}
              </div>
            )}

            {me.dossier?.initial_testimony && (
              <div className="rounded-2xl border border-white/10 bg-black/40 p-4">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <div className="text-[11px] font-semibold text-zinc-300 uppercase">
                    {t.initialTestimonyLabel}
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleCard("initialTestimony")}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-zinc-200 hover:bg-white/10"
                  >
                    {openCards.initialTestimony ? (
                      <>
                        <EyeOff className="h-3 w-3" /> {t.hideScreen}
                      </>
                    ) : (
                      <>
                        <Eye className="h-3 w-3" /> {t.tapToReveal}
                      </>
                    )}
                  </button>
                </div>
                {openCards.initialTestimony ? (
                  <p className="text-sm leading-relaxed text-zinc-100">
                    {me.dossier.initial_testimony}
                  </p>
                ) : (
                  <div
                    onClick={() => toggleCard("initialTestimony")}
                    className="cursor-pointer rounded-xl border border-dashed border-white/15 bg-black/30 py-4 text-center text-xs text-zinc-400 hover:border-white/30"
                  >
                    {t.tapToReveal}
                  </div>
                )}
              </div>
            )}

            <div className="rounded-2xl border border-indigo-400/25 bg-indigo-950/20 p-4">
              <div className="mb-2 flex items-center justify-between gap-2">
                <div className="text-[11px] font-semibold text-indigo-300 uppercase">
                  {t.lateTestimonyLabel}
                </div>
                <button
                  type="button"
                  onClick={() => toggleCard("lateTestimony")}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-zinc-200 hover:bg-white/10"
                >
                  {openCards.lateTestimony ? (
                    <>
                      <EyeOff className="h-3 w-3" /> {t.hideScreen}
                    </>
                  ) : (
                    <>
                      <Eye className="h-3 w-3" /> {t.tapToReveal}
                    </>
                  )}
                </button>
              </div>
              {openCards.lateTestimony ? (
                me.dossier?.late_testimony || me.private_clue ? (
                  <p className="text-sm leading-relaxed text-zinc-100">
                    {me.dossier?.late_testimony || me.private_clue}
                  </p>
                ) : (
                  <p className="text-sm text-zinc-400">{t.noPrivateClueYet}</p>
                )
              ) : (
                <div
                  onClick={() => toggleCard("lateTestimony")}
                  className="cursor-pointer rounded-xl border border-dashed border-indigo-400/25 bg-black/30 py-4 text-center text-xs text-zinc-400 hover:border-indigo-400/50"
                >
                  {t.tapToReveal}
                </div>
              )}
            </div>

            {me.dossier?.optional_secret && (
              <div className="rounded-2xl border border-amber-400/25 bg-amber-950/15 p-4">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <div className="text-[11px] font-semibold text-amber-300 uppercase">
                    {t.optionalSecretLabel}
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleCard("optionalSecret")}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-zinc-200 hover:bg-white/10"
                  >
                    {openCards.optionalSecret ? (
                      <>
                        <EyeOff className="h-3 w-3" /> {t.hideScreen}
                      </>
                    ) : (
                      <>
                        <Eye className="h-3 w-3" /> {t.tapToReveal}
                      </>
                    )}
                  </button>
                </div>
                {openCards.optionalSecret ? (
                  <p className="text-sm leading-relaxed text-amber-100">
                    {me.dossier.optional_secret}
                  </p>
                ) : (
                  <div
                    onClick={() => toggleCard("optionalSecret")}
                    className="cursor-pointer rounded-xl border border-dashed border-amber-400/25 bg-black/30 py-4 text-center text-xs text-zinc-400 hover:border-amber-400/50"
                  >
                    {t.tapToReveal}
                  </div>
                )}
              </div>
            )}
          </section>
          </>
          )}

          {/* 4. All Suspects Roster */}
          <section className="rounded-3xl border border-white/10 bg-zinc-900/60 p-5 backdrop-blur-xl">
            <div className="mb-3 flex items-center gap-2 text-sm font-bold text-white">
              <Users className="h-4 w-4 text-zinc-400" />
              <span>
                {t.allSuspectsTitle} ({room.players.length})
              </span>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {room.players.map((p) => {
                const isMe = p.id === me.id;
                const isSilenced = room.midgame_kill?.player_id === p.id;
                return (
                  <div
                    key={p.id}
                    className={`flex items-center justify-between rounded-2xl border px-3.5 py-2.5 text-xs ${
                      isSilenced
                        ? "border-rose-500/30 bg-rose-950/20 opacity-75"
                        : isMe
                        ? "border-emerald-500/40 bg-emerald-950/20"
                        : "border-white/5 bg-black/30"
                    }`}
                  >
                    <div>
                      <span className="font-bold text-white">{p.name}</span>
                      {p.gender && (
                        <span className="ml-1.5 rounded border border-white/10 bg-white/5 px-1.5 py-0.5 text-[10px] text-zinc-300">
                          {t.genders[p.gender]}
                        </span>
                      )}
                      {isMe && (
                        <span className="ml-1.5 rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] text-emerald-300">
                          {t.youBadge}
                        </span>
                      )}
                      {isSilenced && (
                        <span className="ml-1.5 rounded bg-rose-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-rose-300">
                          Silenced
                        </span>
                      )}
                      <div className="mt-0.5 text-[11px] text-zinc-400">{p.role}</div>
                      {p.public_personality && (
                        <div className="mt-0.5 text-[11px] text-zinc-500">
                          {p.public_personality}
                        </div>
                      )}
                    </div>
                    <span className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-amber-200">
                      {p.item}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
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

      {activeTab === "map" && (
        <div className="space-y-4">
          {room.location_map && room.location_map.rooms.length > 0 ? (
            <LocationMap
              map={room.location_map}
              players={room.players}
              location={room.location}
            />
          ) : (
            <div className="rounded-3xl border border-white/10 bg-zinc-900/60 p-8 text-center text-sm text-zinc-400">
              {t.mapTitle}
            </div>
          )}
        </div>
      )}

      {activeTab === "case" && (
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
              <div className="grid gap-3 sm:grid-cols-2">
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
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-white">{t.timelineTitle}</h2>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex rounded-xl border border-white/10 bg-black/40 p-0.5 text-[11px]">
                    {[1, 1.25, 1.5].map((spd) => (
                      <button
                        key={spd}
                        type="button"
                        onClick={() => setReadSpeed(spd)}
                        className={`rounded-lg px-2 py-1 font-mono font-semibold transition ${
                          readSpeed === spd
                            ? "bg-white/15 text-white"
                            : "text-zinc-400 hover:text-zinc-200"
                        }`}
                      >
                        {spd}x
                      </button>
                    ))}
                  </div>
                  {isReading ? (
                    <button
                      type="button"
                      onClick={stopReading}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-rose-500"
                    >
                      <Square className="h-3 w-3 fill-current" />
                      <span>{stopBtnLabel}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => speakFromIndex(0, true)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-400/40 bg-indigo-600/20 px-3.5 py-1.5 text-xs font-semibold text-indigo-200 transition hover:bg-indigo-600/35"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      <span>{readBtnLabel}</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="relative space-y-4 border-l border-white/10 pl-5">
                {room.timeline.map((item, idx) => {
                  const isActive = isReading && readingIdx === idx;
                  return (
                    <div
                      key={idx}
                      onClick={() => speakFromIndex(idx, false)}
                      className={`relative cursor-pointer rounded-xl px-2.5 py-1.5 transition ${
                        isActive
                          ? "bg-indigo-500/20 ring-1 ring-indigo-400/50"
                          : "hover:bg-white/[0.03]"
                      }`}
                    >
                      <span
                        className={`absolute -left-[25px] top-2.5 h-2.5 w-2.5 rounded-full border-2 border-[#09090d] ${
                          isActive ? "scale-125 bg-indigo-400" : "bg-rose-500"
                        }`}
                      />
                      <div className="flex flex-wrap items-baseline gap-2">
                        <span className="font-mono text-xs font-bold text-rose-400">
                          {item.time}
                        </span>
                        <span className="text-[11px] text-zinc-500">{item.day_label}</span>
                        {isActive && (
                          <Volume2 className="h-3 w-3 animate-pulse text-indigo-300" />
                        )}
                      </div>
                      <p className="mt-0.5 text-sm leading-relaxed text-zinc-200">{item.event}</p>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
