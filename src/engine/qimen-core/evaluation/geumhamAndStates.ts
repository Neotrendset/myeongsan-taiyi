import geumhamData from '../../../data/qimen/geumham_okgyeong_qimen.json';
import { getLeaderInfo } from '../qimen/plotBoard';
import type { HourTimingStatus } from '../types';

// 순수(甲子 등)별 공망 지지 -> 해당 궁 매핑
const VOID_PALACES_BY_LEADER: Record<string, number[]> = {
  甲子: [6],       // 戌亥 -> 乾6
  甲戌: [2, 7],    // 申酉 -> 坤2, 兌7
  甲申: [9, 2],    // 午未 -> 離9, 坤2
  甲午: [4],       // 辰巳 -> 巽4
  甲辰: [8, 3],    // 寅卯 -> 艮8, 震3
  甲寅: [1, 8],    // 子丑 -> 坎1, 艮8
};

// 문박(門迫): 팔문의 오행이 궁의 오행을 극하는 경우
const GATE_FORCES_PALACE: Record<string, number[]> = {
  休門: [9],       // 水克火 (離9)
  生門: [1],       // 土克水 (坎1)
  死門: [1],       // 土克水 (坎1)
  傷門: [2, 8],    // 木克土 (坤2, 艮8)
  杜門: [2, 8],    // 木克土 (坤2, 艮8)
  景門: [6, 7],    // 火克金 (乾6, 兌7)
  開門: [3, 4],    // 金克木 (震3, 巽4)
  驚門: [3, 4],    // 金克木 (震3, 巽4)
};

// 천반 천간 입묘(入墓) 궁
const STEM_TOMB_PALACE: Record<string, number> = {
  乙: 2, // 坤(未)
  癸: 2, // 坤(未)
  丙: 6, // 乾(戌)
  戊: 6, // 乾(戌)
  丁: 8, // 艮(丑)
  己: 8, // 艮(丑)
  庚: 8, // 艮(丑)
  辛: 4, // 巽(辰)
  壬: 4, // 巽(辰)
};

/**
 * 금함옥경 길시·흉시 판정 (황흑도법, 오불우시, 절로공망)
 */
export function evaluateHourTiming(dayGanzhi: string, hourGanzhi: string): HourTimingStatus {
  const dayStem = dayGanzhi[0];
  const dayBranch = dayGanzhi[1];
  const hourStem = hourGanzhi[0];
  const hourBranch = hourGanzhi[1];

  const hwangMap = geumhamData.auspicious_hour_rules.step_1_hwangheukdo.by_day_branch as Record<
    string,
    { auspicious_hours: string[]; inauspicious_hours: string[] }
  >;
  const isHwangdo = Boolean(hwangMap[dayBranch]?.auspicious_hours.includes(hourBranch));

  const obulMap = geumhamData.auspicious_hour_rules.step_2_obulwusi
    .mapping_by_day_stem as Record<string, string>;
  const isObulwusi = obulMap[dayStem] === hourStem;

  const forbiddenStems =
    geumhamData.auspicious_hour_rules.step_3_jeolrogongmang.forbidden_hour_stems;
  const isJeolro = forbiddenStems.includes(hourStem);

  const badges: { label: string; tone: 'good' | 'bad' }[] = [];
  badges.push({ label: isHwangdo ? '황도길시' : '흑도', tone: isHwangdo ? 'good' : 'bad' });
  if (isObulwusi) badges.push({ label: '오불우시', tone: 'bad' });
  if (isJeolro) badges.push({ label: '절로공망', tone: 'bad' });

  return { isHwangdo, isObulwusi, isJeolro, badges };
}

/**
 * 궁별 특수 상태 (공망, 문박, 입묘) 판정
 */
export function getPalaceStates(
  targetGanzhi: string,
  palaceNum: number,
  gate: string | null,
  heavenStemClean: string
): string[] {
  const states: string[] = [];
  const { leaderGanzhi } = getLeaderInfo(targetGanzhi);
  if (VOID_PALACES_BY_LEADER[leaderGanzhi]?.includes(palaceNum)) {
    states.push('공망');
  }
  if (gate && GATE_FORCES_PALACE[gate]?.includes(palaceNum)) {
    states.push('문박');
  }
  if (STEM_TOMB_PALACE[heavenStemClean] === palaceNum) {
    states.push('입묘');
  }
  return states;
}
