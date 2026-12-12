"use client";

import { useMemo, useState } from "react";
import { Map, MapPin, RotateCcw, Skull } from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import type { LocationMap as LocationMapData, PublicPlayerView } from "@/lib/types";

interface LocationMapProps {
  map: LocationMapData;
  players: PublicPlayerView[];
  location: string;
}

interface PositionedRoom {
  id: string;
  name: string;
  is_crime_scene: boolean;
  note?: string;
  xPct: number;
  yPct: number;
}

const PIN_COLORS = [
  "bg-emerald-500/25 border-emerald-400/60 text-emerald-200",
  "bg-indigo-500/25 border-indigo-400/60 text-indigo-200",
  "bg-amber-500/25 border-amber-400/60 text-amber-200",
  "bg-sky-500/25 border-sky-400/60 text-sky-200",
  "bg-fuchsia-500/25 border-fuchsia-400/60 text-fuchsia-200",
  "bg-teal-500/25 border-teal-400/60 text-teal-200",
  "bg-orange-500/25 border-orange-400/60 text-orange-200",
  "bg-violet-500/25 border-violet-400/60 text-violet-200",
];

function computeRoomPositions(rooms: LocationMapData["rooms"]): PositionedRoom[] {
  const count = rooms.length;
  const cols = count <= 4 ? 2 : 3;
  const rows = Math.ceil(count / cols);

  return rooms.map((r, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const itemsInThisRow = row === rows - 1 ? count - row * cols : cols;
    const xPct = ((col + 0.5) / itemsInThisRow) * 100;
    const yPct = rows === 1 ? 50 : row === 0 ? 25 : 75;
    return {
      ...r,
      xPct,
      yPct,
    };
  });
}

