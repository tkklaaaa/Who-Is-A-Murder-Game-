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

interface ManorRoomSlot {
  id: string;
  name: string;
  is_crime_scene: boolean;
  note?: string;
  x: number;
  y: number;
  w: number;
  h: number;
  fill: string;
  doorX: number;
  doorY: number;
  doorDir: "right" | "left" | "bottom" | "top";
  furnType: "bookshelf" | "dining" | "counter" | "lounge" | "foyer" | "study";
}

const PIN_COLORS = [
  "bg-emerald-500 text-white border-emerald-200",
  "bg-amber-400 text-black border-amber-100",
  "bg-fuchsia-500 text-white border-fuchsia-200",
  "bg-sky-400 text-black border-sky-100",
  "bg-orange-500 text-white border-orange-200",
  "bg-lime-400 text-black border-lime-100",
  "bg-pink-500 text-white border-pink-200",
  "bg-violet-500 text-white border-violet-200",
];

// Goose Goose Duck (Mallard Manor) inspired connected architectural room geometry (960 x 560)
const MANOR_SLOTS: Array<Omit<ManorRoomSlot, "id" | "name" | "is_crime_scene" | "note">> = [
  {
    // Top-Left (Library / Wing)
    x: 42,
    y: 42,
    w: 238,
    h: 205,
    fill: "#6a7558",
    doorX: 280,
    doorY: 145,
    doorDir: "right",
    furnType: "bookshelf",
  },
  {
    // Top-Center (Main Hall / Dining)
    x: 342,
    y: 42,
    w: 276,
    h: 185,
    fill: "#8f7d4f",
    doorX: 480,
    doorY: 227,
    doorDir: "bottom",
    furnType: "dining",
  },
  {
    // Top-Right (Bar / Kitchen / Office)
    x: 680,
    y: 42,
    w: 238,
    h: 205,
    fill: "#6c7a62",
    doorX: 680,
    doorY: 145,
    doorDir: "left",
    furnType: "counter",
  },
  {
    // Bottom-Left (Grounds / Storage / Patio)
    x: 42,
    y: 313,
    w: 238,
    h: 205,
    fill: "#58686f",
    doorX: 280,
    doorY: 415,
    doorDir: "right",
    furnType: "lounge",
  },
  {
    // Bottom-Center (Foyer / Entrance)
    x: 342,
    y: 333,
    w: 276,
    h: 185,
    fill: "#8b7a59",
    doorX: 480,
    doorY: 333,
    doorDir: "top",
    furnType: "foyer",
  },
  {
    // Bottom-Right (Study / VIP / Side Room)
    x: 680,
    y: 313,
    w: 238,
    h: 205,
    fill: "#5e756c",
    doorX: 680,
    doorY: 415,
    doorDir: "left",
    furnType: "study",
  },
];

