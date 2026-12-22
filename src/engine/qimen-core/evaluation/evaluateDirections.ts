import jinjeonQimen from '../../../data/qimen/jinjeon-qimen.json';
import type { AuspiciousGrade, DirectionEval, PalaceData, PurposeId, QimenBoard } from '../types';
import { PALACE_META } from '../qimen/plotBoard';
import { getPalaceStates } from './geumhamAndStates';

// 구궁 -> 선천괘 매핑 (지리 64괘용)
const PALACE_TO_XIANTIAN_TRIGRAM: Record<number, string> = {
  1: '坤',
  2: '巽',
  3: '離',
  4: '兌',
  6: '艮',
  7: '坎',
  8: '震',
  9: '乾',
};

const STAR_HOME_PALACE: Record<string, number> = {
  天蓬: 1,
  天芮: 2,
  天沖: 3,
  天輔: 4,
  天禽: 5,
  天心: 6,
  天柱: 7,
  天任: 8,
  天英: 9,
};

const GATE_HOME_PALACE: Record<string, number> = {
  休門: 1,
  死門: 2,
  傷門: 3,
  杜門: 4,
  開門: 6,
  驚門: 7,
  生門: 8,
  景門: 9,
};

function stripDunGap(stem: string): string {
  // '戊(甲)' -> '甲' 또는 '戊' (기가백격 조회용)
  if (stem.includes('(甲)')) return '甲';
  return stem.slice(0, 1);
}

function gradeToScore(grade: string | null | undefined): number {
  switch (grade) {
    case '대길':
      return 92;
    case '길':
      return 78;
    case '소길':
      return 66;
    case '평':
    case '보통':
      return 50;
    case '소흉':
      return 34;
    case '흉':
      return 22;
    case '대흉':
      return 8;
    default:
      return 50;
  }
}

function scoreToGrade(score: number): {
  grade: AuspiciousGrade;
  colorHex: string;
  bgHex: string;
} {
  if (score >= 78) {
    return { grade: '대길', colorHex: '#1B5E20', bgHex: 'rgba(27, 94, 32, 0.22)' };
  }
  if (score >= 60) {
    return { grade: '소길', colorHex: '#2E7D32', bgHex: 'rgba(76, 175, 80, 0.18)' };
  }
  if (score >= 42) {
    return { grade: '평', colorHex: '#6D4C41', bgHex: 'rgba(141, 110, 99, 0.15)' };
  }
  if (score >= 25) {
    return { grade: '소흉', colorHex: '#E65100', bgHex: 'rgba(255, 152, 0, 0.22)' };
  }
  return { grade: '대흉', colorHex: '#B71C1C', bgHex: 'rgba(211, 47, 47, 0.24)' };
}

function normalizeSpiritForLookup(spirit: string | null): string | null {
  if (spirit === '白虎') return '勾陳';
  if (spirit === '玄武') return '朱雀';
  return spirit;
}

function matchCondition(when: Record<string, any>, p: PalaceData): boolean {
  const h = stripDunGap(p.heaven);
  const e = stripDunGap(p.earth);
  if (when.heaven && when.heaven !== h) return false;
  if (when.earth && when.earth !== e) return false;
  if (when.gate && when.gate !== p.gate) return false;
  if (when.spirit && when.spirit !== normalizeSpiritForLookup(p.spirit)) return false;
  if (when.star && when.star !== p.star) return false;
  if (when.palace && when.palace !== p.palace) return false;
  return true;
}

