import {
  EARTHLY_BRANCHES,
  BRANCH_MAP,
  HEAVENLY_STEMS,
  STEM_MAP,
  FIVE_ELEMENTS_RELATIONS,
  THREE_HARMONIES,
  THREE_PUNISHMENTS_DIRECTED,
  TWELVE_GENERALS,
  GUIIN_START,
  FORWARD_EARTH_PALACES,
  SIX_YAO,
  TWELVE_UNSEONG_NAMES,
  UNSEONG_START,
  PASWAE_MAP,
  NINE_CLASSES_META,
} from "../data/rules.js";
import { findGanzhiIndex, getGanzhiByIndex } from "./calendar.js";

function mod(n, m) {
  return ((n % m) + m) % m;
}

function getElement(symbol) {
  if (BRANCH_MAP[symbol]) return BRANCH_MAP[symbol].element;
  if (STEM_MAP[symbol]) return STEM_MAP[symbol].element;
  return null;
}

function getPolarity(symbol) {
  if (BRANCH_MAP[symbol]) return BRANCH_MAP[symbol].polarity;
  if (STEM_MAP[symbol]) return STEM_MAP[symbol].polarity;
  return null;
}

// 오행 관계 판별 (source가 target에 대해 어떤 작용을 하는지)
export function getElementRelation(source, target) {
  const sEl = getElement(source);
  const tEl = getElement(target);
  if (!sEl || !tEl) return "unknown";
  if (sEl === tEl) return "비화(比和)";
  const rel = FIVE_ELEMENTS_RELATIONS[sEl];
  if (rel.generates === tEl) return "생(生)";
  if (rel.controls === tEl) return "극(剋)";
  if (rel.generated_by === tEl) return "설(洩)"; // target generates source -> source drains target
  if (rel.controlled_by === tEl) return "피극(被剋)";
  return "none";
}

// 두 지지 간의 형충회합 판별
export function getBranchInteraction(b1, b2) {
  if (!BRANCH_MAP[b1] || !BRANCH_MAP[b2]) return [];
  const interactions = [];
  const info1 = BRANCH_MAP[b1];

  // 형 (방향성 포함)
  for (const [pName, pObj] of Object.entries(THREE_PUNISHMENTS_DIRECTED)) {
    if (pName === "자형") {
      if (b1 === b2 && pObj.includes(b1)) {
        interactions.push({ type: "형", detail: `자형(${b1}${b2})`, priority: 1, directed: "자형" });
      }
    } else if (pObj.next[b1] === b2) {
      interactions.push({ type: "형", detail: `${pName}(${b1}→${b2} 능형)`, priority: 1, directed: "능형" });
    } else if (pObj.next[b2] === b1) {
      interactions.push({ type: "형", detail: `${pName}(${b2}→${b1} 피형)`, priority: 1, directed: "피형" });
    }
  }

  // 육합
  if (info1.combine === b2) {
    interactions.push({ type: "육합", detail: `육합(${b1}${b2})`, priority: 2 });
  }

  // 충
  if (info1.clash === b2) {
    interactions.push({ type: "충", detail: `충(${b1}${b2})`, priority: 3 });
  }

  // 삼합 (반합 포함)
  if (b1 !== b2) {
    for (const h of THREE_HARMONIES) {
      if (h.branches.includes(b1) && h.branches.includes(b2)) {
        interactions.push({ type: "삼합", detail: `${h.name} 회(${b1}${b2})`, priority: 4 });
      }
    }
  }

  return interactions.sort((a, b) => a.priority - b.priority);
}

// 명징투파 두 지지 관계 종합 판별 (생조극설 우선 예외 법칙 반영)
export function compareBranches(subject, object, preferElementOverInteraction = false) {
  const interactions = getBranchInteraction(subject, object);
  const elRel = getElementRelation(object, subject); // object가 subject에게 미치는 오행 작용
  const subjToObj = getElementRelation(subject, object);

  const hasInteraction = interactions.length > 0;
  let primary = "";
  let score = 0;

  // 오행 기본 점수 (상대가 나를 생하면 +, 극하면 -)
  let elScore = 0;
  if (elRel === "생(生)") elScore = 2;
  else if (elRel === "비화(比和)") elScore = 1;
  else if (elRel === "설(洩)") elScore = -0.5;
  else if (elRel === "극(剋)") elScore = -2;
  else if (elRel === "피극(被剋)") elScore = 0.5; // 내가 상대를 극함

  let intScore = 0;
  if (hasInteraction) {
    const top = interactions[0];
    if (top.type === "형") intScore = top.directed === "능형" ? -1.5 : -2.5;
    else if (top.type === "육합") intScore = 2;
    else if (top.type === "충") intScore = -2;
    else if (top.type === "삼합") intScore = 1.5;
  }

  if (preferElementOverInteraction) {
    primary = `생조극설 우선(${object}→${subject}: ${elRel})`;
    score = elScore * 1.5 + intScore * 0.5;
  } else if (hasInteraction) {
    primary = `형충회합 우선(${interactions[0].detail})`;
    score = intScore * 1.5 + elScore * 0.5;
  } else {
    primary = `생조극설(${object}→${subject}: ${elRel})`;
    score = elScore;
  }

  return {
    subject,
    object,
    interactions,
    elementRelationToSubject: elRel,
    subjectToObjectElement: subjToObj,
    preferElementOverInteraction,
    primary,
    score,
  };
}

