import {
  buildBodyConditionPool,
  buildGlobalCluePool,
  buildHowCluesConnectPool,
  buildHowItHappenedPool,
  buildMurdererAlibiPool,
  buildPrivateCluePool,
} from "./fallback-clues";
import { buildChineseFallbackCase, buildEnglishFallbackCase } from "./fallback-i18n";
import {
  GameDifficulty,
  GameLanguage,
  GeneratedCase,
  GeneratedCaseSchema,
  GameTone,
  PlayerRecord,
} from "./types";

const TONE_INSTRUCTIONS: Record<GameTone, string> = {
  serious: "สืบสวนสอบสวนจริงจัง มีเงื่อนงำซับซ้อน สมเหตุสมผล มีแรงจูงใจชัดเจน",
  chaotic_funny:
    "ตลก ปั่น กาว มีเหตุการณ์วายป่วงหรืออุบัติเหตุสุดฮาแบบคาดไม่ถึง แต่ยังเชื่อมโยงกับอาชีพและของติดตัวของทุกคนได้",
  horror: "ลึกลับ กดดัน บรรยากาศชวนขนลุก เต็มไปด้วยความหวาดระแวง",
};

const DIFFICULTY_INSTRUCTIONS: Record<GameDifficulty, string> = {
  easy: "ระดับง่าย (Party Chill): เล่าเรื่องกระชับ 6-8 เหตุการณ์ มีจุดขัดแย้งด้านเวลาชัดเจน 1-2 จุด ตัวหลอกน้อย เหมาะเล่นเร็วๆ เฮฮา",
  medium:
    "ระดับกลาง (Analytical Conan): 11-14 เหตุการณ์ ต้องใช้การคิดวิเคราะห์จริง! 1) **ใช้กลลวงเวลา/กลไก** (เช่น ยาออกฤทธิ์ช้า, เสียงดัง/ไฟดับไม่ใช่เวลาตายจริง, นาฬิกาหรือบันทึกเวลาคลาดเคลื่อน) 2) **ห้ามใช้คำใบ้จับคู่นิสัย/อาชีพ/ของติดตัวตรงๆ** 3) ต้องนำคำให้การเรื่องเวลาและสถานที่ของอย่างน้อย 2-3 คนมาเทียบกับคำใบ้รวมเพื่อจับผิดว่าใครโกหก",
  hard: "ระดับยากสูงสุด (Mastermind Deduction / สืบสวนเชิงตรรกะขั้นสุด): 15-18 เหตุการณ์ ต้องคิดวิเคราะห์หลายชั้นแบบเกมกระดานสืบสวนระดับสูง! 1) **Alibi ปลอม + กลไกซ้อนเวลา**: ฆาตกรมีพยานยืนยันเวลาที่ดูแน่นหนา เพราะสร้างเหตุการณ์ลวง (เช่น ตั้งเวลา/วางยาออกฤทธิ์ช้า/สลับของ/ย้ายศพ) ทำให้เวลาตายจริงไม่ตรงกับช่วงชุลมุน 2) **ผู้บริสุทธิ์ทุกคนมีพิรุธหนักและแรงจูงใจจริง**: ทุกคนทำเรื่องน่าสงสัยในช่วงเวลาใกล้เคียงกัน 3) **ห้ามมีคำใบ้จับคู่นิสัย/อาชีพ/ของติดตัวเด็ดขาด**: วิธีจับฆาตกรมีทางเดียวคือ **การไล่เวลา ลำดับการเข้าออกโซน และจับความขัดแย้ง** โดยต้องเอาคำให้การของอย่างน้อย 3 คน + คำใบ้รวม 2 ชิ้น + ไทม์ไลน์มาตัดผู้บริสุทธิ์ทีละคน",
  extreme: "ระดับยากเหี้ยๆ (Hell-Mode / แผนซ้อนแผนระดับนรก): 18-22 เหตุการณ์ ห้ามปราณีผู้เล่น! 1) **แผนซ้อนแผน 2 ชั้น**: นอกจากกลลวงเวลาตาย (Time Shift) แล้ว ต้องมี **ผู้บริสุทธิ์ 1 คนที่แอบทำเรื่องร้ายแรงในเวลาเดียวกัน** (เช่น แอบขโมยของ/เข้าห้องเหยื่อหลังตายแล้ว/ป้ายสีคนอื่น) จนดูเหมือนฆาตกร 99% เพื่อเป็นแพะรับบาประดับเทพ 2) **Alibi สมบูรณ์แบบปลอมๆ**: ฆาตกรมีพยานยืนยันถึง 2 ช่วงเวลา เหลือช่องโหว่เพียงจุดเดียวขนาดเล็กมาก 3) **จิ๊กซอว์ 4 ชิ้นบังคับ**: ต้องเอาคำให้การต้นเกม + คำให้การกลางเกมของเพื่อนอย่างน้อย 3 คน + คำใบ้รวม 2 ชิ้นมาชนกันจึงจะจับคำโกหกเพียง 1 ประโยคของฆาตกรได้ — แต่ยังคงใช้ภาษาพูดธรรมชาติ ห้ามศัพท์วิชาการ/นิติวิทย์!",
};

const GEMINI_RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    location_analysis: {
      type: "OBJECT",
      properties: {
        setting_type: { type: "STRING" },
        sub_areas: {
          type: "ARRAY",
          items: { type: "STRING" },
        },
        realistic_time_range: { type: "STRING" },
        possible_incidents: { type: "STRING" },
      },
      required: ["setting_type", "sub_areas", "realistic_time_range", "possible_incidents"],
    },
    ground_truth: {
      type: "OBJECT",
      properties: {
        murderer_name: { type: "STRING" },
        motive_or_accident: { type: "STRING" },
        how_it_happened: { type: "STRING" },
        murderer_suggested_alibi: { type: "STRING" },
        how_clues_connect: { type: "STRING" },
      },
      required: [
        "murderer_name",
        "motive_or_accident",
        "how_it_happened",
        "murderer_suggested_alibi",
        "how_clues_connect",
      ],
    },
    victim: {
      type: "OBJECT",
      properties: {
        name: { type: "STRING" },
        description: { type: "STRING" },
        time_of_death: { type: "STRING" },
        discovery_time: { type: "STRING" },
        body_condition: { type: "STRING" },
      },
      required: [
        "name",
        "description",
        "time_of_death",
        "discovery_time",
        "body_condition",
      ],
    },
    timeline: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          day_label: { type: "STRING" },
          time: { type: "STRING" },
          event: { type: "STRING" },
        },
        required: ["day_label", "time", "event"],
      },
    },
    player_dossiers: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          player_name: { type: "STRING" },
          public_personality: { type: "STRING" },
          secret_personality: { type: "STRING" },
          initial_testimony: { type: "STRING" },
          late_testimony: { type: "STRING" },
          optional_secret: { type: "STRING" },
        },
        required: [
          "player_name",
          "public_personality",
          "secret_personality",
          "initial_testimony",
          "late_testimony",
          "optional_secret",
        ],
      },
    },
    private_clues: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          player_name: { type: "STRING" },
          clue: { type: "STRING" },
          is_misleading: { type: "BOOLEAN" },
        },
        required: ["player_name", "clue", "is_misleading"],
      },
    },
    global_clues: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          title: { type: "STRING" },
          detail: { type: "STRING" },
        },
        required: ["title", "detail"],
      },
    },
  },
  required: [
    "location_analysis",
    "ground_truth",
    "victim",
    "timeline",
    "player_dossiers",
    "private_clues",
    "global_clues",
  ],
};

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function pickOne<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

const VICTIM_ARCHETYPE_SEEDS = [
  "นักวิจารณ์ปากจัดที่ชอบแฉความลับคนอื่น",
  "ทายาทเศรษฐีขี้ระแวงที่เพิ่งเปลี่ยนพินัยกรรม",
  "อดีตหุ้นส่วนที่เพิ่งกลับมาทวงหนี้และขู่ฟ้อง",
  "นักข่าวสืบสวนอิสระที่แอบเก็บหลักฐานฉาวไว้ในมือถือ",
  "ผู้ดูแลเก่าแก่ที่รู้ซอกหลืบและความลับของทุกคน",
  "ผู้ตรวจสอบบัญชีจอมเฮี้ยบที่เพิ่งจับพิรุธเงินหาย",
  "อินฟลูเอนเซอร์จอมแฉที่กำลังจะปล่อยคลิปหลุดคืนนี้",
  "ช่างภาพประจำงานที่เผลอถ่ายติดเหตุการณ์ลับบางอย่าง",
  "นายหน้าค้าของหายากที่หักหลังลูกค้ามาแล้วนับไม่ถ้วน",
  "นักสะสมของโบราณลึกลับที่พกของมีค่าติดตัว",
  "เจ้าหนี้นอกระบบหน้ายิ้มแต่ใจโหดที่มาทวงดอกเบี้ย",
  "อดีตคนรักเก่าที่โผล่มาป่วนงานและขู่จะแฉเรื่องในอดีต",
  "ผู้จัดงานปากร้ายที่เพิ่งทะเลาะกับแทบทุกคนก่อนเกิดเหตุ",
  "หมอดู/นักอ่านใจที่ทักความลับดำมืดของทุกคนจนหน้าเสีย",
  "ซัพพลายเออร์เจ้าเล่ห์ที่แอบขายความลับให้คู่แข่ง",
  "อดีตดาราตกอับที่กุมเรื่องฉาวของคนดังในวงนี้ไว้",
];

const DEATH_METHOD_SEEDS = [
  "ถูกวางยาออกฤทธิ์ช้าในเครื่องดื่มหรืออาหารที่เหยื่อกินเป็นประจำ (ทำให้เวลาลงมือกับเวลาตายห่างกัน)",
  "ถูกแอบสลับยาประจำตัวหรือแอบใส่สิ่งที่เหยื่อแพ้รุนแรงโดยไม่มีใครสังเกต",
  "ถูกจัดฉากให้ดูเหมือนอุบัติเหตุพลัดตกหรือลื่นล้มกระแทกอย่างแรง",
  "ถูกลอบทำร้ายจากด้านหลังช่วงชุลมุน แล้วคนร้ายล็อกห้องจัดฉากให้ดูเหมือนห้องปิดตาย",
  "ถูกหลอกล่อเข้าไปในห้องอับอากาศ/ห้องเก็บของ/ห้องเย็นแล้วล็อกขังจนขาดอากาศ",
  "ถูกทำให้หมดสติก่อนในอีกโซน แล้วย้ายร่างมาจัดฉากทิ้งไว้ในจุดพบศพ",
  "ถูกจัดฉากไฟดูด/ไฟช็อตให้ดูเหมือนเครื่องใช้ไฟฟ้าขัดข้อง",
  "ถูกวางกับดักล่วงหน้าในจุดที่เหยื่อต้องเดินไปหรือหยิบจับเป็นประจำ",
  "ถูกทำให้สำลักหรือจมน้ำในจุดที่ดูเหมือนเมาหรือวูบไปเอง",
  "ถูกปิดปากปิดจมูกหรือบีบรัดแบบไร้เสียงในมุมอับระหว่างที่เสียงรอบข้างดังกลบ",
  "ถูกหลอกให้สูดดมควันหรือไอระเหยในพื้นที่ปิดจนหมดสติและเสียชีวิต",
  "ถูกทำร้ายแบบฉับพลันแล้วคนร้ายสลับเวลาหรือหมุนนาฬิกาเพื่อปั่น Alibi",
];

