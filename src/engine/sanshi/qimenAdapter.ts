import { getCalendarInfo } from '../../calendar';
import { calculateCivilCalendar } from '../qimen-core/calendar/civilCalendar';
import { calculateJinjeonCalendar } from '../qimen-core/calendar/jinjeonCalendar';
import { evaluateBoardDirections } from '../qimen-core/evaluation/evaluateDirections';
import { evaluateHourTiming } from '../qimen-core/evaluation/geumhamAndStates';
import { plotQimenBoard } from '../qimen-core/qimen/plotBoard';
import type { DirectionEval, PurposeId, TimeMode } from '../qimen-core/types';
import type {
  ArtVerdict,
  ConsultationCategory,
  NormalizedArtAssessment,
  QimenAdapterOutput,
  SanshiInput,
  SanshiQimenOptions,
} from './types';

const OUTER_PALACES = [1, 2, 3, 4, 6, 7, 8, 9];

function mapCategoryToQimenPurpose(category: ConsultationCategory): PurposeId {
  switch (category) {
    case 'business_start':
    case 'investment':
      return '求財';
    case 'career':
      return '求官';
    case 'moving':
      return '出行';
    case 'relationship':
      return '婚談';
    case 'litigation':
      return '訟事';
    default:
      return 'general';
  }
}

function mapScoreToVerdict(score: number): ArtVerdict {
  if (score >= 65) return '길';
  if (score >= 45) return '평';
  return '흉';
}

