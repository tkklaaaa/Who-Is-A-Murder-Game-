"use client";

import { useEffect, useMemo, useState } from "react";
import { Layers, Map as MapIcon, MapPin, RotateCcw, Skull } from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import type { LocationMap as LocationMapData, PublicPlayerView } from "@/lib/types";

interface LocationMapProps {
  map: LocationMapData;
  players: PublicPlayerView[];
  location: string;
}

type MapTheme = "ship" | "train" | "manor" | "venue" | "facility";

interface PolyRoomSlot {
  id: string;
  name: string;
  is_crime_scene: boolean;
  note?: string;
  floor: number;
  floor_label?: string;
  points: string; // SVG polygon points
  cx: number; // label center X
  cy: number; // label center Y
  badgeX: number; // yellow '!' X
  badgeY: number; // yellow '!' Y
  fill: string;
  detailKind:
    | "banquet"
    | "cabin"
    | "engine"
    | "deck"
    | "bar"
    | "vip"
    | "stage"
    | "library"
    | "foyer"
    | "garden"
    | "kitchen"
    | "office";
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

function detectMapTheme(location: string): MapTheme {
  const s = location.toLowerCase();
  if (/เรือ|ยอชท์|สำราญ|ทะเล|เกาะ|ship|yacht|cruise|boat|ferry/.test(s)) return "ship";
  if (/รถไฟ|โบกี้|ขบวน|train|express|rail/.test(s)) return "train";
  if (/ผับ|บาร์|คลับ|คาราโอเกะ|ร้านเหล้า|คาเฟ่|หมูกระทะ|ร้านอาหาร|ชาบู|pub|bar|club|cafe|restaurant|bbq/.test(s)) {
    return "venue";
  }
  if (/โรงพยาบาล|คลินิก|ออฟฟิศ|บริษัท|โรงเรียน|มหาลัย|ห้องแล็บ|ยาน|อวกาศ|hospital|clinic|office|school|lab|space|station/.test(s)) {
    return "facility";
  }
  return "manor";
}

// 5 Hand-Crafted Architectural Blueprint Templates (viewBox 960 x 560)
const THEME_SLOTS: Record<
  MapTheme,
  Array<Omit<PolyRoomSlot, "id" | "name" | "is_crime_scene" | "note" | "floor" | "floor_label">>
> = {
  // 1. CRUISE SHIP — Pointed bow on right, curved stern on left, ocean outside!
  ship: [
    {
      // Stern Lounge (Left)
      points: "75,165 215,125 215,245 75,245 55,205",
      cx: 145,
      cy: 192,
      badgeX: 98,
      badgeY: 175,
      fill: "#6b775b",
      detailKind: "bar",
    },
    {
      // Grand Banquet Hall (Upper Mid)
      points: "225,115 535,105 535,235 225,235",
      cx: 380,
      cy: 170,
      badgeX: 248,
      badgeY: 136,
      fill: "#917d4e",
      detailKind: "banquet",
    },
    {
      // Upper Bridge / Sun Deck (Upper Right)
      points: "545,108 730,132 765,235 545,235",
      cx: 645,
      cy: 176,
      badgeX: 568,
      badgeY: 132,
      fill: "#5b727a",
      detailKind: "office",
    },
    {
      // Lower Engine Room (Bottom Left)
      points: "75,315 265,315 265,445 105,425 55,355",
      cx: 175,
      cy: 378,
      badgeX: 98,
      badgeY: 338,
      fill: "#55646b",
      detailKind: "engine",
    },
    {
      // VIP Private Cabins (Bottom Center)
      points: "275,320 585,320 585,455 275,450",
      cx: 430,
      cy: 388,
      badgeX: 298,
      badgeY: 342,
      fill: "#877657",
      detailKind: "cabin",
    },
    {
      // Bow Front Deck (Pointed Right Tip!)
      points: "595,315 765,315 895,280 765,245 735,435 595,450",
      cx: 705,
      cy: 360,
      badgeX: 618,
      badgeY: 338,
      fill: "#5d776e",
      detailKind: "deck",
    },
  ],

  // 2. LUXURY TRAIN — 6 Connected Railway Carriages with couplers & tracks!
  train: [
    {
      points: "42,95 270,95 288,113 288,242 270,260 42,260 28,242 28,113",
      cx: 158,
      cy: 178,
      badgeX: 54,
      badgeY: 120,
      fill: "#6a7558",
      detailKind: "cabin",
    },
    {
      points: "338,95 622,95 638,113 638,242 622,260 338,260 322,242 322,113",
      cx: 480,
      cy: 178,
      badgeX: 348,
      badgeY: 120,
      fill: "#917d4e",
      detailKind: "banquet",
    },
    {
      points: "688,95 885,95 930,145 930,210 885,260 688,260 672,242 672,113",
      cx: 795,
      cy: 178,
      badgeX: 698,
      badgeY: 120,
      fill: "#576870",
      detailKind: "engine",
    },
    {
      points: "42,320 270,320 288,338 288,467 270,485 42,485 28,467 28,338",
      cx: 158,
      cy: 402,
      badgeX: 54,
      badgeY: 344,
      fill: "#637868",
      detailKind: "kitchen",
    },
    {
      points: "338,320 622,320 638,338 638,467 622,485 338,485 322,467 322,338",
      cx: 480,
      cy: 402,
      badgeX: 348,
      badgeY: 344,
      fill: "#877657",
      detailKind: "vip",
    },
    {
      points: "688,320 910,320 928,338 928,467 910,485 688,485 672,467 672,338",
      cx: 800,
      cy: 402,
      badgeX: 698,
      badgeY: 344,
      fill: "#5b716b",
      detailKind: "bar",
    },
  ],

  // 3. MALLARD MANOR / HOTEL / TEMPLE — Asymmetric Goose Goose Duck Estate!
  manor: [
    {
      // Asymmetric L-Wing Library (Top-Left)
      points: "55,48 265,48 265,195 210,195 210,255 85,255 55,215",
      cx: 158,
      cy: 145,
      badgeX: 78,
      badgeY: 72,
      fill: "#6e7758",
      detailKind: "library",
    },
    {
      // Protruding Bay-Window Sun/Banquet Hall (Top-Center)
      points: "340,72 415,32 545,32 620,72 620,215 340,215",
      cx: 480,
      cy: 132,
      badgeX: 364,
      badgeY: 94,
      fill: "#917d4e",
      detailKind: "banquet",
    },
    {
      // East Wing Kitchen / Study (Top-Right)
      points: "695,55 895,55 915,105 915,245 695,245",
      cx: 805,
      cy: 152,
      badgeX: 718,
      badgeY: 78,
      fill: "#65785d",
      detailKind: "kitchen",
    },
    {
      // Outdoor Grounds / Garden (Bottom-Left)
      points: "55,305 245,305 245,425 285,425 285,510 55,510",
      cx: 155,
      cy: 412,
      badgeX: 78,
      badgeY: 328,
      fill: "#54676d",
      detailKind: "garden",
    },
    {
      // Grand Foyer / Twin Staircase Hall (Bottom-Center)
      points: "315,355 645,355 645,510 565,510 545,528 415,528 395,510 315,510",
      cx: 480,
      cy: 432,
      badgeX: 338,
      badgeY: 378,
      fill: "#8b7a59",
      detailKind: "foyer",
    },
    {
      // Pond / Terrace / Private Chamber (Bottom-Right)
      points: "695,310 915,310 915,475 865,510 695,510",
      cx: 805,
      cy: 410,
      badgeX: 718,
      badgeY: 334,
      fill: "#5b746a",
      detailKind: "cabin",
    },
  ],

  // 4. PUB / NIGHTCLUB / RESTAURANT — Octagonal Stage + Curved Bar + VIP Alcove!
  venue: [
    {
      // Main Bar Counter Wing (Top-Left)
      points: "50,65 285,65 285,220 110,220 50,180",
      cx: 172,
      cy: 142,
      badgeX: 74,
      badgeY: 88,
      fill: "#6c7658",
      detailKind: "bar",
    },
    {
      // Central Octagonal Dance Floor / Main Dining (Center Hub!)
      points: "375,55 585,55 645,115 645,235 585,285 375,285 315,235 315,115",
      cx: 480,
      cy: 170,
      badgeX: 370,
      badgeY: 90,
      fill: "#927c4d",
      detailKind: "stage",
    },
    {
      // DJ Booth / Stage Wing (Top-Right)
      points: "690,60 885,60 915,120 915,225 690,225",
      cx: 800,
      cy: 145,
      badgeX: 712,
      badgeY: 84,
      fill: "#667862",
      detailKind: "office",
    },
    {
      // Velvet VIP Lounge (Bottom-Left)
      points: "50,315 295,315 295,495 95,495 50,445",
      cx: 175,
      cy: 405,
      badgeX: 74,
      badgeY: 338,
      fill: "#5b6973",
      detailKind: "vip",
    },
    {
      // Back Stockroom / Kitchen (Bottom-Center)
      points: "345,355 615,355 615,505 345,505",
      cx: 480,
      cy: 430,
      badgeX: 368,
      badgeY: 378,
      fill: "#877558",
      detailKind: "kitchen",
    },
    {
      // Restrooms / Side Alley (Bottom-Right)
      points: "675,320 915,320 915,465 860,505 675,505",
      cx: 792,
      cy: 412,
      badgeX: 698,
      badgeY: 344,
      fill: "#58736a",
      detailKind: "foyer",
    },
  ],

  // 5. HOSPITAL / OFFICE / LAB / SCI-FI — Skeld-Inspired Chamfered Wings!
  facility: [
    {
      // NW Wing
      points: "75,55 265,55 285,75 285,210 265,230 55,230 55,95",
      cx: 170,
      cy: 142,
      badgeX: 84,
      badgeY: 82,
      fill: "#546e82",
      detailKind: "office",
    },
    {
      // Central Octagon Atrium
      points: "385,42 575,42 630,97 630,208 575,255 385,255 330,208 330,97",
      cx: 480,
      cy: 148,
      badgeX: 382,
      badgeY: 78,
      fill: "#7c7554",
      detailKind: "foyer",
    },
    {
      // NE Wing
      points: "695,55 885,55 910,100 910,230 695,230 675,210 675,75",
      cx: 792,
      cy: 142,
      badgeX: 702,
      badgeY: 82,
      fill: "#5b776d",
      detailKind: "cabin",
    },
    {
      // SW Wing
      points: "55,325 265,325 285,345 285,485 265,505 95,505 55,460",
      cx: 170,
      cy: 415,
      badgeX: 82,
      badgeY: 350,
      fill: "#586876",
      detailKind: "engine",
    },
    {
      // South Wing
      points: "355,345 605,345 625,365 625,490 590,515 370,515 335,490 335,365",
      cx: 480,
      cy: 430,
      badgeX: 366,
      badgeY: 372,
      fill: "#827456",
      detailKind: "banquet",
    },
    {
      // SE Wing
      points: "675,345 695,325 910,325 910,455 865,505 695,505 675,485",
      cx: 792,
      cy: 415,
      badgeX: 702,
      badgeY: 350,
      fill: "#5f7562",
      detailKind: "library",
    },
  ],
};

function RoomInteriorDetails({ slot }: { slot: PolyRoomSlot }) {
  const s = "rgba(18, 16, 13, 0.36)";
  const f = "rgba(18, 16, 13, 0.14)";
  const { cx, cy, detailKind } = slot;

  switch (detailKind) {
    case "banquet":
      return (
        <g stroke={s} strokeWidth={1.5} fill={f}>
          <rect x={cx - 82} y={cy - 48} width={164} height={24} rx={4} />
          <rect x={cx - 76} y={cy + 26} width={152} height={28} rx={6} />
          {[-56, -20, 16, 52].map((dx) => (
            <g key={dx}>
              <rect x={cx + dx - 8} y={cy + 16} width={16} height={7} rx={2} />
              <rect x={cx + dx - 8} y={cy + 56} width={16} height={7} rx={2} />
            </g>
          ))}
        </g>
      );
    case "bar":
      return (
        <g stroke={s} strokeWidth={1.5} fill={f}>
          <path d={`M ${cx - 65} ${cy - 46} H ${cx + 65} V ${cy - 20} H ${cx - 40} V ${cy + 40} H ${cx - 65} Z`} />
          {[-20, 12, 44].map((dx) => (
            <circle key={dx} cx={cx + dx} cy={cy - 8} r={7} />
          ))}
          <circle cx={cx + 32} cy={cy + 36} r={18} />
        </g>
      );
    case "cabin":
      return (
        <g stroke={s} strokeWidth={1.5} fill={f}>
          <rect x={cx - 75} y={cy - 44} width={58} height={36} rx={4} />
          <rect x={cx - 71} y={cy - 40} width={16} height={28} rx={2} />
          <rect x={cx + 18} y={cy - 44} width={58} height={36} rx={4} />
          <rect x={cx + 56} y={cy - 40} width={16} height={28} rx={2} />
          <rect x={cx - 32} y={cy + 26} width={64} height={24} rx={3} />
        </g>
      );
    case "engine":
      return (
        <g stroke={s} strokeWidth={1.5} fill={f}>
          <rect x={cx - 68} y={cy - 44} width={52} height={34} rx={3} />
          <circle cx={cx + 34} cy={cy - 28} r={18} />
          <circle cx={cx + 34} cy={cy - 28} r={7} />
          <rect x={cx - 64} y={cy + 26} width={128} height={22} rx={3} />
          <line x1={cx - 64} y1={cy + 37} x2={cx + 64} y2={cy + 37} />
        </g>
      );
    case "deck":
      return (
        <g stroke={s} strokeWidth={1.5} fill={f}>
          <rect x={cx - 58} y={cy - 44} width={34} height={20} rx={4} />
          <rect x={cx - 12} y={cy - 44} width={34} height={20} rx={4} />
          <circle cx={cx + 46} cy={cy - 26} r={14} />
          <path d={`M ${cx - 52} ${cy + 34} Q ${cx} ${cy + 20} ${cx + 52} ${cy + 34}`} fill="none" />
        </g>
      );
    case "library":
      return (
        <g stroke={s} strokeWidth={1.5} fill={f}>
          <rect x={cx - 78} y={cy - 64} width={156} height={18} rx={2} />
          <rect x={cx - 78} y={cy - 40} width={20} height={86} rx={2} />
          <rect x={cx - 28} y={cy + 26} width={88} height={28} rx={4} />
        </g>
      );
    case "garden":
      return (
        <g stroke={s} strokeWidth={1.5} fill={f}>
          <circle cx={cx - 48} cy={cy - 42} r={22} />
          <circle cx={cx + 42} cy={cy - 34} r={18} />
          <path d={`M ${cx - 60} ${cy + 45} Q ${cx} ${cy + 20} ${cx + 65} ${cy + 48}`} fill="none" />
          <circle cx={cx - 26} cy={cy + 42} r={14} />
        </g>
      );
    case "stage":
      return (
        <g stroke={s} strokeWidth={1.5} fill={f}>
          <circle cx={cx} cy={cy} r={56} strokeDasharray="6 5" fill="none" />
          <rect x={cx - 52} y={cy - 78} width={104} height={20} rx={6} />
          <circle cx={cx - 72} cy={cy + 46} r={14} />
          <circle cx={cx + 72} cy={cy + 46} r={14} />
        </g>
      );
    case "vip":
      return (
        <g stroke={s} strokeWidth={1.5} fill={f}>
          <path d={`M ${cx - 68} ${cy - 48} H ${cx + 68} V ${cy - 28} H ${cx - 46} V ${cy + 44} H ${cx - 68} Z`} />
          <rect x={cx - 18} y={cy + 16} width={76} height={32} rx={6} />
        </g>
      );
    case "kitchen":
      return (
        <g stroke={s} strokeWidth={1.5} fill={f}>
          <rect x={cx - 74} y={cy - 54} width={148} height={20} rx={2} />
          <circle cx={cx - 46} cy={cy - 44} r={5} />
          <circle cx={cx - 28} cy={cy - 44} r={5} />
          <rect x={cx - 48} y={cy + 26} width={96} height={28} rx={3} />
        </g>
      );
    case "foyer":
      return (
        <g stroke={s} strokeWidth={1.5} fill={f}>
          <rect x={cx - 110} y={cy - 48} width={32} height={96} rx={2} />
          <rect x={cx + 78} y={cy - 48} width={32} height={96} rx={2} />
          {[-28, -10, 8, 26].map((dy) => (
            <g key={dy}>
              <line x1={cx - 110} y1={cy + dy} x2={cx - 78} y2={cy + dy} />
              <line x1={cx + 78} y1={cy + dy} x2={cx + 110} y2={cy + dy} />
            </g>
          ))}
        </g>
      );
    default:
      return (
        <g stroke={s} strokeWidth={1.5} fill={f}>
          <rect x={cx - 64} y={cy - 46} width={64} height={32} rx={4} />
          <circle cx={cx + 42} cy={cy - 30} r={16} />
          <rect x={cx - 52} y={cy + 28} width={104} height={22} rx={4} />
        </g>
      );
  }
}

function ThemeBackdrop({
  theme,
  floor,
  hallwayLabel,
}: {
  theme: MapTheme;
  floor: number;
  hallwayLabel: string;
}) {
  const isUpperFloor = floor >= 2;
  const isTopDeck = floor >= 3;

  if (theme === "ship") {
    return (
      <>
        {/* Deep Ocean Background */}
        <rect x={0} y={0} width={960} height={560} fill={isTopDeck ? "#163042" : "#1f3b4d"} />
        {/* Ocean Wave Ripples */}
        <g stroke="rgba(186, 230, 253, 0.14)" strokeWidth={2} fill="none">
          <path d="M 30 50 Q 90 35 150 50 T 270 50 T 390 50 T 510 50 T 630 50 T 750 50 T 900 50" />
          <path d="M 20 515 Q 80 500 140 515 T 260 515 T 380 515 T 500 515 T 620 515 T 740 515 T 910 515" />
          <path d="M 810 95 Q 855 82 905 95" />
          <path d="M 825 465 Q 870 452 920 465" />
        </g>
        {/* Cruise Ship Hull — narrower superstructure on upper decks */}
        <path
          d={
            isUpperFloor
              ? "M 70,165 Q 40,280 70,395 L 135,435 L 590,455 L 745,430 L 890,280 L 745,130 L 590,105 L 135,125 Z"
              : "M 50,155 Q 15,280 50,405 L 105,445 L 595,470 L 760,445 L 920,280 L 760,115 L 595,90 L 105,110 Z"
          }
          fill={isTopDeck ? "#9c6b4e" : isUpperFloor ? "#834c43" : "#8f5046"}
          stroke="#161310"
          strokeWidth={7}
        />
        <path
          d={
            isUpperFloor
              ? "M 70,165 Q 40,280 70,395 L 135,435 L 590,455 L 745,430 L 890,280 L 745,130 L 590,105 L 135,125 Z"
              : "M 50,155 Q 15,280 50,405 L 105,445 L 595,470 L 760,445 L 920,280 L 760,115 L 595,90 L 105,110 Z"
          }
          fill="url(#woodPlanks)"
        />
        {/* Outer Deck Promenade Railings & Side Lifeboats */}
        <path
          d={
            isUpperFloor
              ? "M 78,172 Q 52,280 78,388 L 140,425 L 585,445 L 735,422 L 875,280 L 735,138 L 585,115 L 140,135 Z"
              : "M 58,162 Q 26,280 58,398 L 112,436 L 590,460 L 750,436 L 905,280 L 750,124 L 590,100 L 112,118 Z"
          }
          fill="none"
          stroke="rgba(254, 243, 199, 0.45)"
          strokeWidth={2}
          strokeDasharray="6 5"
        />
        {/* Side Lifeboats */}
        <g fill="#d97706" fillOpacity={0.65} stroke="#181512" strokeWidth={2}>
          <ellipse cx={300} cy={82} rx={26} ry={8} />
          <ellipse cx={510} cy={78} rx={26} ry={8} />
          <ellipse cx={300} cy={478} rx={26} ry={8} />
          <ellipse cx={510} cy={482} rx={26} ry={8} />
        </g>
        <text
          x={440}
          y={285}
          textAnchor="middle"
          fill="#f8ebe0"
          fontSize={16}
          fontWeight="800"
          letterSpacing="3"
          style={{ textShadow: "0 2px 3px rgba(0,0,0,0.7)" }}
        >
          {hallwayLabel}
        </text>
      </>
    );
  }

  if (theme === "train") {
    return (
      <>
        <rect x={0} y={0} width={960} height={560} fill="#443c33" />
        <rect x={0} y={0} width={960} height={560} fill="url(#woodPlanks)" />
        {[178, 402].map((trackY) => (
          <g key={trackY}>
            <line x1={0} y1={trackY - 58} x2={960} y2={trackY - 58} stroke="#26211c" strokeWidth={6} />
            <line x1={0} y1={trackY + 58} x2={960} y2={trackY + 58} stroke="#26211c" strokeWidth={6} />
            <rect x={286} y={trackY - 18} width={38} height={36} fill="#8c4b43" stroke="#181512" strokeWidth={3} />
            <rect x={636} y={trackY - 18} width={38} height={36} fill="#8c4b43" stroke="#181512" strokeWidth={3} />
          </g>
        ))}
        <rect x={445} y={258} width={70} height={64} fill="#8c4b43" stroke="#181512" strokeWidth={4} />
        <text
          x={480}
          y={295}
          textAnchor="middle"
          fill="#f8ebe0"
          fontSize={13}
          fontWeight="800"
          style={{ textShadow: "0 2px 3px rgba(0,0,0,0.75)" }}
        >
          {hallwayLabel}
        </text>
      </>
    );
  }

  if (theme === "facility") {
    return (
      <>
        <rect x={0} y={0} width={960} height={560} fill={isTopDeck ? "#1d2733" : "#252c36"} />
        <rect x={0} y={0} width={960} height={560} fill="url(#woodPlanks)" />
        {/* Exterior Balconies / Fire-Escape Walkways on Upper Floors */}
        {isUpperFloor ? (
          <g>
            {/* Left & Right Observation Balconies */}
            <rect x={20} y={135} width={34} height={290} rx={4} fill="#334155" stroke="#94a3b8" strokeWidth={2.5} strokeDasharray="6 4" />
            <rect x={910} y={135} width={34} height={290} rx={4} fill="#334155" stroke="#94a3b8" strokeWidth={2.5} strokeDasharray="6 4" />
            {/* Front Glass Terrace Balcony */}
            <rect x={355} y={515} width={250} height={28} rx={4} fill="#334155" stroke="#cbd5e1" strokeWidth={2} />
            {[380, 420, 460, 500, 540, 580].map((bx) => (
              <line key={bx} x1={bx} y1={515} x2={bx} y2={543} stroke="rgba(203,213,225,0.4)" strokeWidth={1.5} />
            ))}
          </g>
        ) : (
          /* Ground Floor Entrance Canopy & Sidewalk Shrubs */
          <g>
            <rect x={390} y={515} width={180} height={32} rx={4} fill="#3b4859" stroke="#14181f" strokeWidth={3} />
            <circle cx={360} cy={530} r={14} fill="#3f6212" fillOpacity={0.7} stroke="#14181f" strokeWidth={2} />
            <circle cx={600} cy={530} r={14} fill="#3f6212" fillOpacity={0.7} stroke="#14181f" strokeWidth={2} />
          </g>
        )}
        <g
          fill={isUpperFloor ? "#3f5368" : "#47596e"}
          stroke="#14181f"
          strokeWidth={5}
        >
          <rect x={265} y={115} width={430} height={54} />
          <rect x={265} y={390} width={430} height={54} />
          <rect x={145} y={225} width={54} height={110} />
          <rect x={453} y={248} width={54} height={105} />
          <rect x={765} y={225} width={54} height={110} />
          <rect x={145} y={262} width={674} height={46} />
        </g>
        <text
          x={480}
          y={290}
          textAnchor="middle"
          fill="#e2e8f0"
          fontSize={14}
          fontWeight="800"
          letterSpacing="2"
        >
          {hallwayLabel}
        </text>
      </>
    );
  }

  // Manor & Venue — distinct silhouette per floor + Exterior Balconies, Railings & Garden!
  const buildingPath = isTopDeck
    ? "M 88,68 L 872,68 L 900,130 L 900,455 L 840,498 L 120,498 L 60,455 L 60,130 Z"
    : isUpperFloor
    ? "M 55,58 L 315,58 L 370,38 L 590,38 L 645,58 L 905,58 L 905,492 L 620,492 L 580,518 L 380,518 L 340,492 L 55,492 Z"
    : "M 48,48 L 270,48 L 335,68 L 415,28 L 545,28 L 625,68 L 690,48 L 900,48 L 922,102 L 922,478 L 868,516 L 568,516 L 545,534 L 415,534 L 392,516 L 48,516 Z";

  return (
    <>
      <rect
        x={0}
        y={0}
        width={960}
        height={560}
        fill={isTopDeck ? "#6e7b82" : isUpperFloor ? "#8c7f68" : "#9c8e74"}
      />
      <rect x={0} y={0} width={960} height={560} fill="url(#woodPlanks)" />
      <rect
        x={14}
        y={14}
        width={932}
        height={532}
        rx={12}
        fill="none"
        stroke="#2a241d"
        strokeWidth={3}
        strokeOpacity={0.45}
      />

      {/* Exterior Grounds / Balconies & Railings around the building */}
      {isTopDeck ? (
        /* Floor 3: Wrap-around Rooftop Wooden Terrace & Railings */
        <g>
          <rect
            x={32}
            y={38}
            width={896}
            height={484}
            rx={14}
            fill="#8f785c"
            stroke="#261f18"
            strokeWidth={4}
          />
          <rect
            x={40}
            y={46}
            width={880}
            height={468}
            rx={10}
            fill="none"
            stroke="#f5e9dc"
            strokeWidth={2}
            strokeDasharray="8 6"
            strokeOpacity={0.65}
          />
          {/* Corner Potted Planters */}
          {[
            [52, 58],
            [908, 58],
            [52, 502],
            [908, 502],
          ].map(([px, py], i) => (
            <circle key={i} cx={px} cy={py} r={10} fill="#4d7c0f" stroke="#181512" strokeWidth={2} />
          ))}
        </g>
      ) : isUpperFloor ? (
        /* Floor 2: Protruding Wooden Side & Front Balconies with Iron Railings */
        <g>
          {/* Left Balcony */}
          <rect x={22} y={145} width={35} height={265} rx={4} fill="#8a6d4b" stroke="#1c1712" strokeWidth={3} />
          <line x1={27} y1={150} x2={27} y2={405} stroke="#f5e9dc" strokeWidth={2} strokeDasharray="5 5" />
          {/* Right Balcony */}
          <rect x={903} y={145} width={35} height={265} rx={4} fill="#8a6d4b" stroke="#1c1712" strokeWidth={3} />
          <line x1={933} y1={150} x2={933} y2={405} stroke="#f5e9dc" strokeWidth={2} strokeDasharray="5 5" />
          {/* Grand Front Balcony (Bottom Center) */}
          <rect x={365} y={505} width={230} height={34} rx={5} fill="#8a6d4b" stroke="#1c1712" strokeWidth={3} />
          <line x1={372} y1={533} x2={588} y2={533} stroke="#f5e9dc" strokeWidth={2} strokeDasharray="6 5" />
          {/* Balcony Bistro Table & Potted Plants */}
          <circle cx={386} cy={520} r={7} fill="#4d7c0f" stroke="#181512" strokeWidth={1.8} />
          <circle cx={574} cy={520} r={7} fill="#4d7c0f" stroke="#181512" strokeWidth={1.8} />
          <circle cx={480} cy={522} r={8} fill="#d6c2a3" stroke="#181512" strokeWidth={1.8} />
        </g>
      ) : (
        /* Floor 1: Ground-Floor Stone Porch Steps, Outdoor Trees & Side Pond */
        <g>
          {/* Front Stone Entrance Porch & Steps */}
          <rect x={410} y={520} width={140} height={28} rx={3} fill="#78716c" stroke="#1c1917" strokeWidth={2.5} />
          <line x1={414} y1={530} x2={546} y2={530} stroke="#292524" strokeWidth={1.5} />
          <line x1={414} y1={539} x2={546} y2={539} stroke="#292524" strokeWidth={1.5} />
          {/* Left Garden Trees / Bushes */}
          <circle cx={28} cy={120} r={14} fill="#4d6b3c" stroke="#1c1917" strokeWidth={2} />
          <circle cx={26} cy={275} r={16} fill="#3f5e32" stroke="#1c1917" strokeWidth={2} />
          <circle cx={28} cy={435} r={14} fill="#4d6b3c" stroke="#1c1917" strokeWidth={2} />
          {/* Right Garden Pond / Side Terrace */}
          <rect x={922} y={195} width={26} height={170} rx={12} fill="#4b727a" stroke="#1c1917" strokeWidth={2} />
          <path d="M 931 235 Q 938 250 931 265 M 935 295 Q 941 310 935 325" stroke="rgba(224,242,254,0.45)" strokeWidth={1.5} fill="none" />
        </g>
      )}

      <path
        d={buildingPath}
        fill={isTopDeck ? "#745c50" : isUpperFloor ? "#7d453f" : "#8c4b43"}
        stroke="#161310"
        strokeWidth={6}
      />
      <path d={buildingPath} fill="url(#woodPlanks)" />
      <text
        x={480}
        y={288}
        textAnchor="middle"
        fill="#f8ebe0"
        fontSize={16}
        fontWeight="800"
        letterSpacing="2.5"
        style={{ textShadow: "0 2px 3px rgba(0,0,0,0.7)" }}
      >
        {hallwayLabel}
      </text>
    </>
  );
}

function parsePolygonPoints(pointsStr: string): Array<{ x: number; y: number }> {
  return pointsStr
    .trim()
    .split(/\s+/)
    .map((pair) => {
      const [x, y] = pair.split(",").map(Number);
      return { x, y };
    })
    .filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y));
}

