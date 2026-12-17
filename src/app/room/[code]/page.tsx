"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { AlertTriangle, BellRing, Skull, Sparkles, X } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { TimerDisplay } from "@/components/TimerDisplay";
import { FloatingChat } from "@/components/room/FloatingChat";
import { GameTabsView, type GameTabId } from "@/components/room/GameTabsView";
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
  const [activeTab, setActiveTab] = useState<GameTabId>("case");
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
  const [phasePopup, setPhasePopup] = useState<{
    title: string;
    desc: string;
    tone: "rose" | "indigo" | "amber" | "emerald";
    kind: "toast" | "modal";
    actionTab?: "case" | "secret";
  } | null>(null);
  const [showCluesInEndPhase, setShowCluesInEndPhase] = useState(false);
  const prevStatusRef = useRef<GameStatus | null>(null);
  const prevKillIdRef = useRef<string | null>(null);
  const prevVoteKeyRef = useRef<string | null>(null);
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

  // Trigger dramatic status pop-up whenever game phase, mid-game kill, or vote round changes
  useEffect(() => {
    if (!room) return;

    const prevStatus = prevStatusRef.current;
    const prevKillId = prevKillIdRef.current;
    const voteKey = room.voting_state
      ? `${room.voting_state.round}:${room.voting_state.is_tiebreaker}`
      : "";
    const prevVoteKey = prevVoteKeyRef.current;

    prevStatusRef.current = room.status;
    prevKillIdRef.current = room.midgame_kill?.player_id ?? null;
    prevVoteKeyRef.current = voteKey;

    // Skip on initial page load
    if (prevStatus === null) return;

    if (room.midgame_kill && room.midgame_kill.player_id !== prevKillId) {
      setPhasePopup({
        title: t.midgameKillTitle,
        desc: `${room.midgame_kill.player_name} ${t.midgameKillSub}`,
        tone: "rose",
        kind: "modal",
        actionTab: "case",
      });
      return;
    }

    if (room.status === "VOTING" && voteKey && prevVoteKey && voteKey !== prevVoteKey) {
      if (room.voting_state?.is_tiebreaker) {
        setPhasePopup({
          title: t.tiebreakerBanner,
          desc: room.voting_state.last_round_message || "",
          tone: "amber",
          kind: "modal",
        });
        return;
      }
      if (room.voting_state?.round === 2) {
        setPhasePopup({
          title: `${t.voteRoundLabel} 2 / 2`,
          desc: room.voting_state.last_round_message || "",
          tone: "emerald",
          kind: "modal",
        });
        return;
      }
    }

    if (room.status !== prevStatus && room.status !== "GENERATING" && room.status !== "LOBBY") {
      if (room.status === "PRIVATE_CLUES") {
        setPhasePopup({
          title: t.statuses.PRIVATE_CLUES,
          desc:
            lang === "en"
              ? "Check 'Secret' tab for your mid-game testimony!"
              : lang === "zh"
              ? "请前往“机密”查看你的中期补充证词！"
              : "เปิดดูคำให้การภายหลัง (กลางเกม) ได้ที่แท็บ 'บทลับ'",
          tone: "indigo",
          kind: "modal",
          actionTab: "secret",
        });
      } else if (room.status === "FINAL_CLUE") {
        setPhasePopup({
          title: t.statuses.FINAL_CLUE,
          desc:
            lang === "en"
              ? "Final global clues have been unlocked in 'Case'."
              : lang === "zh"
              ? "最终公共线索已在“案情”解锁！"
              : "เปิดคำใบ้รวมช่วงท้ายแล้ว ดูได้ที่แท็บ 'คดี'",
          tone: "amber",
          kind: "toast",
          actionTab: "case",
        });
      } else if (room.status === "VOTING") {
        setShowCluesInEndPhase(false);
        setPhasePopup({
          title: t.statuses.VOTING,
          desc:
            lang === "en"
              ? "Cast your secret vote now!"
              : lang === "zh"
              ? "请立刻投出你怀疑的凶手！"
              : "ถึงเวลาโหวตลับ! เลือกผู้ต้องสงสัยได้เลย",
          tone: "emerald",
          kind: "modal",
        });
      } else if (room.status === "REVEAL") {
        setShowCluesInEndPhase(false);
        setPhasePopup({
          title: t.statuses.REVEAL,
          desc:
            lang === "en"
              ? "The truth has been revealed!"
              : lang === "zh"
              ? "真相已揭晓！"
              : "ปิดโหวตแล้ว! ดูเฉลยฆาตกรตัวจริงได้เลย",
          tone: "rose",
          kind: "modal",
        });
      } else if (room.status === "BRIEFING" || room.status === "INVESTIGATION_1" || room.status === "INVESTIGATION_2") {
        setPhasePopup({
          title: t.statuses[room.status],
          desc:
            lang === "en"
              ? "Check the Case and Secret tabs for updates."
              : lang === "zh"
              ? "请查看案情与机密标签页。"
              : "ดูไทม์ไลน์และข้อมูลได้ที่แท็บ 'คดี' และ 'บทลับ'",
          tone: "rose",
          kind: "toast",
          actionTab: "case",
        });
      }
    }
  }, [room, lang, t]);

  // Auto-dismiss phase popup after 6 seconds
  useEffect(() => {
    if (!phasePopup) return;
    const timer = setTimeout(() => setPhasePopup(null), 6000);
    return () => clearTimeout(timer);
  }, [phasePopup]);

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

  async function handleCloseRoom() {
    if (!hostToken) return;
    setError(null);
    setBusyAction(true);
    try {
      const res = await fetch(`/api/rooms/${code}`, {
        method: "DELETE",
        headers: { "x-host-token": hostToken },
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Failed to close room");
      }
      localStorage.removeItem(`host_token_${code}`);
      localStorage.removeItem(`player_token_${code}`);
      router.push("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
      setBusyAction(false);
    }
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
    <div className="min-h-screen pb-28 sm:pb-24">
      <Navbar showHomeLink confirmLeave={Boolean((me || isHost) && room.status !== "REVEAL")} />

      {/* Sticky Game Bar: Phase + Code + Timer + Compact Voice */}
      <div
        data-testid="sticky-game-bar"
        className="sticky top-16 z-20 border-b border-white/10 bg-[#09090d]/85 backdrop-blur-xl"
      >
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-3 py-2 sm:px-4">
          <div className="flex min-w-0 items-center gap-2">
            <span className="shrink-0 rounded-lg border border-rose-500/30 bg-rose-500/15 px-2 py-1 font-mono text-xs font-bold tracking-wider text-rose-300">
              {room.code}
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
                <span className="truncate">{t.statuses[room.status]}</span>
              </div>
              <div className="truncate text-[11px] text-zinc-400">
                {room.location} · {t.difficulties[room.difficulty]?.label ?? room.difficulty}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <TimerDisplay
              compact
              gameEndsAt={
                room.status === "VOTING" &&
                room.voting_state?.is_tiebreaker &&
                room.voting_state.tiebreaker_ends_at
                  ? room.voting_state.tiebreaker_ends_at
                  : room.game_ends_at
              }
            />
            <VoiceChannel
              compact
              roomCode={room.code}
              displayName={me ? me.name : isHost ? "Host" : "Guest"}
              forceMuted={isKilledMidgame}
            />
          </div>
        </div>
      </div>

      <main className="mx-auto max-w-5xl px-4 py-5">

        {error && (
          <div className="mb-5 rounded-2xl border border-rose-500/30 bg-rose-950/50 px-4 py-3 text-sm text-rose-200">
            {error}
          </div>
        )}

        {(isHost || room.status === "LOBBY") && (
          <HostPanel
            room={room}
            roomUrl={roomUrl}
            isHost={isHost}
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
            onKickPlayer={handleKickPlayer}
            onCloseRoom={handleCloseRoom}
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
          <div className="lg:grid lg:grid-cols-12 lg:items-start lg:gap-6">
            <div className="space-y-5 lg:col-span-8">
              {room.midgame_kill && (
                <section className="rounded-3xl border border-rose-500/45 bg-gradient-to-br from-rose-950/50 to-zinc-900/80 p-5 backdrop-blur-xl">
                  <div className="flex items-center gap-2.5 text-rose-400">
                    <Skull className="h-5 w-5 shrink-0 animate-pulse" aria-hidden="true" />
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

                  {isKilledMidgame && (
                    <div className="mt-2.5 rounded-xl border border-rose-400/30 bg-rose-500/15 px-3.5 py-2 text-xs font-medium text-rose-100">
                      {t.silencedSelfNotice}
                    </div>
                  )}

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
                          className="min-h-[44px] rounded-xl bg-amber-500 px-4 py-2 text-xs font-semibold text-black transition hover:bg-amber-400 disabled:opacity-40"
                        >
                          {t.sendLastWordsBtn}
                        </button>
                      </form>
                    )
                  )}
                </section>
              )}

              {(room.status === "VOTING" || room.status === "REVEAL") && (
                <div className="flex items-center justify-between gap-2 rounded-2xl border border-white/10 bg-zinc-900/60 px-4 py-2.5">
                  <span className="text-xs font-semibold text-zinc-300">
                    {t.statuses[room.status]}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowCluesInEndPhase((v) => !v)}
                    className="min-h-[44px] rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/10"
                  >
                    {showCluesInEndPhase
                      ? room.status === "VOTING"
                        ? t.openVoting
                        : t.statuses.REVEAL
                      : t.reviewCluesBtn}
                  </button>
                </div>
              )}

              {(room.status !== "VOTING" && room.status !== "REVEAL") || showCluesInEndPhase ? (
                <GameTabsView
                  room={room}
                  me={me}
                  activeTab={activeTab}
                  setActiveTab={setActiveTab}
                  notesDraft={notesDraft}
                  setNotesDraft={setNotesDraft}
                  notesSaved={notesSaved}
                  onSaveNotes={handleSaveNotes}
                  hideNotesTab
                />
              ) : room.status === "VOTING" ? (
                <VotingSection room={room} me={me} onVote={handleVote} />
              ) : (
                <RevealSection room={room} />
              )}
            </div>

            {/* Desktop Right Rail: Pinned Notes + Inline Chat */}
            <aside
              data-testid="desktop-right-rail"
              className="hidden space-y-5 lg:sticky lg:top-32 lg:col-span-4 lg:block"
            >
              {me && (
                <section className="rounded-3xl border border-white/10 bg-zinc-900/60 p-4 backdrop-blur-xl">
                  <div className="mb-2 flex items-center justify-between">
                    <h2 className="text-sm font-bold text-white">{t.notesTitle}</h2>
                    {notesSaved && <span className="text-xs text-emerald-400">{t.saved}</span>}
                  </div>
                  <textarea
                    rows={4}
                    value={notesDraft}
                    onChange={(e) => setNotesDraft(e.target.value)}
                    onBlur={handleSaveNotes}
                    placeholder={t.notesPlaceholder}
                    className="w-full rounded-2xl border border-white/10 bg-black/40 p-3 text-xs text-white placeholder-zinc-600 focus:border-rose-500/50 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleSaveNotes}
                    className="mt-2 min-h-[36px] rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/10"
                  >
                    {t.saveNotes}
                  </button>
                </section>
              )}

              <FloatingChat
                inline
                publicMessages={room.chat_messages}
                directMessages={me?.direct_messages ?? []}
                players={room.players}
                myName={me ? me.name : isHost ? "Host" : undefined}
                canSend={Boolean(me || isHost)}
                isSilenced={isKilledMidgame}
                onSend={handleSendChat}
              />
            </aside>
          </div>
        )}
      </main>

      <FloatingChat
        hasBottomBar={room.status !== "LOBBY" && room.status !== "GENERATING"}
        publicMessages={room.chat_messages}
        directMessages={me?.direct_messages ?? []}
        players={room.players}
        myName={me ? me.name : isHost ? "Host" : undefined}
        canSend={Boolean(me || isHost)}
        isSilenced={isKilledMidgame}
        onSend={handleSendChat}
      />

      {/* Routine Phase Toast (non-blocking) */}
      {phasePopup && phasePopup.kind === "toast" && (
        <div
          role="status"
          aria-live="polite"
          className="ui-pop-in fixed right-4 top-32 z-40 w-[calc(100vw-2rem)] max-w-sm rounded-2xl border border-white/15 bg-[#12121a]/95 p-3.5 shadow-2xl backdrop-blur-xl"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <BellRing className="h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
              <div>
                <div className="text-xs font-bold text-white">{phasePopup.title}</div>
                {phasePopup.desc && (
                  <p className="mt-0.5 text-[11px] text-zinc-300">{phasePopup.desc}</p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setPhasePopup(null)}
              aria-label="Dismiss"
              className="rounded-lg p-1 text-zinc-400 hover:bg-white/10 hover:text-white"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Major Event Modal */}
      {phasePopup && phasePopup.kind === "modal" && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 px-4 backdrop-blur-sm"
          onClick={() => setPhasePopup(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`ui-pop-in w-full max-w-sm rounded-3xl border bg-[#12121a] p-6 shadow-2xl ${
              phasePopup.tone === "rose"
                ? "border-rose-500/50"
                : phasePopup.tone === "indigo"
                ? "border-indigo-400/50"
                : phasePopup.tone === "amber"
                ? "border-amber-400/50"
                : "border-emerald-400/50"
            }`}
          >
            <div className="mb-3 flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl ${
                    phasePopup.tone === "rose"
                      ? "bg-rose-500/20 text-rose-400"
                      : phasePopup.tone === "indigo"
                      ? "bg-indigo-500/20 text-indigo-300"
                      : phasePopup.tone === "amber"
                      ? "bg-amber-500/20 text-amber-300"
                      : "bg-emerald-500/20 text-emerald-300"
                  }`}
                >
                  <BellRing className="h-5 w-5 animate-bounce" />
                </span>
                <h3 className="text-base font-bold text-white">{phasePopup.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setPhasePopup(null)}
                className="rounded-lg p-1 text-zinc-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {phasePopup.desc && (
              <p className="text-xs leading-relaxed text-zinc-300">{phasePopup.desc}</p>
            )}
            <div className="mt-5 flex gap-2">
              {phasePopup.actionTab && me && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab(phasePopup.actionTab!);
                    setPhasePopup(null);
                  }}
                  className="flex-1 rounded-xl bg-rose-600 py-2.5 text-xs font-semibold text-white transition hover:bg-rose-500"
                >
                  {lang === "en" ? "Open Now" : lang === "zh" ? "立即查看" : "เปิดดูเลย"}
                </button>
              )}
              <button
                type="button"
                onClick={() => setPhasePopup(null)}
                className="flex-1 rounded-xl border border-white/15 bg-white/5 py-2.5 text-xs font-semibold text-zinc-200 transition hover:bg-white/10"
              >
                {lang === "en" ? "OK" : lang === "zh" ? "知道了" : "รับทราบ"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
