import schoolProfiles from '../../data/school_profiles.json';
import { getLunarMonthPosition } from '../calendar';
import type { CalendarInfo, CalendarMode, RuleTrace, SchoolId, TaiyiMode } from '../types/taiyi';

export interface SchoolProfile {
  id: SchoolId;
  name: string;
  hanja: string;
  author: string;
  baseYear: number;
  baseAccumulatedYear: number;
  monthOffset: number;
  dayEpochJulianOffset: number;
  hourOffset: number;
  dayDunRule: string;
  wenchangMode: string;
  description: string;
}

/**
 * 현대 일계 기준일: 1900-06-20(JDN 2415191) 甲子일의 적일을 708,010,921로 둔다.
 * 이 값은 360으로 나눈 나머지가 1이라 甲子일이 60주기의 1이 되고, 360일 주기도 이날 1국에서 시작한다.
 * 60갑자만으로는 360일 안의 여섯 甲子일 중 어느 날이 첫날인지 정해지지 않아,
 * 공개 태을 프로그램 kintaiyi의 통종보감 일계와 같은 기준일을 쓴다. (원전 조문으로 확인한 값은 아님)
 */
const DAY_EPOCH_JDN = 2415191;
const DAY_EPOCH_ACCUMULATED = 708010921;

export function getSchoolProfile(school: SchoolId): SchoolProfile {
  return (schoolProfiles as Record<string, SchoolProfile>)[school] ?? schoolProfiles.jinjing;
}

export function calculateAccumulation(
  mode: TaiyiMode,
  calendar: CalendarInfo,
  schoolId: SchoolId,
  calendarMode: CalendarMode = 'modern'
): {
  accumulatedNumber: number;
  breakdown: { year: number; month: number; day: number; hour: number };
  trace: RuleTrace;
} {
  const profile = getSchoolProfile(schoolId);
  const Y = calendar.taiyiYearUsed;

  // 1. 적년 (Accumulated Year)
  // 태을금경식경: 1937281 + (Y - 724) = Y + 1936557
  // 태을통종보감: 10155541 + (Y - 1624)
  const accYear = profile.baseAccumulatedYear + (Y - profile.baseYear);

  // 2. 적월 (Accumulated Month)
  const monthBranchIdx = calendar.monthPillar.index60 % 12; // 0=子, 1=丑, 2=寅...
  const monthOrder = ((monthBranchIdx - 2 + 12) % 12) + 1; // 寅=1 .. 丑=12
  // 월순은 입춘(寅월)에 1로 돌아가므로, 곱하는 해도 입춘에 바뀌어야 적월이 이어진다.
  const accYearOf = (year: number) => profile.baseAccumulatedYear + (year - profile.baseYear);
  const monthAccYear = accYearOf(calendar.solarTermYear);
  // 고전 상수: 장세 657년 = 장월 8126달 (1년 12.3683달), 삭법 49달 = 1447일 (1달 29.5306일)
  const lunar = calendarMode === 'classical' ? getLunarMonthPosition(calendar.julianDay) : null;
  const lunarAccYear = lunar ? accYearOf(lunar.year) : 0;
  const accMonth = lunar
    ? Math.floor((lunarAccYear * 8126) / 657) + lunar.monthOrdinal + profile.monthOffset
    : (monthAccYear - 1) * 12 + monthOrder + profile.monthOffset;

  // 3. 적일 (Accumulated Day)
  const accDay = lunar
    ? Math.floor((accMonth * 1447) / 49) + (lunar.day - 1) + profile.dayEpochJulianOffset
    : DAY_EPOCH_ACCUMULATED + (calendar.julianDay - DAY_EPOCH_JDN) + profile.dayEpochJulianOffset;

  // 4. 적시 (Accumulated Hour): (적일 - 1) * 12 + 시지순서(子=1..亥=12) + 유파보정
  const hourBranchOrder = (calendar.hourPillar.index60 % 12) + 1;
  const accHour = (accDay - 1 + calendar.hourDayOffset) * 12 + hourBranchOrder + profile.hourOffset;

  let accumulatedNumber = accYear;
  let formulaStr = `${profile.baseAccumulatedYear.toLocaleString()} + (${Y} - ${profile.baseYear}) = ${accYear.toLocaleString()}`;
  let modeLabel = '적년(積年)';

  if (mode === 'month') {
    accumulatedNumber = accMonth;
    modeLabel = `적월(積月 · ${calendarMode === 'classical' ? '고전 장세법' : '현대력'})`;
    formulaStr =
      lunar
        ? `⌊(음력 적년 ${lunarAccYear.toLocaleString()} × 8126) / 657⌋ + 음력 월순(${lunar.monthOrdinal}) + 보정(${profile.monthOffset}) = ${accMonth.toLocaleString()}`
        : `(입춘 기준 적년 ${monthAccYear.toLocaleString()} - 1) × 12 + 월순(${monthOrder}) + 유파보정(${profile.monthOffset}) = ${accMonth.toLocaleString()}`;
  } else if (mode === 'day' || mode === 'destiny') {
    accumulatedNumber = accDay;
    modeLabel = `${mode === 'destiny' ? '인도명법 적일' : '적일(積日)'} · ${calendarMode === 'classical' ? '고전 삭법' : '현대 JDN'}`;
    formulaStr =
      lunar
        ? `⌊(적월 × 1447) / 49⌋ + 음력 일(${lunar.day - 1}) + 보정(${profile.dayEpochJulianOffset}) = ${accDay.toLocaleString()}`
        : `${DAY_EPOCH_ACCUMULATED.toLocaleString()} + (JDN ${calendar.julianDay} - ${DAY_EPOCH_JDN}) + 보정(${profile.dayEpochJulianOffset}) = ${accDay.toLocaleString()}`;
  } else if (mode === 'hour') {
    accumulatedNumber = accHour;
    modeLabel = '적시(積時)';
    formulaStr = `(적일 - 1${calendar.hourDayOffset ? ' + 1(다음 날 자시)' : ''}) × 12 + 시순(${hourBranchOrder}) + 유파보정(${profile.hourOffset}) = ${accHour.toLocaleString()}`;
  }

  return {
    accumulatedNumber,
    breakdown: {
      year: accYear,
      month: accMonth,
      day: accDay,
      hour: accHour,
    },
    trace: {
      id: 'trace-accumulation',
      title: `${modeLabel} 산출`,
      value: accumulatedNumber.toLocaleString(),
      formula: formulaStr,
      source: `${profile.hanja} (${profile.name})`,
      verificationStatus: mode === 'year' ? 'source_reviewed' : 'classical_formula',
      detail:
        !lunar && (mode === 'day' || mode === 'destiny' || mode === 'hour')
          ? '1900년 6월 20일 甲子일을 60갑자와 360일 주기의 첫날로 삼아 하루에 1씩 누적하였습니다.'
          : `기준연도 ${profile.baseYear}년 적년 ${profile.baseAccumulatedYear.toLocaleString()}을 기점으로 누적 수를 산출하였습니다.`,
    },
  };
}
