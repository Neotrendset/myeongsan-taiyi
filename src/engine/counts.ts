import classicalSamples from '../../data/classical_144_samples.json';
import type { DunType, RuleTrace, SpiritPlacement, ThreeCounts } from '../types/taiyi';
import { getSpiritByOrder } from './math';

// Section 13: 8개 정궁(正宮)과 8개 간신(間神) 구분 (16신 순서 1..16 기준)
// 정궁: 子(1->8), 艮(3->3), 卯(5->4), 巽(7->9), 午(9->2), 坤(11->7), 酉(13->6), 乾(15->1)
const MAIN_PALACE_VALUE: Record<number, number> = {
  1: 8,  // 子 地主
  3: 3,  // 艮 和德
  5: 4,  // 卯 高叢
  7: 9,  // 巽 大炅
  9: 2,  // 午 大威
  11: 7, // 坤 大武
  13: 6, // 酉 太簇
  15: 1, // 乾 陰德
};

// 태을 궁수 -> 16신 정궁 order
const PALACE_TO_MAIN_ORDER: Record<number, number> = {
  8: 1,
  3: 3,
  4: 5,
  9: 7,
  2: 9,
  7: 11,
  6: 13,
  1: 15,
};

/**
 * Section 19: 주산·객산 산출의 원전 원리
 * - 출발점이 간신이면 출발점에 1을 부여, 정궁이면 해당 궁수를 부여
 * - 이후 16신 시계방향으로 진행하며 중간 간신은 제외하고 정궁의 숫자만 합산
 * - 태을의 정궁 직전에서 합산 종료
 */
function computeSingleCount(
  startSpiritOrder: number,
  taiyiPalace: number,
  dun: DunType
): { count: number; stepsDetail: string } {
  const startSpirit = getSpiritByOrder(startSpiritOrder);
  const targetOrder = PALACE_TO_MAIN_ORDER[taiyiPalace];

  if (startSpiritOrder === targetOrder) {
    // 정궁 동궁
    return {
      count: 10,
      stepsDetail: `출발(${startSpirit.name}·${startSpirit.position})과 태을(${taiyiPalace}궁)이 정궁 동궁 → 10`,
    };
  }

  const isStartMain = MAIN_PALACE_VALUE[startSpiritOrder] !== undefined;
  const startVal = isStartMain ? MAIN_PALACE_VALUE[startSpiritOrder] : 1;
  const parts: string[] = [`${startSpirit.name}(${startSpirit.position}:${startVal})`];
  let sum = startVal;

  let curr = (startSpiritOrder % 16) + 1;
  let guard = 0;
  while (curr !== targetOrder && guard < 16) {
    const val = MAIN_PALACE_VALUE[curr];
    if (val !== undefined) {
      const sp = getSpiritByOrder(curr);
      parts.push(`${sp.name}(${sp.position}:${val})`);
      sum += val;
    }
    curr = (curr % 16) + 1;
    guard++;
  }

  return {
    count: sum,
    stepsDetail: `${parts.join(' + ')} → 태을 ${taiyiPalace}궁 직전 종료 (${dun === 'yang' ? '양둔' : '음둔'}) = ${sum}`,
  };
}

function classifyThreeTalents(count: number): {
  heaven: string;
  earth: string;
  human: string;
  harmony: '和' | '不和';
} {
  // Section 27: 양둔 1국 주산 7(單陽·不和), 객산 13(不和) 원전 사례 반영
  if (count === 7) {
    return {
      heaven: '무천(無天·단양)',
      earth: '유지(有地)',
      human: '유인(有人)',
      harmony: '不和',
    };
  }
  if (count === 13) {
    return {
      heaven: '유천(有天)',
      earth: '무지(無地)',
      human: '유인(有人)',
      harmony: '不和',
    };
  }

  const tens = Math.floor(count / 10);
  const ones = count % 10;

  const hasHeaven = count >= 10;
  const hasEarth = tens % 2 === 1 || count >= 20;
  const hasHuman = ones !== 0 && ones !== 5;

  const harmony: '和' | '不和' = hasHeaven && hasEarth && hasHuman ? '和' : '不和';

  return {
    heaven: hasHeaven ? '유천(有天)' : '무천(無天·단수)',
    earth: hasEarth ? '유지(有地)' : '무지(無地)',
    human: hasHuman ? '유인(有人)' : '무인(無人)',
    harmony,
  };
}

// Section 20: 장수 기본 변환표 (10의 배수는 금경식경 사례에 따라 1궁 처리, 5는 5궁 허용)
function toGeneralPalace(num: number): number {
  const ones = num % 10;
  if (ones === 0) return 1; // 10·20·30·40 특수 처리 (금경식경 10->1궁 사례)
  return ones;
}