function RoomFurniture({ slot }: { slot: ManorRoomSlot }) {
  const stroke = "rgba(20, 18, 15, 0.34)";
  const fill = "rgba(20, 18, 15, 0.14)";
  const { x, y, w, h, furnType } = slot;

  if (furnType === "bookshelf") {
    return (
      <g stroke={stroke} strokeWidth={1.5} fill={fill}>
        <rect x={x + 12} y={y + 12} width={w - 24} height={20} rx={2} />
        <rect x={x + 12} y={y + 38} width={22} height={h - 60} rx={2} />
        <rect x={x + 62} y={y + h - 52} width={96} height={32} rx={4} />
        <circle cx={x + 80} cy={y + h - 62} r={7} />
        <circle cx={x + 110} cy={y + h - 62} r={7} />
        <circle cx={x + 140} cy={y + h - 62} r={7} />
      </g>
    );
  }

  if (furnType === "dining") {
    return (
      <g stroke={stroke} strokeWidth={1.5} fill={fill}>
        <rect x={x + 48} y={y + 22} width={w - 96} height={26} rx={3} />
        <rect x={x + 58} y={y + h - 54} width={w - 116} height={32} rx={6} />
        {[0, 1, 2, 3].map((i) => (
          <g key={i}>
            <rect x={x + 74 + i * 36} y={y + h - 64} width={18} height={8} rx={2} />
            <rect x={x + 74 + i * 36} y={y + h - 20} width={18} height={8} rx={2} />
          </g>
        ))}
      </g>
    );
  }

  if (furnType === "counter") {
    return (
      <g stroke={stroke} strokeWidth={1.5} fill={fill}>
        <path
          d={`M ${x + w - 16} ${y + 16} H ${x + 36} V ${y + 44} H ${x + w - 44} V ${y + h - 24} H ${x + w - 16} Z`}
        />
        <circle cx={x + 62} cy={y + h - 56} r={22} />
        <circle cx={x + 122} cy={y + h - 42} r={14} />
      </g>
    );
  }

  if (furnType === "lounge") {
    return (
      <g stroke={stroke} strokeWidth={1.5} fill={fill}>
        <rect x={x + 16} y={y + 20} width={72} height={24} rx={5} />
        <rect x={x + 16} y={y + h - 46} width={96} height={26} rx={5} />
        <circle cx={x + w - 58} cy={y + 52} r={22} />
        <rect x={x + w - 82} y={y + h - 62} width={56} height={36} rx={4} />
      </g>
    );
  }

  if (furnType === "foyer") {
    return (
      <g stroke={stroke} strokeWidth={1.5} fill={fill}>
        {/* Twin staircases / foyer carpet */}
        <rect x={x + 14} y={y + 18} width={38} height={h - 36} rx={2} />
        <rect x={x + w - 52} y={y + 18} width={38} height={h - 36} rx={2} />
        {[0, 1, 2, 3, 4].map((i) => (
          <g key={i}>
            <line x1={x + 14} y1={y + 34 + i * 24} x2={x + 52} y2={y + 34 + i * 24} />
            <line
              x1={x + w - 52}
              y1={y + 34 + i * 24}
              x2={x + w - 14}
              y2={y + 34 + i * 24}
            />
          </g>
        ))}
        <rect x={x + 86} y={y + h - 44} width={w - 172} height={26} rx={4} />
      </g>
    );
  }

  return (
    <g stroke={stroke} strokeWidth={1.5} fill={fill}>
      <rect x={x + w - 92} y={y + 18} width={74} height={42} rx={4} />
      <circle cx={x + 58} cy={y + 58} r={20} />
      <rect x={x + 22} y={y + h - 48} width={w - 44} height={28} rx={4} />
    </g>
  );
}

