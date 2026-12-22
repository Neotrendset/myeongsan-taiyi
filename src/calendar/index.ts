import type { CalendarInfo, DayBoundary, GanzhiPillar, YearBoundary } from '../types/taiyi';
import {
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

/**
 * Convert Lunar date to Solar date.
 * Uses KST (UTC+9, KASI standard) astronomy for 1900~2100, with Intl fallback outside range.
 */
export function lunarToSolar(
  lunarYear: number,
  lunarMonth: number,
  lunarDay: number,
  isLeapMonth: boolean
): { year: number; month: number; day: number } {
  if (lunarYear >= 1900 && lunarYear <= 2100) {
    try {
      const solar = lunarToSolarKst(lunarYear, lunarMonth, lunarDay, isLeapMonth);
      return { year: solar.year, month: solar.month, day: solar.day };
    } catch {
      // Fallback to Intl if date is invalid
    }
  }
  try {
    const fmt = new Intl.DateTimeFormat('en-US-u-ca-chinese', {
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
    });
    // Start searching from Jan 15 of lunarYear
    const startDate = new Date(Date.UTC(lunarYear, 0, 15));
    for (let offset = 0; offset < 420; offset++) {
      const d = new Date(startDate.getTime() + offset * 86400000);
      const parts = fmt.formatToParts(d);
      const rYearStr = parts.find((p) => (p.type as string) === 'relatedYear')?.value ?? parts.find((p) => p.type === 'year')?.value;
      const mStr = parts.find((p) => p.type === 'month')?.value ?? '';
      const dStr = parts.find((p) => p.type === 'day')?.value ?? '';

      const rYear = parseInt(rYearStr || '0', 10);
      const isLeap = mStr.includes('bis');
      const mNum = parseInt(mStr.replace(/[^0-9]/g, ''), 10);
      const dNum = parseInt(dStr, 10);

      if (rYear === lunarYear && mNum === lunarMonth && dNum === lunarDay && isLeap === isLeapMonth) {
        return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() };
      }
    }
  } catch {
    // Fallback if Intl chinese calendar is unavailable
  }
  return { year: lunarYear, month: lunarMonth, day: lunarDay };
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
    const d = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
    const fmt = new Intl.DateTimeFormat('ko-KR-u-ca-chinese', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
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

  const adjDate = new Date(Date.UTC(solar.year, solar.month - 1, solar.day + dayShift));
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
  if (params.yearBoundary === 'lichun') {
    // Before Lichun (315 deg) in Jan/Feb belongs to previous year
    if (effMonth <= 2 && lon >= 270 && lon < 315) {
      taiyiYearUsed = effYear - 1;
    }
  } else if (params.yearBoundary === 'dongzhi') {
    // After Dongzhi (270 deg) in Dec belongs to next year
    if (effMonth === 12 && lon >= 270) {
      taiyiYearUsed = effYear + 1;
    }
  }

  // Year Pillar: 1984 is 甲子 (index 0)
  const yearIndex60 = taiyiYearUsed - 1984;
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

  // Hour Pillar: 23:00~01:00 = 子(0), 01:00~03:00 = 丑(1) ...
  const hourBranch = Math.floor(((effHour + 1) % 24) / 2);
  const dayStemIdx = ((dayPillar.index60 % 10) + 10) % 10;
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
  };
}
