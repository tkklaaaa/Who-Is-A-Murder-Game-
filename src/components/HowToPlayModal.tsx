"use client";

import {
  BookOpenCheck,
  FileSearch,
  Lightbulb,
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
    goalTitle: string;
    innocentGoal: string;
    murdererGoal: string;
    stepsTitle: string;
    steps: Array<{ num: string; title: string; desc: string }>;
    testimonyTitle: string;
    testimonyCards: Array<{ label: string; when: string; desc: string; color: string }>;
    scoreTitle: string;
    scoreInnocent: string;
    scoreMurderer: string;
    tipsTitle: string;
    tips: string[];
    closeBtn: string;
  }
> = {
  th: {
    title: "วิธีเล่น Who is a Murder?",
    subtitle: "เกมสืบสวนจับผิดสไตล์ Script Murder เล่นได้ทั้งในวงเพื่อนและออนไลน์ (3 คนขึ้นไป)",
    goalTitle: "เป้าหมายของแต่ละฝ่าย",
    innocentGoal: "ผู้บริสุทธิ์: คุยสืบสวน เทียบเวลาและสถานที่ เพื่อจับโกหกและโหวตหาฆาตกรตัวจริงให้เจอ",
    murdererGoal: "ฆาตกร (1 หรือ 2 คน): แถให้เนียน ปั่นให้คนอื่นสงสัยกันเอง และหลบไม่ให้โดนโหวตสูงสุด",
    stepsTitle: "ขั้นตอนการเล่น (4 ช่วง)",
    steps: [
      {
        num: "01",
        title: "สร้างห้อง & สร้างตัวละคร",
        desc: "Host สร้างห้องแล้วส่งลิงก์หรือให้เพื่อนสแกน QR Code ทุกคนตั้งชื่อ เพศ อาชีพ ของติดตัว และบุคลิกสาธารณะ (แก้ไขได้ก่อนเริ่มเกม)",
      },
      {
        num: "02",
        title: "อ่านไทม์ไลน์ & เปิดซองลับ",
        desc: "เมื่อเริ่มเกม ทุกคนอ่านไทม์ไลน์สาธารณะ แล้วสลับไปแท็บ 'บทบาท & คำใบ้ลับ' แตะเปิดดูทีละการ์ด (ระวังคนข้างๆ แอบมอง!)",
      },
      {
        num: "03",
        title: "สืบสวน & เปิดเบาะแสกลาง-ท้ายเกม",
        desc: "คุยไล่เวลาและจับพิรุธกัน (ใช้ห้องเสียงออนไลน์หรือแชทลอย + กระซิบส่วนตัว 🔒 ได้) เมื่อคุยไปสักพัก Host กดแจก 'คำใบ้ส่วนตัว' และ 'คำใบ้รวมช่วงท้าย'",
      },
      {
        num: "04",
        title: "โหวตลับ & เฉลยคดี",
        desc: "Host กดเปิดโหวต ทุกคนจิ้มเลือกผู้ต้องสงสัยแบบลับๆ เมื่อโหวตครบ Host กดเฉลยเพื่อดูความจริงและบทพิสูจน์ทั้งหมด",
      },
    ],
    scoreTitle: "การนับคะแนนสะสม",
    testimonyTitle: "วิธีใช้การ์ดคำให้การทั้ง 4 ใบ (ควรพูดตอนไหน?)",
    testimonyCards: [
      {
        label: "1. บุคลิกลับ & แรงจูงใจ",
        when: "ดูคนเดียว / ไม่ต้องพูด",
        desc: "เป็นด้านมืดและเหตุผลที่ตัวละครคุณเกลียดผู้ตาย (ทุกคนมีหมด!) ไม่ต้องรีบสารภาพ ให้เก็บไว้ใช้สวมบทบาทหรือเตรียมคำอธิบายเผื่อโดนเพื่อนซัก",
        color: "border-rose-400/25 bg-rose-950/20 text-rose-300",
      },
      {
        label: "2. คำให้การช่วงต้นเกม",
        when: "เล่าช่วงเปิดวง (รอบแรก)",
        desc: "เอาไว้เล่าให้ทุกคนฟังว่าก่อน-หลังเกิดเหตุคุณอยู่โซนไหน ทำอะไร เห็นใครบ้าง — ผู้บริสุทธิ์ควรเล่าตรงๆ เพื่อยืนยันเวลา ส่วนฆาตกรให้ใช้เป็นฐานแล้วโกหก/แถให้เนียน",
        color: "border-white/15 bg-black/40 text-zinc-200",
      },
      {
        label: "3. คำให้การภายหลัง (กลางเกม)",
        when: "พูดหลัง Host กดแจกคำใบ้กลางเกม",
        desc: "เป็นข้อมูลสำคัญที่เพิ่งนึกออก (เช่น เห็นใครเดินออกจากห้อง, ใครมายืมของ) ให้เอาไปเทียบชนกับคำพูดรอบแรกของเพื่อนเพื่อจับผิดคนโกหก!",
        color: "border-indigo-400/25 bg-indigo-950/25 text-indigo-300",
      },
      {
        label: "4. ความลับที่เลือกบอกหรือไม่บอกก็ได้",
        when: "เลือกจังหวะเอง (บอก หรือ เก็บเงียบ)",
        desc: "ข้อมูลดาบสองคม — จะเก็บเงียบไว้ หรือแฉกลางวง/กระซิบส่วนตัว 🔒 เพื่อตัดผู้บริสุทธิ์และต้อนคนร้ายก็ได้ แต่ระวังพูดแล้วตัวเองอาจโดนสงสัยแทน!",
        color: "border-amber-400/25 bg-amber-950/20 text-amber-300",
      },
    ],
    scoreInnocent: "จับฆาตกรได้ (ฆาตกรโดนโหวตสูงสุด): ผู้บริสุทธิ์ที่โหวตถูกได้ +1 แต้ม",
    scoreMurderer: "ฆาตกรรอด (ไม่โดนโหวตสูงสุด): ฆาตกรได้ +2 แต้ม",
    tipsTitle: "ทริคเล่นให้สนุกและจับคนร้ายได้",
    tips: [
      "ทุกคนในห้องมี 'บุคลิกลับและแรงจูงใจ' หมด อย่าตัดสินใครแค่เพราะเกลียดผู้ตาย ให้เทียบเวลา + โซน + คำพูดที่ขัดแย้งกัน",
      "ความลับที่เลือกบอกหรือไม่บอกก็ได้คือดาบสองคม — พูดออกไปแล้วอาจช่วยตัดผู้บริสุทธิ์ได้ แต่ตัวเองก็อาจโดนเพ่งเล็งแทน",
      "ใช้แท็บ 'โน้ตส่วนตัว' จดว่าใครอยู่ไหนกี่โมง จะจับโกหกได้ง่ายขึ้นมาก",
    ],
    closeBtn: "เข้าใจแล้ว ปิดหน้าต่าง",
  },
  en: {
    title: "How to Play Who is a Murder?",
    subtitle: "Script Murder social deduction party game for in-person or online play (3+ players)",
    goalTitle: "Team Objectives",
    innocentGoal: "Innocents: Cross-examine alibis, timelines, and clues to catch the real killer(s).",
    murdererGoal: "Murderer(s) (1 or 2): Bluff convincingly, frame others, and avoid getting the most votes.",
    stepsTitle: "Game Flow (4 Phases)",
    steps: [
      {
        num: "01",
        title: "Create Room & Characters",
        desc: "The Host creates a room and shares the link/QR code. Everyone picks a name, gender, occupation, carried item, and public personality.",
      },
      {
        num: "02",
        title: "Read Timeline & Secret Dossier",
        desc: "Read the public case timeline, then open 'Role & Secret Clue' and tap each card individually to view your role, secret motive, and testimony.",
      },
      {
        num: "03",
        title: "Investigate & Release Clues",
        desc: "Debate alibis (in person, via the Discord-style Voice Channel, or Floating Chat + private 🔒 whispers). The Host releases mid-game & final clues.",
      },
      {
        num: "04",
        title: "Secret Vote & Reveal",
        desc: "The Host opens voting for a secret ballot. Once votes are in, reveal the full truth and 3-step logical proof.",
      },
    ],
    scoreTitle: "Scoring",
    testimonyTitle: "How to Use Your 4 Dossier Cards (When to Speak)",
    testimonyCards: [
      {
        label: "1. Secret Personality & Motive",
        when: "Eyes Only / Keep Hidden",
        desc: "Your character's dark side (everyone has one!). Don't confess immediately—use it for roleplay and prepare an excuse if someone digs into it.",
        color: "border-rose-400/25 bg-rose-950/20 text-rose-300",
      },
      {
        label: "2. Initial Testimony",
        when: "Share in Round 1 Opening",
        desc: "Tell the table where you were and who you saw. Innocents should share honestly to build alibis; Murderers should bend or bluff it smoothly.",
        color: "border-white/15 bg-black/40 text-zinc-200",
      },
      {
        label: "3. Late Testimony (Mid-Game)",
        when: "Share After Host Releases Mid-Game Clues",
        desc: "A crucial detail you just remembered (e.g. who borrowed an item or left a room). Cross-check it against Round 1 claims to expose contradictions!",
        color: "border-indigo-400/25 bg-indigo-950/25 text-indigo-300",
      },
      {
        label: "4. Optional Secret",
        when: "Your Choice (Reveal or Hide)",
        desc: "A double-edged sword—stay silent, announce it, or 🔒 whisper it to an ally to clear innocents or trap the killer, knowing it might put heat on you too.",
        color: "border-amber-400/25 bg-amber-950/20 text-amber-300",
      },
    ],
    scoreInnocent: "Killer caught (most votes): Innocents who voted right earn +1 pt",
    scoreMurderer: "Killer escapes: Murderer(s) earn +2 pts",
    tipsTitle: "Pro Tips",
    tips: [
      "Everyone has a dark secret and motive — don't vote on motive alone; look for time & location contradictions.",
      "Your optional secret is a double-edged sword: sharing it can clear innocents or expose a lie, but may draw suspicion to you.",
      "Use the Notes tab to track where everyone claimed to be at each timestamp.",
    ],
    closeBtn: "Got it",
  },
  zh: {
    title: "玩法说明 — Who is a Murder?",
    subtitle: "剧本杀风格推理聚会游戏，支持线下聚会与在线语音联机（3人以上）",
    goalTitle: "阵营目标",
    innocentGoal: "平民：盘时间线、核对证词与线索，找出逻辑漏洞并投出真凶。",
    murdererGoal: "凶手（1或2人）：编造不在场证明、甩锅误导他人，避免成为最高得票者。",
    stepsTitle: "游戏流程（4个阶段）",
    steps: [
      {
        num: "01",
        title: "创建房间与角色",
        desc: "房主建房并分享链接或二维码，玩家自由设定昵称、性别、职业、随身物品和表面性格。",
      },
      {
        num: "02",
        title: "阅读案情与机密档案",
        desc: "查看公共时间线，然后切到“身份与秘密线索”逐张点开查看你的阵营、隐藏动机和开局证词。",
      },
      {
        num: "03",
        title: "推理辩论与发放线索",
        desc: "通过线下、在线语音频道或悬浮聊天（支持 🔒 私聊）交叉盘问，房主适时发放中期线索与最终线索。",
      },
      {
        num: "04",
        title: "秘密投票与真相揭晓",
        desc: "房主开启秘密投票，全员投完后揭晓凶手与完整逻辑复盘。",
      },
    ],
    scoreTitle: "积分规则",
    testimonyTitle: "4 张档案卡用法（什么时候该说什么？）",
    testimonyCards: [
      {
        label: "1. 隐藏性格与动机",
        when: "仅自己可见 / 不要自曝",
        desc: "角色的阴暗面（全员都有！），不必主动坦白，用来入戏并在被盘问时想好解释。",
        color: "border-rose-400/25 bg-rose-950/20 text-rose-300",
      },
      {
        label: "2. 开局证词",
        when: "第一轮开场发言时讲",
        desc: "交代案发前后你在哪个区域、见过谁。平民如实分享以建立不在场证明；凶手需顺着它巧妙编造谎言。",
        color: "border-white/15 bg-black/40 text-zinc-200",
      },
      {
        label: "3. 中期补充证词",
        when: "房主发放中期线索后讲",
        desc: "你刚想起的关键细节（如谁借过物品、谁离开过房间），拿去和大家第一轮的发言对质抓矛盾！",
        color: "border-indigo-400/25 bg-indigo-950/25 text-indigo-300",
      },
      {
        label: "4. 可选秘密",
        when: "自行把握时机（公开或隐瞒）",
        desc: "双刃剑信息：可选择保密、公开发言或 🔒 私聊盟友，用来帮好人洗白或戳穿凶手，但也要小心引火烧身。",
        color: "border-amber-400/25 bg-amber-950/20 text-amber-300",
      },
    ],
    scoreInnocent: "成功抓到凶手（凶手得票最高）：投中凶手的平民各 +1 分",
    scoreMurderer: "凶手成功逃脱：凶手 +2 分",
    tipsTitle: "高阶技巧",
    tips: [
      "全员都有隐藏动机，不要仅凭动机定罪，重点抓时间与地点的逻辑矛盾。",
      "可选秘密是双刃剑：公开可能帮你洗白或戳穿谎言，但也可能引火烧身。",
      "善用“个人笔记”记录每个人各时间点的位置。",
    ],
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
  if (!open) return null;

  const content = GUIDE_CONTENT[lang];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="flex max-h-[86vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-white/15 bg-[#12121a] shadow-2xl"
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

          {/* Steps */}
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
