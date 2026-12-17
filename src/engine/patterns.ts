import patternRules from '../../data/pattern_rules.json';
import type { DetectedPattern, SpiritPlacement, ThreeCounts } from '../types/taiyi';
import { getOppositePalace, isAdjacentPalace } from './math';

type PatternRule = {
  id: string;
  nameKr: string;
  nameHanja: string;
  polarity: '吉' | '凶' | '注意';
  summary: string;
  description: string;
  source: string;
};

const RULES = patternRules as PatternRule[];

const EXTRA_RULES: Record<string, PatternRule> = {
  guan: {
    id: 'guan',
    nameKr: '관(關)',
    nameHanja: '關',
    polarity: '凶',
    summary: '주객 장수 동궁 대치',
    description: '주대장과 객대장이 동일 궁에 놓여 서로 길을 막고 대치하는 형국입니다.',
    source: '太乙金鏡式經 卷三',
  },
  dui: {
    id: 'dui',
    nameKr: '대(對)',
    nameHanja: '對',
    polarity: '注意',
    summary: '문창과 태을 충궁 대립',
    description: '문창(주목)이 태을의 정반대 충궁에 위치하여 주체와 중심 질서가 마주보는 관계입니다.',
    source: '太乙金鏡式經 卷三',
  },
  siguoguo: {
    id: 'siguoguo',
    nameKr: '사곽고(四郭固)',
    nameHanja: '四郭固',
    polarity: '注意',
    summary: '동궁·관(關) 복합 고착',
    description: '주객 장수 동궁(關)과 수(囚)가 복합되어 판세가 쉽게 움직이지 않고 고착됩니다.',
    source: '太乙金鏡式經 卷三',
  },
  siguodu: {
    id: 'siguodu',
    nameKr: '사곽두(四郭杜)',
    nameHanja: '四郭杜',
    polarity: '凶',
    summary: '주객 장수·참장 복합 차단',
    description: '주대장과 객대장이 동궁(關)을 이루고 객참장이 문창과 겹쳐 소통과 진출이 막히는 복합 격국입니다.',
    source: '太乙金鏡式經 卷三',
  },
};

function makePattern(id: string, reason: string): DetectedPattern {
  const rule = RULES.find((r) => r.id === id) ?? EXTRA_RULES[id] ?? RULES[0];
  return {
    ...rule,
    reason,
  };
}

