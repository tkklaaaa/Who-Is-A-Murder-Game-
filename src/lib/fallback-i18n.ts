import type { GameDifficulty, GeneratedCase, GameTone, PlayerRecord } from "./types";

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function buildEnglishFallbackCase(
  location: string,
  tone: GameTone,
  difficulty: GameDifficulty,
  players: PlayerRecord[],
  murderer: PlayerRecord
): GeneratedCase {
  const victims = [
    { name: "Dr. Alex (Chief Supervisor)", desc: `A strict supervisor at ${location} who kept a secret ledger on everyone.` },
    { name: "Ms. Vivian (VIP Host)", desc: `The organizer at ${location} who threatened to expose everyone's debts tonight.` },
    { name: "Mr. Victor (Manager)", desc: `An irritable manager who caught someone stealing inside ${location}.` },
    { name: "Mina (Livestreamer)", desc: `An influencer who secretly recorded embarrassing clips of guests at ${location}.` },
  ];
  const victim = pick(victims);
  const others = shuffle(players.filter((p) => p.id !== murderer.id));
  const sA = others[0] ?? murderer;
  const sB = others[1] ?? murderer;
  const sC = others[2] ?? sA;

  const timeWindows = [
    { death: "23:30", discovery: "01:15", before: "23:15", after: "23:45", win: "23:00–23:50" },
    { death: "16:00", discovery: "21:30", before: "15:45", after: "16:12", win: "15:30–16:30" },
    { death: "21:20", discovery: "23:40", before: "21:05", after: "21:32", win: "21:00–21:45" },
  ];
  const tw = pick(timeWindows);

  const motives: Record<GameTone, string[]> = {
    chaotic_funny: [
      `Hilarious panic: ${murderer.name} got startled in the dark and swung their ${murderer.item} by reflex.`,
      `Food feud: Fighting over the last snack led ${murderer.name} to accidentally hit ${victim.name} with ${murderer.item}.`,
      `Mistaken identity: ${victim.name} tried to pull a prank, and ${murderer.name} countered automatically with ${murderer.item}.`,
    ],
    serious: [
      `Blackmail: ${victim.name} threatened to expose ${murderer.name}'s secret tonight.`,
      `Old grudge: A long-buried rivalry flared up inside ${location}.`,
      `Silencing a witness: ${victim.name} discovered a critical secret tied to ${murderer.role}.`,
    ],
    horror: [
      `Extreme paranoia: ${murderer.name} snapped, believing ${victim.name} was hunting them.`,
      `Creepy blackout: In pitch darkness, ${murderer.name} attacked the nearest shadow with ${murderer.item}.`,
      `Sinister ritual: ${murderer.name} believed ${victim.name} cursed ${location}.`,
    ],
  };

  const conditions = [
    `Rigor mortis has set in; the victim's watch shattered and stopped at ${tw.death}.`,
    `The victim's phone screen is cracked with an unsent draft message.`,
    `Scuff marks on the floor and a torn notebook page clutched in the victim's hand.`,
    `Faint chemical smell near the collar and overturned furniture nearby.`,
  ];

  const day1 = [
    {
      day_label: "Earlier",
      time: "19:00",
      event: `Everyone gathered at ${location} with ${victim.name}. Tension rose quickly.`,
    },
    {
      day_label: "Earlier",
      time: "20:15",
      event: `${sA.name} (${sA.role}) argued loudly with ${victim.name} over ${sA.item} until ${sB.name} stepped in.`,
    },
    {
      day_label: "Before Incident",
      time: tw.before,
      event: `The lights flickered out briefly at ${location}; ${sA.name}, ${sB.name}, and ${murderer.name} all split up.`,
    },
  ];

  const sceneFns = shuffle([
    (p: PlayerRecord) => `${p.name} (${p.role}) slipped into a back corridor of ${location} alone with ${p.item}.`,
    (p: PlayerRecord, q: PlayerRecord) => `${p.name} (${p.role}) argued quietly with ${q.name} near the back exit.`,
    (p: PlayerRecord) => `${p.name} (${p.role}) vanished for 20 minutes and returned sweating while hiding ${p.item}.`,
    (p: PlayerRecord, q: PlayerRecord) => `${p.name} (${p.role}) checked the security monitor with ${q.name}, only to find the feed cut.`,
    (p: PlayerRecord) => `${p.name} (${p.role}) was seen wiping dark stains off ${p.item} near the sink.`,
  ]);

  const shuffledPlayers = shuffle(players);
  const day2 = shuffledPlayers.map((p, idx) => ({
    day_label: "Incident Window",
    time: `${tw.before.slice(0, 2)}:${String(10 + idx * 5).padStart(2, "0")}`,
    event: sceneFns[idx % sceneFns.length](p, shuffledPlayers[(idx + 1) % shuffledPlayers.length]),
  }));

  const timeline = [
    ...day1,
    ...day2,
    {
      day_label: "Discovery",
      time: tw.discovery,
      event: `${sB.name} and ${murderer.name} discovered ${victim.name}'s body. Estimated time of death: ${tw.death}.`,
    },
  ];

  const clueTemplates = shuffle([
    (t1: PlayerRecord) => ({
      clue: `At ${tw.before}, you saw two silhouettes arguing—one looked like ${t1.name}, the other held something like ${murderer.item}.`,
      is_misleading: false,
    }),
    (t1: PlayerRecord) => ({
      clue: `At ${tw.after}, you caught ${t1.name} frantically washing ${t1.item} in the restroom sink.`,
      is_misleading: true,
    }),
    (_t1: PlayerRecord, t2: PlayerRecord) => ({
      clue: `At ${tw.death}, you heard ${t2.name} shout "Stay away from my ${t2.item}!" from the hallway.`,
      is_misleading: true,
    }),
    () => ({
      clue: `Right at ${tw.death}, you heard a heavy thud and saw someone of ${murderer.name}'s height sprint into the dark.`,
      is_misleading: false,
    }),
    (t1: PlayerRecord) => ({
      clue: `You noticed fresh mud on ${t1.name}'s shoes even though they claimed they never left the main hall.`,
      is_misleading: true,
    }),
    (_t1: PlayerRecord, t2: PlayerRecord) => ({
      clue: `At ${tw.after}, you saw ${t2.name} tossing a black trash bag behind ${location}.`,
      is_misleading: true,
    }),
  ]);

  let ci = 0;
  const private_clues = players.map((p) => {
    const othersFromMe = shuffle(players.filter((x) => x.id !== p.id));
    const t1 = othersFromMe[0] ?? sA;
    const t2 = othersFromMe[1] ?? sB;
    if (p.id === murderer.id) {
      return {
        player_name: p.name,
        clue: `You saw ${t1.name} hurrying back at ${tw.after} while hiding ${t1.item} behind their back (great for framing them!).`,
        is_misleading: true,
      };
    }
    const fn = clueTemplates[ci % clueTemplates.length];
    ci += 1;
    const built = fn(t1, t2);
    return { player_name: p.name, clue: built.clue, is_misleading: built.is_misleading };
  });

  const globals = shuffle([
    {
      title: "Unsent Draft on Victim's Phone",
      detail: `Typed at ${tw.death}: "Help, someone is following me with..." (never sent).`,
    },
    {
      title: "Trash Bin Residue",
      detail: `Found stained paper towels and signs of a heavy impact near the back exit.`,
    },
    {
      title: "Torn Notebook Page",
      detail: `Highlighted note: "Don't trust anyone outside during ${tw.death}" with crossed-out numbers.`,
    },
    {
      title: "Suspicious Red Herring",
      detail: `Found a dropped accessory near ${sA.item} or ${sC.item}—could be a deliberate frame-up.`,
    },
  ]);

  return {
    ground_truth: {
      murderer_name: murderer.name,
      motive_or_accident: pick(motives[tone]),
      how_it_happened: `At ${tw.death}, ${murderer.name} (${murderer.role}) confronted ${victim.name} in a blind spot of ${location} and struck fatally with ${murderer.item}, then staged the scene to frame ${sA.name}.`,
      murderer_suggested_alibi: `Insist you were on the opposite side of ${location} during ${tw.win}, and point suspicion at ${sA.name}'s earlier argument.`,
      how_clues_connect: `The silhouettes and thud at ${tw.death} match ${murderer.name}'s confrontation, while ${sA.name} and ${sB.name}'s suspicious actions were harmless coincidences.`,
    },
    victim: {
      name: victim.name,
      description: victim.desc,
      time_of_death: tw.death,
      discovery_time: tw.discovery,
      body_condition: pick(conditions),
    },
    timeline,
    private_clues,
    global_clues: difficulty === "easy" ? globals.slice(0, 2) : globals.slice(0, 3),
  };
}