const BODY_CONDITION_SEEDS = [
  "นั่งคอพับเหมือนกำลังหลับอยู่บนเก้าอี้ ข้างมือมีแก้วเครื่องดื่มที่น้ำแข็งละลายหมดแล้วและมือถือหน้าจอดับ",
  "นอนคว่ำหน้าใกล้ประตูเหมือนพยายามคลานออกมาขอความช่วยเหลือ รองเท้าหลุดหายไปข้างหนึ่ง",
  "ฟุบหน้าลงบนโต๊ะ มือข้างหนึ่งยังกำเศษกระดาษหรือกุญแจไว้แน่น นาฬิกาข้อมือแตกและหยุดเดิน",
  "นอนหงายตาเบิกโพลงในห้องที่ล็อกจากด้านใน แต่หน้าต่างหรือช่องลมแง้มเปิดไว้เล็กน้อย",
  "พิงผนังอยู่ในมุมอับ เสื้อผ้าเปียกชื้นผิดปกติและมีรอยขีดข่วนจากการขัดขืนเล็กน้อย",
  "พบร่างในจุดที่เหยื่อไม่เคยเดินเข้าไป ข้าวของในกระเป๋าถูกรื้อค้นและของสำคัญบางอย่างหายไป",
  "นอนตะแคงข้างโซฟา ริมฝีปากซีดคล้ำ มีคราบเครื่องดื่มหกเลอะเสื้อแต่ไม่พบแก้วต้นเหตุ",
  "พบร่างอยู่หลังฉากกั้น/ม่าน มีรอยลากจางๆ บนพื้นและไฟในโซนนั้นถูกปิดสวิตช์ไว้",
  "ทรุดอยู่หน้ากระจก บนพื้นมีเศษของแตกกระจาย แต่รองเท้าเหยื่อไม่มีเศษนั้นติดอยู่เลย",
  "นอนแน่นิ่งบนพื้นพร้อมรอยช้ำจางๆ และกลิ่นแปลกๆ อ่อนๆ ในห้องที่ตีความได้หลายทาง",
];

