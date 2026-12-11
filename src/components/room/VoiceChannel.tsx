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
} from "lucide-react";
import { useLanguage } from "@/lib/i18n";

interface VoicePeerState {
  peerId: string;
  name: string;
  muted: boolean;
  deafened: boolean;
  speaking: boolean;
}

interface VoiceChannelProps {
  roomCode: string;
  displayName: string;
}

const ICE_SERVERS: RTCIceServer[] = [
  { urls: "stun:stun.l.google.com:19302" },
  { urls: "stun:stun1.l.google.com:19302" },
  { urls: "stun:stun2.l.google.com:19302" },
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

export function VoiceChannel({ roomCode, displayName }: VoiceChannelProps) {
  const { t } = useLanguage();
  const [status, setStatus] = useState<"idle" | "connecting" | "connected">("idle");
  const [muted, setMuted] = useState(false);
  const [deafened, setDeafened] = useState(false);
  const [peers, setPeers] = useState<VoicePeerState[]>([]);
  const [remoteStreams, setRemoteStreams] = useState<Record<string, MediaStream>>({});
  const [voiceError, setVoiceError] = useState<string | null>(null);

  const myPeerIdRef = useRef<string>("");
  const supabaseRef = useRef<SupabaseClient | null>(null);
  const channelRef = useRef<RealtimeChannel | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const pcsRef = useRef<Map<string, RTCPeerConnection>>(new Map());
  const pendingIceRef = useRef<Map<string, RTCIceCandidateInit[]>>(new Map());
  const audioCtxRef = useRef<AudioContext | null>(null);
  const vadTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const speakingRef = useRef(false);
  const mutedRef = useRef(false);
  const deafenedRef = useRef(false);

  const syncPresenceState = useCallback(() => {
    const ch = channelRef.current;
    if (!ch) return;
    const state = ch.presenceState<VoicePeerState>();
    const list: VoicePeerState[] = [];
    for (const entries of Object.values(state)) {
      const latest = entries[entries.length - 1];
      if (latest?.peerId) list.push(latest);
    }
    list.sort((a, b) => a.name.localeCompare(b.name));
    setPeers(list);
  }, []);

  const trackSelf = useCallback(
    async (overrides?: Partial<VoicePeerState>) => {
      const ch = channelRef.current;
      if (!ch || !myPeerIdRef.current) return;
      await ch.track({
        peerId: myPeerIdRef.current,
        name: displayName,
        muted: overrides?.muted ?? mutedRef.current,
        deafened: overrides?.deafened ?? deafenedRef.current,
        speaking: overrides?.speaking ?? speakingRef.current,
      });
    },
    [displayName]
  );

  const cleanupPeer = useCallback((peerId: string) => {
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
  }, []);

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
          cleanupPeer(remotePeerId);
        }
      };

      return pc;
    },
    [cleanupPeer]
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

  const leaveVoice = useCallback(() => {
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
    if (channelRef.current && supabaseRef.current) {
      supabaseRef.current.removeChannel(channelRef.current);
      channelRef.current = null;
    }

    speakingRef.current = false;
    mutedRef.current = false;
    deafenedRef.current = false;
    setMuted(false);
    setDeafened(false);
    setPeers([]);
    setRemoteStreams({});
    setStatus("idle");
  }, []);

  useEffect(() => {
    return () => {
      leaveVoice();
    };
  }, [leaveVoice]);

  // Keep presence display name synced if player updates name in lobby
  useEffect(() => {
    if (status === "connected") {
      trackSelf();
    }
  }, [displayName, status, trackSelf]);

  async function joinVoice() {
    setVoiceError(null);
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !anonKey || url.includes("your-project")) {
      setVoiceError(t.voiceConfigError);
      return;
    }

    setStatus("connecting");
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
      myPeerIdRef.current = crypto.randomUUID();

      // Local voice activity detector (Discord-style green ring)
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const ctx = new AudioCtx();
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
              trackSelf({ speaking: false });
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
            trackSelf({ speaking: nowSpeaking });
          }
        }, 160);
      } catch {
        // VAD is purely visual; continue without it if AudioContext fails
      }

      const sb = createClient(url, anonKey, {
        auth: { persistSession: false, autoRefreshToken: false },
        realtime: { params: { eventsPerSecond: 20 } },
      });
      supabaseRef.current = sb;

      const channel = sb.channel(`voice:${roomCode}`, {
        config: {
          broadcast: { self: false },
          presence: { key: myPeerIdRef.current },
        },
      });
      channelRef.current = channel;

      channel
        .on("presence", { event: "sync" }, () => {
          syncPresenceState();
          // Auto-connect to any peer in presence missing a peer connection (glare-free deterministic rule)
          const state = channel.presenceState<VoicePeerState>();
          for (const entries of Object.values(state)) {
            const peer = entries[entries.length - 1];
            if (!peer?.peerId || peer.peerId === myPeerIdRef.current) continue;
            if (!pcsRef.current.has(peer.peerId) && myPeerIdRef.current > peer.peerId) {
              const pc = createPeerConnection(peer.peerId);
              pc.createOffer()
                .then((offer) => pc.setLocalDescription(offer).then(() => offer))
                .then((offer) => {
                  channel.send({
                    type: "broadcast",
                    event: "offer",
                    payload: { from: myPeerIdRef.current, to: peer.peerId, sdp: offer },
                  });
                })
                .catch(() => {});
            }
          }
        })
        .on("presence", { event: "join" }, syncPresenceState)
        .on("presence", { event: "leave" }, ({ key }) => {
          if (key) cleanupPeer(key);
          syncPresenceState();
        })
        .on("broadcast", { event: "peer-joined" }, async ({ payload }) => {
          const remoteId = payload?.from as string | undefined;
          if (!remoteId || remoteId === myPeerIdRef.current) return;
          if (pcsRef.current.has(remoteId)) return;
          const pc = createPeerConnection(remoteId);
          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);
          channel.send({
            type: "broadcast",
            event: "offer",
            payload: { from: myPeerIdRef.current, to: remoteId, sdp: offer },
          });
        })
        .on("broadcast", { event: "offer" }, async ({ payload }) => {
          if (payload?.to !== myPeerIdRef.current || !payload?.from || !payload?.sdp) return;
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
          if (payload?.to !== myPeerIdRef.current || !payload?.from || !payload?.sdp) return;
          const remoteId = payload.from as string;
          const pc = pcsRef.current.get(remoteId);
          if (!pc) return;
          await pc.setRemoteDescription(new RTCSessionDescription(payload.sdp));
          await flushPendingIce(remoteId, pc);
        })
        .on("broadcast", { event: "ice" }, async ({ payload }) => {
          if (payload?.to !== myPeerIdRef.current || !payload?.from || !payload?.candidate) return;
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

      channel.subscribe(async (state) => {
        if (state === "SUBSCRIBED") {
          setStatus("connected");
          await trackSelf({ muted: false, deafened: false, speaking: false });
          channel.send({
            type: "broadcast",
            event: "peer-joined",
            payload: { from: myPeerIdRef.current },
          });
        }
      });
    } catch {
      leaveVoice();
      setVoiceError(t.voiceMicError);
    }
  }

  function toggleMute() {
    const nextMuted = !muted;
    mutedRef.current = nextMuted;
    setMuted(nextMuted);
    if (localStreamRef.current) {
      for (const track of localStreamRef.current.getAudioTracks()) {
        track.enabled = !nextMuted;
      }
    }
    if (nextMuted) speakingRef.current = false;
    trackSelf({ muted: nextMuted, speaking: nextMuted ? false : speakingRef.current });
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
    trackSelf({
      deafened: nextDeafened,
      muted: nextDeafened ? true : mutedRef.current,
      speaking: false,
    });
  }

  return (
    <section className="mb-6 rounded-3xl border border-indigo-400/20 bg-gradient-to-r from-indigo-950/35 via-zinc-900/60 to-zinc-900/60 p-4 backdrop-blur-xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span
            className={`flex h-9 w-9 items-center justify-center rounded-2xl border ${
              status === "connected"
                ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-300"
                : "border-indigo-400/30 bg-indigo-500/15 text-indigo-300"
            }`}
          >
            <Radio className={`h-4 w-4 ${status === "connected" ? "animate-pulse" : ""}`} />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2 text-sm font-bold text-white">
              <span>{t.voiceTitle}</span>
              {status === "connected" && (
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
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                  muted
                    ? "border-rose-500/40 bg-rose-500/20 text-rose-200 hover:bg-rose-500/30"
                    : "border-white/10 bg-white/5 text-zinc-100 hover:bg-white/10"
                }`}
              >
                {muted ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                <span>{muted ? t.voiceUnmute : t.voiceMute}</span>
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

      {status === "connected" && peers.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2 border-t border-white/10 pt-3">
          {peers.map((p) => {
            const isMe = p.peerId === myPeerIdRef.current;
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
