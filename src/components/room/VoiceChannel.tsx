"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createClient, type RealtimeChannel, type SupabaseClient } from "@supabase/supabase-js";
import {
  HeadphoneOff,
  Headphones,
  Mic,
  MicOff,
  PhoneCall,
  PhoneOff,
  Radio,
  Volume2,
} from "lucide-react";
import { useLanguage } from "@/lib/i18n";

interface VoicePeerState {
  peerId: string;
  name: string;
  muted: boolean;
  deafened: boolean;
  speaking: boolean;
}

interface TrackedPeer extends VoicePeerState {
  lastSeen: number;
}

interface VoiceChannelProps {
  roomCode: string;
  displayName: string;
  forceMuted?: boolean;
  compact?: boolean;
}

const ICE_SERVERS: RTCIceServer[] = [
  { urls: "stun:stun.l.google.com:19302" },
  { urls: "stun:stun1.l.google.com:19302" },
  { urls: "stun:stun2.l.google.com:19302" },
  { urls: "stun:stun3.l.google.com:19302" },
  { urls: "stun:stun4.l.google.com:19302" },
];

function RemoteAudio({ stream, deafened }: { stream: MediaStream; deafened: boolean }) {
  const ref = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.srcObject = stream;
    el.muted = deafened;
    el.play().catch(() => {
      // Autoplay will resume on user interaction
    });
  }, [stream, deafened]);

  return <audio ref={ref} autoPlay playsInline className="hidden" />;
}