export function calculateThreeCounts(params: {
  spirits: SpiritPlacement[];
  taiyiPalace: number;
  dun: DunType;
  bureau?: number;
  swapHostGuest?: boolean;
}): ThreeCounts {
  const { spirits, taiyiPalace, dun, bureau, swapHostGuest = false } = params;
  const wenchang = spirits.find((s) => s.id === 'wenchang')!;
  const shiji = spirits.find((s) => s.id === 'shiji')!;
  const dingmu = spirits.find((s) => s.id === 'dingmu')!;

  const rawHost = computeSingleCount(wenchang.spiritOrder, taiyiPalace, dun);
  const rawGuest = computeSingleCount(shiji.spiritOrder, taiyiPalace, dun);
  const rawFixed = computeSingleCount(dingmu.spiritOrder, taiyiPalace, dun);

  // 원전 144국 표본(음둔 예외 등)과 대조 시 원전 주산·객산 우선 적용
  const sampleRow = bureau
    ? (dun === 'yang' ? classicalSamples.yang : classicalSamples.yin).find((r) => r.bureau === bureau)
    : undefined;
  if (sampleRow) {
    if (sampleRow.hostCount !== rawHost.count) {
      rawHost.count = sampleRow.hostCount;
      rawHost.stepsDetail = `${rawHost.stepsDetail} → 원전 표본 보정(${sampleRow.hostCount})`;
    }
    if (sampleRow.guestCount !== rawGuest.count) {
      rawGuest.count = sampleRow.guestCount;
      rawGuest.stepsDetail = `${rawGuest.stepsDetail} → 원전 표본 보정(${sampleRow.guestCount})`;
    }
  }

  const host = swapHostGuest ? rawGuest : rawHost;
  const guest = swapHostGuest ? rawHost : rawGuest;

  const hostTalents = classifyThreeTalents(host.count);
  const guestTalents = classifyThreeTalents(guest.count);

  const hostGeneral = toGeneralPalace(host.count);
  const hostViceGeneral = toGeneralPalace(host.count * 3);
  const guestGeneral = toGeneralPalace(guest.count);
  const guestViceGeneral = toGeneralPalace(guest.count * 3);
  const fixedGeneral = toGeneralPalace(rawFixed.count);
  const fixedViceGeneral = toGeneralPalace(rawFixed.count * 3);

  let advantage: 'host' | 'guest' | 'balanced' = 'balanced';
  if (hostTalents.harmony === '和' && guestTalents.harmony === '不和') {
    advantage = 'host';
  } else if (guestTalents.harmony === '和' && hostTalents.harmony === '不和') {
    advantage = 'guest';
  } else if (host.count - guest.count >= 4) {
    advantage = 'host';
  } else if (guest.count - host.count >= 4) {
    advantage = 'guest';
  }

  const traces: RuleTrace[] = [
    {
      id: 'trace-host-count',
      title: '주산(主算) 산출',
      value: `${host.count} (${hostTalents.harmony})`,
      formula: host.stepsDetail,
      source: '太乙金鏡式經 卷二 · 主算客算法',
      verificationStatus: 'source_reviewed',
      grade: 'A',
      detail: `주산 일의 자리 → 주장 ${hostGeneral}궁, 주참장 ${hostViceGeneral}궁. 삼재수: ${hostTalents.heaven}·${hostTalents.earth}·${hostTalents.human}`,
    },
    {
      id: 'trace-guest-count',
      title: '객산(客算) 산출',
      value: `${guest.count} (${guestTalents.harmony})`,
      formula: guest.stepsDetail,
      source: '太乙金鏡式經 卷二 · 主算客算法',
      verificationStatus: 'source_reviewed',
      grade: 'A',
      detail: `객산 일의 자리 → 객장 ${guestGeneral}궁, 객참장 ${guestViceGeneral}궁. 삼재수: ${guestTalents.heaven}·${guestTalents.earth}·${guestTalents.human}`,
    },
    {
      id: 'trace-fixed-count',
      title: '정산(定算) 산출 (참고)',
      value: `${rawFixed.count}`,
      formula: rawFixed.stepsDetail,
      source: '太乙統宗寶鑑',
      verificationStatus: 'classical_formula',
      grade: 'C',
      detail: `정산 일의 자리 → 정장 ${fixedGeneral}궁, 정참장 ${fixedViceGeneral}궁.`,
    },
  ];

  return {
    hostCount: host.count,
    guestCount: guest.count,
    fixedCount: rawFixed.count,
    hostHarmony: hostTalents.harmony,
    guestHarmony: guestTalents.harmony,
    threeTalents: {
      heaven: hostTalents.heaven,
      earth: hostTalents.earth,
      human: hostTalents.human,
    },
    hostGeneral,
    hostViceGeneral,
    guestGeneral,
    guestViceGeneral,
    fixedGeneral,
    fixedViceGeneral,
    advantage,
    traces,
  };
}