// 계절(월지) 기준 오행 왕상휴수사
export function getSeasonalStrength(monthBranch, targetSymbol) {
  const mEl = getElement(monthBranch);
  const tEl = getElement(targetSymbol);
  if (!mEl || !tEl) return "평(平)";
  if (mEl === tEl) return "왕(旺)";
  const rel = FIVE_ELEMENTS_RELATIONS[mEl];
  if (rel.generates === tEl) return "상(相)";
  if (rel.generated_by === tEl) return "휴(休)";
  if (rel.controlled_by === tEl) return "수(囚)";
  if (rel.controls === tEl) return "사(死)";
  return "평(平)";
}

function getYeokma(branch) {
  for (const h of THREE_HARMONIES) {
    if (h.branches.includes(branch)) return h.yeokma;
  }
  return "寅";
}

function getNextInThreeHarmony(branch) {
  for (const h of THREE_HARMONIES) {
    const idx = h.branches.indexOf(branch);
    if (idx >= 0) return h.branches[(idx + 1) % 3];
  }
  return branch;
}

function getDirectedPunishmentNext(branch) {
  for (const [key, val] of Object.entries(THREE_PUNISHMENTS_DIRECTED)) {
    if (key === "자형") continue;
    if (val.next[branch]) return val.next[branch];
  }
  return null;
}

function isSelfPunishment(branch) {
  return THREE_PUNISHMENTS_DIRECTED.자형.includes(branch);
}

/**
 * 명징투파 육임신과 포국 + 해단 메인 함수
 */