// Find exact point where ray from room center (cx, cy) toward (tx, ty) hits the polygon wall
function findWallDoorPoint(
  pointsStr: string,
  cx: number,
  cy: number,
  tx: number,
  ty: number
): { x: number; y: number; angleDeg: number } | null {
  const pts = parsePolygonPoints(pointsStr);
  if (pts.length < 3) return null;

  const dx = tx - cx;
  const dy = ty - cy;
  let bestT = Infinity;
  let hitX = cx;
  let hitY = cy;
  let edgeAngle = 0;

  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    const ex = b.x - a.x;
    const ey = b.y - a.y;
    const denom = dx * ey - dy * ex;
    if (Math.abs(denom) < 1e-6) continue;

    const t = ((a.x - cx) * ey - (a.y - cy) * ex) / denom;
    const u = ((a.x - cx) * dy - (a.y - cy) * dx) / denom;

    if (t > 0.01 && u >= 0 && u <= 1 && t < bestT) {
      bestT = t;
      hitX = cx + t * dx;
      hitY = cy + t * dy;
      edgeAngle = (Math.atan2(ey, ex) * 180) / Math.PI;
    }
  }

  if (!Number.isFinite(bestT)) return null;
  return { x: hitX, y: hitY, angleDeg: edgeAngle };
}