export function evaluatePalace(
  p: PalaceData,
  purpose: PurposeId,
  targetGanzhi = ''
): DirectionEval {
  const stemPairs = jinjeonQimen.lookups.stemPairs as Record<string, any>;
  const hexagrams = jinjeonQimen.lookups.hexagrams as Record<string, any>;
  const humanRows = jinjeonQimen.lookups.humanAffairs.rows as Record<string, string[]>;

  // 1. 천문 (70%)
  const hStem = stripDunGap(p.heaven);
  const eStem = stripDunGap(p.earth);
  const spKey = `${hStem}${eStem}`;
  const spAltKey = `${p.heaven.slice(0, 1)}${p.earth.slice(0, 1)}`;
  const stemPair = stemPairs[spKey] ?? stemPairs[spAltKey] ?? null;
  const tianwenScore = gradeToScore(stemPair?.grade);

  // 2. 지리 (20%): 구성 본궁 선천괘(상) + 팔문 본궁 선천괘(하)
  const starHome = STAR_HOME_PALACE[p.star];
  const gateHome = p.gate ? GATE_HOME_PALACE[p.gate] : undefined;
  const upperTri = starHome ? PALACE_TO_XIANTIAN_TRIGRAM[starHome] : undefined;
  const lowerTri = gateHome ? PALACE_TO_XIANTIAN_TRIGRAM[gateHome] : undefined;
  const hexKey = upperTri && lowerTri ? `${upperTri}${lowerTri}` : '';
  const hexagram = hexKey ? hexagrams[hexKey] ?? null : null;
  const diliScore = hexagram ? gradeToScore(hexagram.grade) : 50;

  // 3. 인사 (10%): 팔신 × 자백구성
  let humanAffairDesc: string | null = null;
  let renshiScore = 50;
  const lookupSpirit = normalizeSpiritForLookup(p.spirit);
  if (lookupSpirit && humanRows[lookupSpirit]) {
    const colIdx = Math.max(0, Math.min(8, p.purpleWhite - 1));
    humanAffairDesc = humanRows[lookupSpirit][colIdx] ?? null;
    renshiScore = gradeToScore(humanAffairDesc);
  }

  let totalScore = tianwenScore * 0.7 + diliScore * 0.2 + renshiScore * 0.1;

  // 4. 사십격(길격 16 / 흉격 24) 매칭
  const favorableMatches: string[] = [];
  for (const pat of jinjeonQimen.patterns.favorable as any[]) {
    if (pat.variants?.some((v: any) => v.when && matchCondition(v.when, p))) {
      favorableMatches.push(`${pat.name}(${pat.ko})`);
    }
  }
  const adverseMatches: string[] = [];
  for (const pat of jinjeonQimen.patterns.adverse as any[]) {
    if (pat.variants?.some((v: any) => v.when && matchCondition(v.when, p))) {
      adverseMatches.push(`${pat.name}(${pat.ko})`);
    }
  }

  // 명징투파 14길격 간이 매칭 (삼길문 + 삼기/길신)
  const tupaPatterns: string[] = [];
  const isSamgi = ['乙', '丙', '丁'].includes(hStem);
  const isGilmun = p.gate === '開門' || p.gate === '休門' || p.gate === '生門';
  if (isSamgi && isGilmun) {
    tupaPatterns.push('삼기득길문');
  }
  if (p.spirit === '直符' && isGilmun) {
    tupaPatterns.push('직부길문');
  }
  if (hStem === '丙' && eStem === '甲' && isGilmun) {
    tupaPatterns.push('비조질혈');
  }

  // 길흉 격국 가감점
  totalScore += favorableMatches.length * 10;
  totalScore += tupaPatterns.length * 6;
  totalScore -= adverseMatches.length * 14;

  // 궁 특수 상태 (공망, 문박, 입묘)
  const palaceStates = targetGanzhi
    ? getPalaceStates(targetGanzhi, p.palace, p.gate, hStem)
    : [];
  if (palaceStates.includes('공망')) totalScore -= 10;
  if (palaceStates.includes('문박')) totalScore -= 8;
  if (palaceStates.includes('입묘')) totalScore -= 5;

  // 5. 목적별 용신 가산점
  let purposeBonus = false;
  if (purpose !== 'general') {
    const prof = (jinjeonQimen.purposes.primary as any[]).find((x) => x.purpose === purpose);
    if (prof) {
      if (prof.stem && hStem === prof.stem) {
        totalScore += 8;
        purposeBonus = true;
      }
      if (prof.gate && p.gate === prof.gate) {
        totalScore += 8;
        purposeBonus = true;
      }
      if (prof.spirit && p.spirit === prof.spirit) {
        totalScore += 5;
        purposeBonus = true;
      }
    }
  }

  const clampedScore = Math.max(0, Math.min(100, Math.round(totalScore)));
  const { grade, colorHex, bgHex } = scoreToGrade(clampedScore);

  const parts: string[] = [];
  if (stemPair) parts.push(`${stemPair.name}(${stemPair.grade})`);
  if (p.gate) parts.push(p.gate);
  if (favorableMatches.length > 0) parts.push(`길격: ${favorableMatches[0]}`);
  if (adverseMatches.length > 0) parts.push(`주의: ${adverseMatches[0]}`);

  return {
    palace: p.palace,
    trigram: PALACE_META[p.palace].trigram,
    directionKo: PALACE_META[p.palace].directionKo,
    grade,
    score: clampedScore,
    colorHex,
    bgHex,
    stemPairName: stemPair ? `${stemPair.name} (${stemPair.reading})` : null,
    stemPairGrade: stemPair?.grade ?? null,
    hexagramName: hexagram ? `${hexagram.nameHanja} (${hexagram.nameKo})` : null,
    hexagramGrade: hexagram?.grade ?? null,
    humanAffairDesc,
    favorableMatches,
    adverseMatches,
    tupaPatterns,
    palaceStates,
    purposeBonus,
    summary: parts.join(' · ') || '보통 방위',
  };
}

export function evaluateBoardDirections(
  board: QimenBoard,
  purpose: PurposeId = 'general'
): Record<number, DirectionEval> {
  const result: Record<number, DirectionEval> = {};
  for (const pNum of [1, 2, 3, 4, 6, 7, 8, 9]) {
    result[pNum] = evaluatePalace(board.palaces[pNum], purpose, board.targetGanzhi);
  }
  return result;
}
