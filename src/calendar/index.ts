import type { CalendarInfo, DayBoundary, GanzhiPillar, TaiyiInput, YearBoundary } from '../types/taiyi';
import {
  getLunarLeapMonth,
  lunarToSolar as lunarToSolarKst,
  solarToLunar as solarToLunarKst,
} from '../engine/qimen-core/calendar/lunarCalendar';

export const STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'] as const;
export const STEMS_KR = ['갑', '을', '병', '정', '무', '기', '경', '신', '임', '계'] as const;
export const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'] as const;
export const BRANCHES_KR = ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해'] as const;

export const SOLAR_TERMS_KR = [
  '소한', '대한', '입춘', '우수', '경칩', '춘분',
  '청명', '곡우', '입하', '소만', '망종', '하지',
  '소서', '대서', '입추', '처서', '백로', '추분',
  '한로', '상강', '입동', '소설', '대설', '동지',
] as const;

export function makePillar(index60: number): GanzhiPillar {
  const norm = ((index60 % 60) + 60) % 60;
  const s = norm % 10;
  const b = norm % 12;
  return {
    stem: STEMS[s],
    branch: BRANCHES[b],
    stemKr: STEMS_KR[s],
    branchKr: BRANCHES_KR[b],
    hanja: `${STEMS[s]}${BRANCHES[b]}`,
    korean: `${STEMS_KR[s]}${BRANCHES_KR[b]}`,
    index60: norm,
  };
}

/**
 * Gregorian date to Julian Day Number (at 0h UTC for integer JDN)
 */
export function toJulianDayNumber(year: number, month: number, day: number): number {
  const a = Math.floor((14 - month) / 12);
  const y = year + 4800 - a;
  const m = month + 12 * a - 3;
  return (
    day +
    Math.floor((153 * m + 2) / 5) +
    365 * y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) -
    32045
  );
}

/**
 * Approximate solar ecliptic longitude in degrees [0, 360)
 * 0 = Vernal Equinox (춘분), 90 = Summer Solstice (하지), 270 = Winter Solstice (동지), 315 = Lichun (입춘)
 */
export function getSolarLongitude(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  timezoneOffset: number
): number {
  const jdn = toJulianDayNumber(year, month, day);
  const utcHours = hour + minute / 60 - timezoneOffset;
  const jd = jdn - 0.5 + utcHours / 24;
  const n = jd - 2451545.0; // days since J2000.0
  const L = ((280.460 + 0.9856474 * n) % 360 + 360) % 360;
  const g = (((357.528 + 0.9856003 * n) % 360 + 360) % 360) * (Math.PI / 180);
  const lambda = L + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g);
  return ((lambda % 360) + 360) % 360;
}

/**
 * Equation of time in minutes (for True Solar Time)
 */
export function getEquationOfTimeMinutes(year: number, month: number, day: number): number {
  const start = Date.UTC(year, 0, 1);
  const current = Date.UTC(year, month - 1, day);
  const dayOfYear = Math.floor((current - start) / 86400000) + 1;
  const b = ((360 / 365) * (dayOfYear - 81)) * (Math.PI / 180);
  return 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b);
}

/** Date.UTC는 0~99년을 1900년대로 바꾸므로 연도를 따로 지정한다. */
function utcDate(year: number, month: number, day: number): Date {
  const d = new Date(Date.UTC(2000, 0, 1));
  d.setUTCFullYear(year, month - 1, day);
  return d;
}

interface IntlLunar {
  year: number;
  month: number;
  day: number;
  isLeapMonth: boolean;
}

function intlLunarFormatter(): Intl.DateTimeFormat {
  return new Intl.DateTimeFormat('en-US-u-ca-chinese', { year: 'numeric', month: 'numeric', day: 'numeric', timeZone: 'UTC' });
}