export function plotYukim({
  yearGanzhi,
  monthGanzhi,
  dayGanzhi,
  hourGanzhi,
  woljang,
  jeomsi,
  dayNightMode = "auto", // "auto" | "day" | "night"
  nyeonmyeong = null, // 점자 생년 지지 (예: "午")
}) {
  const dayStem = dayGanzhi[0];
  const dayBranch = dayGanzhi[1];
  const monthBranch = monthGanzhi[1];
  const yearBranch = yearGanzhi[1];
  const jeomsiBranch = jeomsi || hourGanzhi[1];
  const woljangBranch = woljang;

  const woljangIdx = BRANCH_MAP[woljangBranch].index;
  const jeomsiIdx = BRANCH_MAP[jeomsiBranch].index;

  // Step 1 & 2: 월장가시 & 천반포국
  const offset = mod(woljangIdx - jeomsiIdx, 12);
  const sangsin = (earthBranch) => {
    const eIdx = BRANCH_MAP[earthBranch].index;
    return EARTHLY_BRANCHES[mod(eIdx + offset, 12)].hanja;
  };
  const earthUnder = (heavenBranch) => {
    const hIdx = BRANCH_MAP[heavenBranch].index;
    return EARTHLY_BRANCHES[mod(hIdx - offset, 12)].hanja;
  };

  // Step 3: 둔간포국
  const dayGzIdx = findGanzhiIndex(dayGanzhi);
  const sunsuIdx = Math.floor(dayGzIdx / 10) * 10;
  const sunsuGz = getGanzhiByIndex(sunsuIdx);
  const sunsuBranchIdx = sunsuGz.branch.index;
  const gongmangBranches = [];

  const getDungan = (heavenBranch) => {
    const hIdx = BRANCH_MAP[heavenBranch].index;
    const diff = mod(hIdx - sunsuBranchIdx, 12);
    return diff < 10 ? HEAVENLY_STEMS[diff].hanja : null;
  };

  for (const b of EARTHLY_BRANCHES) {
    if (getDungan(b.hanja) === null) {
      gongmangBranches.push(b.hanja);
    }
  }

  // Step 4: 천장포국
  const isDaytime =
    dayNightMode === "day"
      ? true
      : dayNightMode === "night"
        ? false
        : GUIIN_START.dayBranches.includes(jeomsiBranch);

  const guiinHeavenBranch = isDaytime ? GUIIN_START.day[dayStem] : GUIIN_START.night[dayStem];
  const guiinEarthPalace = earthUnder(guiinHeavenBranch);
  const isGeneralForward = FORWARD_EARTH_PALACES.includes(guiinEarthPalace);
  const generalDir = isGeneralForward ? 1 : -1;
  const guiinEarthIdx = BRANCH_MAP[guiinEarthPalace].index;

  // Step 5: 육요포국
  const jeomsiEarthIdx = BRANCH_MAP[jeomsiBranch].index;

  // Step 6: 십이운성
  const unseongMeta = UNSEONG_START[dayStem];
  const unseongStartIdx = BRANCH_MAP[unseongMeta.start].index;

  // 12궁 조립
  const palaces = {};
  for (let eIdx = 0; eIdx < 12; eIdx++) {
    const earthInfo = EARTHLY_BRANCHES[eIdx];
    const heavenBranch = EARTHLY_BRANCHES[mod(eIdx + offset, 12)].hanja;
    const heavenInfo = BRANCH_MAP[heavenBranch];
    const dungan = getDungan(heavenBranch);

    // 천장: 귀인 위치(guiinEarthIdx)로부터 generalDir 방향으로 진행
    const genOffset = mod((eIdx - guiinEarthIdx) * generalDir, 12);
    const general = TWELVE_GENERALS[genOffset];

    // 육요: 점시 위치(jeomsiEarthIdx)로부터 generalDir 방향으로 진행
    const yaoOffset = mod((eIdx - jeomsiEarthIdx) * generalDir, 12);
    const sixYao = SIX_YAO[yaoOffset % 6];

    // 십이운성 (일간 기준 천반 지지 또는 지반 지지에 대한 포태)
    const unseongOffset = mod((eIdx - unseongStartIdx) * unseongMeta.dir, 12);
    const unseongEarth = TWELVE_UNSEONG_NAMES[unseongOffset];
    const heavenUnseongOffset = mod((heavenInfo.index - unseongStartIdx) * unseongMeta.dir, 12);
    const unseongHeaven = TWELVE_UNSEONG_NAMES[heavenUnseongOffset];

    palaces[earthInfo.hanja] = {
      earth: earthInfo.hanja,
      earthInfo,
      heaven: heavenBranch,
      heavenInfo,
      dungan,
      isGongmang: dungan === null,
      general,
      sixYao,
      unseongEarth,
      unseongHeaven,
    };
  }

  // Step 7: 사과조식
  const parasitic = STEM_MAP[dayStem].parasiticPalace;
  const l1Upper = sangsin(parasitic);
  const l2Upper = sangsin(l1Upper);
  const l3Upper = sangsin(dayBranch);
  const l4Upper = sangsin(l3Upper);

  const classifyLessonRelation = (lower, upper, isFirstLesson = false) => {
    const lowerEl = getElement(lower);
    const upperEl = getElement(upper);
    const rel = FIVE_ELEMENTS_RELATIONS[lowerEl];
    const isHajeoksang = rel.controls === upperEl; // 하신(lower)이 상신(upper)을 극함
    const isSanggeukha = rel.controlled_by === upperEl; // 상신(upper)이 하신(lower)을 극함
    return {
      lower,
      lowerDesc: isFirstLesson ? `${lower}(기궁 ${parasitic})` : lower,
      upper,
      isHajeoksang,
      isSanggeukha,
      hasJeokgeuk: isHajeoksang || isSanggeukha,
      relationLabel: isHajeoksang ? "하적상(下賊上)" : isSanggeukha ? "상극하(上剋下)" : getElementRelation(upper, lower),
      general: palaces[earthUnder(upper)].general,
      dungan: getDungan(upper),
    };
  };

  const lessons = [
    { id: 1, name: "1과 (간양신)", ...classifyLessonRelation(dayStem, l1Upper, true) },
    { id: 2, name: "2과 (간음신)", ...classifyLessonRelation(l1Upper, l2Upper, false) },
    { id: 3, name: "3과 (지양신)", ...classifyLessonRelation(dayBranch, l3Upper, false) },
    { id: 4, name: "4과 (지음신)", ...classifyLessonRelation(l3Upper, l4Upper, false) },
  ];

  // Step 8: 삼전조식 (구종십과)
  const { chogeon, jungjeon, maljeon, classKey, subType, triggerSourceLesson } = solveThreeTransmissions({
    dayStem,
    dayBranch,
    woljangBranch,
    jeomsiBranch,
    parasitic,
    lessons,
    sangsin,
    earthUnder,
  });

  const transmissions = [
    { step: "초전(初傳)", branch: chogeon, info: BRANCH_MAP[chogeon], general: palaces[earthUnder(chogeon)].general, dungan: getDungan(chogeon) },
    { step: "중전(中傳)", branch: jungjeon, info: BRANCH_MAP[jungjeon], general: palaces[earthUnder(jungjeon)].general, dungan: getDungan(jungjeon) },
    { step: "말전(末傳)", branch: maljeon, info: BRANCH_MAP[maljeon], general: palaces[earthUnder(maljeon)].general, dungan: getDungan(maljeon) },
  ];

  // 신살 산출
  const yearBranchIdx = BRANCH_MAP[yearBranch].index;
  const monthBranchIdx = BRANCH_MAP[monthBranch].index;
  const byeongbuBranch = EARTHLY_BRANCHES[mod(yearBranchIdx - 1, 12)].hanja;
  const paswaeBranch = PASWAE_MAP[dayBranch];
  const wolyeomBranch = EARTHLY_BRANCHES[mod(12 - monthBranchIdx, 12)].hanja;

  const nyeonmyeongSangsin = nyeonmyeong && BRANCH_MAP[nyeonmyeong] ? sangsin(nyeonmyeong) : null;

  // 월장이 사과삼전에 임했는지 확인 (공망 해소 조건)
  const keyPositions = [l1Upper, l2Upper, l3Upper, l4Upper, chogeon, jungjeon, maljeon];
  if (nyeonmyeongSangsin) keyPositions.push(nyeonmyeongSangsin);
  const woljangInKeyPositions = keyPositions.includes(woljangBranch);

  const checkShaOnBranch = (targetBranch) => {
    if (!targetBranch) return [];
    const list = [];
    const dungan = getDungan(targetBranch);
    if (dungan === null) {
      list.push({
        name: "공망(空亡)",
        effect: woljangInKeyPositions ? "월장 임궁으로 공망 해소(길)" : "사라짐·공허",
        resolved: woljangInKeyPositions,
      });
    }
    if (dungan === "癸") {
      list.push({ name: "폐구(閉口)", effect: "막힘·언로 폐쇄", resolved: false });
    }
    if (targetBranch === byeongbuBranch) {
      list.push({ name: "병부(病符)", effect: "병듦·쇠약", resolved: false });
    }
    if (targetBranch === paswaeBranch) {
      list.push({ name: "파쇄(破碎)", effect: "깨짐·손상", resolved: false });
    }
    if (targetBranch === wolyeomBranch) {
      list.push({ name: "월염(月厭)", effect: "막힘·장애", resolved: false });
    }
    return list;
  };

  // 삼요육처
  const yukcheo = [
    { role: "1과 상신(일간상신)", group: "삼요", branch: l1Upper, sha: checkShaOnBranch(l1Upper), general: palaces[earthUnder(l1Upper)].general },
    { role: "말전 상신(결말)", group: "삼요", branch: maljeon, sha: checkShaOnBranch(maljeon), general: palaces[earthUnder(maljeon)].general },
    { role: "3과 상신(일지상신)", group: "삼요", branch: l3Upper, sha: checkShaOnBranch(l3Upper), general: palaces[earthUnder(l3Upper)].general },
    { role: "초전(발단)", group: "육처", branch: chogeon, sha: checkShaOnBranch(chogeon), general: palaces[earthUnder(chogeon)].general },
    { role: "중전(과정)", group: "육처", branch: jungjeon, sha: checkShaOnBranch(jungjeon), general: palaces[earthUnder(jungjeon)].general },
    ...(nyeonmyeongSangsin
      ? [{ role: `년명상신(${nyeonmyeong}년생)`, group: "육처", branch: nyeonmyeongSangsin, sha: checkShaOnBranch(nyeonmyeongSangsin), general: palaces[earthUnder(nyeonmyeongSangsin)].general }]
      : []),
  ];

  // 명징투파 특수 예외 법칙 확인
  const woljangJeomsiInteractions = getBranchInteraction(woljangBranch, jeomsiBranch);
  const isWoljangJeomsiClashOrHarmony = woljangJeomsiInteractions.some((i) => i.type === "충" || i.type === "삼합");

  const parasiticDayBranchInteractions = getBranchInteraction(parasitic, dayBranch);
  const isParasiticDayBranchClashOrHarmony = parasiticDayBranchInteractions.some((i) => i.type === "충" || i.type === "삼합");

  // 정단팔문 분석
  const jeomsiSangsin = sangsin(jeomsiBranch);
  const triggerLessonIds = triggerSourceLesson || [];
  const isExternalTrigger = triggerLessonIds.some((id) => id === 1 || id === 2);
  const isInternalTrigger = triggerLessonIds.some((id) => id === 3 || id === 4);

  const eightGates = [
    {
      id: 1,
      name: "선봉문(先鋒門)",
      target: `점시상신(${jeomsiSangsin}) vs 일간상신(${l1Upper})`,
      analysis: compareBranches(l1Upper, jeomsiSangsin, false),
      desc: "점사(질문) 자체의 본질적 의미와 첫 인상",
    },
    {
      id: 2,
      name: "직사문(直事門)",
      target: `월장(${woljangBranch}) 임궁 여부`,
      active: woljangInKeyPositions,
      desc: woljangInKeyPositions
        ? `월장 ${woljangBranch}이(가) 사과·삼전에 임하여 공망을 해소하고 길함을 돕습니다.`
        : `월장 ${woljangBranch}이(가) 사과·삼전 밖에 머물러 있습니다.`,
    },
    {
      id: 3,
      name: "외사문(外事門)",
      target: "1·2과 발용 여부",
      active: isExternalTrigger,
      desc: isExternalTrigger ? "1과 또는 2과에서 발용되어 사건의 원인이 외부·타인으로부터 시작됩니다." : "외부 발용이 아닙니다.",
    },
    {
      id: 4,
      name: "내사문(內事門)",
      target: "3·4과 발용 여부",
      active: isInternalTrigger,
      desc: isInternalTrigger ? "3과 또는 4과에서 발용되어 사건의 원인이 내부·자기 측에서 시작됩니다." : "내부 발용이 아닙니다.",
    },
    {
      id: 5,
      name: "발단문(發端門)",
      target: `초전(${chogeon}) vs 1과(${l1Upper})`,
      analysis: compareBranches(l1Upper, chogeon, false),
      desc: "사건의 발단이 나(1과)에게 미치는 영향",
    },
    {
      id: 6,
      name: "이역문(移易門)",
      target: `중전(${jungjeon}) vs 1과(${l1Upper})`,
      analysis: compareBranches(l1Upper, jungjeon, false),
      desc: "사건의 진행 과정이 나에게 미치는 영향",
    },
    {
      id: 7,
      name: "귀계문(歸計門)",
      target: `말전(${maljeon}) vs 1과(${l1Upper})`,
      analysis: compareBranches(l1Upper, maljeon, false),
      desc: "최종 결말(말전)이 나에게 미치는 길흉",
    },
    {
      id: 8,
      name: "변체문(變體門)",
      target: nyeonmyeongSangsin ? `년명상신(${nyeonmyeongSangsin}) vs 1과(${l1Upper})` : "년명(생년지지) 미입력",
      analysis: nyeonmyeongSangsin ? compareBranches(l1Upper, nyeonmyeongSangsin, false) : null,
      desc: nyeonmyeongSangsin ? "점자의 생년 지지 상신과 1과 상신을 대조하여 길흉의 전변을 파악합니다." : "생년 지지를 선택하면 변체문을 확인할 수 있습니다.",
    },
  ];

  // 명징투파 해단 요약 (1과 vs 말전, 1과↔2과, 3과↔4과, 삼전 흐름)
  const interpretation = {
    specialOverrides: [
      {
        name: "특수법칙 1 (월장↔점시 충/삼합)",
        triggered: isWoljangJeomsiClashOrHarmony,
        reason: isWoljangJeomsiClashOrHarmony
          ? `월장(${woljangBranch})과 점시(${jeomsiBranch})가 ${woljangJeomsiInteractions.map((i) => i.detail).join(", ")} 관계이므로 1↔2과, 3↔4과, 초↔중↔말전 간에는 생조극설이 우선합니다.`
          : "해당 없음 (형충회합 > 생조극설 기본 법칙 적용)",
      },
      {
        name: "특수법칙 2 (기궁↔일지 충/삼합)",
        triggered: isParasiticDayBranchClashOrHarmony,
        reason: isParasiticDayBranchClashOrHarmony
          ? `일간 기궁(${parasitic})과 일지(${dayBranch})가 ${parasiticDayBranchInteractions.map((i) => i.detail).join(", ")} 관계이므로 1↔3과, 2↔4과 간에는 생조극설이 우선합니다.`
          : "해당 없음 (형충회합 > 생조극설 기본 법칙 적용)",
      },
    ],
    lesson1Seasonal: getSeasonalStrength(monthBranch, l1Upper),
    maljeonSeasonal: getSeasonalStrength(monthBranch, maljeon),
    l1VsMaljeon: compareBranches(l1Upper, maljeon, false),
    l1VsL2: compareBranches(l1Upper, l2Upper, isWoljangJeomsiClashOrHarmony),
    l3VsL4: compareBranches(l3Upper, l4Upper, isWoljangJeomsiClashOrHarmony),
    l1VsL3: compareBranches(l1Upper, l3Upper, isParasiticDayBranchClashOrHarmony),
    choVsJung: compareBranches(chogeon, jungjeon, isWoljangJeomsiClashOrHarmony),
    jungVsMal: compareBranches(jungjeon, maljeon, isWoljangJeomsiClashOrHarmony),
  };

  // 육임 방위 선길 (좌산: 3과 상신 기준, 입향: 1과 상신 기준)
  const directionalAnalysis = EARTHLY_BRANCHES.map((b) => {
    const p = palaces[b.hanja];
    const jwasanComp = compareBranches(l3Upper, p.heaven, false);
    const iphyangComp = compareBranches(l1Upper, p.heaven, false);
    const genBonus = p.general.auspicious ? 1.5 : -1.5;
    const shaPenalty = checkShaOnBranch(p.heaven).filter((s) => !s.resolved).length * -1.2;

    const jwasanScore = Number((jwasanComp.score + genBonus + shaPenalty).toFixed(1));
    const iphyangScore = Number((iphyangComp.score + genBonus + shaPenalty).toFixed(1));
    // 좌산을 입향보다 중시 (가중치 60:40)
    const totalScore = Number((jwasanScore * 0.6 + iphyangScore * 0.4).toFixed(1));

    return {
      earth: b.hanja,
      direction: b.direction,
      heaven: p.heaven,
      general: p.general,
      sixYao: p.sixYao,
      sha: checkShaOnBranch(p.heaven),
      jwasanComp,
      iphyangComp,
      jwasanScore,
      iphyangScore,
      totalScore,
      grade: totalScore >= 2 ? "대길(大吉)" : totalScore >= 0.5 ? "길(吉)" : totalScore <= -2 ? "흉(凶)" : "평(平)",
    };
  });

  return {
    meta: {
      yearGanzhi,
      monthGanzhi,
      dayGanzhi,
      hourGanzhi,
      dayStem,
      dayBranch,
      monthBranch,
      yearBranch,
      woljang: woljangBranch,
      jeomsi: jeomsiBranch,
      isDaytime,
      isGeneralForward,
      sunsu: sunsuGz.hanja,
      gongmangBranches,
      byeongbuBranch,
      paswaeBranch,
      wolyeomBranch,
      nyeonmyeong,
      nyeonmyeongSangsin,
    },
    palaces,
    lessons,
    transmissions,
    classInfo: {
      key: classKey,
      ...NINE_CLASSES_META[classKey],
      subType,
    },
    yukcheo,
    eightGates,
    interpretation,
    directionalAnalysis,
  };
}

