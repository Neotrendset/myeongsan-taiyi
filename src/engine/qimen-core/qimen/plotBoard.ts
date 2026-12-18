import type { BoardType, PalaceData, PillarUnit, QimenBoard } from '../types';
import { mod } from '../calendar/jinjeonCalendar';

const STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];

const SAMGI_YUKEUI = ['戊', '己', '庚', '辛', '壬', '癸', '丁', '丙', '乙'];
const SIX_JIA_LEADERS: Record<string, string> = {
  甲子: '戊',
  甲戌: '己',
  甲申: '庚',
  甲午: '辛',
  甲辰: '壬',
  甲寅: '癸',
};

const CLOCKWISE_RING = [1, 8, 3, 4, 9, 2, 7, 6];
const COUNTER_CLOCKWISE_RING = [1, 6, 7, 2, 9, 4, 3, 8];

const EIGHT_SPIRITS = ['直符', '騰蛇', '太陰', '六合', '勾陳', '朱雀', '九地', '九天'];

const HOME_STAR: Record<number, string> = {
  1: '天蓬',
  8: '天任',
  3: '天沖',
  4: '天輔',
  9: '天英',
  2: '天芮',
  7: '天柱',
  6: '天心',
  5: '天禽',
};

const TUPA_CLOCKWISE_STARS = ['天輔', '天芮', '天心', '天柱', '天沖', '天禽', '天蓬', '天英'];

const HOME_GATE: Record<number, string> = {
  1: '休門',
  8: '生門',
  3: '傷門',
  4: '杜門',
  9: '景門',
  2: '死門',
  7: '驚門',
  6: '開門',
};

const CLOCKWISE_GATES = ['休門', '生門', '傷門', '杜門', '景門', '死門', '驚門', '開門'];

export const PALACE_META: Record<number, { trigram: string; directionKo: string }> = {
  1: { trigram: '坎', directionKo: '북' },
  8: { trigram: '艮', directionKo: '북동' },
  3: { trigram: '震', directionKo: '동' },
  4: { trigram: '巽', directionKo: '남동' },
  9: { trigram: '離', directionKo: '남' },
  2: { trigram: '坤', directionKo: '남서' },
  7: { trigram: '兌', directionKo: '서' },
  6: { trigram: '乾', directionKo: '북서' },
  5: { trigram: '中', directionKo: '중앙' },
};

/**
 * 60갑자 인덱스 및 순수(부두간지/부두천간) 계산
 */
export function getLeaderInfo(ganzhi: string): {
  idx60: number;
  leaderGanzhi: string;
  leaderStem: string;
  offsetFromLeader: number;
} {
  const sIdx = STEMS.indexOf(ganzhi[0]);
  const bIdx = BRANCHES.indexOf(ganzhi[1]);
  const idx60 = mod(6 * sIdx - 5 * bIdx, 60);
  const offsetFromLeader = mod(idx60, 10);
  const leaderIdx = idx60 - offsetFromLeader;
  const leaderGanzhi = STEMS[mod(leaderIdx, 10)] + BRANCHES[mod(leaderIdx, 12)];
  const leaderStem = SIX_JIA_LEADERS[leaderGanzhi] ?? '戊';
  return { idx60, leaderGanzhi, leaderStem, offsetFromLeader };
}

/**
 * 명징투파 기문둔갑 포국 엔진 (7단계)
 */