export function detectPatterns(params: {
  taiyiPalace: number;
  spirits: SpiritPlacement[];
  counts: ThreeCounts;
}): DetectedPattern[] {
  const { taiyiPalace, spirits, counts } = params;
  const wenchang = spirits.find((s) => s.id === 'wenchang')!;
  const shiji = spirits.find((s) => s.id === 'shiji')!;
  const oppositeTaiyi = getOppositePalace(taiyiPalace);

  const detected: DetectedPattern[] = [];

  // 1. 수(囚): 문창 또는 주객 대장·참장이 태을과 동궁
  const isPrison =
    wenchang.palace === taiyiPalace ||
    counts.hostGeneral === taiyiPalace ||
    counts.guestGeneral === taiyiPalace;
  if (isPrison) {
    detected.push(makePattern('qiu', `문창 또는 장수가 태을(${taiyiPalace}궁)과 동궁하여 수(囚) 성립`));
  }

  // 2. 엄(掩): 시격이 태을궁에 임함
  if (shiji.palace === taiyiPalace) {
    detected.push(makePattern('yan', `시격(${shiji.palace}궁)이 태을(${taiyiPalace}궁)에 직접 임하여 엄(掩) 성립`));
  }

  // 3. 박(迫): 문창 또는 시격이 태을 인접 궁에 근접
  if (isAdjacentPalace(wenchang.palace, taiyiPalace) || isAdjacentPalace(shiji.palace, taiyiPalace)) {
    const adj = isAdjacentPalace(shiji.palace, taiyiPalace) ? `시격(${shiji.palace}궁)` : `문창(${wenchang.palace}궁)`;
    detected.push(makePattern('po', `${adj}이 태을(${taiyiPalace}궁)의 인접 궁에 근접하여 박(迫) 성립`));
  }

  // 4. 격(格): 객목(시격) 또는 객장이 태을과 대궁(충궁)
  if (shiji.palace === oppositeTaiyi || counts.guestGeneral === oppositeTaiyi) {
    detected.push(makePattern('ge_oppose', `상대 세력이 태을(${taiyiPalace}궁)의 정반대 충궁(${oppositeTaiyi}궁)에 위치하여 격(格) 성립`));
  }

  // 5. 대(對): 문창과 태을이 대궁(충궁)
  if (wenchang.palace === oppositeTaiyi) {
    detected.push(makePattern('dui', `문창(${wenchang.palace}궁)이 태을(${taiyiPalace}궁)의 대궁(${oppositeTaiyi}궁)에 위치하여 대(對) 성립`));
  }

  // 6. 관(關): 주대장과 객대장이 동일 궁
  const isGuan = counts.hostGeneral === counts.guestGeneral;
  if (isGuan) {
    detected.push(makePattern('guan', `주대장과 객대장이 모두 ${counts.hostGeneral}궁에 모여 관(關) 성립`));
  }

  // 7. 격(擊): 시격 인접 충돌 또는 주객 장수 충돌
  if (isAdjacentPalace(shiji.palace, taiyiPalace) || isGuan) {
    detected.push(
      makePattern(
        'ji_strike',
        isGuan ? `주객 장수가 ${counts.hostGeneral}궁에서 정면 충돌` : `시격(${shiji.palace}궁)이 태을 인접 위에서 타격`
      )
    );
  }

  // 8. 협(挾): 문창과 시격이 태을의 양쪽 인접 궁에 동시에 배치
  if (isAdjacentPalace(wenchang.palace, taiyiPalace) && isAdjacentPalace(shiji.palace, taiyiPalace) && wenchang.palace !== shiji.palace) {
    detected.push(makePattern('xie', `문창(${wenchang.palace}궁)과 시격(${shiji.palace}궁)이 태을(${taiyiPalace}궁) 양측에 배치`));
  }

  // 9. 복합 격국: 사곽고(四郭固) / 사곽두(四郭杜)
  if (isGuan && isPrison) {
    detected.push(makePattern('siguoguo', `관(關·${counts.hostGeneral}궁)과 수(囚·${taiyiPalace}궁)가 겹쳐 사곽고 성립`));
  }
  if (isGuan && counts.guestViceGeneral === wenchang.palace) {
    detected.push(makePattern('siguodu', `주객 장수 동궁(關)과 객참장(${counts.guestViceGeneral}궁)·문창 동궁이 겹쳐 사곽두 성립`));
  }

  // 10. 제(提): 장수가 중궁(5궁)에 갇힘
  if (counts.hostGeneral === 5 || counts.guestGeneral === 5) {
    detected.push(makePattern('ti', `장수(${counts.hostGeneral === 5 ? '주장' : '객장'})가 중궁(5궁)에 갇혀 견제 작용`));
  }

  // 11. 구발(具發) / 고(固) / 두(杜)
  if (counts.hostHarmony === '和' && counts.guestHarmony === '和') {
    detected.push(makePattern('jufa', `주산(${counts.hostCount})과 객산(${counts.guestCount})이 모두 삼재수 화(和)를 이룸`));
  }
  if (counts.hostHarmony === '和' && detected.filter((d) => d.polarity === '凶').length <= 1) {
    detected.push(makePattern('gu', `주산이 화(和)를 이루고 기반이 견고하여 고(固) 성립`));
  }
  if (counts.hostHarmony === '不和' && counts.guestHarmony === '不和') {
    detected.push(makePattern('du_block', `주산(${counts.hostCount})·객산(${counts.guestCount}) 모두 불화(不和)하여 흐름이 막힘`));
  }

  return detected;
}