// 구종십과 조식 알고리즘
function solveThreeTransmissions({
  dayStem,
  dayBranch,
  woljangBranch,
  jeomsiBranch,
  parasitic,
  lessons,
  sangsin,
  earthUnder,
}) {
  const dayPolarity = STEM_MAP[dayStem].polarity;
  const isYangDay = dayPolarity === "양";

  // Helper: 적극법으로 초전 산출 (중심/원수/지일/섭해)
  const resolveByJeokgeuk = () => {
    const hajeok = lessons.filter((l) => l.isHajeoksang);
    const sanggeuk = lessons.filter((l) => l.isSanggeukha);

    if (hajeok.length === 1) {
      return { chogeon: hajeok[0].upper, classKey: "중심과", subType: "하적상 1곳", triggerSourceLesson: [hajeok[0].id] };
    }
    if (hajeok.length === 0 && sanggeuk.length === 1) {
      return { chogeon: sanggeuk[0].upper, classKey: "원수과", subType: "상극하 1곳", triggerSourceLesson: [sanggeuk[0].id] };
    }

    const candidates = hajeok.length >= 2 ? hajeok : sanggeuk;
    if (candidates.length === 0) return null;

    // 중복 상신 제거 (동일한 상신이 여러 과에 뜬 경우)
    const uniqueByUpper = [];
    const seenUpper = new Set();
    for (const c of candidates) {
      if (!seenUpper.has(c.upper)) {
        seenUpper.add(c.upper);
        uniqueByUpper.push(c);
      }
    }

    if (uniqueByUpper.length === 1) {
      const key = hajeok.length >= 2 ? "중심과" : "원수과";
      return { chogeon: uniqueByUpper[0].upper, classKey: key, subType: "중복 상신 단일화", triggerSourceLesson: candidates.map((c) => c.id) };
    }

    // 지일과 / 비용과: 일간과 음양이 같은(相比) 상신이 정확히 1개일 때
    const samePolarity = uniqueByUpper.filter((c) => BRANCH_MAP[c.upper].polarity === dayPolarity);
    if (samePolarity.length === 1 && samePolarity.length < uniqueByUpper.length) {
      return {
        chogeon: samePolarity[0].upper,
        classKey: "지일과",
        subType: `비용(${dayPolarity}간 상비)`,
        triggerSourceLesson: [samePolarity[0].id],
      };
    }

    // 섭해과: 1단계 섭해 심천 -> 2단계 견기(사맹) -> 3단계 찰미(사중) -> 4단계 철하/복등
    const scored = uniqueByUpper.map((c) => {
      const upperEl = getElement(c.upper);
      const startEarth = c.id === 1 ? parasitic : c.lower;
      const startIdx = BRANCH_MAP[startEarth].index;
      const homeIdx = BRANCH_MAP[c.upper].index;
      const steps = mod(startIdx - homeIdx, 12);

      let depth = 0;
      for (let s = 0; s <= steps; s++) {
        const eBranch = EARTHLY_BRANCHES[mod(homeIdx + s, 12)].hanja;
        const eEl = getElement(eBranch);
        if (FIVE_ELEMENTS_RELATIONS[eEl].controls === upperEl) depth += 1;
        // 해당 지반에 기궁하는 천간으로부터 극을 당하는 횟수 포함
        for (const st of HEAVENLY_STEMS) {
          if (st.parasiticPalace === eBranch && FIVE_ELEMENTS_RELATIONS[st.element].controls === upperEl) {
            depth += 1;
          }
        }
      }

      const earthType = BRANCH_MAP[startEarth].type;
      const typeRank = earthType === "사맹" ? 3 : earthType === "사중" ? 2 : 1;
      return { lesson: c, depth, typeRank, earthType };
    });

    const maxDepth = Math.max(...scored.map((s) => s.depth));
    let top = scored.filter((s) => s.depth === maxDepth);
    if (top.length === 1) {
      return { chogeon: top[0].lesson.upper, classKey: "섭해과", subType: `섭해심천(${maxDepth}회)`, triggerSourceLesson: [top[0].lesson.id] };
    }

    const maxRank = Math.max(...top.map((s) => s.typeRank));
    top = top.filter((s) => s.typeRank === maxRank);
    if (top.length === 1) {
      const subName = maxRank === 3 ? "견기격(사맹)" : "찰미격(사중)";
      return { chogeon: top[0].lesson.upper, classKey: "섭해과", subType: subName, triggerSourceLesson: [top[0].lesson.id] };
    }

    // 4단계 철하격/복등격: 양일 1과, 음일 3과
    const fallbackId = isYangDay ? 1 : 3;
    const chosen = top.find((t) => t.lesson.id === fallbackId) || top[0];
    return {
      chogeon: chosen.lesson.upper,
      classKey: "섭해과",
      subType: isYangDay ? "철하격(양일 1과)" : "복등격(음일 3과)",
      triggerSourceLesson: [chosen.lesson.id],
    };
  };

  // 9. 복음과 (월장 == 점시)
  if (woljangBranch === jeomsiBranch) {
    const jeok = resolveByJeokgeuk();
    let chogeon;
    let subType;
    let triggerSourceLesson;
    if (jeok) {
      chogeon = jeok.chogeon;
      subType = `유극복음 (${jeok.classKey})`;
      triggerSourceLesson = jeok.triggerSourceLesson;
    } else {
      chogeon = isYangDay ? lessons[0].upper : lessons[2].upper;
      subType = isYangDay ? "무극복음 양일(1과)" : "무극복음 음일(3과)";
      triggerSourceLesson = [isYangDay ? 1 : 3];
    }

    let jungjeon;
    if (!isSelfPunishment(chogeon)) {
      jungjeon = getDirectedPunishmentNext(chogeon);
    } else {
      jungjeon = chogeon === lessons[0].upper ? lessons[2].upper : lessons[0].upper;
    }

    let maljeon;
    if ((chogeon === "子" && jungjeon === "卯") || (chogeon === "卯" && jungjeon === "子")) {
      maljeon = BRANCH_MAP[jungjeon].clash;
    } else if (!isSelfPunishment(jungjeon)) {
      maljeon = getDirectedPunishmentNext(jungjeon);
    } else {
      maljeon = BRANCH_MAP[jungjeon].clash;
    }

    return { chogeon, jungjeon, maljeon, classKey: "복음과", subType, triggerSourceLesson };
  }

  // 10. 반음과 (월장 == clash(점시))
  if (woljangBranch === BRANCH_MAP[jeomsiBranch].clash) {
    const jeok = resolveByJeokgeuk();
    if (jeok) {
      const jungjeon = sangsin(jeok.chogeon);
      const maljeon = sangsin(jungjeon);
      return {
        chogeon: jeok.chogeon,
        jungjeon,
        maljeon,
        classKey: "반음과",
        subType: `유극반음 (${jeok.classKey})`,
        triggerSourceLesson: jeok.triggerSourceLesson,
      };
    }
    const chogeon = getYeokma(dayBranch);
    return {
      chogeon,
      jungjeon: lessons[2].upper,
      maljeon: lessons[0].upper,
      classKey: "반음과",
      subType: "정란사/무극반음 (일지 역마 발용)",
      triggerSourceLesson: [],
    };
  }

  // 1~4. 적극법 (중심/원수/지일/섭해)
  const jeok = resolveByJeokgeuk();
  if (jeok) {
    const jungjeon = sangsin(jeok.chogeon);
    const maljeon = sangsin(jungjeon);
    return { ...jeok, jungjeon, maljeon };
  }

  // 8. 팔전과 (기궁 == 일지)
  if (parasitic === dayBranch) {
    const baseIdx = isYangDay ? BRANCH_MAP[lessons[0].upper].index : BRANCH_MAP[lessons[3].upper].index;
    const chogeon = isYangDay
      ? EARTHLY_BRANCHES[mod(baseIdx + 2, 12)].hanja
      : EARTHLY_BRANCHES[mod(baseIdx - 2, 12)].hanja;
    return {
      chogeon,
      jungjeon: lessons[0].upper,
      maljeon: lessons[0].upper,
      classKey: "팔전과",
      subType: isYangDay ? "양일(순삼위)" : "음일(역삼위)",
      triggerSourceLesson: [isYangDay ? 1 : 4],
    };
  }

  // 5. 요극과 (일간 vs 2·3·4과 상신)
  const dayStemEl = STEM_MAP[dayStem].element;
  const targetLessons = [lessons[1], lessons[2], lessons[3]];
  const hoshi = targetLessons.filter((l) => FIVE_ELEMENTS_RELATIONS[getElement(l.upper)].controls === dayStemEl);
  const tansa = targetLessons.filter((l) => FIVE_ELEMENTS_RELATIONS[dayStemEl].controls === getElement(l.upper));

  const yogeukPool = hoshi.length > 0 ? hoshi : tansa;
  if (yogeukPool.length > 0) {
    const subPrefix = hoshi.length > 0 ? "호시격(상신이 일간을 극)" : "탄사격(일간이 상신을 극)";
    const chosen = yogeukPool.find((l) => BRANCH_MAP[l.upper].polarity === dayPolarity) || yogeukPool[0];
    const chogeon = chosen.upper;
    const jungjeon = sangsin(chogeon);
    const maljeon = sangsin(jungjeon);
    return {
      chogeon,
      jungjeon,
      maljeon,
      classKey: "요극과",
      subType: subPrefix,
      triggerSourceLesson: [chosen.id],
    };
  }

  // 6. 묘성과 vs 7. 별책과 (4과 중복 여부 판별)
  const uniqueLessons = new Set(lessons.map((l) => `${l.lower}:${l.upper}`));
  if (uniqueLessons.size === 4) {
    // 묘성과
    if (isYangDay) {
      const chogeon = sangsin("酉");
      return {
        chogeon,
        jungjeon: lessons[2].upper,
        maljeon: lessons[0].upper,
        classKey: "묘성과",
        subType: "호시격(양일)",
        triggerSourceLesson: [],
      };
    }
    const chogeon = earthUnder("酉");
    return {
      chogeon,
      jungjeon: lessons[0].upper,
      maljeon: lessons[2].upper,
      classKey: "묘성과",
      subType: "동사엄목격(음일)",
      triggerSourceLesson: [],
    };
  }

  // 7. 별책과 / 불비과
  const chogeon = isYangDay
    ? sangsin(STEM_MAP[STEM_MAP[dayStem].combineStem].parasiticPalace)
    : getNextInThreeHarmony(dayBranch);

  return {
    chogeon,
    jungjeon: lessons[0].upper,
    maljeon: lessons[0].upper,
    classKey: "별책과",
    subType: isYangDay ? "양일(간합상신)" : "음일(지전삼합)",
    triggerSourceLesson: [],
  };
}