function buildPrompt(
  location: string,
  tone: GameTone,
  difficulty: GameDifficulty,
  players: PlayerRecord[],
  murderers: PlayerRecord[],
  language: GameLanguage,
  customPersonalities: Record<string, string> = {},
  customGenders: Record<string, "male" | "female" | "other"> = {},
  killersKnowEachOther: boolean = true
): string {
  const langInstruction =
    language === "en"
      ? "English (write ALL story text, victim info, timeline, dossiers, clues, and reveal in natural, vivid English)"
      : language === "zh"
      ? "Simplified Chinese / 简体中文 (write ALL story text, victim info, timeline, dossiers, clues, and reveal in natural Simplified Chinese)"
      : "ภาษาไทยที่เป็นธรรมชาติ อ่านสนุก เข้มข้นเหมือนบทละครสืบสวน (Script Murder)";

  const genderLabelMap: Record<"male" | "female" | "other", string> =
    language === "en"
      ? { male: "Male", female: "Female", other: "LGBTQ+ / Non-binary" }
      : language === "zh"
      ? { male: "男", female: "女", other: "多元性别" }
      : { male: "ชาย", female: "หญิง", other: "เพศที่ 3 (LGBTQ+)" };

  const playersJson = JSON.stringify(
    players.map((p) => {
      const key = p.name.trim().toLowerCase();
      const customPers = customPersonalities[key];
      const customGender = customGenders[key];
      return {
        name: p.name,
        ...(customGender ? { gender: genderLabelMap[customGender] } : {}),
        role: p.role,
        item: p.item,
        ...(customPers ? { public_personality: customPers } : {}),
      };
    }),
    null,
    2
  );

  const murdererNamesStr = murderers.map((m) => m.name).join(" และ ");
  const murdererItemsStr = murderers.map((m) => m.item).join(", ");
  const murdererRolesStr = murderers.map((m) => m.role).join(", ");
  const isCoop = murderers.length > 1;
  const victimArchetypeSeed = pickOne(VICTIM_ARCHETYPE_SEEDS);
  const deathMethodSeed = pickOne(DEATH_METHOD_SEEDS);
  const bodyConditionSeed = pickOne(BODY_CONDITION_SEEDS);

  return `คุณคือ Game Master นักเขียนบทเกมสืบสวนแบบ Script Murder (สไตล์คดีรถไฟ Live Life / โคนัน) สำหรับเกม "Who is a Murder?"

ข้อมูลตั้งต้นของรอบนี้:
- ภาษาที่ต้องใช้เขียนทั้งหมด: ${langInstruction}
- สถานที่: ${location}
- โทนเรื่อง: ${TONE_INSTRUCTIONS[tone]}
- ระดับความยาก: ${DIFFICULTY_INSTRUCTIONS[difficulty]}
- แนวทางสุ่มความสดใหม่รอบนี้ (นำไปปรับให้เข้ากับสถานที่ "${location}" อย่างแนบเนียน เพื่อไม่ให้เนื้อเรื่องซ้ำรอบเก่า):
  - บทบาทเหยื่อแนะนำ: ${victimArchetypeSeed}
  - รูปแบบการตายแนะนำ: ${deathMethodSeed}
  - ลักษณะการพบศพแนะนำ: ${bodyConditionSeed}
- รายชื่อผู้เล่นทั้งหมด:
${playersJson}
- ฆาตกรตัวจริงในรอบนี้ (${murderers.length} คน): ${murdererNamesStr} (ห้ามเปลี่ยนตัวฆาตกร${
    isCoop
      ? killersKnowEachOther
        ? " และทั้งคู่รู้ตัวกันดีว่าใครคือเพื่อนร่วมขบวนการ ต้องมีบทบาทร่วมมือกันอย่างสมเหตุสมผล เช่น คนหนึ่งวางยา/ล่อ อีกคนตัดไฟหรือลงมือปิดชีพ"
        : " และโหมดนี้คือ ฆาตกรไม่รู้กัน (Blind Killers): ทั้งคู่ต่างคนต่างลงมือแยกกันโดยไม่รู้ว่าอีกคนก็เป็นฆาตกรด้วย! ห้ามระบุชื่อฆาตกรอีกคนในคำให้การหรือ murderer_suggested_alibi เด็ดขาด เพื่อไม่ให้ทั้งคู่รู้ตัวกัน"
      : ""
  })

สไตล์โครงเรื่องและตรรกะปริศนาที่ต้องเขียน (ตรรกะยากแบบจับผิดในชีวิตจริง — ห้ามวิชาการเกิน!):
- **ภาษาและบรรยากาศที่ต้องใช้ (สำคัญมาก!)**:
  - **ห้ามวิชาการ/ห้ามศัพท์เทคนิคหรือนิติวิทยาศาสตร์หนักๆ** (ห้ามใช้คำแนว: นิติวิทยาศาสตร์, อุณหภูมิศพ, เวลาแข็งตัวของกล้ามเนื้อ, เซ็นเซอร์วัดความชื้น/อุณหภูมิ, สารเคมีชื่อยาว, สมการฟิสิกส์)
  - ให้ใช้ **ตรรกะสามัญสำนึกที่คนทั่วไปเถียงกันสนุกและเข้าใจทันที** แต่ซ้อนชั้นจนต้องคิดหลายตลบ! เช่น น้ำแข็งในแก้วละลายหมดแล้วแปลว่าชงไว้นานแล้ว, กาแฟเย็นชืดแล้ว, ประตูห้องน้ำล็อกจากข้างใน, เสียงเพลงดังกลบเสียง, เสื้อเปียกฝนทั้งที่ฝนเพิ่งตกตอน 4 ทุ่ม, อ้างว่าเห็นไฟดับตอนอยู่ห้อง X ทั้งที่ห้อง X มีไฟฉุกเฉินติดตลอด
- **โครงสร้างปริศนาตรรกะแบบตัดช้อยส์ (ห้ามปล่อยให้เดาสุ่ม!)**:
  1. **เงื่อนไขเวลาและสถานที่ 2 ข้อ**:
     - (ก) **กลลวงเวลาตาย**: ช่วงชุลมุนที่ทุกคนเข้าใจว่าเกิดเหตุ (เช่น ตอนไฟดับ/เสียงดัง) **ไม่ใช่เวลาลงมือจริง!** เวลาลงมือจริงต้องไล่ย้อนจากเบาะแสใกล้ตัว (เช่น ยาออกฤทธิ์ช้า 15-20 นาที, น้ำแข็งละลายหมดแล้ว, นาฬิกาถูกหมุนเวลา, ลำโพงตั้งเวลาเปิดเอง, หรือเหยื่อตายก่อนไฟดับแล้วแต่มีคนแอบเข้าห้องทีหลัง)
     - (ข) **ข้อจำกัดเส้นทาง/ห้อง**: ระบุเงื่อนไขง่ายๆ ที่เข้าใจได้ทันที เช่น ห้อง X ต้องเดินผ่านโถงกลางเท่านั้น, ประตูหลังร้านคล้องโซ่ไว้ตั้งแต่ 4 ทุ่ม, หรือจากโซน A เดินไปโซน B ต้องผ่านหน้าบาร์
  2. **Alibi ไขว้แบบลูกโซ่**:
     - **ห้ามปล่อยให้ทุกคน "อยู่คนเดียวในห้อง" เหมือนกันหมด** เพราะจะวิเคราะห์ตัดช้อยส์ไม่ได้!
     - ผู้บริสุทธิ์แต่ละคนต้องมีจุดให้ **"ตัดออกได้ด้วยเหตุผล"** แม้จะดูน่าสงสัยสุดๆ ในตอนแรก (เช่น คน A แอบเข้าห้องเหยื่อตอนไฟดับจริง แต่เหยื่อตายตั้งแต่ก่อนหน้านั้นแล้ว / คน B มีแรงจูงใจแรงแต่มีพยาน C เห็นอยู่ด้วยกันช่วงเวลาลงมือจริง / คน D ไม่มีทางเดินไปถึงห้องเหยื่อได้โดยไม่ผ่านคนอื่น)
     - **ฆาตกร** ต้องมีพยานยืนยันแน่นหนาในช่วงเวลาหลอก แต่มี **ช่องโหว่ 5-15 นาที** ในช่วงเวลาลงมือจริง + ซ่อน **คำพูดหลุดปาก/คำโกหกที่ขัดกับความจริง 1 จุด** ไว้ในคำให้การเปิดเกม (เช่น อ้างว่าได้ยิน/เห็นสิ่งที่เกิดไม่ได้ในจุดนั้นเวลานั้น หรืออ้างเวลาที่ขัดกับคำพูดของเพื่อนอีก 2 คน)
- **ห้ามใช้คำใบ้ขี้เกียจ**: ห้ามใบ้แบบ "ตรงกับนิสัยคนชอบกินขนม", "ตรงกับคนเงียบขรึม", "พบรอยของติดตัว X" หรือ "ตรงกับอาชีพ Y"! คำใบ้ต้องเป็น **ข้อเท็จจริงเหตุการณ์** (เวลาเป๊ะๆ, ใครเดินผ่านตรงไหน, ของอยู่ผิดที่, ประตูเปิด/ล็อก, สภาพอาหาร/เครื่องดื่ม, ใครยืมอะไรตอนกี่โมง)
- **ทุกคนมีด้านมืดและแรงจูงใจอยากให้ผู้ตายตายหมด!** (เช่น โกงเงิน, แค้นเรื่องครอบครัว, ถูกหักหลัง, ความสัมพันธ์ลับ, หนี้สิน) และผู้บริสุทธิ์อย่างน้อย 2-3 คนทำเรื่องน่าสงสัยจริงในช่วงเกิดเหตุ (เช่น แอบขโมยเอกสาร, แอบสลับของ, แอบเข้าห้องเหยื่อหลังเหยื่อตายแล้ว) เพื่อสร้างความสับสนแบบสมเหตุสมผล
- **คำให้การของแต่ละคนต้องเชื่อมโยงและหักล้างกันเองได้**: ทุกคนต้องระบุ **เวลาเป๊ะๆ + โซนย่อย + ใครอยู่กับใคร** ด้วยภาษาพูดธรรมชาติน่าอ่าน
- **ของติดตัวถูกส่งต่อ/ทำหาย/ยืมได้เฉพาะเมื่อมีที่มาชัดเจนในคำให้การ** ห้ามสลับของติดตัวมั่วโดยไม่มีเหตุผล

กฎเหล็กในการแต่งเรื่อง:
0. **วิเคราะห์สถานที่ก่อนแต่งเรื่อง (location_analysis — สำคัญมาก!)**:
   - ก่อนเริ่มคิดคดี ให้วิเคราะห์สถานที่ "${location}" ออกมาเป็น:
     - setting_type: ประเภทและบรรยากาศจริงของสถานที่นี้
     - sub_areas: โซนหรือห้องย่อยที่สมจริง 4-6 จุด (เช่น ถ้ารถไฟ = ตู้เสบียง, ตู้พักส่วนตัว, ห้องเครื่อง, ทางเดินเชื่อมโบกี้; ถ้าโรงพยาบาล = ห้องจ่ายยา, ห้องเวชระเบียน, ICU, ลิฟต์ขนผู้ป่วย; ถ้าผับ = เคาน์เตอร์บาร์, โซน VIP, บูธดีเจ, ซอยข้างร้าน)
     - realistic_time_range: ช่วงเวลาที่สมเหตุสมผลกับสถานที่นี้จริงๆ (ห้ามตื่นกินข้าวเช้าในผับ!)
     - possible_incidents: เหตุการณ์เฉพาะทางที่เกิดขึ้นได้จริงในสถานที่นี้ (เช่น รถไฟขัดข้องหยุดกลางรางไฟดับ, คัตเอาต์ไฟสำรองตัด, เครื่องเสียงช็อต)
   - **ทุกเหตุการณ์ใน timeline, สภาพศพ, คำให้การทุกคน และคำใบ้รวม ต้องอ้างอิงและเกิดขึ้นใน sub_areas และ realistic_time_range ที่วิเคราะห์ไว้เท่านั้น ห้ามหลุดธีมสถานที่เด็ดขาด!**
1. ผู้เสียชีวิตต้องเป็นตัวละครสมมุติ (NPC) ที่เข้ากับสถานที่ ห้ามฆ่าผู้เล่นคนใดคนหนึ่งในรายชื่อ **ตั้งชื่อผู้เสียชีวิตให้สดใหม่ น่าจดจำ และหลากหลาย** (ห้ามใช้ชื่อซ้ำซากอย่าง สมชาย, สมศักดิ์, คุณแอน, เจ๊ไฝ, หมอเอก, น้องมินนี่ ให้คิดชื่อ-ฉายาใหม่ที่เข้ากับสถานที่และภาษาของรอบนี้!) สภาพศพต้องบรรยายให้เห็นภาพชัดเจน มีเบาะแสที่คนทั่วไปสังเกตได้ 2-3 อย่าง (อ้างอิงแนวทางรูปแบบการตายและลักษณะการพบศพที่สุ่มให้ข้างบน) — เขียนด้วยภาษาธรรมดา อ่านง่าย ไม่ต้องใช้ศัพท์แพทย์หรือวิชาการ **ส่วนเรื่องอาวุธให้ใบ้ได้แบบกำกวมเท่านั้น ห้ามชัดเจนจนเดาออกทันที!** (บรรยายให้กว้างพอที่จะเข้าข่ายของติดตัวหลายคนหรือของที่มีอยู่ในสถานที่ได้ เช่น แค่รอยช้ำจากของแข็ง, รอยบาดบางๆ, หรือคราบ/กลิ่นแปลกที่ตีความได้หลายทาง ห้ามบอกรูปร่าง ขนาด หรือชนิดอาวุธที่ชี้ตรงไปหาของติดตัวใครคนเดียวเด็ดขาด)
2. คิด ground_truth ให้จบและสมเหตุสมผลก่อนเป็นอันดับแรก (murderer_name ต้องระบุชื่อฆาตกรครบ: "${murdererNamesStr}") โดยใน how_clues_connect ต้องเขียนอธิบายให้เข้าใจง่ายเป็น 3 ขั้น:
   - 1) เวลาและวิธีลงมือจริง (รู้ได้ยังไงจากเบาะแสไหน + เบาะแสไหน)
   - 2) ทำไมผู้บริสุทธิ์แต่ละคนถึงไม่ใช่ (แม้จะดูน่าสงสัยมาก)
   - 3) จุดจับโกหกฆาตกร (ฆาตกรพูดอะไรไว้ที่ขัดกับคำพูดของใครหรือความจริงข้อไหน)
   ข้อมูลใน ground_truth ซ่อนไว้เฉลยตอนจบเท่านั้น
3. **กฎห้ามสปอยล์ใน timeline (สำคัญที่สุด)**:
   - timeline คือข้อมูลสาธารณะที่ทุกคนอ่านตั้งแต่ต้นเกม
   - **ห้ามรวมทุกคนไว้ในบรรทัดเดียว!** ให้กระจายซีนแยกชัดเจน พร้อมระบุเวลาและโซนย่อยที่แน่นอน
   - จำนวนเหตุการณ์: ง่าย 7-9 ข้อ / กลาง 11-14 ข้อ / ยาก 15-18 ข้อ / ยากเหี้ยๆ 18-22 ข้อ
   - **ห้าม**เขียนฉากฆาตกรรม ฉากอุบัติเหตุที่ทำให้ตาย คำว่า "ทำทีเป็น..." และห้ามเฉลยหรือชี้เป้าฆาตกรใน timeline เด็ดขาด
4. **สร้าง player_dossiers ให้ผู้เล่นทุกคน (player_name ตรงกับรายชื่อเป๊ะๆ) คนละ 5 ชั้น**:
   - public_personality: บุคลิกภายนอกที่ทุกคนรู้ (1 ประโยค — **ถ้าผู้เล่นกำหนด public_personality มาในรายชื่อข้างบน ให้ใช้บุคลิกนั้นเป็นหลักและแต่งเรื่องให้สอดคล้อง**)
   - secret_personality: บุคลิกลับและแรงจูงใจด้านมืดที่เห็นได้คนเดียว (ทำไมถึงเกลียด/อยากให้ผู้ตายตาย หรือความลับที่ไม่อยากให้ใครรู้ — **ทุกคนต้องมีด้านมืด**)
   - initial_testimony: คำให้การเปิดเกม (2-3 ประโยค: ต้องระบุ **เวลา + โซนย่อย + อยู่กับใคร/เห็นใคร** ชัดเจน — สำหรับฆาตกรให้วางข้ออ้างที่ดูเนียนแต่ซ่อนจุดขัดแย้งเล็กๆ 1 จุดไว้ให้จับผิดได้ตอนกลาง-ท้ายเกม)
   - late_testimony: คำให้การที่ให้ภายหลังกลางเกม (2-3 ประโยค: ข้อเท็จจริงย่อยที่เพิ่งนึกออกหรือยอมรับ เช่น เห็นใครเดินออกจากโซน X ตอนกี่โมง, ประตูไหนล็อกอยู่ตอนเวลาไหน, ใครมาขอยืมหรือวางของตอนกี่โมง) — **ต้องเป็นจิ๊กซอว์เชิงเวลา/สถานที่ที่เอาไปหักล้างหรือยืนยัน Alibi ของคนอื่นได้จริง**
   - optional_secret: ความลับดาบสองคมที่ผู้เล่นเลือกได้ว่าจะบอกคนอื่นหรือไม่บอก (ต้องเป็นข้อมูลสำคัญที่ช่วยตัดผู้บริสุทธิ์หรือเปิดโปงความโกหกได้ แต่ถ้าพูดออกไปจะทำให้ตัวเองดูมีพิรุธไปด้วย)
5. **private_clues**: ใส่เนื้อหาสรุปสั้นๆ จาก late_testimony ของแต่ละคน (ให้ครบทุกคน ไม่ซ้ำกัน)
6. **murderer_suggested_alibi**: แนวทางการโกหกหรือแถที่เนียนที่สุดสำหรับฆาตกรตาม Timeline พร้อมวิธีเบี่ยงประเด็นไปหาผู้บริสุทธิ์ที่มีพิรุธ${
    isCoop && !killersKnowEachOther
      ? " (ห้ามเอ่ยชื่อฆาตกรคนใดคนหนึ่งหรือบอกว่ามีผู้สมรู้ร่วมคิดเด็ดขาด เพราะโหมดนี้ฆาตกรไม่รู้กัน)"
      : ""
  }
7. **global_clues จำนวน 2 ชิ้น (ตรรกะชัด อ่านเข้าใจง่าย ไม่วิชาการ!)**:
   - ชื่อหัวข้อ (title) ต้องสมเหตุสมผลและตรงกับ detail
   - **ห้ามเด็ดขาด**: ห้ามมีชื่อ "${murdererNamesStr}", อาชีพ "${murdererRolesStr}", ของติดตัว "${murdererItemsStr}", คำว่า DNA/ดีเอ็นเอ, ห้ามศัพท์วิชาการ/เทคนิคหนักๆ, **ห้ามใบ้อาวุธแบบชัดเจนจนชี้ตัวได้ทันที (ถ้าจะพาดพิงอาวุธต้องกำกวมจนโยงได้หลายคน)**, และ **ห้ามพาดพิงนิสัย/บุคลิกส่วนตัวของใครเลยแม้แต่ผู้บริสุทธิ์!**
   - ชิ้นที่ 1: **เบาะแสเรื่องเวลาหรือสภาพเหตุการณ์ที่ทำให้ต้องคิดใหม่** (เช่น น้ำแข็งละลายหมดแล้ว, นาฬิกาในห้องเดินเร็วกว่าปกติ 15 นาที, ประตูหลังร้านล็อกจากข้างนอก, หรือบิล/ข้อความมือถือที่ระบุเวลา) เพื่อให้วงเพื่อนเอามาไล่เวลาจับผิดกัน
   - ชิ้นที่ 2: **เบาะแสปั่นที่โยงได้หลายคน (Red Herring)** ที่เข้าข่ายผู้เล่นอย่างน้อย 2-3 คนพร้อมกัน หรือเกิดจากฝีมือผู้บริสุทธิ์ที่แอบเข้าไปทำอะไรบางอย่างหลังเกิดเหตุแล้ว เพื่อบังคับให้ทุกคนต้องซักไซ้กันเอง`;
}