function readIntlLunar(fmt: Intl.DateTimeFormat, d: Date): IntlLunar {
  const parts = fmt.formatToParts(d);
  const get = (type: string) => parts.find((p) => (p.type as string) === type)?.value;
  const month = get('month') ?? '';
  return {
    year: parseInt(get('relatedYear') ?? get('year') ?? '0', 10),
    month: parseInt(month.replace(/[^0-9]/g, ''), 10),
    day: parseInt(get('day') ?? '', 10),
    isLeapMonth: month.includes('bis'),
  };
}

/**
 * Convert Lunar date to Solar date.
 * Uses KST (UTC+9, KASI standard) astronomy for 1900~2100, with Intl fallback outside range.
 * 존재하지 않는 음력 날짜(없는 윤달, 29일까지인 달의 30일 등)는 오류를 던진다.
 */
export function lunarToSolar(
  lunarYear: number,
  lunarMonth: number,
  lunarDay: number,
  isLeapMonth: boolean
): { year: number; month: number; day: number } {
  if (lunarYear >= 1900 && lunarYear <= 2100) {
    const solar = lunarToSolarKst(lunarYear, lunarMonth, lunarDay, isLeapMonth);
    return { year: solar.year, month: solar.month, day: solar.day };
  }
  const fmt = intlLunarFormatter();
  // Start searching from Jan 15 of lunarYear
  const start = utcDate(lunarYear, 1, 15).getTime();
  for (let offset = 0; offset < 420; offset++) {
    const d = new Date(start + offset * 86400000);
    const l = readIntlLunar(fmt, d);
    if (l.year === lunarYear && l.month === lunarMonth && l.day === lunarDay && l.isLeapMonth === isLeapMonth) {
      return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() };
    }
  }
  throw new Error(`음력 ${lunarYear}년 ${isLeapMonth ? '윤' : ''}${lunarMonth}월 ${lunarDay}일은 없는 날짜입니다.`);
}

type DateFields = Pick<TaiyiInput, 'calendarType' | 'isLeapMonth' | 'year' | 'month' | 'day'>;

/** 입력한 날짜가 달력에 없으면 안내 문구를, 있으면 null을 돌려준다. */
export function getDateInputError(input: DateFields): string | null {
  if (input.calendarType === 'lunar') {
    try {
      lunarToSolar(input.year, input.month, input.day, input.isLeapMonth);
      return null;
    } catch (err) {
      return err instanceof Error ? err.message : '음력 날짜를 확인해 주세요.';
    }
  }
  const d = utcDate(input.year, input.month, input.day);
  return d.getUTCMonth() + 1 === input.month && d.getUTCDate() === input.day
    ? null
    : `양력 ${input.year}년 ${input.month}월 ${input.day}일은 없는 날짜입니다.`;
}

/** 그 달에 없는 날이면 말일로, 없는 윤달이면 평달로 맞춘다. (여러 달·해를 훑는 기간 분석용) */
export function clampToExistingDate<T extends DateFields>(input: T): T {
  const candidates = [input.isLeapMonth, false].flatMap((isLeapMonth) =>
    [0, 1, 2, 3].map((back) => ({ ...input, isLeapMonth, day: input.day - back }))
  );
  return candidates.find((c) => c.day >= 1 && getDateInputError(c) === null) ?? input;
}

/** 음력 입력을 같은 날의 양력 입력으로 바꾼다. */
export function toSolarInput<T extends DateFields>(input: T): T {
  if (input.calendarType !== 'lunar') return input;
  const solar = lunarToSolar(input.year, input.month, input.day, input.isLeapMonth);
  return { ...input, ...solar, calendarType: 'solar', isLeapMonth: false };
}

