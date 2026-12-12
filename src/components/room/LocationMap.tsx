"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Image as ImageIcon, Loader2, Map, MapPin, RotateCcw, Skull } from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import type { LocationMap as LocationMapData, PublicPlayerView } from "@/lib/types";

interface LocationMapProps {
  roomCode: string;
  map: LocationMapData;
  mapImageUrl?: string | null;
  players: PublicPlayerView[];
  location: string;
}

interface RoomSlot {
  id: string;
  name: string;
  is_crime_scene: boolean;
  note?: string;
  cx: number;
  cy: number;
  w: number;
  h: number;
  points: string; // SVG polygon points
}

const PIN_COLORS = [
  "bg-emerald-500 text-white border-emerald-200",
  "bg-amber-500 text-black border-amber-200",
  "bg-fuchsia-500 text-white border-fuchsia-200",
  "bg-cyan-500 text-black border-cyan-200",
  "bg-orange-500 text-white border-orange-200",
  "bg-lime-500 text-black border-lime-200",
  "bg-pink-500 text-white border-pink-200",
  "bg-violet-500 text-white border-violet-200",
];

function makeChamferedRect(
  cx: number,
  cy: number,
  w: number,
  h: number,
  cut: number
): string {
  const x1 = cx - w / 2;
  const x2 = cx + w / 2;
  const y1 = cy - h / 2;
  const y2 = cy + h / 2;
  return [
    `${x1 + cut},${y1}`,
    `${x2 - cut},${y1}`,
    `${x2},${y1 + cut}`,
    `${x2},${y2 - cut}`,
    `${x2 - cut},${y2}`,
    `${x1 + cut},${y2}`,
    `${x1},${y2 - cut}`,
    `${x1},${y1 + cut}`,
  ].join(" ");
}

function buildAmongUsSlots(rooms: LocationMapData["rooms"]): RoomSlot[] {
  const sliced = rooms.slice(0, 6);
  const count = sliced.length;

  // Carefully balanced Skeld-inspired blueprint slots inside 920 x 480 viewBox
  const templates: Record<number, Array<{ cx: number; cy: number; w: number; h: number; cut: number }>> = {
    1: [{ cx: 460, cy: 240, w: 260, h: 170, cut: 36 }],
    2: [
      { cx: 260, cy: 240, w: 230, h: 160, cut: 28 },
      { cx: 660, cy: 240, w: 230, h: 160, cut: 28 },
    ],
    3: [
      { cx: 460, cy: 130, w: 250, h: 150, cut: 34 },
      { cx: 210, cy: 345, w: 220, h: 145, cut: 24 },
      { cx: 710, cy: 345, w: 220, h: 145, cut: 24 },
    ],
    4: [
      { cx: 230, cy: 130, w: 230, h: 145, cut: 26 },
      { cx: 690, cy: 130, w: 230, h: 145, cut: 26 },
      { cx: 230, cy: 350, w: 230, h: 145, cut: 26 },
      { cx: 690, cy: 350, w: 230, h: 145, cut: 26 },
    ],
    5: [
      { cx: 460, cy: 125, w: 240, h: 155, cut: 38 }, // Central octagon hub (like Cafeteria)
      { cx: 165, cy: 130, w: 195, h: 135, cut: 22 },
      { cx: 755, cy: 130, w: 195, h: 135, cut: 22 },
      { cx: 245, cy: 355, w: 215, h: 140, cut: 26 },
      { cx: 675, cy: 355, w: 215, h: 140, cut: 26 },
    ],
    6: [
      { cx: 165, cy: 125, w: 195, h: 135, cut: 22 }, // Top-Left (Upper Engine)
      { cx: 460, cy: 125, w: 235, h: 155, cut: 38 }, // Top-Center Octagon (Cafeteria)
      { cx: 755, cy: 125, w: 195, h: 135, cut: 24 }, // Top-Right (Weapons)
      { cx: 165, cy: 355, w: 195, h: 135, cut: 22 }, // Bottom-Left (Lower Engine)
      { cx: 460, cy: 355, w: 220, h: 145, cut: 30 }, // Bottom-Center (Storage)
      { cx: 755, cy: 355, w: 195, h: 135, cut: 24 }, // Bottom-Right (Shields)
    ],
  };

  const layout = templates[count] ?? templates[6];
  return sliced.map((r, idx) => {
    const t = layout[idx];
    return {
      ...r,
      ...t,
      points: makeChamferedRect(t.cx, t.cy, t.w, t.h, t.cut),
    };
  });
}