export function LocationMap({ map, players, location }: LocationMapProps) {
  const { t, lang } = useLanguage();
  const [selectedPlayerId, setSelectedPlayerId] = useState<string | null>(null);
  const [focusedRoomId, setFocusedRoomId] = useState<string | null>(null);
  const [pins, setPins] = useState<Record<string, string>>({});

  const theme = useMemo(() => detectMapTheme(location), [location]);

  // Discover all floors present in map.rooms (sorted ascending)
  const floors = useMemo(() => {
    const floorMap = new Map<
      number,
      { floor: number; label: string; hasCrimeScene: boolean; rooms: LocationMapData["rooms"] }
    >();
    for (const r of map.rooms) {
      const f = r.floor ?? 1;
      const existing = floorMap.get(f);
      const defaultLabel =
        lang === "en" ? `Floor ${f}` : lang === "zh" ? `${f} 层` : `ชั้น ${f}`;
      if (!existing) {
        floorMap.set(f, {
          floor: f,
          label: r.floor_label?.trim() || defaultLabel,
          hasCrimeScene: r.is_crime_scene,
          rooms: [r],
        });
      } else {
        existing.rooms.push(r);
        if (r.is_crime_scene) existing.hasCrimeScene = true;
        if (!existing.label && r.floor_label?.trim()) existing.label = r.floor_label.trim();
      }
    }
    return Array.from(floorMap.values()).sort((a, b) => a.floor - b.floor);
  }, [map.rooms, lang]);

  const initialFloor = useMemo(() => {
    const crimeFloor = floors.find((f) => f.hasCrimeScene);
    return crimeFloor ? crimeFloor.floor : floors[0]?.floor ?? 1;
  }, [floors]);

  const [activeFloor, setActiveFloor] = useState<number>(initialFloor);

  useEffect(() => {
    if (!floors.some((f) => f.floor === activeFloor) && floors.length > 0) {
      setActiveFloor(initialFloor);
    }
  }, [floors, activeFloor, initialFloor]);

  const allRoomsById = useMemo(() => {
    const m: Record<string, LocationMapData["rooms"][number] & { floor: number; floorLabel: string }> = {};
    for (const fl of floors) {
      for (const r of fl.rooms) {
        m[r.id] = { ...r, floor: fl.floor, floorLabel: fl.label };
      }
    }
    return m;
  }, [floors]);

  const activeFloorRooms = useMemo(() => {
    return floors.find((f) => f.floor === activeFloor)?.rooms ?? map.rooms;
  }, [floors, activeFloor, map.rooms]);

  // Assign each floor a distinct room layout while aligning cross-floor staircase rooms vertically!
  const allFloorSlotAssignments = useMemo(() => {
    const template = THEME_SLOTS[theme];
    const assignedSlotIdx: Record<string, number> = {};

    // Distinct default slot patterns per floor so Floor 1, Floor 2, Floor 3 feel architecturally different
    const floorPatterns: Record<number, Record<number, number[]>> = {
      1: {
        1: [1],
        2: [0, 2],
        3: [0, 2, 4],
        4: [0, 2, 3, 5],
        5: [0, 1, 2, 3, 5],
        6: [0, 1, 2, 3, 4, 5],
      },
      2: {
        1: [4],
        2: [3, 5],
        3: [1, 3, 5],
        4: [1, 2, 3, 4],
        5: [0, 1, 3, 4, 5],
        6: [3, 4, 5, 0, 1, 2],
      },
      3: {
        1: [1],
        2: [1, 4],
        3: [0, 1, 5],
        4: [0, 1, 4, 5],
        5: [0, 1, 2, 4, 5],
        6: [1, 2, 0, 4, 5, 3],
      },
    };

    for (const fl of floors) {
      const sliced = fl.rooms.slice(0, 6);
      const patternSet = floorPatterns[fl.floor] ?? floorPatterns[((fl.floor - 1) % 3) + 1];
      const baseIndices = [...(patternSet[sliced.length] ?? [0, 1, 2, 3, 4, 5])];
      const usedSlots = new Set<number>();

      // First pass: if a room connects via stairs to an already-placed room on a lower floor,
      // prefer a slot in the same horizontal column (Left: 0/3, Center: 1/4, Right: 2/5) so stairs align!
      for (const r of sliced) {
        const linkedLower = map.connections.find((c) => {
          const otherId = c.from === r.id ? c.to : c.to === r.id ? c.from : null;
          return otherId !== null && assignedSlotIdx[otherId] !== undefined;
        });
        if (!linkedLower) continue;
        const otherId = linkedLower.from === r.id ? linkedLower.to : linkedLower.from;
        const otherCol = assignedSlotIdx[otherId] % 3;
        const preferredSlot = baseIndices.find(
          (idx) => !usedSlots.has(idx) && idx % 3 === otherCol
        );
        if (preferredSlot !== undefined) {
          assignedSlotIdx[r.id] = preferredSlot;
          usedSlots.add(preferredSlot);
        }
      }

      // Second pass: place remaining rooms on this floor using the floor's distinct pattern
      for (const r of sliced) {
        if (assignedSlotIdx[r.id] !== undefined) continue;
        const nextSlot =
          baseIndices.find((idx) => !usedSlots.has(idx)) ??
          [0, 1, 2, 3, 4, 5].find((idx) => !usedSlots.has(idx)) ??
          0;
        assignedSlotIdx[r.id] = nextSlot;
        usedSlots.add(nextSlot);
      }
    }

    return { template, assignedSlotIdx };
  }, [floors, map.connections, theme]);

  const roomSlots = useMemo<PolyRoomSlot[]>(() => {
    const { template, assignedSlotIdx } = allFloorSlotAssignments;
    return activeFloorRooms.slice(0, 6).map((r, idx) => {
      const slotIdx = assignedSlotIdx[r.id] ?? idx;
      return {
        ...r,
        floor: r.floor ?? 1,
        ...template[slotIdx],
      };
    });
  }, [activeFloorRooms, allFloorSlotAssignments]);

  const roomById = useMemo(() => {
    const m: Record<string, PolyRoomSlot> = {};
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
  const focusedRoom = focusedRoomId ? allRoomsById[focusedRoomId] : null;
  const hallwayLabel = lang === "en" ? "HALLWAY" : lang === "zh" ? "走廊" : "โถงทางเดิน";
  const doorsLabel = lang === "en" ? "Doors:" : lang === "zh" ? "连通出口：" : "ประตู/ทางเชื่อม:";

  // Same-floor connections (drawn as wall doorways on current floor)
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
        const doorA = findWallDoorPoint(a.points, a.cx, a.cy, b.cx, b.cy);
        const doorB = findWallDoorPoint(b.points, b.cx, b.cy, a.cx, a.cy);
        const isLocked = /ล็อก|โซ่|ปิด|lock|closed|锁/i.test(c.label || "");
        const isSecret = /ลับ|หลัง|หนีไฟ|secret|back|hidden|密/i.test(c.label || "");
        return { ...c, a, b, doorA, doorB, isLocked, isSecret };
      });
  }, [map.connections, roomById]);

  // Cross-floor stair/elevator connections from rooms on the active floor
  const crossFloorLinksByRoom = useMemo(() => {
    const mapByRoom: Record<
      string,
      Array<{ targetRoomId: string; targetRoomName: string; targetFloor: number; targetFloorLabel: string; label: string }>
    > = {};
    for (const c of map.connections) {
      const a = allRoomsById[c.from];
      const b = allRoomsById[c.to];
      if (!a || !b || a.floor === b.floor) continue;
      if (a.floor === activeFloor) {
        mapByRoom[a.id] = mapByRoom[a.id] ?? [];
        mapByRoom[a.id].push({
          targetRoomId: b.id,
          targetRoomName: b.name,
          targetFloor: b.floor,
          targetFloorLabel: b.floorLabel,
          label: c.label,
        });
      }
      if (b.floor === activeFloor) {
        mapByRoom[b.id] = mapByRoom[b.id] ?? [];
        mapByRoom[b.id].push({
          targetRoomId: a.id,
          targetRoomName: a.name,
          targetFloor: a.floor,
          targetFloorLabel: a.floorLabel,
          label: c.label,
        });
      }
    }
    return mapByRoom;
  }, [map.connections, allRoomsById, activeFloor]);

  // Extra exterior/back doors mentioned in a room's note
  const extraNoteDoors = useMemo(() => {
    const out: Array<{ roomId: string; x: number; y: number; angleDeg: number; isLocked: boolean }> = [];
    for (const slot of roomSlots) {
      const note = slot.note || "";
      if (!/ประตูหลัง|ทางออก|หน้าต่าง|ระเบียง|ดาดฟ้า|back door|exit|balcony|后门/i.test(note)) {
        continue;
      }
      const outX = slot.cx + (slot.cx - 480 || 1) * 3;
      const outY = slot.cy + (slot.cy - 280 || -1) * 3;
      const hit = findWallDoorPoint(slot.points, slot.cx, slot.cy, outX, outY);
      if (hit) {
        out.push({
          roomId: slot.id,
          ...hit,
          isLocked: /ล็อก|โซ่|lock|锁/i.test(note),
        });
      }
    }
    return out;
  }, [roomSlots]);

  // All connections (both same-floor and cross-floor) for the focused room
  const focusedConnections = useMemo(() => {
    if (!focusedRoomId) return [];
    const seen = new Set<string>();
    const results: Array<{
      otherRoom: LocationMapData["rooms"][number] & { floor: number; floorLabel: string };
      label: string;
      isLocked: boolean;
      isSecret: boolean;
      isCrossFloor: boolean;
    }> = [];
    for (const c of map.connections) {
      if (c.from !== focusedRoomId && c.to !== focusedRoomId) continue;
      const otherId = c.from === focusedRoomId ? c.to : c.from;
      const otherRoom = allRoomsById[otherId];
      const selfRoom = allRoomsById[focusedRoomId];
      if (!otherRoom || !selfRoom) continue;
      const key = `${otherId}:${c.label}`;
      if (seen.has(key)) continue;
      seen.add(key);
      results.push({
        otherRoom,
        label: c.label,
        isLocked: /ล็อก|โซ่|ปิด|lock|closed|锁/i.test(c.label || ""),
        isSecret: /ลับ|หลัง|หนีไฟ|secret|back|hidden|密/i.test(c.label || ""),
        isCrossFloor: otherRoom.floor !== selfRoom.floor,
      });
    }
    return results;
  }, [focusedRoomId, map.connections, allRoomsById]);

  if (roomSlots.length === 0) return null;

  return (
    <section className="rounded-3xl border border-amber-400/25 bg-zinc-900/60 p-5 backdrop-blur-xl">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <MapIcon className="h-5 w-5 text-amber-300" />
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

      {/* Multi-Floor Switcher Tabs */}
      {floors.length > 1 && (
        <div className="mb-3 flex flex-wrap items-center gap-1.5">
          <Layers className="mr-1 h-4 w-4 text-amber-300" />
          {floors.map((fl) => {
            const isActive = fl.floor === activeFloor;
            const pinsOnFloor = Object.values(pins).filter(
              (rid) => allRoomsById[rid]?.floor === fl.floor
            ).length;
            return (
              <button
                key={fl.floor}
                type="button"
                onClick={() => {
                  setActiveFloor(fl.floor);
                  setFocusedRoomId(null);
                }}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                  isActive
                    ? "border-amber-400 bg-amber-500/20 text-amber-200 shadow-sm"
                    : "border-white/10 bg-black/30 text-zinc-400 hover:bg-white/10 hover:text-zinc-200"
                }`}
              >
                <span>{fl.label}</span>
                {fl.hasCrimeScene && (
                  <Skull className="h-3 w-3 text-rose-400" />
                )}
                {pinsOnFloor > 0 && (
                  <span className="rounded-full bg-emerald-500/25 px-1.5 py-0.5 text-[10px] text-emerald-300">
                    {pinsOnFloor}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Suspect Pin Selector Bar */}
      {players.length > 0 && (
        <div className="mb-3 flex flex-wrap items-center gap-1.5 rounded-2xl border border-white/10 bg-black/30 p-2.5">
          <MapPin className="mx-1 h-3.5 w-3.5 shrink-0 text-emerald-400" />
          {players.map((p) => {
            const isSelected = selectedPlayerId === p.id;
            const pinnedInfo = pins[p.id] ? allRoomsById[pins[p.id]] : null;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedPlayerId(isSelected ? null : p.id)}
                className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 text-[11px] font-medium transition ${
                  isSelected
                    ? "border-emerald-400 bg-emerald-600 text-white shadow-sm"
                    : pinnedInfo
                    ? "border-amber-400/50 bg-amber-500/20 text-amber-200"
                    : "border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10"
                }`}
              >
                <span>{p.name}</span>
                {pinnedInfo && (
                  <span className="rounded bg-black/30 px-1 text-[9px] opacity-85">
                    @{pinnedInfo.name}
                    {floors.length > 1 ? ` (${pinnedInfo.floorLabel})` : ""}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Custom Location-Aware Architectural Floor Plan */}
      <div className="overflow-x-auto pb-1">
        <div className="relative min-w-[680px] overflow-hidden rounded-2xl border-2 border-[#3b3328] shadow-2xl">
          <svg viewBox="0 0 960 560" className="block h-auto w-full select-none">
            <defs>
              <pattern id="woodPlanks" width="24" height="24" patternUnits="userSpaceOnUse">
                <path
                  d="M 0 12 H 24 M 12 0 V 12 M 24 12 V 24"
                  stroke="rgba(30, 20, 12, 0.08)"
                  strokeWidth="1"
                  fill="none"
                />
              </pattern>
            </defs>

            <ThemeBackdrop theme={theme} floor={activeFloor} hallwayLabel={hallwayLabel} />

            {/* Asymmetric Architectural Rooms */}
            {roomSlots.map((slot) => {
              const isFocused = focusedRoomId === slot.id;
              const roomFill = slot.is_crime_scene ? "#992638" : slot.fill;

              return (
                <g
                  key={slot.id}
                  onClick={() => handleRoomClick(slot.id)}
                  className="cursor-pointer transition-opacity hover:opacity-95"
                >
                  <polygon
                    points={slot.points}
                    fill={roomFill}
                    stroke={isFocused ? "#fde047" : "#181512"}
                    strokeWidth={isFocused ? 5 : 4.5}
                    strokeLinejoin="round"
                  />
                  <polygon points={slot.points} fill="url(#woodPlanks)" />

                  {/* Detailed Top-Down Interior Furnishings */}
                  <RoomInteriorDetails slot={slot} />

                  {/* Yellow '!' Note Marker */}
                  {slot.note && (
                    <g transform={`translate(${slot.badgeX}, ${slot.badgeY})`}>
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
                    x={slot.cx}
                    y={slot.cy - (slot.is_crime_scene ? 6 : 2)}
                    textAnchor="middle"
                    fill="#ffffff"
                    fontSize={17}
                    fontWeight="800"
                    style={{ textShadow: "0 2px 5px rgba(0,0,0,0.9)" }}
                  >
                    {slot.name}
                  </text>

                  {/* Compact Room Note */}
                  {slot.note && (
                    <text
                      x={slot.cx}
                      y={slot.cy + (slot.is_crime_scene ? 15 : 18)}
                      textAnchor="middle"
                      fill="#f8fafc"
                      fontSize={11}
                      fontWeight="600"
                      style={{ textShadow: "0 1px 4px rgba(0,0,0,0.95)" }}
                    >
                      {slot.note.length > 24 ? `${slot.note.slice(0, 24)}…` : slot.note}
                    </text>
                  )}
                </g>
              );
            })}

            {/* Highlighted Connection Paths when a room is focused */}
            {focusedRoomId &&
              validConnections
                .filter((c) => c.from === focusedRoomId || c.to === focusedRoomId)
                .map((c, idx) => (
                  <line
                    key={`focus-line-${idx}`}
                    x1={c.doorA?.x ?? c.a.cx}
                    y1={c.doorA?.y ?? c.a.cy}
                    x2={c.doorB?.x ?? c.b.cx}
                    y2={c.doorB?.y ?? c.b.cy}
                    stroke={c.isLocked ? "#fb7185" : "#fde047"}
                    strokeWidth={3.5}
                    strokeDasharray="8 6"
                    className="pointer-events-none"
                  />
                ))}

            {/* Dynamic Doorways on ALL Connected Room Walls */}
            {validConnections.map((c, idx) => {
              const doorFill = c.isLocked ? "#f43f5e" : c.isSecret ? "#f59e0b" : "#f5e9dc";
              return (
                <g key={`doors-${idx}`} className="pointer-events-none">
                  {c.doorA && (
                    <g transform={`translate(${c.doorA.x}, ${c.doorA.y}) rotate(${c.doorA.angleDeg})`}>
                      <rect x={-16} y={-5} width={32} height={10} rx={2} fill={doorFill} stroke="#181512" strokeWidth={2} />
                    </g>
                  )}
                  {c.doorB && (
                    <g transform={`translate(${c.doorB.x}, ${c.doorB.y}) rotate(${c.doorB.angleDeg})`}>
                      <rect x={-16} y={-5} width={32} height={10} rx={2} fill={doorFill} stroke="#181512" strokeWidth={2} />
                    </g>
                  )}
                </g>
              );
            })}

            {/* Exterior / Back Doors mentioned in Room Notes */}
            {extraNoteDoors.map((d, idx) => (
              <g
                key={`ext-door-${idx}`}
                transform={`translate(${d.x}, ${d.y}) rotate(${d.angleDeg})`}
                className="pointer-events-none"
              >
                <rect
                  x={-16}
                  y={-5}
                  width={32}
                  height={10}
                  rx={2}
                  fill={d.isLocked ? "#f43f5e" : "#facc15"}
                  stroke="#181512"
                  strokeWidth={2}
                />
              </g>
            ))}

            {/* Architectural Top-Down Staircases for Cross-Floor Connections */}
            {roomSlots.map((slot) => {
              const stairsHere = crossFloorLinksByRoom[slot.id] ?? [];
              if (stairsHere.length === 0) return null;
              const st = stairsHere[0];
              const goingUp = st.targetFloor > activeFloor;
              // Position staircase neatly along the hallway side of the room
              const stairX = slot.cx;
              const stairY = slot.cy < 260 ? slot.cy + 88 : slot.cy - 88;

              return (
                <g
                  key={`stair-${slot.id}`}
                  transform={`translate(${stairX}, ${stairY})`}
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveFloor(st.targetFloor);
                    setFocusedRoomId(st.targetRoomId);
                  }}
                  className="cursor-pointer transition-transform hover:scale-105"
                >
                  {/* Stairwell Outer Frame & Handrails */}
                  <rect
                    x={-48}
                    y={-22}
                    width={96}
                    height={44}
                    rx={5}
                    fill="#3a2a1d"
                    stroke="#181512"
                    strokeWidth={3}
                  />
                  {/* Individual Wooden Stair Treads (with depth shading) */}
                  {[0, 1, 2, 3, 4, 5, 6].map((step) => {
                    const shade = goingUp
                      ? 125 + step * 16
                      : 220 - step * 16;
                    return (
                      <rect
                        key={step}
                        x={-42 + step * 12}
                        y={-17}
                        width={11}
                        height={34}
                        fill={`rgb(${shade}, ${Math.round(shade * 0.78)}, ${Math.round(shade * 0.52)})`}
                        stroke="#261b12"
                        strokeWidth={1.2}
                      />
                    );
                  })}
                  {/* Top & Bottom Handrail Bars */}
                  <line x1={-46} y1={-19} x2={46} y2={-19} stroke="#fde68a" strokeWidth={2.5} />
                  <line x1={-46} y1={19} x2={46} y2={19} stroke="#fde68a" strokeWidth={2.5} />

                  {/* Direction Arrow Overlay */}
                  <path
                    d={goingUp ? "M -18 0 H 18 M 10 -7 L 18 0 L 10 7" : "M 18 0 H -18 M -10 -7 L -18 0 L -10 7"}
                    fill="none"
                    stroke="#181512"
                    strokeWidth={4.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d={goingUp ? "M -18 0 H 18 M 10 -7 L 18 0 L 10 7" : "M 18 0 H -18 M -10 -7 L -18 0 L -10 7"}
                    fill="none"
                    stroke="#fef08a"
                    strokeWidth={2.2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />

                  {/* Crisp Floor Target Pill Below Staircase */}
                  <rect
                    x={-44}
                    y={24}
                    width={88}
                    height={19}
                    rx={9.5}
                    fill="#181512"
                    fillOpacity={0.9}
                    stroke="#f59e0b"
                    strokeWidth={1.4}
                  />
                  <text
                    x={0}
                    y={37}
                    textAnchor="middle"
                    fill="#fde68a"
                    fontSize={10.5}
                    fontWeight="700"
                  >
                    {goingUp ? "▲ " : "▼ "}
                    {st.targetFloorLabel}
                  </text>
                </g>
              );
            })}
          </svg>

          {/* HTML Overlay for Crime Scene Badge & Interactive Suspect Pins */}
          <div className="pointer-events-none absolute inset-0 z-20">
            {roomSlots.map((slot) => {
              const pinnedHere = players.filter((p) => pins[p.id] === slot.id);
              const leftPct = (slot.cx / 960) * 100;
              const badgeTopPct = ((slot.cy - 44) / 560) * 100;
              const pinTopPct = ((slot.cy + 42) / 560) * 100;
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
                      className="pointer-events-auto absolute flex max-w-[24%] -translate-x-1/2 -translate-y-1/2 flex-wrap justify-center gap-1"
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

      {/* Focused Room Full Note & Connected Doors Banner */}
      {focusedRoom && (
        <div className="mt-3 rounded-2xl border border-amber-400/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-100">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="font-bold text-amber-300">{focusedRoom.name}: </span>
              <span>{focusedRoom.note || "-"}</span>
            </div>
            <button
              type="button"
              onClick={() => setFocusedRoomId(null)}
              className="text-sm text-zinc-400 hover:text-white"
            >
              ×
            </button>
          </div>
          {focusedConnections.length > 0 && (
            <div className="mt-2 flex flex-wrap items-center gap-1.5 border-t border-amber-400/20 pt-2">
              <span className="text-[11px] font-semibold text-amber-300">{doorsLabel}</span>
              {focusedConnections.map((fc, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => {
                    setActiveFloor(fc.otherRoom.floor);
                    setFocusedRoomId(fc.otherRoom.id);
                  }}
                  className={`rounded-lg border px-2 py-0.5 text-[11px] font-medium transition hover:brightness-110 ${
                    fc.isLocked
                      ? "border-rose-400/50 bg-rose-500/20 text-rose-200"
                      : fc.isCrossFloor
                      ? "border-sky-400/50 bg-sky-500/20 text-sky-200"
                      : fc.isSecret
                      ? "border-amber-400/50 bg-amber-500/20 text-amber-200"
                      : "border-white/15 bg-black/30 text-zinc-200"
                  }`}
                >
                  {fc.isCrossFloor ? "🪜 " : "→ "}
                  {fc.otherRoom.name}
                  {fc.isCrossFloor ? ` (${fc.otherRoom.floorLabel})` : ""}
                  {fc.label ? ` — ${fc.label}` : ""}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