/** 율리우스일이 속한 음력 해, 그해 정월부터 센 달 순서(윤달 포함, 1부터), 음력 날짜 */
export function getLunarMonthPosition(julianDay: number): { year: number; monthOrdinal: number; day: number } {
  const DAY_MS = 86400000;
  const date = new Date((julianDay - 2440588) * DAY_MS);
  const y = date.getUTCFullYear();
  if (y > 1900 && y <= 2100) {
    const l = solarToLunarKst(y, date.getUTCMonth() + 1, date.getUTCDate());
    const leap = getLunarLeapMonth(l.year);
    const afterLeap = leap !== null && (l.month > leap || l.isLeapMonth);
    return { year: l.year, monthOrdinal: l.month + (afterLeap ? 1 : 0), day: l.day };
  }
  const fmt = intlLunarFormatter();
  const { year, day } = readIntlLunar(fmt, date);
  let monthOrdinal = 0;
  let first = new Date(date.getTime() - (day - 1) * DAY_MS);
  while (readIntlLunar(fmt, first).year === year) {
    monthOrdinal += 1;
    const prev = new Date(first.getTime() - DAY_MS);
    first = new Date(prev.getTime() - (readIntlLunar(fmt, prev).day - 1) * DAY_MS);
  }
  return { year, monthOrdinal, day };
}

export function formatLunarDate(year: number, month: number, day: number): string {
  if (year >= 1900 && year <= 2100) {
    try {
      const lunar = solarToLunarKst(year, month, day);
      return `음력 ${lunar.year}년 ${lunar.isLeapMonth ? '윤' : ''}${lunar.month}월 ${lunar.day}일`;
    } catch {
      // Fallback to Intl
    }
  }
  try {
    const d = utcDate(year, month, day);
    const fmt = new Intl.DateTimeFormat('ko-KR-u-ca-chinese', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      timeZone: 'UTC',
    });
    return `음력 ${fmt.format(d)}`;
  } catch {
    return '음력 변환 지원 안됨';
  }
}