export function LocationMap({ map, players, location }: LocationMapProps) {
  const { t, lang } = useLanguage();
  const [selectedPlayerId, setSelectedPlayerId] = useState<string | null>(null);
  const [focusedRoomId, setFocusedRoomId] = useState<string | null>(null);
  const [pins, setPins] = useState<Record<string, string>>({});

  const roomSlots = useMemo<ManorRoomSlot[]>(() => {
    const sliced = map.rooms.slice(0, 6);
    return sliced.map((r, idx) => ({
      ...r,
      ...MANOR_SLOTS[idx],
    }));
  }, [map.rooms]);

  const roomById = useMemo(() => {
    const m: Record<string, ManorRoomSlot> = {};
    for (const r of roomSlots) {
      m[r.id] = r;
    }
    return m;
  }, [roomSlots]);

  const playerColorMap = useMemo(() => {
    const m: Record<string, string> = {};
    players.forEach((p, idx) => {
      m[p.id] = PIN_COLORS[idx % PIN_COLORS.length];
    });
    return m;
  }, [players]);

  const lockedRoomIds = useMemo(() => {
    const set = new Set<string>();
    for (const r of roomSlots) {
      if (/ล็อก|โซ่|ปิด|lock|closed|锁/i.test(r.note || "")) {
        set.add(r.id);
      }
    }
    for (const c of map.connections) {
      if (/ล็อก|โซ่|ปิด|lock|closed|锁/i.test(c.label || "")) {
        set.add(c.from);
        set.add(c.to);
      }
    }
    return set;
  }, [roomSlots, map.connections]);

  function handleRoomClick(roomId: string) {
    if (selectedPlayerId) {
      setPins((prev) => {
        if (prev[selectedPlayerId] === roomId) {
          const next = { ...prev };
          delete next[selectedPlayerId];
          return next;
        }
        return { ...prev, [selectedPlayerId]: roomId };
      });
      return;
    }
    setFocusedRoomId((prev) => (prev === roomId ? null : roomId));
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
  const focusedRoom = focusedRoomId ? roomById[focusedRoomId] : null;
  const hallwayLabel = lang === "en" ? "HALLWAY" : lang === "zh" ? "走廊" : "โถงทางเดิน";

  if (roomSlots.length === 0) return null;

  return (
    <section className="rounded-3xl border border-amber-400/25 bg-zinc-900/60 p-5 backdrop-blur-xl">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Map className="h-5 w-5 text-amber-300" />
          <div>
            <h2 className="text-base font-bold text-white">
              {t.mapTitle}: <span className="text-amber-300">{location}</span>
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
        <div className="mb-3 flex flex-wrap items-center gap-1.5 rounded-2xl border border-white/10 bg-black/30 p-2.5">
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
                    ? "border-amber-400/50 bg-amber-500/20 text-amber-200"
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

      {/* Goose Goose Duck (Mallard Manor) Connected Architectural Floor Plan */}
      <div className="overflow-x-auto pb-1">
        <div className="relative min-w-[680px] overflow-hidden rounded-2xl border-2 border-[#3b3328] bg-[#a3947b] shadow-2xl">
          <svg viewBox="0 0 960 560" className="block h-auto w-full select-none">
            <defs>
              <pattern
                id="woodPlanks"
                width="24"
                height="24"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M 0 12 H 24 M 12 0 V 12 M 24 12 V 24"
                  stroke="rgba(30, 20, 12, 0.08)"
                  strokeWidth="1"
                  fill="none"
                />
              </pattern>
            </defs>

            {/* Parchment Outer Grounds */}
            <rect x={0} y={0} width={960} height={560} fill="#9c8e74" />
            <rect x={0} y={0} width={960} height={560} fill="url(#woodPlanks)" />

            {/* Decorative Outer Estate Frame */}
            <rect
              x={14}
              y={14}
              width={932}
              height={532}
              rx={10}
              fill="none"
              stroke="#2a241d"
              strokeWidth={3}
              strokeOpacity={0.45}
            />

            {/* Main Building Outer Silhouette Shadow */}
            <rect
              x={40}
              y={40}
              width={880}
              height={480}
              fill="#1b1713"
              stroke="#14110e"
              strokeWidth={6}
            />

            {/* Continuous Terracotta HALLWAY Network connecting all 6 rooms */}
            <g fill="#8c4b43">
              {/* Left Vertical Hallway */}
              <rect x={280} y={42} width={62} height={476} />
              {/* Right Vertical Hallway */}
              <rect x={618} y={42} width={62} height={476} />
              {/* Horizontal Main Corridor */}
              <rect x={42} y={247} width={876} height={66} />
              {/* Central Connector between Top-Center & Bottom-Center */}
              <rect x={342} y={227} width={276} height={106} />
            </g>

            {/* Subtle Hallway Carpet Pattern */}
            <rect x={280} y={42} width={62} height={476} fill="url(#woodPlanks)" />
            <rect x={618} y={42} width={62} height={476} fill="url(#woodPlanks)" />
            <rect x={42} y={247} width={876} height={66} fill="url(#woodPlanks)" />

            {/* Hallway Labels */}
            <text
              x={480}
              y={286}
              textAnchor="middle"
              fill="#f5e9dc"
              fontSize={16}
              fontWeight="800"
              letterSpacing="2"
              style={{ textShadow: "0 2px 3px rgba(0,0,0,0.65)" }}
            >
              {hallwayLabel}
            </text>
            <text
              x={160}
              y={285}
              textAnchor="middle"
              fill="rgba(245, 233, 220, 0.72)"
              fontSize={12}
              fontWeight="700"
              letterSpacing="1.5"
            >
              {hallwayLabel}
            </text>
            <text
              x={800}
              y={285}
              textAnchor="middle"
              fill="rgba(245, 233, 220, 0.72)"
              fontSize={12}
              fontWeight="700"
              letterSpacing="1.5"
            >
              {hallwayLabel}
            </text>

            {/* Connected Architectural Rooms */}
            {roomSlots.map((slot) => {
              const isFocused = focusedRoomId === slot.id;
              const isLocked = lockedRoomIds.has(slot.id);
              const roomFill = slot.is_crime_scene ? "#992638" : slot.fill;

              return (
                <g
                  key={slot.id}
                  onClick={() => handleRoomClick(slot.id)}
                  className="cursor-pointer transition-opacity hover:opacity-95"
                >
                  {/* Room Floor */}
                  <rect
                    x={slot.x}
                    y={slot.y}
                    width={slot.w}
                    height={slot.h}
                    fill={roomFill}
                    stroke={isFocused ? "#fde047" : "#181512"}
                    strokeWidth={isFocused ? 5 : 4.5}
                  />
                  {/* Subtle Floor Grain */}
                  <rect
                    x={slot.x}
                    y={slot.y}
                    width={slot.w}
                    height={slot.h}
                    fill="url(#woodPlanks)"
                  />

                  {/* Architectural Top-Down Furniture Sketch */}
                  <RoomFurniture slot={slot} />

                  {/* Punched-out Doorway Opening into Hallway */}
                  {slot.doorDir === "right" && (
                    <rect
                      x={slot.doorX - 4}
                      y={slot.doorY - 22}
                      width={9}
                      height={44}
                      fill={isLocked ? "#f43f5e" : "#8c4b43"}
                    />
                  )}
                  {slot.doorDir === "left" && (
                    <rect
                      x={slot.doorX - 5}
                      y={slot.doorY - 22}
                      width={9}
                      height={44}
                      fill={isLocked ? "#f43f5e" : "#8c4b43"}
                    />
                  )}
                  {slot.doorDir === "bottom" && (
                    <rect
                      x={slot.doorX - 26}
                      y={slot.doorY - 4}
                      width={52}
                      height={9}
                      fill={isLocked ? "#f43f5e" : "#8c4b43"}
                    />
                  )}
                  {slot.doorDir === "top" && (
                    <rect
                      x={slot.doorX - 26}
                      y={slot.doorY - 5}
                      width={52}
                      height={9}
                      fill={isLocked ? "#f43f5e" : "#8c4b43"}
                    />
                  )}

                  {/* Yellow Note Indicator (Goose Goose Duck / Among Us style) */}
                  {slot.note && (
                    <g transform={`translate(${slot.x + 22}, ${slot.y + 22})`}>
                      <circle r={12} fill="#facc15" stroke="#181512" strokeWidth={2.5} />
                      <text
                        x={0}
                        y={4.5}
                        textAnchor="middle"
                        fill="#181512"
                        fontSize={14}
                        fontWeight="900"
                      >
                        !
                      </text>
                    </g>
                  )}

                  {/* Room Title */}
                  <text
                    x={slot.x + slot.w / 2}
                    y={slot.y + slot.h / 2 - (slot.is_crime_scene ? 8 : 2)}
                    textAnchor="middle"
                    fill="#ffffff"
                    fontSize={18}
                    fontWeight="800"
                    style={{ textShadow: "0 2px 5px rgba(0,0,0,0.85)" }}
                  >
                    {slot.name}
                  </text>

                  {/* Compact Room Note */}
                  {slot.note && (
                    <text
                      x={slot.x + slot.w / 2}
                      y={slot.y + slot.h / 2 + (slot.is_crime_scene ? 14 : 20)}
                      textAnchor="middle"
                      fill="#f8fafc"
                      fontSize={11.5}
                      fontWeight="600"
                      style={{ textShadow: "0 1px 4px rgba(0,0,0,0.9)" }}
                    >
                      {slot.note.length > 26 ? `${slot.note.slice(0, 26)}…` : slot.note}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>

          {/* HTML Overlay for Crime Scene Badge & Suspect Pins */}
          <div className="pointer-events-none absolute inset-0 z-20">
            {roomSlots.map((slot) => {
              const pinnedHere = players.filter((p) => pins[p.id] === slot.id);
              const leftPct = ((slot.x + slot.w / 2) / 960) * 100;
              const badgeTopPct = ((slot.y + 12) / 560) * 100;
              const pinTopPct = ((slot.y + slot.h - 24) / 560) * 100;
              return (
                <div key={`ov-${slot.id}`}>
                  {slot.is_crime_scene && (
                    <div
                      style={{ left: `${leftPct}%`, top: `${badgeTopPct}%` }}
                      className="absolute -translate-x-1/2 rounded-full border border-rose-200/70 bg-rose-700 px-2.5 py-0.5 text-[10px] font-bold text-white shadow-md"
                    >
                      <span className="inline-flex items-center gap-1">
                        <Skull className="h-3 w-3" />
                        {t.mapCrimeScene}
                      </span>
                    </div>
                  )}

                  {pinnedHere.length > 0 && (
                    <div
                      style={{ left: `${leftPct}%`, top: `${pinTopPct}%` }}
                      className="pointer-events-auto absolute flex max-w-[23%] -translate-x-1/2 -translate-y-1/2 flex-wrap justify-center gap-1"
                    >
                      {pinnedHere.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={(e) => removePin(p.id, e)}
                          title="Remove pin"
                          className={`inline-flex items-center gap-0.5 rounded-full border px-2 py-0.5 text-[10px] font-bold shadow ${
                            playerColorMap[p.id]
                          }`}
                        >
                          <span>{p.name}</span>
                          <span className="opacity-80">×</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Focused Room Full Note Banner */}
      {focusedRoom && (
        <div className="mt-3 flex items-center justify-between gap-2 rounded-2xl border border-amber-400/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-100">
          <div>
            <span className="font-bold text-amber-300">{focusedRoom.name}: </span>
            <span>{focusedRoom.note || "-"}</span>
          </div>
          <button
            type="button"
            onClick={() => setFocusedRoomId(null)}
            className="text-[11px] text-zinc-400 hover:text-white"
          >
            ×
          </button>
        </div>
      )}
    </section>
  );
}
