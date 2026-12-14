"use client";

import { useEffect } from "react";
import {
  BookOpenCheck,
  FileSearch,
  Lightbulb,
  Map,
  MessageCircle,
  ShieldAlert,
  Trophy,
  X,
} from "lucide-react";
import { useLanguage, type Language } from "@/lib/i18n";

const GUIDE_CONTENT: Record<
  Language,
  {
    title: string;
    subtitle: string;
    motto: string;
    playerRule: string;
    goalTitle: string;
    innocentGoal: string;
    murdererGoal: string;
    stepsTitle: string;
    steps: Array<{ num: string; title: string; desc: string }>;
    testimonyTitle: string;
    testimonyCards: Array<{ label: string; when: string; desc: string; color: string }>;
    mapGuideTitle: string;
    mapGuideItems: string[];
    scoreTitle: string;
    scoreInnocent: string;
    scoreMurderer: string;
    tipsTitle: string;
    tips: string[];
    outro: string;
    closeBtn: string;
  }
> = {
  th: {
    title: "กติกา Who is a Murder?",
    subtitle: "ผู้เล่น 3–10 คน (3–7 คน = ฆาตกร 1 คน | 8–10 คน = ฆาตกร 2 คน)",
    motto:
      "“คุณไม่ใช่นักสืบ แต่คุณต่างหากคือหนึ่งคนที่อาจเป็นฆาตกรได้ เพราะใครกันล่ะที่จะเป็นคนดีอย่างแท้จริง”",
    playerRule: "รองรับผู้เล่นสูงสุด 10 คน • ระยะเวลามาตรฐาน 40 นาที",
    goalTitle: "เงื่อนไขการชนะ & การโหวต",
    innocentGoal:
      "ฝ่ายผู้บริสุทธิ์: โหวตยิงฆาตกรตัวจริงให้ได้ (ถ้ามีฆาตกร 2 คน ต้องโหวตออกให้ครบทั้ง 2 คนในการโหวต 2 รอบจึงจะชนะ)",
    murdererGoal:
      "ฝ่ายฆาตกร: สวมบทบาทปั่นและหลบเลี่ยงการโดนโหวต (หากโหวตพลาดหรือฆาตกรรอดอย่างน้อย 1 คน ฆาตกรชนะทันที • หากคะแนนเสมอกัน เปิดโหวตชี้ขาด 3 นาที)",
    stepsTitle: "ลำดับการเล่น (8 ขั้นตอน • 40 นาที)",
    steps: [
      {
        num: "01",
        title: "เลือกสถานที่ & สร้างตัวละคร",
        desc: "เลือกสถานที่เกิดเหตุ จากนั้นตั้งชื่อ เพศ อาชีพ บุคลิก และของติดตัว (แนะนำให้ตัวละครไปในทิศทางเดียวกันเพื่อง่ายต่อเนื้อเรื่อง)",
      },
      {
        num: "02",
        title: "เริ่มเกม & สวมบทบาทเต็มที่",
        desc: "ระบบสุ่มฆาตกรตามจำนวนคน (3–7 คน = 1 คน / 8–10 คน = 2 คน) และสร้างเนื้อเรื่องให้ ทุกคนต้องสวมบทบาทตามบุคลิกที่ได้รับ ภายใน 40 นาทีต้องหาคนร้ายให้เจอ",
      },
      {
        num: "03",
        title: "ช่วง 0–15 นาที: เล่าคำให้การต้นเกม",
        desc: "สำรวจไทม์ไลน์และเวลาการตายของผู้เสียชีวิต จากนั้นเริ่มสวมบทบาทเล่าคำให้การช่วงต้นเกมให้กันฟัง โดยต้องเล่าตรงตามคำให้การที่ระบบขึ้นให้",
      },
      {
        num: "04",
        title: "นาทีที่ 15: แจกคำให้การส่วนหลัง",
        desc: "Host กดแจกคำให้การส่วนหลัง คุณจะเล่าตรงตามเนื้อหา หรือบิดเบือนตามนิสัยตัวละครก็ได้ รวมถึงบุคลิกลับและความลับ จะบอก ไม่บอก หรือปั่นคนอื่นก็ได้",
      },
      {
        num: "05",
        title: "นาทีที่ 20 (ห้อง 8–10 คน): สุ่มฆ่าฉับพลัน!",
        desc: "หากมีผู้เล่น 8–10 คน Host กดสุ่มฆ่าผู้บริสุทธิ์ 1 คนพร้อมเนื้อหาเพิ่มเข้ามาแบบฉับพลัน — ผู้ตายทิ้งคำสั่งเสียได้ 1 ประโยคก่อนตาย แล้วห้ามพูดต่อ (แต่ยังฟังและร่วมโหวตตอนท้ายได้)",
      },
      {
        num: "06",
        title: "10 นาทีสุดท้าย: คำใบ้รวมช่วงท้าย",
        desc: "คำใบ้สุดท้ายจะปรากฏขึ้นเพื่อช่วยผูกโยงเรื่องราวอันซับซ้อนและจับผิดความขัดแย้งทั้งหมด",
      },
      {
        num: "07",
        title: "5 นาทีสุดท้าย: เปิดโหวตยิงฆาตกร",
        desc: "เปิดโหวตลับ! ห้องฆาตกร 2 คนจะโหวต 2 รอบ (ต้องโหวตออกทั้ง 2 คนจึงจะชนะ) และถ้าคะแนนสูงสุดเสมอกัน ระบบจะเปิดโหวตชี้ขาด 3 นาทีอัตโนมัติ",
      },
      {
        num: "08",
        title: "เฉลยคดี & ตัดสินแพ้-ชนะ",
        desc: "หากโหวตยิงฆาตกรตัวจริงครบตามจำนวน ฝ่ายผู้บริสุทธิ์ชนะ! แต่หากพลาด ฆาตกรจะชนะเกมนั้นทันที",
      },
    ],
    testimonyTitle: "วิธีใช้การ์ดคำให้การทั้ง 4 ใบ (ควรพูดตอนไหน?)",
    testimonyCards: [
      {
        label: "1. บุคลิกลับ & แรงจูงใจ",
        when: "เก็บไว้ดูคนเดียว หรือบอกผู้เล่นอื่นเพื่อปั่น",
        desc: "ด้านมืดและเหตุผลที่ตัวละครคุณเกลียดผู้ตาย (ทุกคนมีหมด!) ไม่ต้องรีบสารภาพ เก็บไว้สวมบทบาทหรือใช้เตรียมแถเวลาโดนซัก",
        color: "border-rose-400/25 bg-rose-950/20 text-rose-300",
      },
      {
        label: "2. คำให้การช่วงต้นเกม",
        when: "เล่าช่วง 0–15 นาทีแรก (ตามจริง)",
        desc: "เล่าให้ทุกคนฟังตรงตามคำให้การที่ขึ้นให้ เพื่อสร้างฐานไทม์ไลน์ว่าใครอยู่โซนไหน ทำอะไร และเห็นใครบ้าง",
        color: "border-white/15 bg-black/40 text-zinc-200",
      },
      {
        label: "3. คำให้การภายหลัง (กลางเกม)",
        when: "หลังนาทีที่ 15 (เล่าตรง หรือ บิดเบือนได้)",
        desc: "เบาะแสชั้นที่ 2 ที่เพิ่งนึกออก เอาไปชนกับคำพูดรอบแรกเพื่อจับโกหก หรือจะบิดเบือนตามนิสัยตัวละครเพื่อปั่นคนที่คุณไม่ไว้ใจก็ได้!",
        color: "border-indigo-400/25 bg-indigo-950/25 text-indigo-300",
      },
      {
        label: "4. ความลับที่เลือกบอกหรือไม่บอกก็ได้",
        when: "เลือกจังหวะเอง (แฉ / เก็บเงียบ / โกหก)",
        desc: "ข้อมูลดาบสองคม — จะเก็บเงียบไว้ แฉกลางวง หรือกระซิบส่วนตัว 🔒 ให้คนที่ไว้ใจก็ได้ แต่ระวังพูดแล้วตัวเองอาจโดนเพ่งเล็งแทน",
        color: "border-amber-400/25 bg-amber-950/20 text-amber-300",
      },
    ],
    scoreTitle: "การนับคะแนนสะสม",
    mapGuideTitle: "วิธีใช้แผนที่สถานที่เกิดเหตุ",
    mapGuideItems: [
      "ห้องสีแดงเข้ม (💀 จุดพบศพ): คือตำแหน่งที่พบศพผู้เสียชีวิต ใช้เทียบเส้นทางเดินจากห้องอื่นผ่านโถงทางเดิน",
      "วงกลมสีเหลือง (!) มุมห้อง: กดแตะที่ตัวห้องเพื่อเปิดอ่านรายละเอียดเต็มของห้องนั้น (เช่น มุมอับสายตา, ประตูล็อก, ได้ยินเสียงจากโถง)",
      "แถบสีแดงตรงช่องประตู: แสดงว่าทางเข้า-ออกห้องนั้นมีเงื่อนไขพิเศษ (เช่น ล็อกกุญแจ หรือคล้องโซ่)",
      "ปักหมุดชื่อเพื่อนช่วยคิด: แตะชื่อเพื่อนด้านบนแผนที่ แล้วแตะห้องเพื่อวางหมุดไล่ไทม์ไลน์ (เห็นเฉพาะจอคุณคนเดียว กด × หรือ 'ล้างหมุด' ได้ตลอด)",
    ],
    scoreInnocent: "จับฆาตกรได้ครบ: ฝ่ายผู้บริสุทธิ์ได้คนละ +1 แต้ม",
    scoreMurderer: "ฆาตกรรอด: ฆาตกรได้คนละ +2 แต้ม",
    tipsTitle: "ทริคเล่นให้เดือด",
    tips: [
      "สวมบทบาทให้เต็มที่ตามบุคลิกที่เลือก เพราะทุกคนดูมีพิรุธไม่ต่างจากฆาตกร",
      "ใช้แท็บ 'โน้ตส่วนตัว' จดเวลาและสถานที่ของทุกคนเพื่อจับจุดขัดแย้ง",
      "โหมดออนไลน์เปิด 'ห้องเสียง Discord Mode' ด้านบนและใช้แชทกระซิบ 🔒 คุยลับกับเพื่อนได้",
    ],
    outro: "มาดูกันสิว่าใครล่ะคือฆาตกรตัวจริง ท่ามกลางกลุ่มคนที่นิสัยไม่ต่างจากฆาตกร!",
    closeBtn: "เข้าใจแล้ว ปิดหน้าต่าง",
  },
  en: {
    title: "Rules — Who is a Murder?",
    subtitle: "3–10 Players (3–7 = 1 Killer | 8–10 = 2 Killers)",
    motto:
      "“You are not a detective—you might be the killer yourself. After all, who here is truly innocent?”",
    playerRule: "Up to 10 players • Standard 40-minute session",
    goalTitle: "Win Conditions & Voting",
    innocentGoal:
      "Innocents: Vote out the real killer(s). With 2 killers (8–10 players), voting runs for 2 rounds and BOTH killers must be voted out to win.",
    murdererGoal:
      "Killer(s): Roleplay, deflect suspicion, and survive the vote. If any killer escapes, killers win immediately. Ties trigger a 3-minute runoff vote.",
    stepsTitle: "Game Flow (8 Steps • 40 Min)",
    steps: [
      {
        num: "01",
        title: "Pick Location & Character",
        desc: "Choose the crime scene, then set your name, gender, occupation, personality, and carried item (matching themes make the story flow best).",
      },
      {
        num: "02",
        title: "Roleplay Fully (40 Min)",
        desc: "The system assigns 1 killer (3–7p) or 2 killers (8–10p) and generates the case. Stay in character—everyone looks suspicious!",
      },
      {
        num: "03",
        title: "0–15 Min: Opening Testimony",
        desc: "Review the timeline and time of death, then share your Opening Testimony truthfully as written.",
      },
      {
        num: "04",
        title: "Min 15: Mid-Game Testimony",
        desc: "Host releases Late Testimonies. You may share it truthfully, twist it in-character, or bluff with your secrets to test suspects.",
      },
      {
        num: "05",
        title: "Min 20 (8–10p): Sudden Kill!",
        desc: "Host triggers a sudden murder of 1 random innocent. The victim gets 1 final sentence (Last Words), then stays silent (may still listen & vote).",
      },
      {
        num: "06",
        title: "Last 10 Min: Final Global Clues",
        desc: "Final clues drop to help connect the timeline and expose contradictions.",
      },
      {
        num: "07",
        title: "Last 5 Min: Secret Vote",
        desc: "Cast secret votes! 2-killer games run 2 rounds; any tie opens an automatic 3-minute runoff vote.",
      },
      {
        num: "08",
        title: "Reveal & Winner",
        desc: "Eliminate all real killers for an Innocent victory; otherwise, the killers win!",
      },
    ],
    testimonyTitle: "How to Use Your 4 Dossier Cards",
    testimonyCards: [
      {
        label: "1. Secret Personality & Motive",
        when: "Eyes Only / Hide or Bluff",
        desc: "Your character's dark side. Don't confess right away—use it for roleplay and excuses.",
        color: "border-rose-400/25 bg-rose-950/20 text-rose-300",
      },
      {
        label: "2. Opening Testimony",
        when: "0–15 Min (Share Truthfully)",
        desc: "Share as written during Round 1 to establish the baseline timeline.",
        color: "border-white/15 bg-black/40 text-zinc-200",
      },
      {
        label: "3. Late Testimony (Mid-Game)",
        when: "After Min 15 (Truth or Twist)",
        desc: "Cross-check against Round 1 claims—or bend it in-character to bait suspects.",
        color: "border-indigo-400/25 bg-indigo-950/25 text-indigo-300",
      },
      {
        label: "4. Optional Secret",
        when: "Anytime (Reveal / Hide / Bluff)",
        desc: "Double-edged intel—keep silent, expose it publicly, or 🔒 whisper it to allies.",
        color: "border-amber-400/25 bg-amber-950/20 text-amber-300",
      },
    ],
    scoreTitle: "Scoring",
    mapGuideTitle: "How to Use the Crime Scene Map",
    mapGuideItems: [
      "Crimson room (💀 Crime Scene): Shows where the body was found so you can trace walking paths via the central hallway.",
      "Yellow (!) badge: Tap any room to read its full note (blind spots, locks, visibility).",
      "Red doorway bar: Marks a locked or restricted entrance.",
      "Suspect pins (private scratchpad): Tap a suspect's name above the map, then tap a room to pin where they claimed to be (visible only to you; tap × or 'Clear Pins' anytime).",
    ],
    scoreInnocent: "All killers caught: Innocents earn +1 pt each",
    scoreMurderer: "Killer survives: Killer(s) earn +2 pts each",
    tipsTitle: "Pro Tips",
    tips: [
      "Commit to your personality—everyone has dark motives.",
      "Use the Notes tab to track timestamps and contradictions.",
      "Use the Discord-style Voice Channel & 🔒 private whispers when playing online.",
    ],
    outro: "Who is the real killer when everyone acts just like one?",
    closeBtn: "Got it",
  },
  zh: {
    title: "游戏规则 — Who is a Murder?",
    subtitle: "3–10 人游玩（3–7人 = 1名凶手 | 8–10人 = 2名凶手）",
    motto: "“你不是侦探，你本身就可能是凶手——毕竟这里有谁是真正的好人呢？”",
    playerRule: "最多 10 人 • 标准时长 40 分钟",
    goalTitle: "胜负条件与投票",
    innocentGoal: "平民阵营：投出真凶（8–10人双凶手局需进行两轮投票，投出全部两名凶手才算获胜）。",
    murdererGoal: "凶手阵营：飙戏伪装并逃脱指认（只要有凶手存活即获胜；平票自动开启 3 分钟加时决胜投票）。",
    stepsTitle: "游戏流程（8 步 • 40 分钟）",
    steps: [
      {
        num: "01",
        title: "选择地点与角色",
        desc: "房主选定案发地点，玩家设定姓名、性别、职业、性格和随身物品（风格统一更易代入剧情）。",
      },
      {
        num: "02",
        title: "分配身份并全力飙戏",
        desc: "系统按人数抽取 1 或 2 名凶手并生成剧本，在 40 分钟内全力扮演角色并揪出真凶。",
      },
      {
        num: "03",
        title: "0–15 分钟：开局证词",
        desc: "查看时间线与死亡时间，按系统给出的开局证词如实陈述。",
      },
      {
        num: "04",
        title: "第 15 分钟：中期证词",
        desc: "房主发放中期证词，此时可如实说出，也可按角色性格隐瞒、歪曲或误导你不信任的人。",
      },
      {
        num: "05",
        title: "第 20 分钟（8–10人）：突发命案！",
        desc: "房主随机淘汰 1 名平民并触发突发剧情——死者可留 1 句遗言，之后禁言（仍可旁听并参与最终投票）。",
      },
      {
        num: "06",
        title: "最后 10 分钟：最终线索",
        desc: "公共最终线索解锁，帮助串联错综复杂的真相。",
      },
      {
        num: "07",
        title: "最后 5 分钟：秘密投票",
        desc: "开启秘密投票！双凶手局共投两轮；平票则自动开启 3 分钟决胜投票。",
      },
      {
        num: "08",
        title: "真相揭晓",
        desc: "成功投出所有真凶则平民胜，否则凶手直接获胜！",
      },
    ],
    testimonyTitle: "4 张档案卡用法",
    testimonyCards: [
      {
        label: "1. 隐藏性格与动机",
        when: "仅自己可见",
        desc: "角色的阴暗面（全员都有），不必自曝，用来入戏和应对盘问。",
        color: "border-rose-400/25 bg-rose-950/20 text-rose-300",
      },
      {
        label: "2. 开局证词",
        when: "0–15 分钟（如实陈述）",
        desc: "第一轮按内容如实说出，建立全员基础时间线。",
        color: "border-white/15 bg-black/40 text-zinc-200",
      },
      {
        label: "3. 中期补充证词",
        when: "第 15 分钟后（可如实或飙戏）",
        desc: "拿去与第一轮发言对质抓矛盾，也可结合性格适度误导对手。",
        color: "border-indigo-400/25 bg-indigo-950/25 text-indigo-300",
      },
      {
        label: "4. 可选秘密",
        when: "自由把握时机",
        desc: "双刃剑信息：可保密、公开或 🔒 私聊盟友。",
        color: "border-amber-400/25 bg-amber-950/20 text-amber-300",
      },
    ],
    scoreTitle: "积分规则",
    mapGuideTitle: "案发现场地图用法",
    mapGuideItems: [
      "深红色房间（💀 发现尸体处）：标示死者遇害/被发现位置，方便通过走廊核对动线。",
      "黄色（!）标记：点击房间可查看该区域的完整说明（如视野盲区、门锁条件）。",
      "红色门框条：表示该房间出入口有上锁或限制通行条件。",
      "嫌疑人标记（仅自己可见）：点击地图上方玩家名字再点房间即可标记位置，随时可点 × 或“清除标记”重置。",
    ],
    scoreInnocent: "抓获全部凶手：平民每人 +1 分",
    scoreMurderer: "凶手逃脱：凶手每人 +2 分",
    tipsTitle: "游玩技巧",
    tips: [
      "大胆入戏，全员都有可疑之处。",
      "善用“个人笔记”记录时间与位置矛盾。",
      "线上联机可开启顶部语音频道并使用 🔒 私聊。",
    ],
    outro: "在一群个个像凶手的人之中，究竟谁才是真正的杀人犯？",
    closeBtn: "知道了",
  },
};

