import classicalSamples from '../../data/classical_144_samples.json';
import { clampToExistingDate, getCalendarInfo } from '../calendar';
import type { RuleTrace, SchoolId, TaiyiChartResult, TaiyiInput, TaiyiMode } from '../types/taiyi';
import { calculateAccumulation, getSchoolProfile } from './accumulation';
import { calculateBureauAndDun } from './bureau';
import { calculateThreeCounts } from './counts';
import { calculateDestinyAnalysis } from './destiny';
import { calculateEightGates } from './gates';
import { getPalaceInfo } from './math';
import { detectPatterns } from './patterns';
import { calculateSpirits } from './spirits';
import { calculateTaiyiPalace } from './taiyi';
import { calculateTasIndex } from './tas';

export function calculateTaiyiChart(input: TaiyiInput): TaiyiChartResult {
  const calendar = getCalendarInfo({
    calendarType: input.calendarType,
    isLeapMonth: input.isLeapMonth,
    year: input.year,
    month: input.month,
    day: input.day,
    hour: input.hour,
    minute: input.minute,
    longitude: input.longitude,
    timezoneOffset: input.timezoneOffset,
    useTrueSolarTime: input.useTrueSolarTime,
    yearBoundary: input.yearBoundary,
    dayBoundary: input.dayBoundary,
  });

  const profile = getSchoolProfile(input.school);
  const acc = calculateAccumulation(input.mode, calendar, input.school, input.calendarMode ?? 'modern');
  const bur = calculateBureauAndDun({
    accumulatedNumber: acc.accumulatedNumber,
    mode: input.mode,
    calendar,
    school: input.school,
    dunOverride: input.dunOverride,
  });
  const taiyi = calculateTaiyiPalace(acc.accumulatedNumber, bur.dun);
  const spirits = calculateSpirits({
    accumulatedNumber: acc.accumulatedNumber,
    accumulatedYear: acc.breakdown.year,
    bureau: bur.bureau,
    dun: bur.dun,
    taiyiPalace: taiyi.taiyiPalace,
    calendar,
    mode: input.mode,
  });
  const counts = calculateThreeCounts({
    spirits,
    taiyiPalace: taiyi.taiyiPalace,
    dun: bur.dun,
    bureau: bur.bureau,
    swapHostGuest: input.swapHostGuest,
  });
  const gates = calculateEightGates({
    accumulatedNumber: acc.accumulatedNumber,
    bureau: bur.bureau,
    dun: bur.dun,
    taiyiPalace: taiyi.taiyiPalace,
  });
  const patterns = detectPatterns({
    taiyiPalace: taiyi.taiyiPalace,
    spirits,
    counts,
  });
  const tasIndex = calculateTasIndex({
    taiyiPalace: taiyi.taiyiPalace,
    counts,
    spirits,
    gates,
    patterns,
  });

  const destiny =
    input.mode === 'destiny'
      ? calculateDestinyAnalysis({
          input,
          calendar,
          bureau: bur.bureau,
          dun: bur.dun,
          taiyiPalace: taiyi.taiyiPalace,
        })
      : undefined;

  const traces: RuleTrace[] = [
    acc.trace,
    bur.bureauTrace,
    bur.dunTrace,
    taiyi.trace,
    ...spirits.map((s) => s.ruleTrace),
    ...counts.traces,
    gates.trace,
  ];

  const palaceInfo = getPalaceInfo(taiyi.taiyiPalace);
  const hostName = input.swapHostGuest ? input.guestLabel || '객(상대)' : input.hostLabel || '주(나)';
  const guestName = input.swapHostGuest ? input.hostLabel || '주(나)' : input.guestLabel || '객(상대)';

  const hostGuestSummary =
    counts.advantage === 'host'
      ? `${hostName} 측 주산(${counts.hostCount}, ${counts.hostHarmony})이 ${guestName} 측 객산(${counts.guestCount}, ${counts.guestHarmony})보다 유리한 형국입니다.`
      : counts.advantage === 'guest'
        ? `${guestName} 측 객산(${counts.guestCount}, ${counts.guestHarmony})이 ${hostName} 측 주산(${counts.hostCount}, ${counts.hostHarmony})을 압도하므로 수성·대비가 필요합니다.`
        : `주산(${counts.hostCount}, ${counts.hostHarmony})과 객산(${counts.guestCount}, ${counts.guestHarmony})이 팽팽히 균형을 이루고 있습니다.`;

  const badPatterns = patterns.filter((p) => p.polarity === '凶').map((p) => p.nameKr);
  const goodPatterns = patterns.filter((p) => p.polarity === '吉').map((p) => p.nameKr);

  const summary =
    `${profile.name} 기준 ${bur.dun === 'yang' ? '양둔' : '음둔'} ${bur.bureau}국으로, 태을이 ${taiyi.taiyiPalace}궁(${palaceInfo.trigram}·${palaceInfo.direction})에 임하고 직문은 ${gates.directGateName}(${gates.directGateHanja})입니다. ` +
    (badPatterns.length > 0 ? `주의 격국(${badPatterns.join(', ')})이 성립하여 세밀한 대응이 요구됩니다.` : '') +
    (goodPatterns.length > 0 ? ` 길격(${goodPatterns.join(', ')})의 조력이 확인됩니다.` : '');

  const classicalQuotes = [
    {
      book: '《태을금경식경》 卷一',
      quote: '太乙者，天帝之神也，其星在紫微宮門外，行九宮而不居五宮。',
      translation: '태을은 천제의 신으로 자미궁 문 밖에 있으며, 구궁을 순행하되 중궁(5궁)에는 머물지 않는다.',
    },
    {
      book: '《태을금약시》',
      quote: '凡算主客勝負，先觀算之和不和，次察迫掩格擊之有無。',
      translation: '무릇 주객의 승부를 헤아릴 때는 먼저 산수(주산·객산)의 화·불화를 살피고, 다음으로 박·엄·격·격(擊)의 유무를 살핀다.',
    },
  ];

  const actionAdvice: string[] = [
    gates.directGateAdvice,
    counts.advantage === 'host'
      ? `${hostName} 주도의 적극적 추진이 가능하나, ${badPatterns.length > 0 ? badPatterns.join('·') + ' 격국의 변수에 대비하세요.' : '안정적인 결실을 거두기에 좋습니다.'}`
      : `${guestName}의 움직임이 강하므로 무리한 정면 승부보다 조건 재검토와 방어적 조율이 유리합니다.`,
    input.question
      ? `문점("${input.question}")에 대해서는 태을(${taiyi.taiyiPalace}궁)과 직문(${gates.directGateName})의 조화를 중심으로 시기를 조율하십시오.`
      : '기간 분석 및 4대 유파 비교 탭을 통해 다각적 흐름을 함께 점검해 보세요.',
  ];

  const sampleList = bur.dun === 'yang' ? classicalSamples.yang : classicalSamples.yin;
  const matchedSample = sampleList.find((s) => s.bureau === bur.bureau);
  const classicalSampleMatch = matchedSample
    ? `${bur.dun === 'yang' ? '양둔' : '음둔'} ${bur.bureau}국 원전 표본 대조(태을 ${matchedSample.taiyi}궁 · 천목 ${matchedSample.wenchang})`
    : undefined;

  return {
    input,
    calendar,
    schoolName: profile.name,
    schoolHanja: profile.hanja,
    accumulatedNumber: acc.accumulatedNumber,
    accumulatedBreakdown: acc.breakdown,
    cycle360: bur.cycle360,
    cycle60: bur.cycle60,
    bureau: bur.bureau,
    dun: bur.dun,
    taiyiCycle24: taiyi.taiyiCycle24,
    taiyiPalace: taiyi.taiyiPalace,
    governingOrder: bur.governingOrder,
    classicalSampleMatch,
    spirits,
    counts,
    gates,
    patterns,
    tasIndex,
    destiny,
    traces,
    interpretation: {
      summary,
      hostGuestSummary,
      classicalQuotes,
      actionAdvice,
    },
  };
}