export function LocationMap({ map, players, location }: LocationMapProps) {
  const { t } = useLanguage();
  const [selectedPlayerId, setSelectedPlayerId] = useState<string | null>(null);
  // Map of playerId -> roomId (personal local deduction board)
  const [pins, setPins] = useState<Record<string, string>>({});

  const positionedRooms = useMemo(() => computeRoomPositions(map.rooms.slice(0, 6)), [map.rooms]);

  const roomById = useMemo(() => {
    const m: Record<string, PositionedRoom> = {};
    for (const r of positionedRooms) {
      m[r.id] = r;
    }
    return m;
  }, [positionedRooms]);

  const playerColorMap = useMemo(() => {
    const m: Record<string, string> = {};
    players.forEach((p, idx) => {
      m[p.id] = PIN_COLORS[idx % PIN_COLORS.length];
    });
    return m;
  }, [players]);

  const validConnections = useMemo(() => {
    const seen = new Set<string>();
    return map.connections.filter((c) => {
      if (!roomById[c.from] || !roomById[c.to] || c.from === c.to) return false;
      const key = [c.from, c.to].sort().join("--");
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [map.connections, roomById]);

  function handleRoomClick(roomId: string) {
    if (!selectedPlayerId) return;
    setPins((prev) => {
      if (prev[selectedPlayerId] === roomId) {
        const next = { ...prev };
        delete next[selectedPlayerId];
        return next;
      }
      return { ...prev, [selectedPlayerId]: roomId };
    });
  }

  function removePin(playerId: string, e: React.MouseEvent) {
    e.stopPropagation();
    setPins((prev) => {
      const next = { ...prev };
      delete next[playerId];
      return next;
    });
  }

  const hasPins = Object.keys(pins).length > 0;

  if (positionedRooms.length === 0) return null;

  return (
    <section className="rounded-3xl border border-indigo-400/20 bg-zinc-900/60 p-5 backdrop-blur-xl">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Map className="h-5 w-5 text-indigo-300" />
          <div>
            <h2 className="text-base font-bold text-white">
              {t.mapTitle}: <span className="text-indigo-300">{location}</span>
            </h2>
            <p className="text-[11px] text-zinc-400">{t.mapPinHint}</p>
          </div>
        </div>
        {hasPins && (
          <button
            type="button"
            onClick={() => setPins({})}
            className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-[11px] font-medium text-zinc-300 transition hover:bg-white/10"
          >
            <RotateCcw className="h-3 w-3" />
            <span>{t.mapClearPins}</span>
          </button>
        )}
      </div>

      {/* Suspect Pin Selector Bar */}
      {players.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center gap-1.5 rounded-2xl border border-white/10 bg-black/30 p-2.5">
          <MapPin className="mx-1 h-3.5 w-3.5 shrink-0 text-emerald-400" />
          {players.map((p) => {
            const isSelected = selectedPlayerId === p.id;
            const pinnedRoom = pins[p.id] ? roomById[pins[p.id]]?.name : null;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedPlayerId(isSelected ? null : p.id)}
                className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 text-[11px] font-medium transition ${
                  isSelected
                    ? "border-emerald-400 bg-emerald-600 text-white shadow-sm"
                    : pinnedRoom
                    ? "border-indigo-400/40 bg-indigo-500/15 text-indigo-200"
                    : "border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10"
                }`}
              >
                <span>{p.name}</span>
                {pinnedRoom && (
                  <span className="rounded bg-black/30 px-1 text-[9px] opacity-85">
                    @{pinnedRoom}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Interactive Blueprint Floor Plan */}
      <div className="overflow-x-auto pb-1">
        <div
          className="relative min-w-[600px] rounded-2xl border border-indigo-400/20 bg-black/40"
          style={{
            height: positionedRooms.length <= 3 ? "210px" : "390px",
            backgroundImage:
              "radial-gradient(rgba(129, 140, 248, 0.18) 1px, transparent 1px)",
            backgroundSize: "18px 18px",
          }}
        >
          {/* Corridor Connection Lines (SVG) */}
          <svg
            viewBox="0 0 1000 1000"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full"
          >
            {validConnections.map((c, idx) => {
              const a = roomById[c.from];
              const b = roomById[c.to];
              const isLocked = /ล็อก|โซ่|ปิด|lock|closed|锁/i.test(c.label || "");
              return (
                <line
                  key={idx}
                  x1={a.xPct * 10}
                  y1={a.yPct * 10}
                  x2={b.xPct * 10}
                  y2={b.yPct * 10}
                  stroke={isLocked ? "rgba(244, 63, 94, 0.65)" : "rgba(129, 140, 248, 0.5)"}
                  strokeWidth={isLocked ? "5" : "4"}
                  strokeDasharray={isLocked ? "14 10" : undefined}
                />
              );
            })}
          </svg>

          {/* Connection Midpoint Labels */}
          {validConnections.map((c, idx) => {
            if (!c.label?.trim()) return null;
            const a = roomById[c.from];
            const b = roomById[c.to];
            const midX = (a.xPct + b.xPct) / 2;
            const midY = (a.yPct + b.yPct) / 2;
            const isLocked = /ล็อก|โซ่|ปิด|lock|closed|锁/i.test(c.label);
            return (
              <div
                key={`lbl-${idx}`}
                style={{ left: `${midX}%`, top: `${midY}%` }}
                className={`pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-1/2 rounded-full border px-2 py-0.5 text-[10px] font-medium whitespace-nowrap shadow ${
                  isLocked
                    ? "border-rose-500/40 bg-rose-950/90 text-rose-200"
                    : "border-indigo-400/30 bg-[#12121a]/95 text-indigo-200"
                }`}
              >
                {c.label}
              </div>
            );
          })}

          {/* Room Boxes */}
          {positionedRooms.map((r) => {
            const pinnedHere = players.filter((p) => pins[p.id] === r.id);
            return (
              <div
                key={r.id}
                onClick={() => handleRoomClick(r.id)}
                style={{ left: `${r.xPct}%`, top: `${r.yPct}%` }}
                className={`absolute z-20 w-[27%] min-w-[155px] max-w-[215px] -translate-x-1/2 -translate-y-1/2 rounded-2xl border p-3 shadow-lg transition ${
                  selectedPlayerId ? "cursor-pointer hover:scale-[1.03]" : ""
                } ${
                  r.is_crime_scene
                    ? "border-rose-500/70 bg-rose-950/50 shadow-rose-600/20"
                    : "border-white/15 bg-[#12121a]/95 hover:border-indigo-400/50"
                }`}
              >
                <div className="flex items-start justify-between gap-1.5">
                  <span className="text-xs font-bold text-white leading-snug">{r.name}</span>
                  {r.is_crime_scene && (
                    <span className="inline-flex shrink-0 items-center gap-0.5 rounded-md bg-rose-600 px-1.5 py-0.5 text-[9px] font-bold text-white">
                      <Skull className="h-2.5 w-2.5" />
                      {t.mapCrimeScene}
                    </span>
                  )}
                </div>
                {r.note && (
                  <p className="mt-1 text-[10px] leading-snug text-zinc-400">{r.note}</p>
                )}

                {pinnedHere.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1 border-t border-white/10 pt-1.5">
                    {pinnedHere.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={(e) => removePin(p.id, e)}
                        title="Remove pin"
                        className={`inline-flex items-center gap-0.5 rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${
                          playerColorMap[p.id]
                        }`}
                      >
                        <span>{p.name}</span>
                        <span className="opacity-70">×</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