export function HowToPlayModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { lang } = useLanguage();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const content = GUIDE_CONTENT[lang];

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="ui-pop-in flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-white/15 bg-[#12121a] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-white/10 bg-white/[0.03] px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-amber-400/30 bg-amber-400/10 text-amber-300">
              <BookOpenCheck className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-lg font-bold text-white">{content.title}</h2>
              <p className="text-xs text-zinc-400">{content.subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-xl p-1.5 text-zinc-400 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5 text-xs leading-relaxed text-zinc-200">
          {/* Motto Banner */}
          <div className="rounded-2xl border border-rose-500/30 bg-gradient-to-r from-rose-950/40 to-amber-950/20 p-4 text-center">
            <p className="font-serif text-sm font-semibold text-rose-100">{content.motto}</p>
            <p className="mt-1 text-[11px] text-zinc-400">{content.playerRule}</p>
          </div>

          {/* Goals */}
          <div className="rounded-2xl border border-white/10 bg-black/30 p-4">
            <div className="mb-2 flex items-center gap-2 text-sm font-bold text-white">
              <ShieldAlert className="h-4 w-4 text-rose-400" />
              <span>{content.goalTitle}</span>
            </div>
            <ul className="space-y-1.5">
              <li className="text-emerald-200">• {content.innocentGoal}</li>
              <li className="text-rose-200">• {content.murdererGoal}</li>
            </ul>
          </div>

          {/* 8 Steps */}
          <div>
            <div className="mb-2.5 flex items-center gap-2 text-sm font-bold text-white">
              <MessageCircle className="h-4 w-4 text-indigo-400" />
              <span>{content.stepsTitle}</span>
            </div>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {content.steps.map((s) => (
                <div
                  key={s.num}
                  className="rounded-2xl border border-white/10 bg-white/[0.03] p-3.5"
                >
                  <div className="flex items-center gap-2">
                    <span className="rounded-lg bg-rose-500/20 px-2 py-0.5 font-mono text-[11px] font-bold text-rose-300">
                      {s.num}
                    </span>
                    <span className="font-bold text-white">{s.title}</span>
                  </div>
                  <p className="mt-1.5 text-zinc-300">{s.desc}</p>
                </div>
              ))}
            </div>
          </div>

          {/* How to Use Testimony Cards */}
          <div>
            <div className="mb-2.5 flex items-center gap-2 text-sm font-bold text-white">
              <FileSearch className="h-4 w-4 text-amber-300" />
              <span>{content.testimonyTitle}</span>
            </div>
            <div className="space-y-2">
              {content.testimonyCards.map((card) => (
                <div key={card.label} className={`rounded-2xl border p-3.5 ${card.color}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold">{card.label}</span>
                    <span className="rounded-lg bg-black/35 px-2 py-0.5 text-[10px] font-semibold text-white">
                      {card.when}
                    </span>
                  </div>
                  <p className="mt-1.5 text-zinc-200">{card.desc}</p>
                </div>
              ))}
            </div>
          </div>

          {/* How to Use the Map */}
          <div className="rounded-2xl border border-amber-400/25 bg-amber-950/20 p-4">
            <div className="mb-2 flex items-center gap-2 text-sm font-bold text-amber-200">
              <Map className="h-4 w-4 text-amber-300" />
              <span>{content.mapGuideTitle}</span>
            </div>
            <ul className="space-y-1.5 text-zinc-200">
              {content.mapGuideItems.map((item, i) => (
                <li key={i}>• {item}</li>
              ))}
            </ul>
          </div>

          {/* Scoring */}
          <div className="rounded-2xl border border-amber-400/20 bg-amber-500/[0.05] p-4">
            <div className="mb-2 flex items-center gap-2 text-sm font-bold text-amber-200">
              <Trophy className="h-4 w-4 text-amber-300" />
              <span>{content.scoreTitle}</span>
            </div>
            <ul className="space-y-1 text-zinc-200">
              <li>• {content.scoreInnocent}</li>
              <li>• {content.scoreMurderer}</li>
            </ul>
          </div>

          {/* Pro Tips */}
          <div className="rounded-2xl border border-indigo-400/20 bg-indigo-500/[0.05] p-4">
            <div className="mb-2 flex items-center gap-2 text-sm font-bold text-indigo-200">
              <Lightbulb className="h-4 w-4 text-indigo-300" />
              <span>{content.tipsTitle}</span>
            </div>
            <ul className="space-y-1.5 text-zinc-300">
              {content.tips.map((tip, i) => (
                <li key={i}>• {tip}</li>
              ))}
            </ul>
          </div>

          <p className="text-center font-serif text-xs italic text-rose-300">{content.outro}</p>
        </div>

        {/* Footer */}
        <div className="border-t border-white/10 bg-black/30 px-6 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-xl bg-rose-600 py-2.5 text-xs font-semibold text-white transition hover:bg-rose-500"
          >
            {content.closeBtn}
          </button>
        </div>
      </div>
    </div>
  );
}