export function compareAllSchools(input: TaiyiInput): Record<SchoolId, TaiyiChartResult> {
  const schools: SchoolId[] = ['jinjing', 'tongzong', 'taojinge', 'taiyiju'];
  const result = {} as Record<SchoolId, TaiyiChartResult>;
  for (const s of schools) {
    result[s] = calculateTaiyiChart({ ...input, school: s });
  }
  return result;
}

export function analyzeFourLayers(input: TaiyiInput): Record<'year' | 'month' | 'day' | 'hour', TaiyiChartResult> {
  const modes: Array<'year' | 'month' | 'day' | 'hour'> = ['year', 'month', 'day', 'hour'];
  const result = {} as Record<'year' | 'month' | 'day' | 'hour', TaiyiChartResult>;
  for (const m of modes) {
    result[m] = calculateTaiyiChart({ ...input, mode: m });
  }
  return result;
}

export function analyzePeriodFlow(
  baseInput: TaiyiInput,
  mode: TaiyiMode,
  startYear: number,
  count: number
): Array<{ label: string; year: number; month: number; chart: TaiyiChartResult }> {
  const items: Array<{ label: string; year: number; month: number; chart: TaiyiChartResult }> = [];
  for (let i = 0; i < count; i++) {
    let y = startYear;
    let m = baseInput.month;
    if (mode === 'year') {
      y = startYear + i;
    } else if (mode === 'month') {
      const totalM = (startYear * 12 + (baseInput.month - 1)) + i;
      y = Math.floor(totalM / 12);
      m = (totalM % 12) + 1;
    }
    const chart = calculateTaiyiChart(clampToExistingDate({ ...baseInput, mode, year: y, month: m }));
    items.push({
      label: mode === 'year' ? `${y}년` : `${y}.${String(m).padStart(2, '0')}`,
      year: y,
      month: m,
      chart,
    });
  }
  return items;
}