export function buildChineseFallbackCase(
  location: string,
  tone: GameTone,
  difficulty: GameDifficulty,
  players: PlayerRecord[],
  murderer: PlayerRecord
): GeneratedCase {
  const victims = [
    { name: "陈主管（现场负责人）", desc: `在${location}掌管所有人秘密账本的严厉负责人。` },
    { name: "林小姐（VIP 嘉宾）", desc: `当晚扬言要揭穿某人丑闻的神秘嘉宾。` },
    { name: "张经理（管理员）", desc: `刚抓到有人在${location}偷窃的暴躁管理员。` },
    { name: "小敏（网红主播）", desc: `喜欢在${location}偷拍别人黑料的视频博主。` },
  ];
  const victim = pick(victims);
  const others = shuffle(players.filter((p) => p.id !== murderer.id));
  const sA = others[0] ?? murderer;
  const sB = others[1] ?? murderer;
  const sC = others[2] ?? sA;

  const timeWindows = [
    { death: "23:30", discovery: "01:15", before: "23:15", after: "23:45", win: "23:00–23:50" },
    { death: "16:00", discovery: "21:30", before: "15:45", after: "16:12", win: "15:30–16:30" },
    { death: "21:20", discovery: "23:40", before: "21:05", after: "21:32", win: "21:00–21:45" },
  ];
  const tw = pick(timeWindows);

  const motives: Record<GameTone, string[]> = {
    chaotic_funny: [
      `爆笑乌龙：${murderer.name}在黑暗中被吓到，条件反射甩出了${murderer.item}。`,
      `抢零食引发的惨案：争夺最后一份点心时${murderer.name}失手挥中了${victim.name}。`,
      `认错人：${victim.name}想搞恶作剧吓人，结果被${murderer.name}用${murderer.item}反杀。`,
    ],
    serious: [
      `敲诈勒索：${victim.name}威胁要在今晚公开${murderer.name}的秘密。`,
      `陈年旧怨：两人在${location}狭路相逢，旧账彻底爆发。`,
      `杀人灭口：${victim.name}意外发现了与${murderer.role}相关的重大把柄。`,
    ],
    horror: [
      `极度猜疑：${murderer.name}精神崩溃，以为${victim.name}要加害自己而先下手。`,
      `停电惊魂：漆黑中${murderer.name}用${murderer.item}袭击了靠近的黑影。`,
      `诡异诅咒：${murderer.name}坚信${victim.name}是${location}灵异事件的元凶。`,
    ],
  };

  const conditions = [
    `尸体已僵硬，死者手表碎裂并停在 ${tw.death}。`,
    `死者手机屏幕碎裂，屏幕上留着一条未发出的求救草稿。`,
    `地面有明显拖拽痕迹，死者手中紧攥着被撕毁的笔记纸。`,
    `衣领附近有刺鼻化学气味，身旁家具翻倒。`,
  ];

  const day1 = [
    {
      day_label: "事发前",
      time: "19:00",
      event: `众人齐聚${location}与${victim.name}碰面，气氛逐渐紧张。`,
    },
    {
      day_label: "事发前",
      time: "20:15",
      event: `${sA.name}（${sA.role}）因${sA.item}与${victim.name}发生激烈争吵，${sB.name}上前劝架。`,
    },
    {
      day_label: "关键时刻",
      time: tw.before,
      event: `${location}突然短暂跳闸停电，${sA.name}、${sB.name}和${murderer.name}各自散开。`,
    },
  ];

  const sceneFns = shuffle([
    (p: PlayerRecord) => `${p.name}（${p.role}）独自拿着${p.item}走进${location}后方暗角。`,
    (p: PlayerRecord, q: PlayerRecord) => `${p.name}（${p.role}）在后门附近与${q.name}低声争执。`,
    (p: PlayerRecord) => `${p.name}（${p.role}）消失了二十分钟，回来时满头大汗并藏起${p.item}。`,
    (p: PlayerRecord, q: PlayerRecord) => `${p.name}（${p.role}）和${q.name}去查看监控，却发现信号已被切断。`,
    (p: PlayerRecord) => `${p.name}（${p.role}）被发现正在洗手台清洗${p.item}上的深色污渍。`,
  ]);

  const shuffledPlayers = shuffle(players);
  const day2 = shuffledPlayers.map((p, idx) => ({
    day_label: "案发时段",
    time: `${tw.before.slice(0, 2)}:${String(10 + idx * 5).padStart(2, "0")}`,
    event: sceneFns[idx % sceneFns.length](p, shuffledPlayers[(idx + 1) % shuffledPlayers.length]),
  }));

  const timeline = [
    ...day1,
    ...day2,
    {
      day_label: "发现尸体",
      time: tw.discovery,
      event: `${sB.name}和${murderer.name}发现了${victim.name}的尸体，死亡时间约为 ${tw.death}。`,
    },
  ];

  const clueTemplates = shuffle([
    (t1: PlayerRecord) => ({
      clue: `${tw.before} 时，你看到两个黑影在争执——一人身形像${t1.name}，另一人手里拿着类似${murderer.item}的东西。`,
      is_misleading: false,
    }),
    (t1: PlayerRecord) => ({
      clue: `${tw.after} 时，你撞见${t1.name}在洗手间慌张地冲洗${t1.item}。`,
      is_misleading: true,
    }),
    (_t1: PlayerRecord, t2: PlayerRecord) => ({
      clue: `${tw.death} 时，你听到走廊传来${t2.name}大喊“别碰我的${t2.item}！”`,
      is_misleading: true,
    }),
    () => ({
      clue: `就在 ${tw.death}，你听到一声沉闷巨响，并看到身高与${murderer.name}相仿的人影冲进黑暗。`,
      is_misleading: false,
    }),
    (t1: PlayerRecord) => ({
      clue: `你注意到${t1.name}鞋底沾满新鲜泥印，但对方坚称自己一直待在大厅。`,
      is_misleading: true,
    }),
    (_t1: PlayerRecord, t2: PlayerRecord) => ({
      clue: `${tw.after} 时，你看到${t2.name}偷偷把一个黑色垃圾袋扔在${location}后门。`,
      is_misleading: true,
    }),
  ]);

  let ci = 0;
  const private_clues = players.map((p) => {
    const othersFromMe = shuffle(players.filter((x) => x.id !== p.id));
    const t1 = othersFromMe[0] ?? sA;
    const t2 = othersFromMe[1] ?? sB;
    if (p.id === murderer.id) {
      return {
        player_name: p.name,
        clue: `你看到${t1.name}在 ${tw.after} 慌张跑回大厅并把${t1.item}藏在身后（可用来嫁祸）。`,
        is_misleading: true,
      };
    }
    const fn = clueTemplates[ci % clueTemplates.length];
    ci += 1;
    const built = fn(t1, t2);
    return { player_name: p.name, clue: built.clue, is_misleading: built.is_misleading };
  });

  const globals = shuffle([
    {
      title: "死者手机里的未发送草稿",
      detail: `写于 ${tw.death}：“救命，有人拿着东西跟着我……”（未发出）。`,
    },
    {
      title: "后门垃圾桶痕迹",
      detail: `发现沾有深色污渍的纸巾与重物撞击痕迹，但凶器不翼而飞。`,
    },
    {
      title: "被撕碎的笔记本",
      detail: `写着“别相信 ${tw.death} 在外面的人”，旁边有被划掉的时间数字。`,
    },
    {
      title: "令人困惑的干扰物",
      detail: `现场附近遗落了与${sA.item}或${sC.item}相关的碎屑（可能是有人故意嫁祸）。`,
    },
  ]);

  return {
    ground_truth: {
      murderer_name: murderer.name,
      motive_or_accident: pick(motives[tone]),
      how_it_happened: `${tw.death} 时，${murderer.name}（${murderer.role}）在${location}死角与${victim.name}发生冲突并用${murderer.item}致命一击，随后布置现场嫁祸给${sA.name}。`,
      murderer_suggested_alibi: `咬定 ${tw.win} 期间你在${location}另一侧，并把矛头指向曾与死者吵架的${sA.name}。`,
      how_clues_connect: `${tw.death} 的黑影与巨响正是${murderer.name}动手的瞬间，而${sA.name}和${sB.name}的可疑举动只是巧合。`,
    },
    victim: {
      name: victim.name,
      description: victim.desc,
      time_of_death: tw.death,
      discovery_time: tw.discovery,
      body_condition: pick(conditions),
    },
    timeline,
    private_clues,
    global_clues: difficulty === "easy" ? globals.slice(0, 2) : globals.slice(0, 3),
  };
}
