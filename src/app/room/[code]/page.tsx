"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { AlertTriangle, Skull, Sparkles } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { TimerDisplay } from "@/components/TimerDisplay";
import { FloatingChat } from "@/components/room/FloatingChat";
import { GameTabsView } from "@/components/room/GameTabsView";
import { HostPanel } from "@/components/room/HostPanel";
import { LobbyView } from "@/components/room/LobbyView";
import { RevealSection } from "@/components/room/RevealSection";
import { VoiceChannel } from "@/components/room/VoiceChannel";
import { VotingSection } from "@/components/room/VotingSection";
import { useLanguage } from "@/lib/i18n";
import type {
  GameDifficulty,
  GameStatus,
  GameTone,
  PlayerGender,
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

  const [joining, setJoining] = useState(false);
  const [activeTab, setActiveTab] = useState<"secret" | "timeline" | "notes">("timeline");
  const [notesDraft, setNotesDraft] = useState("");
  const [notesSaved, setNotesSaved] = useState(false);
  const [busyAction, setBusyAction] = useState(false);
  const [locationDraft, setLocationDraft] = useState("");
  const [settingsSaved, setSettingsSaved] = useState(false);
  const [murdererCount, setMurdererCount] = useState<1 | 2>(1);
  const [killersKnowEachOther, setKillersKnowEachOther] = useState(true);
  const [autoPhase, setAutoPhase] = useState(true);
  const autoTriggerBusyRef = useRef(false);
  const [lastWordsDraft, setLastWordsDraft] = useState("");
  const [sendingLastWords, setSendingLastWords] = useState(false);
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
      if (data.status === "LOBBY") {
        setMurdererCount(data.players.length >= 8 ? 2 : 1);
      }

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

  const isPlaying = Boolean(
    room && room.status !== "LOBBY" && room.status !== "REVEAL" && (me || hostToken)
  );

  useEffect(() => {
    if (!isPlaying) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isPlaying]);

  // Host Auto-Phase Timer Scheduler (exact 40-min schedule, scaled proportionally for other durations)
  useEffect(() => {
    if (!hostToken || !autoPhase || !room || !room.game_ends_at) return;
    if (
      room.status === "LOBBY" ||
      room.status === "GENERATING" ||
      room.status === "VOTING" ||
      room.status === "REVEAL"
    ) {
      return;
    }

    const totalSec = Math.max(60, room.duration_minutes * 60);
    const endsAtMs = new Date(room.game_ends_at).getTime();

    const checkSchedule = async () => {
      if (autoTriggerBusyRef.current) return;
      const remainingSec = Math.max(0, (endsAtMs - Date.now()) / 1000);
      const elapsedSec = totalSec - remainingSec;

      const privateClueAt = totalSec * (15 / 40); // Min 15 of 40
      const midgameKillAt = totalSec * (20 / 40); // Min 20 of 40
      const finalClueLeft = totalSec * (10 / 40); // Last 10 min of 40
      const votingLeft = totalSec * (5 / 40); // Last 5 min of 40

      let body: Record<string, unknown> | null = null;
      if (remainingSec <= votingLeft) {
        body = { status: "VOTING" };
      } else if (remainingSec <= finalClueLeft && room.status !== "FINAL_CLUE") {
        body = { status: "FINAL_CLUE" };
      } else if (
        room.players.length >= 8 &&
        !room.midgame_kill &&
        elapsedSec >= midgameKillAt
      ) {
        body = { trigger_midgame_kill: true };
      } else if (
        (room.status === "BRIEFING" || room.status === "INVESTIGATION_1") &&
        elapsedSec >= privateClueAt
      ) {
        body = { status: "PRIVATE_CLUES" };
      }

      if (!body) return;
      autoTriggerBusyRef.current = true;
      try {
        const res = await fetch(`/api/rooms/${code}/phase`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-host-token": hostToken,
          },
          body: JSON.stringify(body),
        });
        if (res.ok) {
          await fetchState();
        }
      } catch {
        // retry on next tick
      } finally {
        autoTriggerBusyRef.current = false;
      }
    };

    checkSchedule();
    const id = setInterval(checkSchedule, 2000);
    return () => clearInterval(id);
  }, [
    hostToken,
    autoPhase,
    room,
    code,
    fetchState,
  ]);

  async function handleJoin(payload: {
    name: string;
    role: string;
    item: string;
    gender: PlayerGender;
    personality: string;
  }) {
    setError(null);
    setJoining(true);
    try {
      const res = await fetch(`/api/rooms/${code}/join`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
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
        body: JSON.stringify({
          language: lang,
          murdererCount,
          killersKnowEachOther,
        }),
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

  async function handleSetPhase(status: GameStatus, forceReveal = false) {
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
        body: JSON.stringify({ status, force_reveal: forceReveal || undefined }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update phase");
      if (status === "LOBBY") {
        setNotesDraft("");
        setLastWordsDraft("");
      }
      await fetchState();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
    } finally {
      setBusyAction(false);
    }
  }

  async function handleTriggerMidgameKill() {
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
        body: JSON.stringify({ trigger_midgame_kill: true }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to trigger mid-game kill");
      await fetchState();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
    } finally {
      setBusyAction(false);
    }
  }

  async function handleSubmitLastWords(e: React.FormEvent) {
    e.preventDefault();
    if (!playerToken || !lastWordsDraft.trim() || sendingLastWords) return;
    setError(null);
    setSendingLastWords(true);
    try {
      const res = await fetch(`/api/rooms/${code}/me`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-player-token": playerToken,
        },
        body: JSON.stringify({ last_words: lastWordsDraft.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to send last words");
      setLastWordsDraft("");
      await fetchState();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
    } finally {
      setSendingLastWords(false);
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

  async function handleResetScores() {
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
        body: JSON.stringify({ reset_scores: true }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to reset scores");
      await fetchState();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
    } finally {
      setBusyAction(false);
    }
  }

  async function handleUpdateSettings(patch: {
    location?: string;
    difficulty?: GameDifficulty;
    tone?: GameTone;
    duration_minutes?: number;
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

  async function handleUpdateCharacter(payload: {
    name: string;
    role: string;
    item: string;
    gender: PlayerGender;
    personality: string;
  }) {
    if (!playerToken) return;
    setError(null);
    const res = await fetch(`/api/rooms/${code}/me`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        "x-player-token": playerToken,
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Failed to update character");
      throw new Error(data.error || "Failed to update character");
    }
    await fetchState();
  }

  async function handleKickPlayer(playerId: string) {
    if (!hostToken) return;
    setError(null);
    const res = await fetch(`/api/rooms/${code}/phase`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-host-token": hostToken,
      },
      body: JSON.stringify({ kick_player_id: playerId }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Failed to remove player");
      return;
    }
    await fetchState();
  }

  async function handleSendChat(text: string, recipientName?: string | null) {
    setError(null);
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (playerToken) headers["x-player-token"] = playerToken;
    if (hostToken) headers["x-host-token"] = hostToken;

    const res = await fetch(`/api/rooms/${code}/chat`, {
      method: "POST",
      headers,
      body: JSON.stringify({ text, recipient_name: recipientName ?? null }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Failed to send message");
      return;
    }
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
  const isKilledMidgame = Boolean(
    me &&
      room.midgame_kill?.player_id === me.id &&
      room.status !== "REVEAL" &&
      room.status !== "LOBBY"
  );

  return (
    <div className="min-h-screen pb-16">
      <Navbar showHomeLink confirmLeave={Boolean((me || isHost) && room.status !== "REVEAL")} />

      <main className="mx-auto max-w-5xl px-4 py-6">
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

        <VoiceChannel
          roomCode={room.code}
          displayName={me ? me.name : isHost ? "Host" : "Guest"}
          forceMuted={isKilledMidgame}
        />

        {error && (
          <div className="mb-5 rounded-2xl border border-rose-500/30 bg-rose-950/50 px-4 py-3 text-sm text-rose-200">
            {error}
          </div>
        )}

        {isHost && (
          <HostPanel
            room={room}
            roomUrl={roomUrl}
            busyAction={busyAction}
            locationDraft={locationDraft}
            setLocationDraft={setLocationDraft}
            settingsSaved={settingsSaved}
            murdererCount={murdererCount}
            setMurdererCount={setMurdererCount}
            killersKnowEachOther={killersKnowEachOther}
            setKillersKnowEachOther={setKillersKnowEachOther}
            autoPhase={autoPhase}
            setAutoPhase={setAutoPhase}
            onStartGame={handleStartGame}
            onSetPhase={handleSetPhase}
            onTriggerMidgameKill={handleTriggerMidgameKill}
            onResetScores={handleResetScores}
            onUpdateSettings={handleUpdateSettings}
          />
        )}

        {room.status === "LOBBY" && (
          <LobbyView
            room={room}
            me={me}
            isHost={isHost}
            joining={joining}
            onJoin={handleJoin}
            onUpdateCharacter={handleUpdateCharacter}
            onKickPlayer={handleKickPlayer}
          />
        )}

        {room.status === "GENERATING" && (
          <div className="rounded-3xl border border-white/10 bg-zinc-900/50 p-14 text-center backdrop-blur-xl">
            <Sparkles className="mx-auto mb-3 h-10 w-10 animate-pulse text-rose-400" />
            <h2 className="text-xl font-bold text-white">{t.generatingTitle}</h2>
            <p className="mt-2 text-sm text-zinc-400">
              {t.generatingSub} {room.location}
            </p>
          </div>
        )}

        {room.status !== "LOBBY" && room.status !== "GENERATING" && (
          <div className="space-y-6">
            {room.midgame_kill && (
              <section className="rounded-3xl border border-rose-500/45 bg-gradient-to-br from-rose-950/50 to-zinc-900/80 p-5 backdrop-blur-xl">
                <div className="flex items-center gap-2.5 text-rose-400">
                  <Skull className="h-5 w-5 shrink-0 animate-pulse" />
                  <h2 className="text-base font-bold text-white">{t.midgameKillTitle}</h2>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-rose-100">
                  {room.midgame_kill.incident_text}
                </p>
                <p className="mt-1.5 text-xs text-zinc-400">
                  <span className="font-semibold text-rose-300">
                    {room.midgame_kill.player_name}
                  </span>{" "}
                  {t.midgameKillSub}
                </p>

                {room.midgame_kill.last_words ? (
                  <div className="mt-3 rounded-2xl border border-amber-400/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-100">
                    <span className="font-semibold text-amber-300">{t.lastWordsLabel} </span>
                    &ldquo;{room.midgame_kill.last_words}&rdquo;
                  </div>
                ) : (
                  me?.id === room.midgame_kill.player_id && (
                    <form
                      onSubmit={handleSubmitLastWords}
                      className="mt-3 flex flex-wrap gap-2"
                    >
                      <input
                        type="text"
                        maxLength={160}
                        value={lastWordsDraft}
                        onChange={(e) => setLastWordsDraft(e.target.value)}
                        placeholder={t.lastWordsPlaceholder}
                        className="min-w-[200px] flex-1 rounded-xl border border-amber-400/30 bg-black/50 px-3.5 py-2 text-xs text-white placeholder-zinc-500 focus:border-amber-400 focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={sendingLastWords || !lastWordsDraft.trim()}
                        className="rounded-xl bg-amber-500 px-4 py-2 text-xs font-semibold text-black transition hover:bg-amber-400 disabled:opacity-40"
                      >
                        {t.sendLastWordsBtn}
                      </button>
                    </form>
                  )
                )}
              </section>
            )}

            <GameTabsView
              room={room}
              me={me}
              activeTab={activeTab}
              setActiveTab={setActiveTab}
              notesDraft={notesDraft}
              setNotesDraft={setNotesDraft}
              notesSaved={notesSaved}
              onSaveNotes={handleSaveNotes}
            />

            {room.status === "VOTING" && (
              <VotingSection room={room} me={me} onVote={handleVote} />
            )}

            {room.status === "REVEAL" && <RevealSection room={room} />}
          </div>
        )}
      </main>

      <FloatingChat
        publicMessages={room.chat_messages}
        directMessages={me?.direct_messages ?? []}
        players={room.players}
        myName={me ? me.name : isHost ? "Host" : undefined}
        canSend={Boolean(me || isHost)}
        isSilenced={isKilledMidgame}
        onSend={handleSendChat}
      />
    </div>
  );
}
