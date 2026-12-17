import type { Page } from "@playwright/test";
import type { PlayerPrivateView, PublicRoomView } from "../../src/lib/types";

export function makeRoom(overrides: Partial<PublicRoomView> = {}): PublicRoomView {
  const future = new Date(Date.now() + 25 * 60 * 1000).toISOString();
  return {
    code: "ABC123",
    location: "ผับ / บาร์ลับยามดึก",
    tone: "chaotic_funny",
    difficulty: "medium",
    duration_minutes: 40,
    status: "BRIEFING",
    phase_started_at: new Date().toISOString(),
    phase_ends_at: future,
    game_ends_at: future,
    storage_mode: "memory",
    players: [
      { id: "p1", name: "กล้า", role: "คนจี่หอย", item: "ไม้จี่หอย", gender: "male", has_voted: false, score: 0 },
      { id: "p2", name: "อุ๋ม", role: "นักร้อง", item: "ไมค์", gender: "female", has_voted: false, score: 1 },
      { id: "p3", name: "ฉิน", role: "บาร์เทนเดอร์", item: "เชคเกอร์", gender: "male", has_voted: true, score: 0 },
    ],
    victim: {
      name: "เสี่ยช้าง",
      description: "เจ้าของร้านผู้ร่ำรวย",
      time_of_death: "23:15",
      discovery_time: "23:45",
      body_condition: "พบรอยช้ำที่ขมับ",
    },
    location_map: {
      rooms: [
        { id: "r1", name: "โถงบาร์", is_crime_scene: true, note: "พบแก้วแตก", floor: 1, floor_label: "ชั้น 1" },
        { id: "r2", name: "ห้องเก็บไวน์", is_crime_scene: false, note: "", floor: 1, floor_label: "ชั้น 1" },
      ],
      connections: [{ from: "r1", to: "r2", label: "ประตูหลัง" }],
    },
    timeline: [
      { day_label: "คืนเกิดเหตุ", time: "23:00", event: "ทุกคนมาถึงบาร์" },
      { day_label: "คืนเกิดเหตุ", time: "23:15", event: "ไฟดับ 2 นาที" },
    ],
    global_clues: [{ title: "รอยรองเท้า", detail: "พบรอยโคลนหน้าห้องเก็บไวน์" }],
    chat_messages: [
      { id: "c1", sender_name: "อุ๋ม", recipient_name: null, text: "ใครอยู่ใกล้บาร์?", created_at: new Date().toISOString() },
    ],
    midgame_kill: null,
    voting_state: null,
    solution: null,
    ...overrides,
  };
}

export function makeMe(overrides: Partial<PlayerPrivateView> = {}): PlayerPrivateView {
  return {
    id: "p1",
    name: "กล้า",
    role: "คนจี่หอย",
    item: "ไม้จี่หอย",
    gender: "male",
    is_murderer: false,
    co_murderers: [],
    private_clue: "เห็นเงาคนเดินเข้าห้องเก็บไวน์ตอน 23:14",
    murderer_alibi: null,
    dossier: {
      public_personality: "พูดตรง",
      secret_personality: "แอบเป็นหนี้เสี่ยช้าง",
      initial_testimony: "กำลังปิ้งหอยอยู่หลังร้าน",
      late_testimony: "ได้ยินเสียงแก้วแตกจากโถงบาร์",
      optional_secret: "เคยทะเลาะกับเสี่ยเรื่องค่าเช่า",
    },
    notes: "สงสัยฉิน",
    voted_for_id: null,
    score: 0,
    direct_messages: [],
    ...overrides,
  };
}

export async function mockRoomApis(
  page: Page,
  room: PublicRoomView,
  me: PlayerPrivateView | null = makeMe(),
  options: { asHost?: boolean } = {}
) {
  await page.addInitScript(
    ({ code, hasMe, asHost }) => {
      if (hasMe) {
        localStorage.setItem(`player_token_${code}`, "player-tok-1");
      } else {
        localStorage.removeItem(`player_token_${code}`);
      }
      if (asHost) {
        localStorage.setItem(`host_token_${code}`, "host-tok-1");
      } else {
        localStorage.removeItem(`host_token_${code}`);
      }
    },
    { code: room.code, hasMe: Boolean(me), asHost: Boolean(options.asHost) }
  );

  await page.route(`**/api/rooms/${room.code}`, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(room),
    });
  });

  await page.route(`**/api/rooms/${room.code}/me`, async (route) => {
    if (!me) {
      await route.fulfill({ status: 404, body: JSON.stringify({ error: "Not found" }) });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(me),
    });
  });
}