export function runQimenAdapter(sanshiInput: SanshiInput): QimenAdapterOutput {
  const dt = sanshiInput.targetTime ?? sanshiInput.consultationTime;
  const base = sanshiInput.taiyiBase;

  const optionsUsed: SanshiQimenOptions = {
    calendarMode: sanshiInput.qimenOptions?.calendarMode ?? 'civil',
    boardType: sanshiInput.qimenOptions?.boardType ?? 'iphyang',
    civilGuksuMode: sanshiInput.qimenOptions?.civilGuksuMode ?? 'ryu_tupa',
    purpose: sanshiInput.qimenOptions?.purpose ?? mapCategoryToQimenPurpose(sanshiInput.category),
  };

  const timeMode: TimeMode = base.calendarMode === 'classical' ? 'classical' : 'modern';
  const longitudeDeg = base.useTrueSolarTime ? base.longitude : 127.5;

  let calendar;
  try {
    calendar =
      optionsUsed.calendarMode === 'jinjeon'
        ? calculateJinjeonCalendar(dt.year, dt.month, dt.day, dt.hour, dt.minute, 0, timeMode, longitudeDeg)
        : calculateCivilCalendar(
            dt.year,
            dt.month,
            dt.day,
            dt.hour,
            dt.minute,
            0,
            timeMode,
            optionsUsed.civilGuksuMode,
            longitudeDeg
          );
  } catch (err) {
    const emptyDir: DirectionEval = {
      palace: 1,
      trigram: '坎',
      directionKo: '북',
      grade: '평',
      score: 50,
      colorHex: '#64748b',
      bgHex: '#f8fafc',
      stemPairName: null,
      stemPairGrade: null,
      hexagramName: null,
      hexagramGrade: null,
      humanAffairDesc: null,
      favorableMatches: [],
      adverseMatches: [],
      tupaPatterns: [],
      palaceStates: [],
      purposeBonus: false,
      summary: '기문 역법 지원 범위(1900~2100년) 외 날짜입니다.',
    };
    const fallbackBoard = plotQimenBoard({
      unit: 'hour',
      boardType: optionsUsed.boardType,
      dun: '양둔',
      guksu: 1,
      ninePalaceCenter: 1,
      targetGanzhi: '甲子',
    });
    const fallbackDirections: Record<number, DirectionEval> = {};
    for (const p of OUTER_PALACES) fallbackDirections[p] = emptyDir;
    const msg = err instanceof Error ? err.message : '기문 역법 계산 불가 날짜';
    return {
      calendar: calculateCivilCalendar(2026, 12, 18, 9, 30, 0, 'modern', 'ryu_tupa', 127.5),
      board: fallbackBoard,
      directions: fallbackDirections,
      bestDirection: emptyDir,
      worstDirection: emptyDir,
      hourTiming: { isHwangdo: false, isObulwusi: false, isJeolro: false, badges: [] },
      optionsUsed,
      assessment: {
        art: 'qimen',
        label: '명징투파 기문명리 (奇門遁甲)',
        status: 'error',
        verdict: '평',
        score: null,
        summary: msg,
        highlights: ['기문명리는 1900~2100년 범위 날짜를 지원합니다.'],
        riskFlags: [msg],
        calendarMeta: {
          ganzhiSummary: '-',
          calendarBasis: '지원 범위 외 날짜',
        },
      },
    };
  }

  const hourPillar = calendar.pillars.hour;
  const guksu =
    optionsUsed.boardType === 'iphyang' ? hourPillar.iphyangGuksu : hourPillar.jwasanGuksu;

  const board = plotQimenBoard({
    unit: 'hour',
    boardType: optionsUsed.boardType,
    dun: hourPillar.dun,
    guksu,
    ninePalaceCenter: hourPillar.ninePalace,
    targetGanzhi: hourPillar.hanja,
  });

  const directions = evaluateBoardDirections(board, optionsUsed.purpose);
  const sorted: DirectionEval[] = OUTER_PALACES.map((p) => directions[p]).sort((a, b) => b.score - a.score);
  const bestDirection = sorted[0];
  const worstDirection = sorted[sorted.length - 1];

  const hourTiming = evaluateHourTiming(calendar.pillars.day.hanja, hourPillar.hanja);

  // 시진 길흉 보정 포함한 종합 점수 (최적 방위 70% + 평균 방위 30% + 시진 보정)
  const avgScore = sorted.reduce((acc, item) => acc + item.score, 0) / sorted.length;
  let compositeQimen = Math.round(bestDirection.score * 0.7 + avgScore * 0.3);
  if (hourTiming.isHwangdo) compositeQimen = Math.min(100, compositeQimen + 5);
  if (hourTiming.isObulwusi) compositeQimen = Math.max(0, compositeQimen - 12);
  if (hourTiming.isJeolro) compositeQimen = Math.max(0, compositeQimen - 10);

  const riskFlags: string[] = [];
  if (hourTiming.isObulwusi) riskFlags.push('오불우시(五不遇時) 해당');
  if (hourTiming.isJeolro) riskFlags.push('절로공망(截路空亡) 해당');
  if (worstDirection.score < 35) {
    riskFlags.push(`${worstDirection.directionKo}(${worstDirection.trigram}${worstDirection.palace}궁) 대흉 방위 회피 필요`);
  }

  // 직사문(지반 직사궁의 문) 추출
  const jikbuPalace = Object.values(board.palaces).find((p) => p.spirit === '直符');
  const zhifuInfo = jikbuPalace
    ? `${jikbuPalace.directionKo}(${jikbuPalace.trigram}${jikbuPalace.palace}궁) · ${jikbuPalace.gate ?? '중궁'} · ${jikbuPalace.star}`
    : `${board.leaderGanzhi} 순수`;

  // 출생일시 입력 시 연명간(출생 연간) 낙궁 조회 (기문명리 연명법 연동)
  let yeonmyeongHighlight: string | null = null;
  if (sanshiInput.subjectBirth) {
    const sb = sanshiInput.subjectBirth;
    const birthCal = getCalendarInfo({
      ...base,
      calendarType: sb.calendarType ?? 'solar',
      isLeapMonth: Boolean(sb.isLeapMonth),
      year: sb.year,
      month: sb.month,
      day: sb.day,
      hour: sb.hour,
      minute: sb.minute,
    });
    const birthYearStem = birthCal.yearPillar.stem;
    const birthDayStem = birthCal.dayPillar.stem;
    const resolveQimenStem = (stem: string, index60: number): string => {
      if (stem !== '甲') return stem;
      const xunStart = Math.floor((((index60 % 60) + 60) % 60) / 10); // 0:甲子(戊), 1:甲戌(己), 2:甲申(庚), 3:甲午(辛), 4:甲辰(壬), 5:甲寅(癸)
      return ['戊', '己', '庚', '辛', '壬', '癸'][xunStart] ?? '戊';
    };
    const resolvedYearStem = resolveQimenStem(birthYearStem, birthCal.yearPillar.index60);
    const resolvedDayStem = resolveQimenStem(birthDayStem, birthCal.dayPillar.index60);
    const findStemPalace = (stem: string) =>
      OUTER_PALACES.map((pId) => board.palaces[pId]).find(
        (p) => p && (p.heaven.includes(stem) || p.earth.includes(stem))
      );
    const ymPalace = findStemPalace(resolvedYearStem);
    const dmPalace = findStemPalace(resolvedDayStem);
    if (ymPalace) {
      const dmNote = dmPalace ? ` · 일간(${birthDayStem}${birthDayStem === '甲' ? `→${resolvedDayStem}` : ''}) ${dmPalace.trigram}${dmPalace.palace}궁` : '';
      const ymLabel = `${birthYearStem}${birthYearStem === '甲' ? `→${resolvedYearStem}` : ''}`;
      yeonmyeongHighlight = `연명(${ymLabel}간) 낙궁: ${ymPalace.directionKo}(${ymPalace.trigram}${ymPalace.palace}궁 · ${ymPalace.gate ?? '-'} · ${ymPalace.star})${dmNote}`;
    }
  }

  const highlights = [
    `${board.dun} ${board.guksu}국 (${optionsUsed.boardType === 'iphyang' ? '입향반' : '좌산반'} · ${optionsUsed.calendarMode === 'jinjeon' ? '진전력' : '민간력'})`,
    `직부 위치: ${zhifuInfo}`,
    `최적 방위: ${bestDirection.directionKo}(${bestDirection.trigram}${bestDirection.palace}궁) ${bestDirection.grade}(${bestDirection.score}점)`,
    `시진 판정: ${hourTiming.badges.map((b) => b.label).join(', ') || '특이사항 없음'}`,
    ...(yeonmyeongHighlight ? [yeonmyeongHighlight] : []),
  ];

  const assessment: NormalizedArtAssessment = {
    art: 'qimen',
    label: '명징투파 기문명리 (奇門遁甲)',
    status: 'ready',
    verdict: mapScoreToVerdict(compositeQimen),
    score: compositeQimen,
    summary: `${board.dun} ${board.guksu}국 · 최길방 ${bestDirection.directionKo}(${bestDirection.score}점) · ${hourTiming.isHwangdo ? '황도길시' : hourTiming.isObulwusi ? '오불우시' : '평시'}`,
    highlights,
    riskFlags,
    calendarMeta: {
      ganzhiSummary: `${calendar.pillars.year.hanja}年 ${calendar.pillars.month.hanja}月 ${calendar.pillars.day.hanja}日 ${hourPillar.hanja}時`,
      calendarBasis: `${optionsUsed.calendarMode === 'jinjeon' ? '진전력' : '민간력'}(${optionsUsed.civilGuksuMode}) · ${calendar.termName}`,
    },
  };

  return {
    calendar,
    board,
    directions,
    bestDirection,
    worstDirection,
    hourTiming,
    optionsUsed,
    assessment,
  };
}