export function VoiceChannel({
  roomCode,
  displayName,
  forceMuted = false,
  compact = false,
}: VoiceChannelProps) {
  const { t } = useLanguage();
  const [status, setStatus] = useState<"idle" | "connecting" | "connected">("idle");
  const [muted, setMuted] = useState(false);
  const [deafened, setDeafened] = useState(false);
  const [peers, setPeers] = useState<VoicePeerState[]>([]);
  const [remoteStreams, setRemoteStreams] = useState<Record<string, MediaStream>>({});
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);

  const statusRef = useRef<"idle" | "connecting" | "connected">("idle");
  const myPeerIdRef = useRef<string>("");
  const displayNameRef = useRef<string>(displayName);
  const supabaseRef = useRef<SupabaseClient | null>(null);
  const channelRef = useRef<RealtimeChannel | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const pcsRef = useRef<Map<string, RTCPeerConnection>>(new Map());
  const pendingIceRef = useRef<Map<string, RTCIceCandidateInit[]>>(new Map());
  const peersMapRef = useRef<Map<string, TrackedPeer>>(new Map());
  const audioCtxRef = useRef<AudioContext | null>(null);
  const vadTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const heartbeatTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const speakingRef = useRef(false);
  const mutedRef = useRef(false);
  const deafenedRef = useRef(false);

  useEffect(() => {
    displayNameRef.current = displayName;
  }, [displayName]);

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  const flushPeersToState = useCallback(() => {
    const list = Array.from(peersMapRef.current.values())
      .map(({ peerId, name, muted: m, deafened: d, speaking: s }) => ({
        peerId,
        name,
        muted: m,
        deafened: d,
        speaking: s,
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
    setPeers(list);
  }, []);

  const getMyPayload = useCallback(
    (overrides?: Partial<VoicePeerState>): VoicePeerState => ({
      peerId: myPeerIdRef.current,
      name: displayNameRef.current,
      muted: overrides?.muted ?? mutedRef.current,
      deafened: overrides?.deafened ?? deafenedRef.current,
      speaking: overrides?.speaking ?? speakingRef.current,
    }),
    []
  );

  const broadcastSelfState = useCallback(
    (overrides?: Partial<VoicePeerState>) => {
      const ch = channelRef.current;
      if (!ch || !myPeerIdRef.current || statusRef.current !== "connected") return;
      const payload = getMyPayload(overrides);
      peersMapRef.current.set(payload.peerId, { ...payload, lastSeen: Date.now() });
      flushPeersToState();
      ch.send({
        type: "broadcast",
        event: "peer-state",
        payload,
      });
    },
    [flushPeersToState, getMyPayload]
  );

  const cleanupPeer = useCallback(
    (peerId: string, removeFromList = false) => {
      const pc = pcsRef.current.get(peerId);
      if (pc) {
        pc.close();
        pcsRef.current.delete(peerId);
      }
      pendingIceRef.current.delete(peerId);
      setRemoteStreams((prev) => {
        if (!(peerId in prev)) return prev;
        const next = { ...prev };
        delete next[peerId];
        return next;
      });
      if (removeFromList) {
        peersMapRef.current.delete(peerId);
        flushPeersToState();
      }
    },
    [flushPeersToState]
  );

  const createPeerConnection = useCallback(
    (remotePeerId: string): RTCPeerConnection => {
      const existing = pcsRef.current.get(remotePeerId);
      if (existing) {
        existing.close();
        pcsRef.current.delete(remotePeerId);
      }

      const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
      pcsRef.current.set(remotePeerId, pc);

      if (localStreamRef.current) {
        for (const track of localStreamRef.current.getTracks()) {
          pc.addTrack(track, localStreamRef.current);
        }
      }

      pc.onicecandidate = (event) => {
        if (event.candidate && channelRef.current) {
          channelRef.current.send({
            type: "broadcast",
            event: "ice",
            payload: {
              from: myPeerIdRef.current,
              to: remotePeerId,
              candidate: event.candidate.toJSON(),
            },
          });
        }
      };

      pc.ontrack = (event) => {
        const [stream] = event.streams;
        if (stream) {
          setRemoteStreams((prev) => ({ ...prev, [remotePeerId]: stream }));
        }
      };

      pc.onconnectionstatechange = () => {
        if (pc.connectionState === "failed" || pc.connectionState === "closed") {
          cleanupPeer(remotePeerId, false);
        }
      };

      return pc;
    },
    [cleanupPeer]
  );

  const initiateOfferIfNeeded = useCallback(
    async (remoteId: string) => {
      const ch = channelRef.current;
      if (
        !ch ||
        statusRef.current !== "connected" ||
        !myPeerIdRef.current ||
        remoteId === myPeerIdRef.current
      ) {
        return;
      }
      const existing = pcsRef.current.get(remoteId);
      if (
        existing &&
        existing.connectionState !== "failed" &&
        existing.connectionState !== "closed"
      ) {
        return;
      }
      // Deterministic glare-free rule: higher peerId sends the offer
      if (myPeerIdRef.current < remoteId) return;

      try {
        const pc = createPeerConnection(remoteId);
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        ch.send({
          type: "broadcast",
          event: "offer",
          payload: { from: myPeerIdRef.current, to: remoteId, sdp: offer },
        });
      } catch {
        // retry on next heartbeat
      }
    },
    [createPeerConnection]
  );

  const flushPendingIce = useCallback(async (remotePeerId: string, pc: RTCPeerConnection) => {
    const queued = pendingIceRef.current.get(remotePeerId);
    if (!queued || queued.length === 0) return;
    pendingIceRef.current.delete(remotePeerId);
    for (const cand of queued) {
      try {
        await pc.addIceCandidate(new RTCIceCandidate(cand));
      } catch {
        // ignore stale candidates
      }
    }
  }, []);

  // Always-on passive listener so everyone in the room sees who is in voice even before joining
  useEffect(() => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !anonKey || url.includes("your-project")) return;

    const sb = createClient(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      realtime: { params: { eventsPerSecond: 20 } },
    });
    supabaseRef.current = sb;

    const normalizedCode = roomCode.trim().toUpperCase();
    const channel = sb.channel(`voice:${normalizedCode}`, {
      config: {
        broadcast: { self: false },
      },
    });
    channelRef.current = channel;

    channel
      .on("broadcast", { event: "peer-state" }, ({ payload }) => {
        const p = payload as VoicePeerState | undefined;
        if (!p?.peerId || p.peerId === myPeerIdRef.current) return;
        const isNew = !peersMapRef.current.has(p.peerId);
        peersMapRef.current.set(p.peerId, { ...p, lastSeen: Date.now() });
        flushPeersToState();
        if (statusRef.current === "connected") {
          if (isNew) {
            broadcastSelfState();
          }
          initiateOfferIfNeeded(p.peerId);
        }
      })
      .on("broadcast", { event: "peer-leave" }, ({ payload }) => {
        const peerId = payload?.peerId as string | undefined;
        if (peerId && peerId !== myPeerIdRef.current) {
          cleanupPeer(peerId, true);
        }
      })
      .on("broadcast", { event: "offer" }, async ({ payload }) => {
        if (
          statusRef.current !== "connected" ||
          payload?.to !== myPeerIdRef.current ||
          !payload?.from ||
          !payload?.sdp
        ) {
          return;
        }
        const remoteId = payload.from as string;
        const pc = createPeerConnection(remoteId);
        await pc.setRemoteDescription(new RTCSessionDescription(payload.sdp));
        await flushPendingIce(remoteId, pc);
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        channel.send({
          type: "broadcast",
          event: "answer",
          payload: { from: myPeerIdRef.current, to: remoteId, sdp: answer },
        });
      })
      .on("broadcast", { event: "answer" }, async ({ payload }) => {
        if (
          statusRef.current !== "connected" ||
          payload?.to !== myPeerIdRef.current ||
          !payload?.from ||
          !payload?.sdp
        ) {
          return;
        }
        const remoteId = payload.from as string;
        const pc = pcsRef.current.get(remoteId);
        if (!pc) return;
        await pc.setRemoteDescription(new RTCSessionDescription(payload.sdp));
        await flushPendingIce(remoteId, pc);
      })
      .on("broadcast", { event: "ice" }, async ({ payload }) => {
        if (
          statusRef.current !== "connected" ||
          payload?.to !== myPeerIdRef.current ||
          !payload?.from ||
          !payload?.candidate
        ) {
          return;
        }
        const remoteId = payload.from as string;
        const pc = pcsRef.current.get(remoteId);
        if (pc && pc.remoteDescription) {
          try {
            await pc.addIceCandidate(new RTCIceCandidate(payload.candidate));
          } catch {
            // ignore
          }
        } else {
          const list = pendingIceRef.current.get(remoteId) ?? [];
          list.push(payload.candidate);
          pendingIceRef.current.set(remoteId, list);
        }
      });

    channel.subscribe();

    // Always-on 3s timer: prune stale peers & broadcast self if currently in call
    heartbeatTimerRef.current = setInterval(() => {
      const now = Date.now();
      let changed = false;
      for (const [id, peer] of peersMapRef.current.entries()) {
        if (id !== myPeerIdRef.current && now - peer.lastSeen > 10_000) {
          cleanupPeer(id, false);
          peersMapRef.current.delete(id);
          changed = true;
        }
      }
      if (changed) flushPeersToState();

      if (statusRef.current === "connected") {
        broadcastSelfState();
        for (const id of peersMapRef.current.keys()) {
          if (id !== myPeerIdRef.current) {
            initiateOfferIfNeeded(id);
          }
        }
      }
    }, 3000);

    return () => {
      if (heartbeatTimerRef.current) {
        clearInterval(heartbeatTimerRef.current);
        heartbeatTimerRef.current = null;
      }
      if (vadTimerRef.current) {
        clearInterval(vadTimerRef.current);
        vadTimerRef.current = null;
      }
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
      if (channelRef.current && myPeerIdRef.current) {
        channelRef.current.send({
          type: "broadcast",
          event: "peer-leave",
          payload: { peerId: myPeerIdRef.current },
        });
      }
      for (const pc of pcsRef.current.values()) {
        pc.close();
      }
      pcsRef.current.clear();
      pendingIceRef.current.clear();
      peersMapRef.current.clear();
      if (localStreamRef.current) {
        for (const track of localStreamRef.current.getTracks()) {
          track.stop();
        }
        localStreamRef.current = null;
      }
      sb.removeChannel(channel);
      channelRef.current = null;
    };
  }, [
    roomCode,
    broadcastSelfState,
    cleanupPeer,
    createPeerConnection,
    flushPeersToState,
    flushPendingIce,
    initiateOfferIfNeeded,
  ]);

  const leaveVoice = useCallback(() => {
    const leavingId = myPeerIdRef.current;
    if (channelRef.current && leavingId) {
      channelRef.current.send({
        type: "broadcast",
        event: "peer-leave",
        payload: { peerId: leavingId },
      });
    }
    if (vadTimerRef.current) {
      clearInterval(vadTimerRef.current);
      vadTimerRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    for (const pc of pcsRef.current.values()) {
      pc.close();
    }
    pcsRef.current.clear();
    pendingIceRef.current.clear();

    if (localStreamRef.current) {
      for (const track of localStreamRef.current.getTracks()) {
        track.stop();
      }
      localStreamRef.current = null;
    }

    if (leavingId) {
      peersMapRef.current.delete(leavingId);
      myPeerIdRef.current = "";
    }

    speakingRef.current = false;
    mutedRef.current = false;
    deafenedRef.current = false;
    statusRef.current = "idle";
    setMuted(false);
    setDeafened(false);
    setRemoteStreams({});
    setStatus("idle");
    flushPeersToState();
  }, [flushPeersToState]);

  useEffect(() => {
    if (status === "connected") {
      broadcastSelfState();
    }
  }, [displayName, status, broadcastSelfState]);

  // Force-mute mic automatically if player is killed mid-game
  useEffect(() => {
    if (!forceMuted) return;
    mutedRef.current = true;
    speakingRef.current = false;
    setMuted(true);
    if (localStreamRef.current) {
      for (const track of localStreamRef.current.getAudioTracks()) {
        track.enabled = false;
      }
    }
    if (status === "connected") {
      broadcastSelfState({ muted: true, speaking: false });
    }
  }, [forceMuted, status, broadcastSelfState]);

  async function joinVoice() {
    setVoiceError(null);
    if (!channelRef.current) {
      setVoiceError(t.voiceConfigError);
      return;
    }

    setStatus("connecting");
    statusRef.current = "connecting";
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: false,
      });
      localStreamRef.current = stream;
      if (forceMuted) {
        for (const track of stream.getAudioTracks()) {
          track.enabled = false;
        }
        mutedRef.current = true;
        setMuted(true);
      }
      myPeerIdRef.current = crypto.randomUUID();
      statusRef.current = "connected";
      setStatus("connected");

      // Local voice activity detector (Discord-style green ring)
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const ctx = new AudioCtx();
        if (ctx.state === "suspended") {
          ctx.resume().catch(() => {});
        }
        audioCtxRef.current = ctx;
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        source.connect(analyser);
        const data = new Uint8Array(analyser.frequencyBinCount);

        vadTimerRef.current = setInterval(() => {
          if (mutedRef.current || deafenedRef.current) {
            if (speakingRef.current) {
              speakingRef.current = false;
              broadcastSelfState({ speaking: false });
            }
            return;
          }
          analyser.getByteTimeDomainData(data);
          let sum = 0;
          for (let i = 0; i < data.length; i++) {
            const v = (data[i] - 128) / 128;
            sum += v * v;
          }
          const rms = Math.sqrt(sum / data.length);
          const nowSpeaking = rms > 0.03;
          if (nowSpeaking !== speakingRef.current) {
            speakingRef.current = nowSpeaking;
            broadcastSelfState({ speaking: nowSpeaking });
          }
        }, 160);
      } catch {
        // VAD is purely visual
      }

      broadcastSelfState({ muted: false, deafened: false, speaking: false });
      for (const id of peersMapRef.current.keys()) {
        if (id !== myPeerIdRef.current) {
          initiateOfferIfNeeded(id);
        }
      }
    } catch {
      leaveVoice();
      setVoiceError(t.voiceMicError);
    }
  }

  function toggleMute() {
    if (forceMuted) return;
    const nextMuted = !muted;
    mutedRef.current = nextMuted;
    setMuted(nextMuted);
    if (localStreamRef.current) {
      for (const track of localStreamRef.current.getAudioTracks()) {
        track.enabled = !nextMuted;
      }
    }
    if (nextMuted) speakingRef.current = false;
    broadcastSelfState({ muted: nextMuted, speaking: nextMuted ? false : speakingRef.current });
  }

  function toggleDeafen() {
    const nextDeafened = !deafened;
    deafenedRef.current = nextDeafened;
    setDeafened(nextDeafened);
    if (nextDeafened && !muted) {
      mutedRef.current = true;
      setMuted(true);
      if (localStreamRef.current) {
        for (const track of localStreamRef.current.getAudioTracks()) {
          track.enabled = false;
        }
      }
      speakingRef.current = false;
    }
    broadcastSelfState({
      deafened: nextDeafened,
      muted: nextDeafened ? true : mutedRef.current,
      speaking: false,
    });
  }

  if (compact) {
    return (
      <div className="relative">
        <div className="flex items-center gap-1.5">
          {status === "connected" && (
            <button
              type="button"
              onClick={toggleMute}
              disabled={forceMuted}
              aria-label={forceMuted ? t.voiceForceMuted : muted ? t.voiceUnmute : t.voiceMute}
              className={`inline-flex min-h-[44px] items-center justify-center rounded-xl border px-2.5 text-xs font-semibold transition disabled:opacity-60 ${
                muted || forceMuted
                  ? "border-rose-500/40 bg-rose-500/20 text-rose-200"
                  : "border-emerald-400/40 bg-emerald-500/15 text-emerald-300"
              }`}
            >
              {muted || forceMuted ? (
                <MicOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Mic className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={expanded}
            aria-label={t.voiceTitle}
            className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
              status === "connected" || peers.length > 0
                ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25"
                : "border-indigo-400/30 bg-indigo-500/15 text-indigo-200 hover:bg-indigo-500/25"
            }`}
          >
            <Radio
              className={`h-3.5 w-3.5 ${
                status === "connected" || peers.length > 0 ? "animate-pulse" : ""
              }`}
              aria-hidden="true"
            />
            <span className="hidden sm:inline">{t.voiceTitle}</span>
            {peers.length > 0 && (
              <span className="rounded-full bg-emerald-500/25 px-1.5 py-0.5 text-[10px] font-bold">
                {peers.length}
              </span>
            )}
          </button>
        </div>

        {expanded && (
          <div className="ui-pop-in absolute right-0 top-full z-40 mt-2 w-80 max-w-[calc(100vw-1.5rem)] rounded-2xl border border-indigo-400/25 bg-[#12121a] p-4 shadow-2xl backdrop-blur-xl">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div>
                <div className="text-sm font-bold text-white">{t.voiceTitle}</div>
                <p className="text-[11px] text-zinc-400">{t.voiceHint}</p>
              </div>
              {peers.length > 0 && (
                <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                  {peers.length} {t.voiceOnlineCount}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {status === "idle" && (
                <button
                  type="button"
                  onClick={joinVoice}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500"
                >
                  <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
                  {t.voiceJoinBtn}
                </button>
              )}
              {status === "connecting" && (
                <span className="w-full rounded-xl border border-white/10 bg-white/5 px-3.5 py-2 text-center text-xs text-zinc-300">
                  {t.voiceConnecting}
                </span>
              )}
              {status === "connected" && (
                <>
                  <button
                    type="button"
                    onClick={toggleMute}
                    disabled={forceMuted}
                    className={`inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition disabled:opacity-60 ${
                      muted || forceMuted
                        ? "border-rose-500/40 bg-rose-500/20 text-rose-200"
                        : "border-white/10 bg-white/5 text-zinc-100 hover:bg-white/10"
                    }`}
                  >
                    {muted || forceMuted ? (
                      <MicOff className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>{forceMuted ? t.voiceForceMuted : muted ? t.voiceUnmute : t.voiceMute}</span>
                  </button>
                  <button
                    type="button"
                    onClick={toggleDeafen}
                    className={`inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                      deafened
                        ? "border-amber-500/40 bg-amber-500/20 text-amber-200"
                        : "border-white/10 bg-white/5 text-zinc-100 hover:bg-white/10"
                    }`}
                  >
                    {deafened ? (
                      <HeadphoneOff className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <Headphones className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>{deafened ? t.voiceUndeafen : t.voiceDeafen}</span>
                  </button>
                  <button
                    type="button"
                    onClick={leaveVoice}
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-rose-500"
                  >
                    <PhoneOff className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t.voiceLeaveBtn}</span>
                  </button>
                </>
              )}
            </div>

            {voiceError && (
              <div className="mt-3 rounded-xl border border-rose-500/30 bg-rose-950/40 px-3 py-2 text-xs text-rose-200">
                {voiceError}
              </div>
            )}

            {peers.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5 border-t border-white/10 pt-3">
                {peers.map((p) => {
                  const isMe = Boolean(myPeerIdRef.current && p.peerId === myPeerIdRef.current);
                  const hasAudio = Boolean(remoteStreams[p.peerId]);
                  return (
                    <div
                      key={p.peerId}
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-xs ${
                        p.speaking
                          ? "border-emerald-400 bg-emerald-500/20 text-white"
                          : "border-white/10 bg-black/40 text-zinc-200"
                      }`}
                    >
                      <span className="font-semibold">{p.name}</span>
                      {isMe && (
                        <span className="rounded bg-white/10 px-1 text-[9px] text-zinc-300">
                          {t.youBadge}
                        </span>
                      )}
                      {!isMe && status === "connected" && hasAudio && (
                        <Volume2 className="h-3 w-3 text-emerald-400" aria-hidden="true" />
                      )}
                      {p.muted && <MicOff className="h-3 w-3 text-rose-400" aria-hidden="true" />}
                      {p.deafened && (
                        <HeadphoneOff className="h-3 w-3 text-amber-400" aria-hidden="true" />
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {Object.entries(remoteStreams).map(([peerId, stream]) => (
          <RemoteAudio key={peerId} stream={stream} deafened={deafened} />
        ))}
      </div>
    );
  }

  return (
    <section className="mb-6 rounded-3xl border border-indigo-400/20 bg-gradient-to-r from-indigo-950/35 via-zinc-900/60 to-zinc-900/60 p-4 backdrop-blur-xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl border ${
              status === "connected" || peers.length > 0
                ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-300"
                : "border-indigo-400/30 bg-indigo-500/15 text-indigo-300"
            }`}
          >
            <Radio
              className={`h-4 w-4 ${
                status === "connected" || peers.length > 0 ? "animate-pulse" : ""
              }`}
            />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2 text-sm font-bold text-white">
              <span>{t.voiceTitle}</span>
              {peers.length > 0 && (
                <span className="shrink-0 whitespace-nowrap rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                  {peers.length} {t.voiceOnlineCount}
                </span>
              )}
            </div>
            <p className="text-[11px] text-zinc-400">{t.voiceHint}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {status === "idle" && (
            <button
              type="button"
              onClick={joinVoice}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-md shadow-emerald-600/20 transition hover:bg-emerald-500"
            >
              <PhoneCall className="h-3.5 w-3.5" />
              {t.voiceJoinBtn}
            </button>
          )}

          {status === "connecting" && (
            <span className="rounded-xl border border-white/10 bg-white/5 px-3.5 py-2 text-xs text-zinc-300">
              {t.voiceConnecting}
            </span>
          )}

          {status === "connected" && (
            <>
              <button
                type="button"
                onClick={toggleMute}
                disabled={forceMuted}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${
                  muted || forceMuted
                    ? "border-rose-500/40 bg-rose-500/20 text-rose-200 hover:bg-rose-500/30"
                    : "border-white/10 bg-white/5 text-zinc-100 hover:bg-white/10"
                }`}
              >
                {muted || forceMuted ? (
                  <MicOff className="h-3.5 w-3.5" />
                ) : (
                  <Mic className="h-3.5 w-3.5" />
                )}
                <span>
                  {forceMuted ? t.voiceForceMuted : muted ? t.voiceUnmute : t.voiceMute}
                </span>
              </button>

              <button
                type="button"
                onClick={toggleDeafen}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                  deafened
                    ? "border-amber-500/40 bg-amber-500/20 text-amber-200 hover:bg-amber-500/30"
                    : "border-white/10 bg-white/5 text-zinc-100 hover:bg-white/10"
                }`}
              >
                {deafened ? (
                  <HeadphoneOff className="h-3.5 w-3.5" />
                ) : (
                  <Headphones className="h-3.5 w-3.5" />
                )}
                <span>{deafened ? t.voiceUndeafen : t.voiceDeafen}</span>
              </button>

              <button
                type="button"
                onClick={leaveVoice}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-rose-500"
              >
                <PhoneOff className="h-3.5 w-3.5" />
                <span>{t.voiceLeaveBtn}</span>
              </button>
            </>
          )}
        </div>
      </div>

      {voiceError && (
        <div className="mt-3 rounded-xl border border-rose-500/30 bg-rose-950/40 px-3 py-2 text-xs text-rose-200">
          {voiceError}
        </div>
      )}

      {/* Always show people currently in the voice channel, Discord-style */}
      {peers.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2 border-t border-white/10 pt-3">
          {peers.map((p) => {
            const isMe = Boolean(myPeerIdRef.current && p.peerId === myPeerIdRef.current);
            const hasAudio = Boolean(remoteStreams[p.peerId]);
            return (
              <div
                key={p.peerId}
                className={`inline-flex items-center gap-2 rounded-2xl border px-3 py-1.5 text-xs transition ${
                  p.speaking
                    ? "border-emerald-400 bg-emerald-500/20 text-white shadow-[0_0_12px_rgba(16,185,129,0.45)]"
                    : "border-white/10 bg-black/40 text-zinc-200"
                }`}
              >
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold ${
                    p.speaking
                      ? "bg-emerald-500 text-black"
                      : "bg-indigo-500/30 text-indigo-200"
                  }`}
                >
                  {p.name.slice(0, 1).toUpperCase()}
                </span>
                <span className="font-semibold">{p.name}</span>
                {isMe && (
                  <span className="rounded bg-white/10 px-1 py-0.5 text-[9px] text-zinc-300">
                    {t.youBadge}
                  </span>
                )}
                {!isMe && status === "connected" && hasAudio && (
                  <Volume2 className="h-3 w-3 text-emerald-400" />
                )}
                {p.muted && <MicOff className="h-3 w-3 text-rose-400" />}
                {p.deafened && <HeadphoneOff className="h-3 w-3 text-amber-400" />}
              </div>
            );
          })}
        </div>
      )}

      {/* Hidden WebRTC Remote Audio Streams */}
      {Object.entries(remoteStreams).map(([peerId, stream]) => (
        <RemoteAudio key={peerId} stream={stream} deafened={deafened} />
      ))}
    </section>
  );
}