type LocationCategory = "nightlife" | "office" | "food" | "hospital" | "stay";

function detectLocationCategory(location: string): LocationCategory {
  const lower = location.toLowerCase();
  if (/โรงพยาบาล|คลินิก|ห้องฉุกเฉิน|อนามัย|hospital|clinic/.test(lower)) {
    return "hospital";
  }
  if (
    /ผับ|บาร์|เลานจ์|คาราโอเกะ|ร้านเหล้า|pub|bar|club|lounge|nightclub/.test(lower)
  ) {
    return "nightlife";
  }
  if (/ออฟฟิศ|บริษัท|โรงเรียน|มหาลัย|โคเวิร์ค|office|school|cowork/.test(lower)) {
    return "office";
  }
  if (/หมูกระทะ|คาเฟ่|ร้านอาหาร|ชาบู|cafe|restaurant|bbq/.test(lower)) {
    return "food";
  }
  return "stay";
}

function buildFallbackCase(
  location: string,
  tone: GameTone,
  difficulty: GameDifficulty,
  players: PlayerRecord[],
  murderer: PlayerRecord
): GeneratedCase {
  const category = detectLocationCategory(location);

  const victimPools: Record<LocationCategory, Array<{ name: string; desc: string }>> = {
    hospital: [
      { name: "นพ.ภาคิน (ศัลยแพทย์มือหนึ่ง)", desc: `หมอชื่อดังใน${location}ที่เพิ่งรู้ความลับเรื่องการผ่าตัดผิดพลาดของใครบางคน` },
      { name: "หัวหน้าพยาบาลรินทร์", desc: `พยาบาลเวรดึกจอมเข้มงวดที่จดบันทึกความผิดปกติในห้องยาของ${location}ไว้ทุกคืน` },
      { name: "ผอ.เกรียงไกร (ผู้อำนวยการ)", desc: `ผู้บริหาร${location}ที่เพิ่งขู่จะสั่งสอบสวนและไล่คนทุจริตออกยกชุด` },
      { name: "คุณหญิงดารณี (คนไข้ห้อง VIP)", desc: `คนไข้ปริศนาที่กุมหลักฐานทางการเงินของคนใน${location}` },
      { name: "เภสัชกรนนท์ (หัวหน้าห้องยา)", desc: `คนคุมสต็อกยาที่จับได้ว่ามีคนแอบเบิกยาอันตรายออกไปจาก${location}` },
      { name: "คุณแพรวา (ผู้ตรวจสอบมาตรฐาน)", desc: `เจ้าหน้าที่ตรวจสอบจากส่วนกลางที่กำลังจะสั่งปิดแผนกหนึ่งใน${location}` },
      { name: "ลุงจรัญ (เวรเปลเก่าแก่)", desc: `คนเก่าแก่ที่เห็นเหตุการณ์ลับตามทางเดินและลิฟต์ขนผู้ป่วยของ${location}แทบทุกคืน` },
      { name: "ดร.ธนัตถ์ (นักวิจัยรับเชิญ)", desc: `นักวิจัยที่เพิ่งประกาศจะแฉผลทดลองปลอมของคนใน${location}` },
    ],
    nightlife: [
      { name: "ดีเจซีโร่ (ดีเจประจำร้าน)", desc: `ดีเจสุดฮอตใน${location}ที่ชอบแอบอัดคลิปคนเมาไว้แบล็กเมล์` },
      { name: "มาดามวี (เจ้าของร้าน)", desc: `เจ้าของ${location}ที่เพิ่งขู่จะเช็กบิลหนี้ค้างจ่ายของทุกคนคืนนี้` },
      { name: "พี่เสือ (หัวหน้าการ์ด)", desc: `การ์ดตัวใหญ่ที่รู้ความลับของแขกวีไอพีใน${location}แทบทุกคน` },
      { name: "บาร์เทนเดอร์เรน", desc: `มิกโซโลจิสต์มือทองที่แอบได้ยินเรื่องฉาวหน้าเคาน์เตอร์บาร์` },
      { name: "น้องลิลลี่ (แขกโต๊ะ VIP)", desc: `ไฮโซสายปาร์ตี้ที่เพิ่งมีปากเสียงรุนแรงกับคนในกลุ่มกลางฟลอร์` },
      { name: "เฮียตง (นายทุนหุ้นส่วน)", desc: `นายทุนอารมณ์ร้อนที่ขู่จะถอนหุ้นและยึด${location}คืนนี้` },
      { name: "คุณคิม (นักร้องประจำคืนศุกร์)", desc: `นักร้องเสียงดีที่รู้เบื้องหลังความสัมพันธ์ลับของทุกคนใน${location}` },
      { name: "เจ๊บุ๋ม (ผู้จัดการโซน VIP)", desc: `คนดูแลบิลและห้องลับที่เก็บความลับลูกค้าไว้เต็มสมุด` },
    ],
    office: [
      { name: "คุณวิทวัส (ผู้จัดการฝ่าย)", desc: `หัวหน้าจอมเฮี้ยบที่สั่งทุกคนอยู่ทำโอทีดึกที่${location}` },
      { name: "คุณปริม (หัวหน้า HR)", desc: `ฝ่ายบุคคลที่กุมความลับเรื่องโบนัสและใบเตือนของทุกคนไว้ในแฟ้ม` },
      { name: "บอสภพ (ซีอีโอ)", desc: `เจ้าของบริษัทที่เพิ่งประกาศจะปลดคนออกยกทีมหลังจบโปรเจกต์นี้` },
      { name: "น้องพาย (เลขาหน้าห้อง)", desc: `คนที่รู้รหัสผ่านไฟล์ลับและบัญชีทั้งหมดใน${location}` },
      { name: "คุณชัช (ผู้ตรวจสอบบัญชี)", desc: `ออดิทภายนอกที่เพิ่งจับได้ว่ามีคนยักยอกงบใน${location}` },
      { name: "พี่ต้อม (หัวหน้าไอที)", desc: `คนดูแลเซิร์ฟเวอร์ที่กู้แชทลับของทุกคนใน${location}ขึ้นมาได้` },
      { name: "คุณเมษา (หัวหน้าทีมขาย)", desc: `ตัวท็อปสายแย่งลูกค้าที่เพิ่งหักหลังเพื่อนร่วมทีมทั้งแผนก` },
      { name: "ลุงมานพ (รปภ.กะดึก)", desc: `ยามกะดึกที่เห็นคนแอบเข้าห้องเอกสารของ${location}หลังเลิกงาน` },
    ],
    food: [
      { name: "เจ๊หงส์ (เจ้าของร้าน)", desc: `เจ้าของ${location}ปากแซ่บที่เพิ่งทะเลาะกับทั้งลูกค้าและพนักงาน` },
      { name: "เชฟคิน (หัวหน้าครัว)", desc: `เชฟอารมณ์ร้อนที่หวงสูตรลับประจำ${location}ยิ่งกว่าชีวิต` },
      { name: "น้องบีบี (ฟู้ดบล็อกเกอร์)", desc: `นักรีวิวอาหารที่ขู่จะแฉร้านให้พังหลังเจอเรื่องไม่ชอบมาพากล` },
      { name: "คุณกรณ์ (ผู้จัดการร้าน)", desc: `ผู้จัดการที่เพิ่งจับได้ว่ามีคนแอบยักยอกเงินทอนและวัตถุดิบใน${location}` },
      { name: "เฮียปอ (ซัพพลายเออร์เนื้อ)", desc: `คนส่งของเจ้าเล่ห์ที่มาทวงหนี้ค่าวัตถุดิบค้างจ่ายถึงใน${location}` },
      { name: "ป้าติ๋ม (แม่ครัวเก่าแก่)", desc: `คนเก่าแก่ที่รู้ว่าใครแอบขโมยสูตรลับของ${location}ไปขายคู่แข่ง` },
      { name: "คุณมิเกล (นักชิมมิชลิน)", desc: `นักวิจารณ์อาหารลึกลับที่เพิ่งให้คะแนนต่ำสุดจนคนในร้านเดือด` },
      { name: "พี่ตั้ม (แคชเชียร์กะดึก)", desc: `พนักงานที่แอบเก็บสลิปหลักฐานการโกงของคนใน${location}ไว้` },
    ],
    stay: [
      { name: "คุณนภา (ผู้ดูแลสถานที่)", desc: `ผู้ดูแล${location}ที่ชอบแอบจดความลับของแขกทุกคนใส่สมุด` },
      { name: "เจ้าสัวธนา (เจ้าของที่ดิน)", desc: `เศรษฐีขี้บ่นที่เพิ่งขู่จะตัดทุกคนออกจากพินัยกรรมและไล่ออกจาก${location}` },
      { name: "คุณเบลล์ (ผู้จัดทริป)", desc: `คนชวนทุกคนมาที่${location} แต่ดันกุมหนี้สินและเรื่องฉาวไว้เพียบ` },
      { name: "น้องจีน่า (สตรีมเมอร์สายแฉ)", desc: `สายไลฟ์สดที่ชอบแอบถ่ายคลิปหลุดคนอื่นใน${location}` },
      { name: "อาจารย์คงเดช (นักสะสมของเก่า)", desc: `คนเงียบขรึมที่พกของล้ำค่าและเอกสารลับติดตัวมาที่${location}` },
      { name: "คุณอัศวิน (ทนายประจำตระกูล)", desc: `ทนายที่ถือซองพินัยกรรมฉบับจริงซึ่งกำลังจะเปิดอ่านคืนนี้` },
      { name: "คุณรตี (อดีตดาราดัง)", desc: `แขกคนสำคัญที่เพิ่งขู่จะเปิดโปงอดีตของคนในกลุ่มให้สื่อรู้` },
      { name: "ลุงสมหวัง (คนสวนลึกลับ)", desc: `คนเฝ้าบ้านที่เห็นทุกการเคลื่อนไหวรอบ${location}ยามวิกาล` },
    ],
  };
  const chosenVictim = pickOne(victimPools[category]);
  const victimName = chosenVictim.name;

  const timeWindowsByCat: Record<
    LocationCategory,
    Array<{ death: string; discovery: string; before: string; after: string; windowText: string; preSceneTime: string; sceneHour: number }>
  > = {
    hospital: [
      { death: "01.30 น.", discovery: "04.00 น.", before: "01.15 น.", after: "01.45 น.", windowText: "01.00-02.00 น.", preSceneTime: "23.45 น.", sceneHour: 0 },
      { death: "15.40 น.", discovery: "18.20 น.", before: "15.25 น.", after: "15.52 น.", windowText: "15.15-16.00 น.", preSceneTime: "14.10 น.", sceneHour: 15 },
    ],
    nightlife: [
      { death: "00.40 น.", discovery: "02.15 น.", before: "00.25 น.", after: "00.52 น.", windowText: "00.15-01.00 น.", preSceneTime: "22.50 น.", sceneHour: 23 },
      { death: "23.30 น.", discovery: "01.10 น.", before: "23.15 น.", after: "23.45 น.", windowText: "23.00-23.50 น.", preSceneTime: "21.40 น.", sceneHour: 22 },
      { death: "01.15 น.", discovery: "03.00 น.", before: "01.00 น.", after: "01.28 น.", windowText: "00.50-01.40 น.", preSceneTime: "23.30 น.", sceneHour: 0 },
    ],
    office: [
      { death: "21.30 น.", discovery: "23.15 น.", before: "21.15 น.", after: "21.45 น.", windowText: "21.00-22.00 น.", preSceneTime: "19.30 น.", sceneHour: 20 },
      { death: "22.20 น.", discovery: "07.30 น. (เช้าวันถัดมา)", before: "22.05 น.", after: "22.35 น.", windowText: "22.00-22.45 น.", preSceneTime: "20.15 น.", sceneHour: 21 },
    ],
    food: [
      { death: "21.45 น.", discovery: "23.10 น.", before: "21.30 น.", after: "21.55 น.", windowText: "21.15-22.15 น.", preSceneTime: "19.50 น.", sceneHour: 20 },
      { death: "16.00 น.", discovery: "20.30 น.", before: "15.45 น.", after: "16.15 น.", windowText: "15.30-16.30 น.", preSceneTime: "14.20 น.", sceneHour: 15 },
    ],
    stay: [
      { death: "14.30 น.", discovery: "20.30 น.", before: "14.15 น.", after: "14.40 น.", windowText: "14.00-15.00 น.", preSceneTime: "13.10 น.", sceneHour: 14 },
      { death: "16.00 น.", discovery: "22.00 น.", before: "15.50 น.", after: "16.12 น.", windowText: "15.30-16.30 น.", preSceneTime: "14.20 น.", sceneHour: 15 },
      { death: "21.00 น.", discovery: "07.00 น. (เช้าวันถัดมา)", before: "20.45 น.", after: "21.15 น.", windowText: "20.30-21.30 น.", preSceneTime: "19.30 น.", sceneHour: 20 },
    ],
  };
  const tw = pickOne(timeWindowsByCat[category]);

  const others = shuffleArray(players.filter((p) => p.id !== murderer.id));
  const suspectA = others[0] ?? murderer;
  const suspectB = others[1] ?? murderer;
  const suspectC = others[2] ?? suspectA;
  const suspectD = others[3] ?? suspectB;

  const scenarioTwists =
    category === "hospital"
      ? [
          {
            preEvent: `สัญญาณไฟสำรองในโซนห้องฉุกเฉินของ${location}เกิดขัดข้องดับไป 10 นาที เสียงเครื่องวัดชีพจรดังระงม`,
            accident: `สวนกับ${victimName}ตรงทางเดินมืดๆ หน้าห้องเก็บยาขณะถือ${murderer.item} เลยตกใจฟาดใส่เต็มแรง`,
            condition: `นาฬิกาจับชีพจรหรือนาฬิกาข้อมือผู้ตายหยุดเดินที่ ${tw.death} ข้างศพมีรถเข็นยาคว่ำอยู่`,
          },
          {
            preEvent: `${victimName}เพิ่งเปิดแฟ้มประวัติลับของคนในกลุ่มแล้วขู่ว่าจะส่งเรื่องให้บอร์ด${location}สอบสวนคืนนี้`,
            accident: `ตาม${victimName}เข้าไปในห้องเก็บเวชระเบียนเพื่อแย่งแฟ้มคืน จนเกิดการยื้อแย่ง${murderer.item}`,
            condition: `พบแฟ้มประวัติคนไข้กระจัดกระจายเต็มพื้นและหน้ากากอนามัยขาดตกอยู่ข้างศพ`,
          },
          {
            preEvent: `ช่วงเปลี่ยนเวร ${victimName}บ่นว่าเวียนหัวเหมือนโดนวางยาบางอย่าง เลยเดินโซเซไปทางห้องพักแพทย์`,
            accident: `เดินถือ${murderer.item}ไปเจอ${victimName}หน้าลิฟต์ขนเตียงผู้ป่วยพอดี เกิดเหตุชุลมุนจนพลั้งมือ`,
            condition: `ปุ่มกดลิฟต์มีคราบเปื้อนสีเข้ม และรองเท้าแตะโรงพยาบาลหลุดอยู่ข้างหนึ่ง`,
          },
        ]
      : category === "nightlife"
      ? [
          {
            preEvent: `จู่ๆ ไฟสปอตไลท์และเครื่องเสียงใน${location}ก็ดับพรึ่บไป 10 นาที ท่ามกลางเสียงโห่ของลูกค้า`,
            accident: `ชนเข้ากับ${victimName}ตรงทางเดินมืดๆ ข้างห้องน้ำระหว่างถือ${murderer.item} เลยตกใจเหวี่ยงใส่เต็มแรง`,
            condition: `นาฬิกาข้อมือผู้ตายหน้าปัดแตกหยุดที่ ${tw.death} ข้างตัวมีแก้วเครื่องดื่มหกกระจาย`,
          },
          {
            preEvent: `${victimName}เมาได้ที่แล้วประกาศว่าจะแฉคลิปหลุดของคนในโต๊ะ VIP คืนนี้`,
            accident: `ตาม${victimName}ออกไปหลังร้านตรงจุดสูบบุหรี่เพื่อห้ามไม่ให้แฉ แต่ยื้อแย่ง${murderer.item}กันจนพลาด`,
            condition: `มือถือของผู้ตายจอแตกยับ คาดว่าถูกทำตกตอนเกิดการยื้อแย่งหลังร้าน`,
          },
          {
            preEvent: `หลังดื่มไปหลายแก้ว ${victimName}บ่นว่าเวียนหัวคลื่นไส้เลยเดินโซเซออกไปสูดอากาศด้านหลัง`,
            accident: `เดินถือ${murderer.item}ไปเจอ${victimName}ตรงซอยข้างร้านพอดี เกิดเหตุชุลมุนจนพลั้งมือ`,
            condition: `พบรอยรองเท้าลื่นไถลบนพื้นเปียกและบัตรโต๊ะ VIP ตกอยู่ข้างศพ`,
          },
        ]
      : [
          {
            preEvent: `หลังมื้ออาหาร ${victimName}บ่นว่าท้องเสียหนักแล้วรีบวิ่งออกไปด้านหลัง`,
            accident: `ไปเจอ${victimName}ที่กำลังปวดท้องนั่งหลบมุมอยู่พอดี ทั้งคู่ตกใจจนเกิดเหตุชุลมุนและพลั้งมือ`,
            condition: `ศพแข็งตัว ในมือกำสมุดโน้ตที่ถูกคั่นหน้าไว้`,
          },
          {
            preEvent: `จู่ๆ ไฟใน${location}ก็ดับพรึ่บไป 15 นาที ทุกคนต่างแยกย้ายกันไปดูคัตเอาต์และหาไฟฉาย`,
            accident: `ชนเข้ากับ${victimName}ในความมืดระหว่างถือ${murderer.item} เลยตกใจเหวี่ยงใส่เต็มแรง`,
            condition: `พบร่องรอยการล้มกระแทกพื้นอย่างแรง นาฬิกาข้อมือผู้ตายหยุดเดินที่เวลา ${tw.death}`,
          },
          {
            preEvent: `${victimName}ประกาศว่าจะเปิดโปงความลับของคนในกลุ่ม ทำให้บรรยากาศตึงเครียดสุดขีด`,
            accident: `แอบตามไปเจรจากับ${victimName}เรื่องความลับ แต่คุยไม่ลงตัวจนเกิดการยื้อแย่ง${murderer.item}`,
            condition: `มือถือของผู้ตายหน้าจอแตกยับ คาดว่าถูกทำตกตอนเกิดการยื้อแย่ง`,
          },
        ];
  const twist = pickOne(scenarioTwists);

  const scenePool = shuffleArray(
    category === "hospital"
      ? [
          (p: PlayerRecord) =>
            `${p.name} (${p.role}) แอบเข้าไปค้นตู้ยาตรงห้องจ่ายยาพร้อม${p.item} พอได้ยินเสียงฝีเท้าก็รีบปิดไฟหลบ`,
          (p: PlayerRecord, partner: PlayerRecord) =>
            `${p.name} (${p.role}) ยืนเถียงกับ${partner.name}หน้าห้องเก็บเวชระเบียนเรื่องแฟ้มคนไข้ที่หายไป`,
          (p: PlayerRecord) =>
            `${p.name} (${p.role}) เข็นรถเข็นอุปกรณ์ผ่านหน้าห้องดับจิตคนเดียวทั้งที่ถือ${p.item}ไว้แน่น`,
          (p: PlayerRecord, partner: PlayerRecord) =>
            `${p.name} (${p.role}) กับ${partner.name}รีบวิ่งไปดูหน้าจอเครื่องวัดชีพจรที่ดังเตือนผิดปกติ แต่พอไปถึงกลับไม่เจอใคร`,
          (p: PlayerRecord) =>
            `${p.name} (${p.role}) เดินออกจากลิฟต์ขนผู้ป่วยด้วยสีหน้าตื่นตระหนกพร้อมซ่อน${p.item}ไว้ใต้เสื้อคลุม`,
          (p: PlayerRecord, partner: PlayerRecord) =>
            `${p.name} (${p.role}) ถูก${victimName}สั่งให้หยุดใช้${p.item}ตรงทางเดินห้อง ICU จน${partner.name}ต้องเข้ามาช่วยเคลียร์`,
          (p: PlayerRecord) =>
            `${p.name} (${p.role}) แอบไปล้างคราบสีเข้มบางอย่างที่อ่างล้างมือห้องฉุกเฉินก่อนจะเดินหายไปทางบันไดหนีไฟ`,
        ]
      : category === "nightlife"
      ? [
          (p: PlayerRecord) =>
            `${p.name} (${p.role}) แยกตัวไปยืนมุมอับข้างห้องน้ำพร้อม${p.item} อ้างว่าหนีเสียงเพลงดัง`,
          (p: PlayerRecord, partner: PlayerRecord) =>
            `${p.name} (${p.role}) กำลังโชว์${p.item}ให้${partner.name}ดูหน้าเคาน์เตอร์บาร์ ก่อนจะหันไปมองทางโซน VIP เหมือนเห็นใครบางคน`,
          (p: PlayerRecord, partner: PlayerRecord) =>
            `${p.name} (${p.role}) นั่งบ่นเรื่อง${victimName}ให้${partner.name}ฟังพลางเช็ด${p.item}ไปด้วย`,
          (p: PlayerRecord) =>
            `${p.name} (${p.role}) เดินถือ${p.item}ออกไปทางซอยข้าง${location} แล้วหายเงียบไปพักใหญ่ก่อนกลับมาแบบเหงื่อท่วม`,
          (p: PlayerRecord) =>
            `${p.name} (${p.role}) ถูก${victimName}เดินมาชนจนเครื่องดื่มหกใส่${p.item} เลยหงุดหงิดเดินเลี่ยงออกไป`,
          (p: PlayerRecord, partner: PlayerRecord) =>
            `${p.name} (${p.role}) ชวน${partner.name}ไปดูตรงหน้าบูธดีเจ แต่พอไฟสลัวลงทั้งคู่ก็พลัดหลงกัน`,
          (p: PlayerRecord) =>
            `${p.name} (${p.role}) ทำ${p.item}หล่นเสียงดังแข่งกับเสียงเพลง ก่อนจะรีบเก็บแล้วเดินหายไปทางหลังร้าน`,
        ]
      : [
          (p: PlayerRecord) =>
            `${p.name} (${p.role}) แอบไปยืนคุยโทรศัพท์เสียงเครียดตรงมุมอับของ${location}พร้อมกำ${p.item}แน่น`,
          (p: PlayerRecord, partner: PlayerRecord) =>
            `${p.name} (${p.role}) ยืนโต้เถียงกับ${partner.name}เรื่องข้อความปริศนาที่${victimName}ส่งมาขู่`,
          (p: PlayerRecord, partner: PlayerRecord) =>
            `${p.name} (${p.role}) นั่งบ่นเรื่อง${victimName}ให้${partner.name}ฟังพลางเช็ด${p.item}ไปด้วยอย่างใจลอย`,
          (p: PlayerRecord) =>
            `${p.name} (${p.role}) เดินถือ${p.item}ออกไปทางหลัง${location} แล้วหายเงียบไปเกือบครึ่งชั่วโมงก่อนกลับมาแบบเหงื่อท่วม`,
          (p: PlayerRecord) =>
            `${p.name} (${p.role}) ถูก${victimName}เข้ามาป่วนระหว่างกำลังใช้${p.item} จน${p.name}หงุดหงิดเดินหนีออกไป`,
          (p: PlayerRecord, partner: PlayerRecord) =>
            `${p.name} (${p.role}) ชวน${partner.name}ไปเช็กกล้องวงจรปิด แต่พอถึงห้องควบคุมกลับพบว่าสัญญาณถูกตัด`,
          (p: PlayerRecord) =>
            `${p.name} (${p.role}) รีบเดินออกจากห้องเก็บของพร้อมซ่อน${p.item}ไว้ข้างหลังพอเห็นคนเดินผ่านมา`,
        ]
  );

  const shuffledPlayers = shuffleArray(players);
  const vividDay2Scenes = shuffledPlayers.map((p, idx) => {
    const partner = shuffledPlayers[(idx + 1) % shuffledPlayers.length];
    const fn = scenePool[idx % scenePool.length];
    const hourStr = String(tw.sceneHour).padStart(2, "0");
    return {
      day_label: category === "nightlife" || category === "hospital" ? "คืนเกิดเหตุ" : "วันเกิดเหตุ",
      time: `${hourStr}.${String((idx * 7) % 60).padStart(2, "0")} น.`,
      event: fn(p, partner),
    };
  });

  const day1Pools =
    category === "hospital"
      ? [
          {
            day_label: "ช่วงเย็นก่อนเข้าเวร",
            time: "17.30 น.",
            event: `ทุกคนมารวมตัวเช็กชื่อเข้าเวรที่${location} ${victimName}พูดเปรยว่าคืนนี้จะมีการตรวจเช็กสต็อกยาและแฟ้มลับ`,
          },
          {
            day_label: "ช่วงค่ำก่อนเกิดเหตุ",
            time: "19.15 น.",
            event: `${suspectA.name} (${suspectA.role}) ทะเลาะกับ${victimName}หน้าห้องฉุกเฉินเรื่อง${suspectA.item} จน${suspectB.name}ต้องเข้ามาห้าม`,
          },
          {
            day_label: "ช่วงดึกก่อนเกิดเหตุ",
            time: "21.30 น.",
            event: `${suspectC.name} (${suspectC.role}) กับ${murderer.name} (${murderer.role}) เดินตรวจเวรผ่านห้องพักฟื้น โดยมี${suspectD.name}แอบมองตามหลัง`,
          },
          {
            day_label: "ช่วงดึกก่อนเกิดเหตุ",
            time: "22.45 น.",
            event: `ทุกคนมานั่งพักเบรกที่ห้องพักเจ้าหน้าที่ ${suspectD.name}แอบดูผลตรวจบนโต๊ะ${victimName} ส่วน${murderer.name}เช็ด${murderer.item}เงียบๆ`,
          },
        ]
      : category === "nightlife"
      ? [
          {
            day_label: "หัวค่ำวันเกิดเหตุ",
            time: "20.00 น.",
            event: `ทุกคนนัดรวมตัวเปิดโต๊ะที่${location} ชนแก้วกับ${victimName} บรรยากาศช่วงแรกยังคึกคัก`,
          },
          {
            day_label: "หัวค่ำวันเกิดเหตุ",
            time: "21.15 น.",
            event: `${suspectA.name} (${suspectA.role}) มีปากเสียงกับ${victimName}หน้าเคาน์เตอร์บาร์เรื่อง${suspectA.item} จน${suspectB.name}ต้องเข้ามาห้าม`,
          },
          {
            day_label: "หัวค่ำวันเกิดเหตุ",
            time: "22.00 น.",
            event: `${suspectC.name} (${suspectC.role}) กับ${murderer.name} (${murderer.role}) เดินออกไปสูดอากาศข้างร้าน โดยมี${suspectD.name}มองตาม`,
          },
          {
            day_label: "หัวค่ำวันเกิดเหตุ",
            time: "22.30 น.",
            event: `ทุกคนกลับมานั่งรวมโต๊ะ ${suspectD.name}แอบหยิบเครื่องดื่มของ${victimName}มาดื่ม ส่วน${murderer.name}ก้มหน้าเช็ด${murderer.item}เงียบๆ`,
          },
        ]
      : [
          {
            day_label: "วันก่อนเกิดเหตุ",
            time: "08.30 น.",
            event: `ทุกคนมารวมตัวพร้อมกันที่${location} แล้วล้อมวงพูดคุยกับ${victimName} บรรยากาศช่วงแรกยังดูปกติ`,
          },
          {
            day_label: "วันก่อนเกิดเหตุ",
            time: "11.00 น.",
            event: `${suspectA.name} (${suspectA.role}) ทะเลาะกับ${victimName}อย่างดุเดือดเรื่อง${suspectA.item} จน${suspectB.name}ต้องเข้ามาห้าม`,
          },
          {
            day_label: "วันก่อนเกิดเหตุ",
            time: "14.30 น.",
            event: `${suspectC.name} (${suspectC.role}) กับ${murderer.name} (${murderer.role}) แอบออกไปคุยลับหลัง${location} โดยมี${suspectD.name}เดินตามหลัง`,
          },
          {
            day_label: "วันก่อนเกิดเหตุ",
            time: "19.00 น.",
            event: `ทุกคนนั่งรวมวงกัน ${suspectD.name}แอบเปิดดูโน้ตของ${victimName} ส่วน${murderer.name}นั่งเช็ด${murderer.item}เงียบๆ อยู่มุมมืด`,
          },
        ];

  const timeline = [
    ...day1Pools.slice(0, 3),
    {
      day_label: category === "nightlife" || category === "hospital" ? "คืนเกิดเหตุ" : "วันเกิดเหตุ",
      time: tw.preSceneTime,
      event: `${twist.preEvent} ส่วน${suspectA.name}, ${suspectB.name} และ${murderer.name}ต่างแยกย้ายกันไปคนละมุม`,
    },
    ...vividDay2Scenes,
    {
      day_label: category === "nightlife" || category === "hospital" ? "คืนเกิดเหตุ" : "วันเกิดเหตุ",
      time: tw.discovery,
      event: `${suspectB.name} และ${murderer.name} เดินมาพบศพ${victimName} คาดว่าเสียชีวิตตั้งแต่เวลา ${tw.death}`,
    },
  ];

  const clueCtx = {
    location,
    victimName,
    murderer,
    suspectA,
    suspectB,
    suspectC,
    tw,
  };

  const cluePoolTemplate = shuffleArray(buildPrivateCluePool(clueCtx));
  const bodyCondition = pickOne(buildBodyConditionPool(clueCtx));
  const suggestedAlibi = pickOne(buildMurdererAlibiPool(clueCtx));

  let clueIdx = 0;
  const private_clues = players.map((p) => {
    const othersFromMe = shuffleArray(players.filter((x) => x.id !== p.id));
    const t1 = othersFromMe[0] ?? suspectA;
    const t2 = othersFromMe[1] ?? suspectB;
    const t3 = othersFromMe[2] ?? murderer;

    if (p.id === murderer.id) {
      return {
        player_name: p.name,
        clue: `คุณเห็น${t1.name}เดินหน้าตาตื่นกลับมาตอน ${tw.after} พร้อมรีบซ่อน${t1.item}ไว้ข้างหลังเหมือนเพิ่งไปทำเรื่องผิดมา (ใช้โยนความผิดได้)`,
        is_misleading: true,
      };
    }

    const fn = cluePoolTemplate[clueIdx % cluePoolTemplate.length];
    clueIdx += 1;
    const built = fn(t1, t2, t3);
    return {
      player_name: p.name,
      clue: built.clue,
      is_misleading: built.is_misleading,
    };
  });

  const motivePools: Record<GameTone, string[]> = {
    chaotic_funny: [
      `อุบัติเหตุสุดฮา: ${murderer.name}ตกใจเสียงผีหลอกเลยเผลอเหวี่ยง${murderer.item}ไปโดนเต็มๆ`,
      `เรื่องกินล้วนๆ: แย่งของกินชิ้นสุดท้ายกันจน${murderer.name}เผลอใช้${murderer.item}ฟาดผิดจังหวะ`,
      `เข้าใจผิดคิดว่าเป็นโจร: ${victimName}ย่องมาแกล้ง แต่${murderer.name}สวนด้วย${murderer.item}แบบออโต้`,
      `ลื่นล้มซ้อนกัน: ${murderer.name}สะดุดขาตัวเองจน${murderer.item}หลุดมือพุ่งใส่${victimName}`,
      `ปั่นจนเลยเถิด: ท้าพนันโชว์สกิล${murderer.role}กันเล่นๆ แต่ดันพลาดจริงจัง`,
    ],
    serious: [
      `หนี้สินและหลักฐานลับ: ${victimName}ขู่จะแฉเรื่องทุจริตของ${murderer.name}ต่อหน้าทุกคน`,
      `ความแค้นส่วนตัวในอดีต: ทั้งคู่เคยมีคดีเก่าติดค้างกันมาก่อนและบังเอิญมาเจอกันที่นี่`,
      `ปิดปากพยาน: ${victimName}บังเอิญไปรู้ความลับสำคัญเกี่ยวกับ${murderer.role}เข้าโดยไม่ตั้งใจ`,
      `ผลประโยชน์ขัดกัน: มีเรื่องมรดกหรือข้อตกลงลับที่ตกลงกันไม่ได้ใน${location}`,
      `ความหึงหวงและหักหลัง: ปมความสัมพันธ์ลับที่เก็บซ่อนมานานระเบิดขึ้นในวันนี้`,
    ],
    horror: [
      `ความหวาดระแวงสุดขีด: ${murderer.name}หลอนว่าทุกคนกำลังจะฆ่าตัวเอง เลยชิงลงมือก่อน`,
      `พิธีกรรมและคำสาป: ${murderer.name}เชื่อว่า${victimName}เป็นตัวการของเรื่องหลอนใน${location}`,
      `เสียงกระซิบในความมืด: ${murderer.name}สติแตกหลังได้ยินเสียงแปลกๆ รอบตัว`,
      `ความกลัวครอบงำ: คิดว่า${victimName}ถูกสิงเลยใช้${murderer.item}จัดการแบบไม่ยั้งมือ`,
      `กับดักมรณะ: พยายามวางกับดักป้องกันตัวจากบางอย่างในความมืดแต่${victimName}ดันเดินมาติดเอง`,
    ],
  };
  const toneTag = pickOne(motivePools[tone]);

  const allGlobalClues = buildGlobalCluePool({
    location,
    victimName,
    murderer,
    suspectA,
    suspectB,
    suspectC,
    tw,
  });

  const g = globalThis as unknown as { __recentGlobalClueTitles?: string[] };
  const recent = g.__recentGlobalClueTitles ?? [];
  const freshPool = allGlobalClues.filter((c) => !recent.includes(c.title));
  const candidatePool = shuffleArray(freshPool.length >= 3 ? freshPool : allGlobalClues);

  const selectedGlobals =
    difficulty === "easy"
      ? [
          {
            title: "สิ่งที่พบในถังขยะ",
            detail: `พบคราบร่องรอยที่เกิดจาก${murderer.item}ถูกเช็ดทำความสะอาดและทิ้งไว้`,
          },
          candidatePool[0],
        ]
      : candidatePool.slice(0, 3);

  g.__recentGlobalClueTitles = [
    ...recent,
    ...selectedGlobals.map((c) => c.title),
  ].slice(-60);

  const howItHappened = pickOne(buildHowItHappenedPool(clueCtx, twist.accident));
  const howCluesConnect = pickOne(
    buildHowCluesConnectPool(
      clueCtx,
      selectedGlobals.map((c) => c.title)
    )
  );

  return {
    ground_truth: {
      murderer_name: murderer.name,
      motive_or_accident: toneTag,
      how_it_happened: howItHappened,
      murderer_suggested_alibi: suggestedAlibi,
      how_clues_connect: howCluesConnect,
    },
    victim: {
      name: victimName,
      description: chosenVictim.desc,
      time_of_death: tw.death,
      discovery_time: tw.discovery,
      body_condition: bodyCondition,
    },
    timeline,
    private_clues,
    global_clues: selectedGlobals,
  };
}