export function plotQimenBoard(params: {
  unit: PillarUnit;
  boardType: BoardType;
  dun: '양둔' | '음둔';
  guksu: number;
  ninePalaceCenter: number;
  targetGanzhi: string;
}): QimenBoard {
  const { unit, boardType, dun, guksu, ninePalaceCenter, targetGanzhi } = params;
  const isYang = dun === '양둔';
  const { leaderGanzhi, leaderStem, offsetFromLeader } = getLeaderInfo(targetGanzhi);

  // 기궁 처리: 양곤음간 (양둔->2, 음둔->8)
  const resolveCenter = (p: number) => (p === 5 ? (isYang ? 2 : 8) : p);

  // Step 1: 지반 포국
  const earthRaw: Record<number, string> = {};
  for (let idx = 0; idx < 9; idx++) {
    const palace = isYang
      ? mod(guksu - 1 + idx, 9) + 1
      : mod(guksu - 1 - idx, 9) + 1;
    earthRaw[palace] = SAMGI_YUKEUI[idx];
  }

  // 부두천간 궁 & 해당천간 궁
  const rawTargetStem = targetGanzhi[0] === '甲' ? leaderStem : targetGanzhi[0];
  let leaderRawPalace = 1;
  let targetRawPalace = 1;
  for (let p = 1; p <= 9; p++) {
    if (earthRaw[p] === leaderStem) leaderRawPalace = p;
    if (earthRaw[p] === rawTargetStem) targetRawPalace = p;
  }
  const leaderPalace = resolveCenter(leaderRawPalace);
  const targetPalace = resolveCenter(targetRawPalace);

  // Step 2 & 3: 천반 회전 + 둔갑법 (부두천간을 '甲'으로 표기)
  const formatStem = (s: string) => (s === leaderStem ? `${s}(甲)` : s);
  const earth: Record<number, string> = {};
  for (let p = 1; p <= 9; p++) {
    earth[p] = formatStem(earthRaw[p]);
  }

  const leaderRingIdx = CLOCKWISE_RING.indexOf(leaderPalace);
  const targetRingIdx = CLOCKWISE_RING.indexOf(targetPalace);
  const ringShift = mod(targetRingIdx - leaderRingIdx, 8);

  const heaven: Record<number, string> = { 5: earth[5] };
  for (let i = 0; i < 8; i++) {
    const dstPalace = CLOCKWISE_RING[i];
    const srcPalace = CLOCKWISE_RING[mod(i - ringShift, 8)];
    heaven[dstPalace] = earth[srcPalace];
  }

  // Step 4: 팔신 포국
  const spirit: Record<number, string | null> = { 5: null };
  const spiritRing = isYang ? CLOCKWISE_RING : COUNTER_CLOCKWISE_RING;
  const spiritStartIdx = spiritRing.indexOf(targetPalace);
  for (let i = 0; i < 8; i++) {
    spirit[spiritRing[mod(spiritStartIdx + i, 8)]] = EIGHT_SPIRITS[i];
  }

  // Step 5: 구성 포국 (중궁 5는 天任 잔류, 외곽은 tupa_clockwise_ring_stars 순환)
  const star: Record<number, string> = { 5: '天任' };
  const jikbuStar = HOME_STAR[leaderPalace];
  const starArrIdx = TUPA_CLOCKWISE_STARS.indexOf(jikbuStar);
  const starPalaceIdx = CLOCKWISE_RING.indexOf(targetPalace);
  for (let i = 0; i < 8; i++) {
    star[CLOCKWISE_RING[mod(starPalaceIdx + i, 8)]] =
      TUPA_CLOCKWISE_STARS[mod(starArrIdx + i, 8)];
  }

  // Step 6: 팔문 포국
  const gate: Record<number, string | null> = { 5: null };
  const jiksaGate = HOME_GATE[leaderPalace];
  const jiksaDestRaw = isYang
    ? mod(leaderRawPalace - 1 + offsetFromLeader, 9) + 1
    : mod(leaderRawPalace - 1 - offsetFromLeader, 9) + 1;
  const jiksaDest = resolveCenter(jiksaDestRaw);
  const gateArrIdx = CLOCKWISE_GATES.indexOf(jiksaGate);
  const gatePalaceIdx = CLOCKWISE_RING.indexOf(jiksaDest);
  for (let i = 0; i < 8; i++) {
    gate[CLOCKWISE_RING[mod(gatePalaceIdx + i, 8)]] =
      CLOCKWISE_GATES[mod(gateArrIdx + i, 8)];
  }

  // Step 7: 자백구성 포국 (중궁 5에 구궁수 배치 후 낙서 순행 +1)
  const purpleWhite: Record<number, number> = {};
  for (let p = 1; p <= 9; p++) {
    const offset = mod(p - 5, 9);
    purpleWhite[p] = mod(ninePalaceCenter - 1 + offset, 9) + 1;
  }

  const palaces: Record<number, PalaceData> = {};
  for (let p = 1; p <= 9; p++) {
    palaces[p] = {
      palace: p,
      trigram: PALACE_META[p].trigram,
      directionKo: PALACE_META[p].directionKo,
      earth: earth[p],
      heaven: heaven[p],
      spirit: spirit[p],
      star: star[p],
      gate: gate[p],
      purpleWhite: purpleWhite[p],
    };
  }

  return {
    unit,
    boardType,
    dun,
    guksu,
    ninePalaceCenter,
    targetGanzhi,
    leaderGanzhi,
    leaderStem,
    palaces,
  };
}
