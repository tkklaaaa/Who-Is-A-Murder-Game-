"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import {
  AlertTriangle,
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  FileText,
  KeyRound,
  Play,
  RotateCcw,
  ShieldAlert,
  Skull,
  Sparkles,
  Users,
  Vote,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { TimerDisplay } from "@/components/TimerDisplay";
import { useLanguage } from "@/lib/i18n";
import type {
  GameDifficulty,
  GameStatus,
  GameTone,
  PlayerPrivateView,
  PublicRoomView,
} from "@/lib/types";

export default function RoomPage() {
  const params = useParams<{ code: string }>();
  const router = useRouter();
  const { t, lang } = useLanguage();
  const code = String(params.code || "").toUpperCase();

  const [room, setRoom] = useState<PublicRoomView | null>(null);
  const [me, setMe] = useState<PlayerPrivateView | null>(null);
  const [hostToken, setHostToken] = useState<string | null>(null);
  const [playerToken, setPlayerToken] = useState<string | null>(null);

  // Join form
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [item, setItem] = useState("");
  const [joining, setJoining] = useState(false);

  // Player UI state
  const [activeTab, setActiveTab] = useState<"secret" | "timeline" | "notes">("timeline");
  const [revealSecretCard, setRevealSecretCard] = useState(false);
  const [notesDraft, setNotesDraft] = useState("");
  const [notesSaved, setNotesSaved] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [busyAction, setBusyAction] = useState(false);
  const [locationDraft, setLocationDraft] = useState("");
  const [settingsSaved, setSettingsSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [roomUrl, setRoomUrl] = useState("");

  useEffect(() => {
    setHostToken(localStorage.getItem(`host_token_${code}`));
    setPlayerToken(localStorage.getItem(`player_token_${code}`));
    const isLocalhost =
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1";
    if (isLocalhost && room?.lan_ip) {
      const port = window.location.port ? `:${window.location.port}` : "";
      setRoomUrl(`${window.location.protocol}//${room.lan_ip}${port}/room/${code}`);
    } else {
      setRoomUrl(window.location.href);
    }
  }, [code, room?.lan_ip]);

  const fetchState = useCallback(async () => {
    try {
      const res = await fetch(`/api/rooms/${code}`, { cache: "no-store" });
      if (res.status === 404) {
        setError("Room not found");
        return;
      }
      if (!res.ok) return;
      const data = (await res.json()) as PublicRoomView;
      setRoom(data);
      setLocationDraft((prev) => (prev === "" ? data.location : prev));

      const pToken = localStorage.getItem(`player_token_${code}`);
      if (pToken) {
        const meRes = await fetch(`/api/rooms/${code}/me`, {
          headers: { "x-player-token": pToken },
          cache: "no-store",
        });
        if (meRes.ok) {
          const meData = (await meRes.json()) as PlayerPrivateView;
          setMe(meData);
          setNotesDraft((prev) => (prev === "" && meData.notes ? meData.notes : prev));
        }
      }
    } catch {
      // ignore transient poll errors
    }
  }, [code]);

  useEffect(() => {
    fetchState();
    const id = setInterval(fetchState, 2000);
    return () => clearInterval(id);
  }, [fetchState]);

  async function handleJoin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setJoining(true);
    try {
      const res = await fetch(`/api/rooms/${code}/join`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, role, item }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to join");

      localStorage.setItem(`player_token_${code}`, data.player_token);
      setPlayerToken(data.player_token);
      await fetchState();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
    } finally {
      setJoining(false);
    }
  }

  async function handleStartGame() {
    if (!hostToken) return;
    setError(null);
    setBusyAction(true);
    try {
      const res = await fetch(`/api/rooms/${code}/start`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-host-token": hostToken,
        },
        body: JSON.stringify({ language: lang }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to start");
      await fetchState();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
    } finally {
      setBusyAction(false);
    }
  }

  async function handleSetPhase(status: GameStatus) {
    if (!hostToken) return;
    setError(null);
    setBusyAction(true);
    try {
      const res = await fetch(`/api/rooms/${code}/phase`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-host-token": hostToken,
        },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update phase");
      if (status === "LOBBY") {
        setRevealSecretCard(false);
        setNotesDraft("");
      }
      await fetchState();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
    } finally {
      setBusyAction(false);
    }
  }

  async function handleSaveNotes() {
    if (!playerToken) return;
    await fetch(`/api/rooms/${code}/me`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        "x-player-token": playerToken,
      },
      body: JSON.stringify({ notes: notesDraft }),
    });
    setNotesSaved(true);
    setTimeout(() => setNotesSaved(false), 1500);
  }

  async function handleVote(targetPlayerId: string) {
    if (!playerToken) return;
    setError(null);
    const res = await fetch(`/api/rooms/${code}/vote`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-player-token": playerToken,
      },
      body: JSON.stringify({ target_player_id: targetPlayerId }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Vote failed");
      return;
    }
    await fetchState();
  }

  function handleCopyLink() {
    if (!roomUrl) return;
    navigator.clipboard.writeText(roomUrl);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 1500);
  }

  async function handleUpdateSettings(patch: {
    location?: string;
    difficulty?: GameDifficulty;
    tone?: GameTone;
  }) {
    if (!hostToken) return;
    setError(null);
    const res = await fetch(`/api/rooms/${code}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        "x-host-token": hostToken,
      },
      body: JSON.stringify(patch),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Failed to update settings");
      return;
    }
    if (patch.location) setLocationDraft(patch.location);
    setSettingsSaved(true);
    setTimeout(() => setSettingsSaved(false), 1500);
    await fetchState();
  }

  if (error && !room) {
    return (
      <div className="min-h-screen">
        <Navbar showHomeLink />
        <main className="mx-auto flex min-h-[75vh] max-w-md flex-col items-center justify-center px-4 text-center">
          <AlertTriangle className="mb-3 h-10 w-10 text-rose-500" />
          <p className="mb-5 text-zinc-200">{error}</p>
          <button
            onClick={() => router.push("/")}
            className="rounded-2xl border border-white/10 bg-white/5 px-6 py-2.5 text-sm font-medium text-white hover:bg-white/10"
          >
            {t.backHome}
          </button>
        </main>
      </div>
    );
  }

  if (!room) {
    return (
      <div className="min-h-screen">
        <Navbar showHomeLink />
        <main className="flex min-h-[75vh] items-center justify-center text-sm text-zinc-400">
          {t.loadingRoom} {code}...
        </main>
      </div>
    );
  }

  const isHost = Boolean(hostToken);

  return (
    <div className="min-h-screen pb-16">
      <Navbar showHomeLink />

      <main className="mx-auto max-w-5xl px-4 py-6">
        {/* Room Status Header */}
        <header className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-white/10 bg-zinc-900/50 p-5 backdrop-blur-xl">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-xl border border-rose-500/30 bg-rose-500/15 px-3 py-1 font-mono text-sm font-bold tracking-wider text-rose-300">
                {room.code}
              </span>
              <span className="rounded-xl border border-white/10 bg-white/5 px-3 py-1 text-xs text-zinc-200">
                {room.location}
              </span>
              <span className="rounded-xl border border-amber-400/20 bg-amber-400/10 px-3 py-1 text-xs text-amber-200">
                {t.difficulties[room.difficulty]?.label ?? room.difficulty}
              </span>
            </div>
            <div className="mt-2.5 flex items-center gap-2 text-sm">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              <span className="text-zinc-400">{t.statusPrefix}</span>
              <span className="font-semibold text-white">{t.statuses[room.status]}</span>
            </div>
          </div>

          <TimerDisplay gameEndsAt={room.game_ends_at} />
        </header>

        {error && (
          <div className="mb-5 rounded-2xl border border-rose-500/30 bg-rose-950/50 px-4 py-3 text-sm text-rose-200">
            {error}
          </div>
        )}

        {/* HOST CONTROL PANEL */}
        {isHost && (
          <section className="mb-6 rounded-3xl border border-amber-400/20 bg-gradient-to-br from-amber-500/[0.06] to-zinc-900/60 p-5 backdrop-blur-xl">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-amber-200">
                <Sparkles className="h-4 w-4 text-amber-300" />
                <span>{t.hostPanel}</span>
              </div>

              <div className="flex flex-wrap gap-2">
                {room.status === "LOBBY" && (
                  <button
                    onClick={handleStartGame}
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
                    onClick={() => handleSetPhase("PRIVATE_CLUES")}
                    disabled={busyAction}
                    className="rounded-xl border border-indigo-400/30 bg-indigo-500/20 px-3.5 py-2 text-xs font-semibold text-indigo-200 transition hover:bg-indigo-500/30"
                  >
                    {t.givePrivateClues}
                  </button>
                )}

                {(room.status === "PRIVATE_CLUES" ||
                  room.status === "INVESTIGATION_2" ||
                  room.status === "BRIEFING") && (
                  <button
                    onClick={() => handleSetPhase("FINAL_CLUE")}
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
                      onClick={() => handleSetPhase("VOTING")}
                      disabled={busyAction}
                      className="rounded-xl border border-emerald-400/30 bg-emerald-500/20 px-3.5 py-2 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/30"
                    >
                      {t.openVoting}
                    </button>
                  )}

                {room.status === "VOTING" && (
                  <button
                    onClick={() => handleSetPhase("REVEAL")}
                    disabled={busyAction}
                    className="rounded-xl bg-gradient-to-r from-rose-600 to-rose-500 px-4 py-2 text-xs font-semibold text-white shadow-md shadow-rose-600/20 transition hover:brightness-110"
                  >
                    {t.closeVoteReveal}
                  </button>
                )}

                {room.status === "REVEAL" && (
                  <button
                    onClick={() => handleSetPhase("LOBBY")}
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
                  {/* Location */}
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
                            handleUpdateSettings({ location: locationDraft.trim() });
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
                          onClick={() => handleUpdateSettings({ location: loc })}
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

                  {/* Difficulty */}
                  <div>
                    <div className="mb-1 text-[11px] text-zinc-400">{t.difficultyLabel}</div>
                    <div className="flex gap-1.5">
                      {(["easy", "medium", "hard"] as GameDifficulty[]).map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => handleUpdateSettings({ difficulty: d })}
                          className={`flex-1 rounded-xl border px-2 py-1.5 text-[11px] font-medium transition ${
                            room.difficulty === d
                              ? "border-amber-400/70 bg-amber-400/15 text-amber-200"
                              : "border-white/10 bg-black/40 text-zinc-400 hover:text-zinc-200"
                          }`}
                        >
                          {t.difficulties[d].label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Tone */}
                  <div>
                    <div className="mb-1 text-[11px] text-zinc-400">{t.toneLabel}</div>
                    <div className="flex gap-1.5">
                      {(["chaotic_funny", "serious", "horror"] as GameTone[]).map((toneKey) => (
                        <button
                          key={toneKey}
                          type="button"
                          onClick={() => handleUpdateSettings({ tone: toneKey })}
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
        )}

        {/* LOBBY: JOIN FORM + PLAYER ROSTER */}
        {room.status === "LOBBY" && (
          <div className="grid gap-6 md:grid-cols-2">
            {!me ? (
              <form
                onSubmit={handleJoin}
                className="rounded-3xl border border-white/10 bg-zinc-900/50 p-6 backdrop-blur-xl"
              >
                <h2 className="mb-4 text-lg font-bold text-white">{t.createCharTitle}</h2>
                <div className="space-y-4">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                      {t.charNameLabel}
                    </label>
                    <input
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder={t.charNamePlaceholder}
                      className="w-full rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 focus:border-emerald-500/60 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                      {t.charRoleLabel}
                    </label>
                    <input
                      required
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                      placeholder={t.charRolePlaceholder}
                      className="w-full rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 focus:border-emerald-500/60 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                      {t.charItemLabel}
                    </label>
                    <input
                      required
                      value={item}
                      onChange={(e) => setItem(e.target.value)}
                      placeholder={t.charItemPlaceholder}
                      className="w-full rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 focus:border-emerald-500/60 focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={joining}
                    className="w-full rounded-2xl bg-emerald-600 py-3 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-50"
                  >
                    {joining ? t.joiningBtn : t.joinRoomBtn}
                  </button>
                </div>
              </form>
            ) : (
              <div className="flex flex-col justify-center rounded-3xl border border-emerald-500/30 bg-emerald-950/20 p-6 backdrop-blur-xl">
                <div className="mb-3 flex items-center gap-2 text-emerald-400">
                  <CheckCircle2 className="h-5 w-5" />
                  <h2 className="font-bold">{t.joinedTitle}</h2>
                </div>
                <p className="text-sm text-zinc-300">
                  {t.characterLabel} <span className="font-bold text-white">{me.name}</span> ({me.role})
                </p>
                <p className="mt-1 text-sm text-zinc-300">
                  {t.itemLabel} <span className="font-semibold text-amber-300">{me.item}</span>
                </p>
                <p className="mt-4 text-xs text-zinc-400">{t.waitHostHint}</p>
              </div>
            )}

            {/* Player Roster */}
            <div className="rounded-3xl border border-white/10 bg-zinc-900/50 p-6 backdrop-blur-xl">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-lg font-bold text-white">
                  <Users className="h-5 w-5 text-zinc-400" />
                  {t.playersInRoom} ({room.players.length})
                </h2>
              </div>
              {room.players.length === 0 ? (
                <p className="text-sm text-zinc-500">{t.noPlayersYet}</p>
              ) : (
                <ul className="space-y-2">
                  {room.players.map((p) => (
                    <li
                      key={p.id}
                      className="flex items-center justify-between rounded-2xl border border-white/5 bg-black/30 px-4 py-3 text-sm"
                    >
                      <div>
                        <span className="font-semibold text-white">{p.name}</span>
                        <span className="ml-2 text-xs text-zinc-400">({p.role})</span>
                      </div>
                      <div className="flex items-center gap-2">
                        {p.score > 0 && (
                          <span className="rounded-lg bg-emerald-500/15 px-2 py-0.5 text-xs font-semibold text-emerald-300">
                            {p.score} {t.pts}
                          </span>
                        )}
                        <span className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-0.5 text-xs text-amber-200">
                          {p.item}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        {/* GENERATING */}
        {room.status === "GENERATING" && (
          <div className="rounded-3xl border border-white/10 bg-zinc-900/50 p-14 text-center backdrop-blur-xl">
            <Sparkles className="mx-auto mb-3 h-10 w-10 animate-pulse text-rose-400" />
            <h2 className="text-xl font-bold text-white">{t.generatingTitle}</h2>
            <p className="mt-2 text-sm text-zinc-400">
              {t.generatingSub} {room.location}
            </p>
          </div>
        )}

        {/* ACTIVE GAME & REVEAL */}
        {room.status !== "LOBBY" && room.status !== "GENERATING" && (
          <div className="space-y-6">
            {/* Player Mobile Navigation Tabs */}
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

            {/* SECRET TAB */}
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
                    onClick={() => setRevealSecretCard(true)}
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

            {/* NOTES TAB */}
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
                  onBlur={handleSaveNotes}
                  placeholder={t.notesPlaceholder}
                  className="w-full rounded-2xl border border-white/10 bg-black/40 p-4 text-sm text-white placeholder-zinc-600 focus:border-rose-500/50 focus:outline-none"
                />
                <button
                  onClick={handleSaveNotes}
                  className="mt-3 rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-xs font-semibold text-white hover:bg-white/10"
                >
                  {t.saveNotes}
                </button>
              </section>
            )}

            {/* TIMELINE & CASE BRIEF */}
            {(!me || activeTab === "timeline") && (
              <div className="space-y-6">
                {room.victim && (
                  <section className="rounded-3xl border border-rose-500/25 bg-zinc-900/60 p-6 backdrop-blur-xl">
                    <div className="mb-2 flex items-center gap-2 text-rose-400">
                      <Skull className="h-5 w-5" />
                      <h2 className="text-lg font-bold text-white">
                        {t.victimLabel}{" "}
                        <span className="text-rose-400">{room.victim.name}</span>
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
                    <h2 className="mb-4 text-lg font-bold text-amber-200">
                      {t.globalCluesTitle}
                    </h2>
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
                          <p className="mt-0.5 text-sm leading-relaxed text-zinc-200">
                            {item.event}
                          </p>
                        </div>
                      ))}
                    </div>
                  </section>
                )}
              </div>
            )}

            {/* VOTING SECTION */}
            {room.status === "VOTING" && (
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
                        onClick={() => handleVote(p.id)}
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
            )}

            {/* REVEAL SECTION */}
            {room.status === "REVEAL" && room.solution && (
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
                      {room.solution.vote_result.murderer_caught
                        ? t.innocentWin
                        : t.murdererWin}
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
                    <span className="text-rose-400">
                      {room.solution.ground_truth.murderer_name}
                    </span>
                  </h2>
                </div>

                <div className="space-y-3 text-sm text-zinc-200">
                  <div className="rounded-2xl border border-white/10 bg-black/40 p-4">
                    <div className="text-xs font-semibold text-rose-300 uppercase">
                      {t.motiveLabel}
                    </div>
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
                    const votedTarget = room.players.find((t) => t.id === p.voted_for_id);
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
            )}
          </div>
        )}
      </main>
    </div>
  );
}
