"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ChevronDown,
  Clock,
  Flame,
  Gauge,
  MapPin,
  Search,
  Sparkles,
  Users,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { useLanguage } from "@/lib/i18n";
import type { GameDifficulty, GameTone } from "@/lib/types";

const TONE_KEYS: GameTone[] = ["chaotic_funny", "serious", "horror"];
const DIFFICULTY_KEYS: GameDifficulty[] = ["easy", "medium", "hard", "extreme"];

export default function HomePage() {
  const router = useRouter();
  const { t, lang } = useLanguage();
  const [location, setLocation] = useState<string>(t.presets[0]);
  const [customLocation, setCustomLocation] = useState("");
  const [tone, setTone] = useState<GameTone>("chaotic_funny");
  const [difficulty, setDifficulty] = useState<GameDifficulty>("medium");
  const [duration, setDuration] = useState(40);
  const [joinCode, setJoinCode] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"join" | "create">("join");
  const [showGuide, setShowGuide] = useState(false);

  useEffect(() => {
    setLocation(t.presets[0]);
  }, [lang, t.presets]);

  async function handleCreateRoom(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const finalLocation = customLocation.trim() || location;
    if (!finalLocation) {
      setError(t.locationLabel);
      return;
    }

    setCreating(true);
    try {
      const res = await fetch("/api/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          location: finalLocation,
          tone,
          difficulty,
          duration_minutes: duration,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create room");

      localStorage.setItem(`host_token_${data.code}`, data.host_token);
      router.push(`/room/${data.code}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
      setCreating(false);
    }
  }

  function handleJoinRoom(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = joinCode.trim().toUpperCase();
    if (cleaned.length < 4) {
      setError(t.roomCodeLabel);
      return;
    }
    router.push(`/room/${cleaned}`);
  }

  return (
    <div className="min-h-screen">
      <Navbar />

      <main className="mx-auto max-w-3xl px-4 py-6 sm:py-12">
        {/* Hero */}
        <section className="mb-6 text-center sm:mb-8">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-amber-400/20 bg-amber-400/5 px-3.5 py-1 text-xs font-medium tracking-wide text-amber-200">
            <Sparkles className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
            <span>{t.heroBadge}</span>
          </div>
          <h1 className="text-balance font-serif text-3xl font-bold tracking-tight text-white sm:text-5xl">
            Who is a <span className="text-rose-500">Murder?</span>
          </h1>
          <p className="mx-auto mt-2.5 max-w-xl text-balance text-sm leading-relaxed text-zinc-400 sm:text-base">
            {t.heroDesc}
          </p>

          {/* Collapsible 3-Step Guide */}
          <div className="mt-4">
            <button
              type="button"
              onClick={() => setShowGuide((prev) => !prev)}
              aria-expanded={showGuide}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-4 py-2 text-xs font-medium text-zinc-300 transition hover:bg-white/10"
            >
              <span>{t.quickGuideToggle}</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform ${showGuide ? "rotate-180" : ""}`}
                aria-hidden="true"
              />
            </button>
            {showGuide && (
              <div className="mx-auto mt-3 grid max-w-3xl grid-cols-1 gap-2.5 text-left sm:grid-cols-3">
                <div className="rounded-2xl border border-white/5 bg-white/[0.02] p-3.5">
                  <div className="text-xs font-semibold text-amber-300">{t.step1Title}</div>
                  <p className="mt-1 text-xs text-zinc-400">{t.step1Desc}</p>
                </div>
                <div className="rounded-2xl border border-white/5 bg-white/[0.02] p-3.5">
                  <div className="text-xs font-semibold text-rose-400">{t.step2Title}</div>
                  <p className="mt-1 text-xs text-zinc-400">{t.step2Desc}</p>
                </div>
                <div className="rounded-2xl border border-white/5 bg-white/[0.02] p-3.5">
                  <div className="text-xs font-semibold text-emerald-400">{t.step3Title}</div>
                  <p className="mt-1 text-xs text-zinc-400">{t.step3Desc}</p>
                </div>
              </div>
            )}
          </div>
        </section>

        {error && (
          <div className="mx-auto mb-5 max-w-xl rounded-2xl border border-rose-500/30 bg-rose-950/40 px-4 py-3 text-sm text-rose-200 backdrop-blur-md">
            {error}
          </div>
        )}

        {/* Segmented Join / Create Switcher */}
        <div
          role="tablist"
          aria-label="Room action"
          className="mx-auto mb-5 grid max-w-xl grid-cols-2 gap-1.5 rounded-2xl border border-white/10 bg-zinc-900/70 p-1.5 backdrop-blur-xl"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "join"}
            onClick={() => {
              setActiveTab("join");
              setError(null);
            }}
            className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
              activeTab === "join"
                ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/20"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            <Users className="h-4 w-4" aria-hidden="true" />
            <span>{t.joinRoomTitle}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "create"}
            onClick={() => {
              setActiveTab("create");
              setError(null);
            }}
            className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
              activeTab === "create"
                ? "bg-rose-600 text-white shadow-md shadow-rose-600/20"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span>{t.createRoomTitle}</span>
          </button>
        </div>

        <div className="mx-auto max-w-xl">
          {/* Create Room */}
          {activeTab === "create" && (
          <form
            onSubmit={handleCreateRoom}
            className="rounded-3xl border border-white/10 bg-zinc-900/50 p-5 shadow-2xl backdrop-blur-xl sm:p-8"
          >
            <div className="mb-6 flex items-center justify-between border-b border-white/10 pb-4">
              <div>
                <h2 className="text-xl font-bold text-white">{t.createRoomTitle}</h2>
                <p className="text-xs text-zinc-400">{t.createRoomSub}</p>
              </div>
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl border border-rose-500/30 bg-rose-500/10 text-rose-400">
                <Sparkles className="h-5 w-5" />
              </span>
            </div>

            <div className="space-y-5">
              <div>
                <label className="mb-2 flex items-center gap-1.5 text-xs font-medium tracking-wide text-zinc-300 uppercase">
                  <MapPin className="h-3.5 w-3.5 text-amber-300" />
                  {t.locationLabel}
                </label>
                <div className="mb-2.5 flex flex-wrap gap-1.5">
                  {t.presets.map((loc) => (
                    <button
                      key={loc}
                      type="button"
                      onClick={() => {
                        setLocation(loc);
                        setCustomLocation("");
                      }}
                      className={`rounded-xl px-3 py-1.5 text-xs font-medium transition ${
                        location === loc && !customLocation
                          ? "bg-rose-600 text-white shadow-sm shadow-rose-600/30"
                          : "border border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10"
                      }`}
                    >
                      {loc}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={customLocation}
                  onChange={(e) => setCustomLocation(e.target.value)}
                  placeholder={t.locationPlaceholder}
                  className="w-full rounded-xl border border-white/10 bg-black/40 px-4 py-2.5 text-sm text-white placeholder-zinc-500 transition focus:border-rose-500/60 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-2 flex items-center gap-1.5 text-xs font-medium tracking-wide text-zinc-300 uppercase">
                  <Flame className="h-3.5 w-3.5 text-rose-400" />
                  {t.toneLabel}
                </label>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {TONE_KEYS.map((key) => {
                    const info = t.tones[key];
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setTone(key)}
                        className={`rounded-2xl border p-3 text-left transition ${
                          tone === key
                            ? "border-rose-500/70 bg-rose-500/15 text-white"
                            : "border-white/10 bg-black/30 text-zinc-400 hover:border-white/20 hover:text-zinc-200"
                        }`}
                      >
                        <div className="text-xs font-semibold">{info.label}</div>
                        <div className="mt-0.5 text-[11px] leading-snug opacity-75">
                          {info.desc}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="mb-2 flex items-center gap-1.5 text-xs font-medium tracking-wide text-zinc-300 uppercase">
                  <Gauge className="h-3.5 w-3.5 text-amber-300" />
                  {t.difficultyLabel}
                </label>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {DIFFICULTY_KEYS.map((key) => {
                    const info = t.difficulties[key];
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setDifficulty(key)}
                        className={`rounded-2xl border p-3 text-left transition ${
                          difficulty === key
                            ? "border-amber-400/70 bg-amber-400/10 text-white"
                            : "border-white/10 bg-black/30 text-zinc-400 hover:border-white/20 hover:text-zinc-200"
                        }`}
                      >
                        <div className="text-xs font-semibold">{info.label}</div>
                        <div className="mt-0.5 text-[11px] leading-snug opacity-75">
                          {info.desc}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-black/30 p-3.5">
                <div className="mb-2 flex items-center justify-between text-xs font-medium text-zinc-300">
                  <span className="flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-zinc-400" />
                    {t.durationLabel}
                  </span>
                  <span className="font-semibold text-amber-300">
                    {duration} {t.minutes}
                  </span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={60}
                  step={5}
                  value={duration}
                  onChange={(e) => setDuration(Number(e.target.value))}
                  className="w-full accent-rose-500"
                />
              </div>

              <button
                type="submit"
                disabled={creating}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-rose-600 to-rose-500 py-3.5 text-sm font-semibold text-white shadow-lg shadow-rose-600/20 transition hover:brightness-110 active:scale-[0.98] disabled:opacity-50"
              >
                <span>{creating ? t.creatingBtn : t.createBtn}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </form>
          )}

          {/* Join Room */}
          {activeTab === "join" && (
          <form
            onSubmit={handleJoinRoom}
            className="flex flex-col justify-between rounded-3xl border border-white/10 bg-zinc-900/50 p-5 shadow-2xl backdrop-blur-xl sm:p-8"
          >
            <div>
              <div className="mb-6 flex items-center justify-between border-b border-white/10 pb-4">
                <div>
                  <h2 className="text-xl font-bold text-white">{t.joinRoomTitle}</h2>
                  <p className="text-xs text-zinc-400">{t.joinRoomSub}</p>
                </div>
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
                  <Users className="h-5 w-5" />
                </span>
              </div>

              <p className="mb-6 text-sm leading-relaxed text-zinc-400">{t.joinRoomDesc}</p>

              <label className="mb-2 flex items-center gap-1.5 text-xs font-medium tracking-wide text-zinc-300 uppercase">
                <Search className="h-3.5 w-3.5 text-emerald-400" />
                {t.roomCodeLabel}
              </label>
              <input
                type="text"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder="ABC123"
                maxLength={8}
                className="w-full rounded-2xl border border-white/10 bg-black/50 px-4 py-4 text-center font-mono text-3xl font-bold tracking-[0.25em] text-white uppercase placeholder-zinc-700 transition focus:border-emerald-500/60 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="mt-8 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border border-emerald-500/30 bg-emerald-600/90 py-3.5 text-sm font-semibold text-white shadow-lg shadow-emerald-600/15 transition hover:bg-emerald-500 active:scale-[0.98]"
            >
              <span>{t.joinBtn}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
          )}
        </div>
      </main>
    </div>
  );
}