function buildOrthogonalPath(a: RoomSlot, b: RoomSlot): { d: string; midX: number; midY: number } {
  const dx = Math.abs(a.cx - b.cx);
  const dy = Math.abs(a.cy - b.cy);

  // Straight horizontal or vertical hallway
  if (dy < 25 || dx < 25) {
    return {
      d: `M ${a.cx} ${a.cy} L ${b.cx} ${b.cy}`,
      midX: (a.cx + b.cx) / 2,
      midY: (a.cy + b.cy) / 2,
    };
  }

  // Right-angle L-shaped hallway (classic Among Us corridor bend)
  const elbowX = b.cx;
  const elbowY = a.cy;
  return {
    d: `M ${a.cx} ${a.cy} L ${elbowX} ${elbowY} L ${b.cx} ${b.cy}`,
    midX: (a.cx + elbowX) / 2,
    midY: elbowY,
  };
}

export function LocationMap({
  roomCode,
  map,
  mapImageUrl,
  players,
  location,
}: LocationMapProps) {
  const { t, lang } = useLanguage();
  const [selectedPlayerId, setSelectedPlayerId] = useState<string | null>(null);
  const [focusedRoomId, setFocusedRoomId] = useState<string | null>(null);
  const [pins, setPins] = useState<Record<string, string>>({});
  const [localImageUrl, setLocalImageUrl] = useState<string | null>(mapImageUrl ?? null);
  const [loadingImage, setLoadingImage] = useState(false);
  const [viewMode, setViewMode] = useState<"image" | "blueprint">("image");
  const requestedRef = useRef(false);

  useEffect(() => {
    if (mapImageUrl) {
      setLocalImageUrl(mapImageUrl);
    }
  }, [mapImageUrl]);

  // Auto-generate illustrated top-down AI map image once per round
  useEffect(() => {
    if (localImageUrl || mapImageUrl || requestedRef.current || !roomCode) return;
    requestedRef.current = true;
    setLoadingImage(true);
    fetch(`/api/rooms/${roomCode}/map-image`, { method: "POST" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { map_image_url?: string } | null) => {
        if (data?.map_image_url) {
          setLocalImageUrl(data.map_image_url);
        }
      })
      .catch(() => {
        // Fallback smoothly to tactical blueprint
      })
      .finally(() => {
        setLoadingImage(false);
      });
  }, [roomCode, localImageUrl, mapImageUrl]);

  const effectiveImageUrl = localImageUrl ?? mapImageUrl ?? null;
  const showImageMode = Boolean(effectiveImageUrl && viewMode === "image");
  const imageTabLabel = lang === "en" ? "Map Image" : lang === "zh" ? "实景地图" : "รูปแผนที่";
  const blueprintTabLabel = lang === "en" ? "Blueprint" : lang === "zh" ? "结构图" : "แผนผัง";
  const drawingLabel =
    lang === "en" ? "Drawing AI map..." : lang === "zh" ? "正在绘制地图..." : "กำลังวาดรูปแผนที่...";

  const roomSlots = useMemo(() => buildAmongUsSlots(map.rooms), [map.rooms]);

  const roomById = useMemo(() => {
    const m: Record<string, RoomSlot> = {};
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

  const validConnections = useMemo(() => {
    const seen = new Set<string>();
    return map.connections
      .filter((c) => {
        if (!roomById[c.from] || !roomById[c.to] || c.from === c.to) return false;
        const key = [c.from, c.to].sort().join("--");
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .map((c) => {
        const a = roomById[c.from];
        const b = roomById[c.to];
        const geom = buildOrthogonalPath(a, b);
        const isLocked = /ล็อก|โซ่|ปิด|lock|closed|锁/i.test(c.label || "");
        return { ...c, ...geom, isLocked };
      });
  }, [map.connections, roomById]);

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

  if (roomSlots.length === 0) return null;

  return (
    <section className="rounded-3xl border border-blue-400/25 bg-zinc-900/60 p-5 backdrop-blur-xl">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Map className="h-5 w-5 text-blue-400" />
          <div>
            <h2 className="text-base font-bold text-white">
              {t.mapTitle}: <span className="text-blue-400">{location}</span>
            </h2>
            <p className="text-[11px] text-zinc-400">{t.mapPinHint}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {loadingImage && (
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-400/30 bg-indigo-500/15 px-2.5 py-1 text-[11px] text-indigo-200">
              <Loader2 className="h-3 w-3 animate-spin" />
              <span>{drawingLabel}</span>
            </span>
          )}
          {effectiveImageUrl && (
            <div className="inline-flex rounded-xl border border-white/10 bg-black/40 p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setViewMode("image")}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-medium transition ${
                  viewMode === "image"
                    ? "bg-blue-600 text-white"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <ImageIcon className="h-3 w-3" />
                <span>{imageTabLabel}</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("blueprint")}
                className={`rounded-lg px-2.5 py-1 font-medium transition ${
                  viewMode === "blueprint"
                    ? "bg-blue-600 text-white"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {blueprintTabLabel}
              </button>
            </div>
          )}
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
                    ? "border-blue-400/50 bg-blue-500/20 text-blue-200"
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

      {/* Illustrated AI Map Mode OR Among Us Tactical Blueprint */}
      <div className="overflow-x-auto pb-1">
        <div
          className="relative min-w-[660px] overflow-hidden rounded-2xl border border-blue-400/25"
          style={{
            background:
              "radial-gradient(circle at 50% 50%, rgba(15, 23, 42, 0.92), rgba(9, 11, 18, 0.98))",
          }}
        >
          {showImageMode && effectiveImageUrl ? (
            <div className="relative aspect-[16/9] w-full">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={effectiveImageUrl}
                alt={location}
                className="h-full w-full object-cover"
              />
              {/* Subtle dark gradient so room labels & pins stay crisp */}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/25 via-transparent to-black/35" />

              {/* Interactive Room Markers & Suspect Pins overlaid on the AI Map Image */}
              <div className="absolute inset-0 z-20">
                {roomSlots.map((r) => {
                  const pinnedHere = players.filter((p) => pins[p.id] === r.id);
                  const leftPct = (r.cx / 920) * 100;
                  const topPct = (r.cy / 480) * 100;
                  return (
                    <div
                      key={`img-rm-${r.id}`}
                      onClick={() => handleRoomClick(r.id)}
                      style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                      className={`absolute flex max-w-[26%] -translate-x-1/2 -translate-y-1/2 cursor-pointer flex-col items-center gap-1 rounded-2xl border px-3 py-2 text-center shadow-xl backdrop-blur-md transition hover:scale-105 ${
                        r.is_crime_scene
                          ? "border-rose-400/80 bg-rose-950/80 text-white"
                          : "border-white/25 bg-black/70 text-white hover:border-blue-400"
                      }`}
                    >
                      <div className="flex items-center gap-1.5">
                        {r.is_crime_scene && (
                          <Skull className="h-3.5 w-3.5 shrink-0 text-rose-400" />
                        )}
                        <span className="text-xs font-bold leading-tight">{r.name}</span>
                      </div>
                      {r.note && (
                        <span className="text-[10px] leading-snug text-zinc-200/90">
                          {r.note.length > 32 ? `${r.note.slice(0, 32)}…` : r.note}
                        </span>
                      )}
                      {pinnedHere.length > 0 && (
                        <div className="mt-1 flex flex-wrap justify-center gap-1">
                          {pinnedHere.map((p) => (
                            <button
                              key={p.id}
                              type="button"
                              onClick={(e) => removePin(p.id, e)}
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
          ) : (
            <>
              {/* Subtle Blueprint Grid Overlay */}
              <div
                className="pointer-events-none absolute inset-0 opacity-30"
                style={{
                  backgroundImage:
                    "linear-gradient(rgba(147, 197, 253, 0.14) 1px, transparent 1px), linear-gradient(90deg, rgba(147, 197, 253, 0.14) 1px, transparent 1px)",
                  backgroundSize: "28px 28px",
                }}
              />

              <svg viewBox="0 0 920 480" className="relative z-10 block h-auto w-full select-none">
            {/* PASS 1: Corridor Outer White Walls */}
            {validConnections.map((c, idx) => (
              <path
                key={`wall-${idx}`}
                d={c.d}
                fill="none"
                stroke="#e2e8f0"
                strokeWidth={44}
                strokeLinejoin="round"
                strokeLinecap="square"
              />
            ))}

            {/* PASS 2: Corridor Inner Translucent Hallway Fill */}
            {validConnections.map((c, idx) => (
              <path
                key={`hall-${idx}`}
                d={c.d}
                fill="none"
                stroke={c.isLocked ? "#9f1239" : "#93b4f5"}
                strokeOpacity={c.isLocked ? 0.9 : 0.78}
                strokeWidth={36}
                strokeLinejoin="round"
                strokeLinecap="square"
              />
            ))}

            {/* Locked Corridor Center Dash Indicator */}
            {validConnections
              .filter((c) => c.isLocked)
              .map((c, idx) => (
                <path
                  key={`lockdash-${idx}`}
                  d={c.d}
                  fill="none"
                  stroke="#fda4af"
                  strokeWidth={4}
                  strokeDasharray="10 8"
                />
              ))}

            {/* PASS 3: Chamfered Tactical Rooms (Among Us Skeld Style) */}
            {roomSlots.map((r) => {
              const isFocused = focusedRoomId === r.id;
              return (
                <g
                  key={r.id}
                  onClick={() => handleRoomClick(r.id)}
                  className="cursor-pointer transition-opacity hover:opacity-95"
                >
                  <polygon
                    points={r.points}
                    fill={r.is_crime_scene ? "rgba(225, 29, 72, 0.88)" : "rgba(29, 78, 216, 0.86)"}
                    stroke={isFocused ? "#fde047" : "#f8fafc"}
                    strokeWidth={isFocused ? 4.5 : 3.5}
                    strokeLinejoin="round"
                  />
                  {/* Inner Blueprint Highlight Frame */}
                  <polygon
                    points={makeChamferedRect(r.cx, r.cy, r.w - 14, r.h - 14, Math.max(10, 18))}
                    fill="none"
                    stroke="rgba(255, 255, 255, 0.22)"
                    strokeWidth={1.5}
                  />

                  {/* Yellow '!' Marker (Among Us Task Style) when room has a note */}
                  {r.note && (
                    <g transform={`translate(${r.cx - r.w / 2 + 24}, ${r.cy - r.h / 2 + 24})`}>
                      <circle r={13} fill="#eab308" stroke="#18181b" strokeWidth={2.5} />
                      <text
                        x={0}
                        y={5}
                        textAnchor="middle"
                        fill="#18181b"
                        fontSize={16}
                        fontWeight="900"
                      >
                        !
                      </text>
                    </g>
                  )}

                  {/* Room Name */}
                  <text
                    x={r.cx}
                    y={r.cy - (r.is_crime_scene ? 10 : 4)}
                    textAnchor="middle"
                    fill="#ffffff"
                    fontSize={16}
                    fontWeight="700"
                    style={{ textShadow: "0 2px 4px rgba(0,0,0,0.85)" }}
                  >
                    {r.name}
                  </text>

                  {/* Short Note Under Room Name */}
                  {r.note && (
                    <text
                      x={r.cx}
                      y={r.cy + (r.is_crime_scene ? 10 : 16)}
                      textAnchor="middle"
                      fill="rgba(241, 245, 249, 0.9)"
                      fontSize={11}
                      fontWeight="500"
                    >
                      {r.note.length > 26 ? `${r.note.slice(0, 26)}…` : r.note}
                    </text>
                  )}
                </g>
              );
            })}

            {/* Corridor Midpoint Labels */}
            {validConnections.map((c, idx) => {
              if (!c.label?.trim()) return null;
              const shortLabel = c.label.length > 16 ? `${c.label.slice(0, 16)}…` : c.label;
              const pillW = Math.max(70, shortLabel.length * 7.2 + 18);
              return (
                <g
                  key={`lbl-${idx}`}
                  transform={`translate(${c.midX}, ${c.midY})`}
                  className="pointer-events-none"
                >
                  <rect
                    x={-pillW / 2}
                    y={-11}
                    width={pillW}
                    height={22}
                    rx={11}
                    fill={c.isLocked ? "#881337" : "#0f172a"}
                    stroke={c.isLocked ? "#fb7185" : "#93c5fd"}
                    strokeWidth={1.5}
                  />
                  <text
                    x={0}
                    y={4}
                    textAnchor="middle"
                    fill={c.isLocked ? "#fecdd3" : "#e0f2fe"}
                    fontSize={10.5}
                    fontWeight="600"
                  >
                    {shortLabel}
                  </text>
                </g>
              );
            })}
          </svg>

          {/* HTML Overlay for Crime Scene Badge & Interactive Suspect Pins */}
          <div className="pointer-events-none absolute inset-0 z-20">
            {roomSlots.map((r) => {
              const pinnedHere = players.filter((p) => pins[p.id] === r.id);
              const leftPct = (r.cx / 920) * 100;
              const topPct = ((r.cy + r.h / 2 - 22) / 480) * 100;
              const badgeTopPct = ((r.cy - r.h / 2 + 10) / 480) * 100;
              return (
                <div key={`ov-${r.id}`}>
                  {r.is_crime_scene && (
                    <div
                      style={{ left: `${leftPct}%`, top: `${badgeTopPct}%` }}
                      className="absolute -translate-x-1/2 rounded-full border border-white/40 bg-black/70 px-2 py-0.5 text-[10px] font-bold text-rose-300 shadow"
                    >
                      <span className="inline-flex items-center gap-1">
                        <Skull className="h-2.5 w-2.5" />
                        {t.mapCrimeScene}
                      </span>
                    </div>
                  )}

                  {pinnedHere.length > 0 && (
                    <div
                      style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                      className="pointer-events-auto absolute flex max-w-[20%] -translate-x-1/2 -translate-y-1/2 flex-wrap justify-center gap-1"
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
            </>
          )}
        </div>
      </div>

      {/* Focused Room Full Note Drawer (when tapping a room without a suspect selected) */}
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