function buildAnyFallbackCase(
  location: string,
  tone: GameTone,
  difficulty: GameDifficulty,
  players: PlayerRecord[],
  murderers: PlayerRecord[],
  language: GameLanguage
): GeneratedCase {
  const primary = murderers[0];
  const base =
    language === "en"
      ? buildEnglishFallbackCase(location, tone, difficulty, players, primary)
      : language === "zh"
      ? buildChineseFallbackCase(location, tone, difficulty, players, primary)
      : buildFallbackCase(location, tone, difficulty, players, primary);

  if (murderers.length > 1) {
    base.ground_truth.murderer_name = murderers.map((m) => m.name).join(" & ");
  }

  if (!base.player_dossiers || base.player_dossiers.length === 0) {
    base.player_dossiers = players.map((p) => {
      const clueObj = base.private_clues.find(
        (c) => c.player_name.trim().toLowerCase() === p.name.trim().toLowerCase()
      );
      return {
        player_name: p.name,
        public_personality:
          language === "en"
            ? `Known as a composed ${p.role} who rarely lets ${p.item} out of sight.`
            : language === "zh"
            ? `表面沉稳的${p.role}，总是随身带着${p.item}。`
            : `ภายนอกดูเป็น${p.role}ที่นิ่งขรึม และมักพก${p.item}ติดตัวไว้เสมอ`,
        secret_personality:
          language === "en"
            ? `Secretly resented ${base.victim.name} over an unpaid debt and hidden scandal.`
            : language === "zh"
            ? `暗中对${base.victim.name}怀恨在心，因为对方掌握着自己不为人知的把柄。`
            : `ความจริงเก็บกดและแค้น${base.victim.name}มานานเพราะถูกกดดันและกุมความลับเรื่องเงินไว้`,
        initial_testimony:
          language === "en"
            ? `I was near ${location} around ${base.victim.time_of_death} with my ${p.item} and noticed someone arguing.`
            : language === "zh"
            ? `${base.victim.time_of_death} 前后我带着${p.item}在${location}附近，听到有人在争执。`
            : `ช่วง ${base.victim.time_of_death} ฉันอยู่ที่${location}พร้อม${p.item} และได้ยินเหมือนมีคนกำลังโต้เถียงกันอยู่ไกลๆ`,
        late_testimony:
          clueObj?.clue ??
          `ตอนเกิดเหตุฉันสังเกตเห็นความผิดปกติบางอย่างใกล้ห้องของ${base.victim.name}`,
        optional_secret:
          language === "en"
            ? `Honestly, I wouldn't mind if ${base.victim.name} disappeared—it actually solves my biggest problem.`
            : language === "zh"
            ? `说实话，${base.victim.name}死了反而帮我解决了最大的麻烦。`
            : `ความจริงถ้า${base.victim.name}หายไปจากโลกนี้ได้ก็คงดี เพราะจะได้ไม่มีใครเอาความลับของฉันไปแฉ`,
      };
    });
  }

  return base;
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function generateCaseWithAI(
  location: string,
  tone: GameTone,
  difficulty: GameDifficulty,
  players: PlayerRecord[],
  murderers: PlayerRecord[],
  language: GameLanguage = "th",
  customPersonalities: Record<string, string> = {},
  customGenders: Record<string, "male" | "female" | "other"> = {},
  killersKnowEachOther: boolean = true
): Promise<{ generated: GeneratedCase; source: "gemini" | "fallback" }> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.includes("your-gemini-api-key")) {
    return {
      generated: buildAnyFallbackCase(location, tone, difficulty, players, murderers, language),
      source: "fallback",
    };
  }

  const murderer = murderers[0];
  const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
  const prompt = buildPrompt(
    location,
    tone,
    difficulty,
    players,
    murderers,
    language,
    customPersonalities,
    customGenders,
    killersKnowEachOther
  );

  const RETRYABLE_STATUSES = new Set([429, 500, 502, 503, 504]);
  let lastError: Error | null = null;

  for (let attempt = 0; attempt < 3; attempt++) {
    if (attempt > 0) {
      await sleep(800 * attempt);
    }

    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.9,
          maxOutputTokens: 8192,
          responseMimeType: "application/json",
          responseSchema: GEMINI_RESPONSE_SCHEMA,
        },
      }),
    });

    if (response.ok) {
      const payload = (await response.json()) as {
        candidates?: Array<{
          content?: { parts?: Array<{ text?: string }> };
        }>;
      };
      const rawText = payload.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) {
        throw new Error("Gemini API returned empty content");
      }
      const parsed = GeneratedCaseSchema.parse(JSON.parse(rawText));

      // Pass 2: For medium (on leak/lazy trait clue) and ALWAYS for hard, upgrade clues to deep analytical deduction
      const leakTerms = [
        ...murderers.flatMap((m) => [m.name, m.role, m.item]),
        "dna",
        "ดีเอ็นเอ",
        "ลักษณะนิสัย",
        "นิสัยการกิน",
        "บุคลิก",
      ]
        .map((s) => s.trim().toLowerCase())
        .filter((s) => s.length >= 2);

      const hasLeak = parsed.global_clues.some((c) => {
        const text = `${c.title} ${c.detail}`.toLowerCase();
        return leakTerms.some((term) => text.includes(term));
      });

      if (
        difficulty === "hard" ||
        difficulty === "extreme" ||
        (difficulty === "medium" && hasLeak)
      ) {
        const isHighDifficulty = difficulty === "hard" || difficulty === "extreme";
        const murdererSummary = murderers
          .map((m) => `${m.name} (อาชีพ: ${m.role}, ของติดตัว: ${m.item})`)
          .join(" และ ");
        const murdererIdSet = new Set(murderers.map((m) => m.id));
        const innocentSummary = players
          .filter((p) => !murdererIdSet.has(p.id))
          .map((p) => `${p.name} (${p.role}, พก ${p.item})`)
          .join(", ");

        const currentLateTestimonies = (parsed.player_dossiers ?? []).map((d) => ({
          player_name: d.player_name,
          late_testimony: d.late_testimony,
        }));

        const polishPrompt =
          isHighDifficulty
            ? `คุณคือนักเขียนเกมสืบสวนในวงเพื่อน (สไตล์โคนัน / Script Murder) หน้าที่ของคุณคือ "อัปเกรดคำใบ้ให้ต้องคิดวิเคราะห์เชิงตรรกะ${
                difficulty === "extreme" ? "ระดับนรก (ยากเหี้ยๆ แผนซ้อนแผน 2 ชั้น หลอกยับ)" : "ยากๆ"
              } แต่ใช้ภาษาคนทั่วไป ไม่วิชาการ!"
ฆาตกรตัวจริงคือ: ${murdererSummary}
ผู้บริสุทธิ์ทั้งหมด: ${innocentSummary}
สรุปความจริงของคดี: ${parsed.ground_truth.how_it_happened}

นี่คือ global_clues และ late_testimonies ชุดแรก:
${JSON.stringify({ global_clues: parsed.global_clues, late_testimonies: currentLateTestimonies }, null, 2)}

จงเขียนทั้ง global_clues (2 ชิ้น) และ late_testimonies (ครบทุกคนตามชื่อเดิม) ใหม่ให้ลึกและต้องคิดวิเคราะห์ (ใช้ภาษาเดิม):
1. ใน global_clues (2 ชิ้น):
   - **ห้ามเด็ดขาด**: ห้ามมีชื่อ/อาชีพ/ของติดตัวของฆาตกร, ห้ามคำว่า DNA/ดีเอ็นเอ, ห้ามศัพท์วิชาการ/นิติวิทยาศาสตร์/เซ็นเซอร์เว่อร์ๆ, **ห้ามใบ้อาวุธชัดเจนจนเดาออกทันที (ให้ใบ้แบบกำกวมที่โยงได้หลายคนเท่านั้น)**, และ **ห้ามพาดพิงนิสัย/บุคลิกของใครเลยแม้แต่ผู้บริสุทธิ์**
   - ให้เป็น **เบาะแสใกล้ตัวในชีวิตจริงที่เปลี่ยนการตีความเวลา/เหตุการณ์** (เช่น แก้วเครื่องดื่มเย็นชืด/น้ำแข็งละลายหมด, นาฬิกาเดินไม่ตรง, ประตูที่ล็อกอยู่, บิล/แชท/โน้ตระบุเวลา, ร่องรอยคนเข้าออก) ที่ผู้เล่นต้องเอาไปไล่เทียบกับคำพูดของทุกคนเอง
2. ใน late_testimonies (ครบทุกคน):
   - ห้ามชี้ตัวฆาตกรตรงๆ จากรูปลักษณ์หรือของติดตัว และถ้าพาดพิงอาวุธต้องเขียนแบบกำกวมให้ตีความได้หลายทางเท่านั้น
   - เขียนเป็นภาษาพูดธรรมชาติ อ่านสนุก แต่ซ่อน **เวลา + โซน + สิ่งที่เห็น/ได้ยิน** ที่เอาไปชนและจับโกหก Alibi ของคนอื่นได้จริงเมื่อต่อกัน 3 คนขึ้นไป
3. ห้ามสลับของติดตัวของผู้เล่นแต่ละคน และคงความสอดคล้องกับความจริงของคดี`
            : `คุณคือบรรณาธิการเกมสืบสวน หน้าที่ของคุณคือ "แก้ global_clues ที่ง่ายเกินไปหรืออ้างนิสัยตรงตัว ให้เป็นเบาะแสตรรกะที่อ่านง่าย ไม่วิชาการ"
ฆาตกรตัวจริงคือ: ${murdererSummary}

นี่คือ global_clues ที่เพิ่งสร้าง:
${JSON.stringify(parsed.global_clues, null, 2)}

จงเขียน global_clues ทั้ง 2 ชิ้นใหม่เป็นภาษาเดิม โดย:
1. ห้ามมีชื่อ/อาชีพ/ของติดตัวของฆาตกร, ห้ามคำว่า DNA/ดีเอ็นเอ, ห้ามศัพท์วิชาการหนักๆ, และห้ามพาดพิงนิสัยหรือบุคลิกส่วนตัวของใครตรงๆ
2. เปลี่ยนเป็นเบาะแสเรื่องเวลา, ประตู/เส้นทาง, สภาพข้าวของในห้อง หรือความขัดแย้งที่โยงได้หลายคน (อย่างน้อย 2-3 คน) เพื่อให้วงเพื่อนเอามาถกเถียงจับผิดกัน
3. คงรูปแบบ JSON ของ { late_testimonies, global_clues } โดยส่ง late_testimonies เดิมกลับมาครบทุกคน`;

        try {
          const polishRes = await fetch(endpoint, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-goog-api-key": apiKey,
            },
            body: JSON.stringify({
              contents: [{ role: "user", parts: [{ text: polishPrompt }] }],
              generationConfig: {
                temperature: 0.8,
                maxOutputTokens: 4096,
                responseMimeType: "application/json",
                responseSchema: {
                  type: "OBJECT",
                  properties: {
                    late_testimonies: {
                      type: "ARRAY",
                      items: {
                        type: "OBJECT",
                        properties: {
                          player_name: { type: "STRING" },
                          late_testimony: { type: "STRING" },
                        },
                        required: ["player_name", "late_testimony"],
                      },
                    },
                    global_clues: {
                      type: "ARRAY",
                      items: {
                        type: "OBJECT",
                        properties: {
                          title: { type: "STRING" },
                          detail: { type: "STRING" },
                        },
                        required: ["title", "detail"],
                      },
                    },
                  },
                  required: ["late_testimonies", "global_clues"],
                },
              },
            }),
          });

          if (polishRes.ok) {
            const polishPayload = (await polishRes.json()) as {
              candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
            };
            const polishText = polishPayload.candidates?.[0]?.content?.parts?.[0]?.text;
            if (polishText) {
              const polished = JSON.parse(polishText) as {
                late_testimonies?: Array<{ player_name: string; late_testimony: string }>;
                global_clues?: Array<{ title: string; detail: string }>;
              };
              if (Array.isArray(polished.global_clues) && polished.global_clues.length >= 2) {
                parsed.global_clues = polished.global_clues.slice(0, 2);
              }
              if (
                isHighDifficulty &&
                Array.isArray(polished.late_testimonies) &&
                polished.late_testimonies.length === players.length
              ) {
                const byName = new Map(
                  polished.late_testimonies.map((lt) => [
                    lt.player_name.trim().toLowerCase(),
                    lt.late_testimony,
                  ])
                );
                if (parsed.player_dossiers) {
                  parsed.player_dossiers = parsed.player_dossiers.map((d) => {
                    const updated = byName.get(d.player_name.trim().toLowerCase());
                    return updated ? { ...d, late_testimony: updated } : d;
                  });
                }
                parsed.private_clues = parsed.private_clues.map((c) => {
                  const updated = byName.get(c.player_name.trim().toLowerCase());
                  return updated ? { ...c, clue: updated } : c;
                });
              }
            }
          }
        } catch {
          // Keep original if polish fails
        }
      }

      // Deterministic safety net: guarantee global_clues NEVER leak murderer identity or lazy trait giveaways in medium/hard
      if (difficulty !== "easy") {
        const forbiddenTokens = new Set<string>([
          "dna",
          "ดีเอ็นเอ",
          "อัลบิเท็จ",
          "ของฆาตกร",
          "ลักษณะนิสัย",
          "นิสัยการกิน",
          "นิสัยส่วนตัว",
        ]);
        for (const m of murderers) {
          for (const raw of [m.name, m.role, m.item]) {
            const clean = raw.trim().toLowerCase();
            if (clean.length >= 2) forbiddenTokens.add(clean);
            for (const part of clean.split(/[\s,()\/]+/)) {
              if (part.length >= 3) forbiddenTokens.add(part);
            }
          }
        }

        const safeReplacementClues =
          language === "en"
            ? [
                {
                  title: "Tampered Wall Clock",
                  detail: `The clock near the scene was set 20 minutes fast, throwing off everyone's sense of when the noise happened.`,
                },
                {
                  title: "Freshly Rinsed Sink",
                  detail: `The back sink drain still had murky water shortly after ${parsed.victim.time_of_death}, suggesting someone washed up in a hurry.`,
                },
                {
                  title: "Missing Spare Key",
                  detail: `The spare key to ${location} vanished before ${parsed.victim.time_of_death} and reappeared right before the body was found.`,
                },
              ]
            : language === "zh"
            ? [
                {
                  title: "被拨快的时钟",
                  detail: `案发地附近的时钟被人拨快了二十分钟，导致大家对巨响时间的判断出现偏差。`,
                },
                {
                  title: "刚冲洗过的洗手池",
                  detail: `在 ${parsed.victim.time_of_death} 后不久，后方洗手池排水口仍留有浑浊水渍，似乎有人仓促洗过手。`,
                },
                {
                  title: "失而复得的备用钥匙",
                  detail: `${location} 的备用钥匙在案发前不翼而飞，直到发现尸体前才悄悄回到原位。`,
                },
              ]
            : [
                {
                  title: "นาฬิกาที่ถูกหมุนเวลา",
                  detail: `นาฬิกาใน${location}ถูกหมุนเข็มให้เดินคลาดเคลื่อนไป 20 นาที ทำให้ช่วงเวลาที่ได้ยินเสียงดังอาจไม่ใช่เวลาตายจริง`,
                },
                {
                  title: "คราบน้ำในอ่างล้างมือหลังห้อง",
                  detail: `ท่ออ่างล้างมือมีคราบน้ำขุ่นเพิ่งถูกล้างออกหมาดๆ หลังเวลา ${parsed.victim.time_of_death} แต่ไม่มีใครยอมรับว่าไปล้างมือ`,
                },
                {
                  title: "กุญแจสำรองที่หายแล้วโผล่คืน",
                  detail: `กุญแจสำรองของ${location}หายไปจากจุดเก็บก่อนเกิดเหตุ และเพิ่งถูกนำมาวางคืนก่อนเวลาพบศพ (${parsed.victim.discovery_time})`,
                },
              ];

        let safeIdx = 0;
        parsed.global_clues = parsed.global_clues.slice(0, 2).map((c) => {
          const text = `${c.title} ${c.detail}`.toLowerCase();
          const leaked = Array.from(forbiddenTokens).some((tok) => text.includes(tok));
          if (leaked) {
            const replacement = safeReplacementClues[safeIdx % safeReplacementClues.length];
            safeIdx += 1;
            return replacement;
          }
          return c;
        });
      }

      return { generated: parsed, source: "gemini" };
    }

    const errText = await response.text();
    lastError = new Error(`Gemini API error (${response.status}): ${errText}`);

    if (!RETRYABLE_STATUSES.has(response.status)) {
      throw lastError;
    }
  }

  // Graceful fallback on transient Google overload (503/429) so the game still starts
  console.warn("Gemini overloaded after retries, using fallback story:", lastError?.message);
  return {
    generated: buildAnyFallbackCase(location, tone, difficulty, players, murderers, language),
    source: "fallback",
  };
}