export function getCalendarInfo(params: {
  calendarType: 'solar' | 'lunar';
  isLeapMonth: boolean;
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  longitude: number;
  timezoneOffset: number;
  useTrueSolarTime: boolean;
  yearBoundary: YearBoundary;
  dayBoundary: DayBoundary;
}): CalendarInfo {
  const solar =
    params.calendarType === 'lunar'
      ? lunarToSolar(params.year, params.month, params.day, params.isLeapMonth)
      : { year: params.year, month: params.month, day: params.day };

  // True solar time correction
  let correctionMinutes = 0;
  if (params.useTrueSolarTime) {
    const standardMeridian = params.timezoneOffset * 15; // e.g., 135E for UTC+9
    const lonOffset = (params.longitude - standardMeridian) * 4;
    const eot = getEquationOfTimeMinutes(solar.year, solar.month, solar.day);
    correctionMinutes = Math.round(lonOffset + eot);
  }

  let totalMinutes = params.hour * 60 + params.minute + correctionMinutes;
  let dayShift = 0;
  while (totalMinutes < 0) {
    totalMinutes += 1440;
    dayShift -= 1;
  }
  while (totalMinutes >= 1440) {
    totalMinutes -= 1440;
    dayShift += 1;
  }

  const adjDate = utcDate(solar.year, solar.month, solar.day + dayShift);
  const effYear = adjDate.getUTCFullYear();
  const effMonth = adjDate.getUTCMonth() + 1;
  const effDay = adjDate.getUTCDate();
  const effHour = Math.floor(totalMinutes / 60);
  const effMinute = totalMinutes % 60;

  // Solar longitude
  const lon = getSolarLongitude(effYear, effMonth, effDay, effHour, effMinute, params.timezoneOffset);
  // 0 deg = 춘분(index 5). Shift so 소한(285 deg) is index 0
  const termIdx = Math.floor((((lon - 285) % 360 + 360) % 360) / 15);
  const solarTerm = SOLAR_TERMS_KR[termIdx] ?? '소한';

  // Between Winter Solstice (270 deg) and Summer Solstice (90 deg) => Yang half
  const isYangSolarHalf = lon >= 270 || lon < 90;

  // Year boundary logic
  let taiyiYearUsed = effYear;
  // Before Lichun (315 deg) in Jan/Feb belongs to previous year
  const solarTermYear = effMonth <= 2 && lon >= 270 && lon < 315 ? effYear - 1 : effYear;
  if (params.yearBoundary === 'lichun') {
    taiyiYearUsed = solarTermYear;
  } else if (params.yearBoundary === 'dongzhi') {
    // After Dongzhi (270 deg) in Dec belongs to next year
    if (effMonth === 12 && lon >= 270) {
      taiyiYearUsed = effYear + 1;
    }
  }

  // Year Pillar: 1984 is 甲子 (index 0). 간지의 해는 연도 경계 설정과 무관하게 입춘에 바뀐다.
  const yearIndex60 = solarTermYear - 1984;
  const yearPillar = makePillar(yearIndex60);

  // Month Pillar: based on solar longitude (寅月 starts at 315 deg 입춘)
  const monthBranchOffset = Math.floor((((lon - 315) % 360 + 360) % 360) / 30); // 0 = 寅 ... 11 = 丑
  const yearStemIdx = ((yearPillar.index60 % 10) + 10) % 10;
  // 五虎遁: 甲己之年丙作首 (2), 乙庚之歲戊為頭 (4), 丙辛(6), 丁壬(8), 戊癸(0)
  const firstMonthStem = ((yearStemIdx % 5) * 2 + 2) % 10;
  const monthStem = (firstMonthStem + monthBranchOffset) % 10;
  const monthBranch = (2 + monthBranchOffset) % 12; // 寅 = 2
  const monthIndex60 = (() => {
    for (let i = 0; i < 60; i++) {
      if (i % 10 === monthStem && i % 12 === monthBranch) return i;
    }
    return 0;
  })();
  const monthPillar = makePillar(monthIndex60);

  // Day Pillar: JDN 2451545 (2000-01-01) is 戊午 (54)? Let's verify:
  // 2000-01-01 is JDN 2451545. 1984-02-02 was 甲子... Actually known anchor:
  // 1900-01-01 (JDN 2415021) is 甲戌 (index 10).
  // Let's check: (2451545 - 2415021 + 10) % 60 = (36524 + 10) % 60 = 36534 % 60 = 54 (戊午)! Yes!
  // Let's also check 2026-12-17: JDN = 2461392? Let's use the exact formula (jdn - 2415021 + 10) % 60.
  let jdn = toJulianDayNumber(effYear, effMonth, effDay);
  const minuteOfDay = effHour * 60 + effMinute;
  const boundaryMinute =
    params.dayBoundary === '23:00' ? 23 * 60 : params.dayBoundary === '23:30' ? 23 * 60 + 30 : 24 * 60;
  if (minuteOfDay >= boundaryMinute) {
    jdn += 1;
  }
  const dayIndex60 = jdn - 2415021 + 10;
  const dayPillar = makePillar(dayIndex60);

  // 23시부터는 다음 날의 자시이므로, 일진이 아직 안 바뀌었어도 시주·적시는 다음 날 기준으로 센다.
  const hourDayOffset = effHour === 23 && minuteOfDay < boundaryMinute ? 1 : 0;

  // Hour Pillar: 23:00~01:00 = 子(0), 01:00~03:00 = 丑(1) ...
  const hourBranch = Math.floor(((effHour + 1) % 24) / 2);
  const dayStemIdx = (dayPillar.index60 + hourDayOffset) % 10;
  // 五鼠遁: 甲己還加甲(0), 乙庚丙作初(2), 丙辛從戊起(4), 丁壬庚子居(6), 戊癸壬子(8)
  const firstHourStem = (dayStemIdx % 5) * 2;
  const hourStem = (firstHourStem + hourBranch) % 10;
  const hourIndex60 = (() => {
    for (let i = 0; i < 60; i++) {
      if (i % 10 === hourStem && i % 12 === hourBranch) return i;
    }
    return 0;
  })();
  const hourPillar = makePillar(hourIndex60);

  return {
    solarDate: { year: effYear, month: effMonth, day: effDay, hour: effHour, minute: effMinute },
    adjustedTime: { hour: effHour, minute: effMinute, correctionMinutes },
    lunarText: formatLunarDate(effYear, effMonth, effDay),
    julianDay: jdn,
    yearPillar,
    monthPillar,
    dayPillar,
    hourPillar,
    solarTerm,
    isYangSolarHalf,
    taiyiYearUsed,
    solarTermYear,
    hourDayOffset,
  };
}
