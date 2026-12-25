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
    : accYear * 365 + Math.floor(accYear / 4) + (calendar.julianDay - 2415021) + profile.dayEpochJulianOffset;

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
        : `JDN(${calendar.julianDay}) 기반 상원갑자 누적일 + 보정(${profile.dayEpochJulianOffset}) = ${accDay.toLocaleString()}`;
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
      detail: `기준연도 ${profile.baseYear}년 적년 ${profile.baseAccumulatedYear.toLocaleString()}을 기점으로 누적 수를 산출하였습니다.`,
    },
  };
}