export function searchAuspiciousPeriods(params: {
  baseInput: TaiyiInput;
  startDate: string; // YYYY-MM-DD
  days: number;
  targetPalaces: number[];
  requireHostAdvantage: boolean;
  excludeBadPatterns: boolean;
  mode: 'day' | 'hour';
}): Array<{ dateLabel: string; chart: TaiyiChartResult; score: number; matchReasons: string[] }> {
  const { baseInput, startDate, days, targetPalaces, requireHostAdvantage, excludeBadPatterns, mode } = params;
  const [sy, sm, sd] = startDate.split('-').map((n) => parseInt(n, 10));
  const startUtc = Date.UTC(sy, sm - 1, sd);
  const results: Array<{ dateLabel: string; chart: TaiyiChartResult; score: number; matchReasons: string[] }> = [];

  const hoursToCheck = mode === 'hour' ? [9, 11, 13, 15, 17] : [baseInput.hour];

  for (let d = 0; d < days; d++) {
    const dt = new Date(startUtc + d * 86400000);
    const y = dt.getUTCFullYear();
    const m = dt.getUTCMonth() + 1;
    const day = dt.getUTCDate();

    for (const h of hoursToCheck) {
      const chart = calculateTaiyiChart({
        ...baseInput,
        mode,
        calendarType: 'solar',
        year: y,
        month: m,
        day,
        hour: h,
        minute: 0,
      });

      if (targetPalaces.length > 0 && !targetPalaces.includes(chart.taiyiPalace)) continue;
      if (requireHostAdvantage && chart.counts.advantage !== 'host') continue;
      const badCount = chart.patterns.filter((p) => p.polarity === '凶').length;
      if (excludeBadPatterns && badCount > 0) continue;

      const reasons: string[] = [];
      reasons.push(`태을 ${chart.taiyiPalace}궁`);
      if (chart.counts.advantage === 'host') reasons.push('주산 우세');
      if (badCount === 0) reasons.push('흉격 없음');
      reasons.push(`직문 ${chart.gates.directGateName}(${chart.gates.directGateNature})`);

      results.push({
        dateLabel:
          mode === 'hour'
            ? `${y}-${String(m).padStart(2, '0')}-${String(day).padStart(2, '0')} ${String(h).padStart(2, '0')}:00`
            : `${y}-${String(m).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
        chart,
        score: chart.tasIndex.total,
        matchReasons: reasons,
      });
    }
  }

  return results.sort((a, b) => b.score - a.score).slice(0, 30);
}
