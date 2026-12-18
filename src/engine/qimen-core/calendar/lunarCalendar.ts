/**
 * 한국천문연구원(KASI) 기준 음력 ↔ 양력 변환 모듈 (1900 ~ 2100)
 *
 * - 중국 표준시(UTC+8) 기반인 Intl.DateTimeFormat('...-u-ca-chinese')와 달리
 *   한국 표준시(KST, UTC+9) 기준 합삭(New Moon) 및 12중기(Major Solar Terms) 시각을
 *   Jean Meeus 천문 알고리즘으로 계산하고 무중치윤법(無中置閏法)을 적용합니다.
 * - 예: 음력 1978년 3월 3일 → 합삭(1978-04-08 00:15 KST) 기준 양력 1978-04-10
 */

export interface LunarDate {
  year: number;
  month: number;
  day: number;
  isLeapMonth: boolean;
  monthLength: number;
}

export interface SolarDate {
  year: number;
  month: number;
  day: number;
  dateStr: string;
}

interface LunarMonthSpan {
  lunarYear: number;
  lunarMonth: number;
  isLeapMonth: boolean;
  startDayNum: number;
  endDayNum: number; // exclusive
  length: number;
}

const DEG = Math.PI / 180;
const MS_PER_DAY = 86400000;
const KST_OFFSET_MS = 9 * 3600000;
const JD_UNIX_EPOCH = 2440587.5;

function mod360(x: number): number {
  return ((x % 360) + 360) % 360;
}

/**
 * NASA / Espenak & Meeus 근사 ΔT (TT - UT, 초 단위)
 */
function deltaTSeconds(year: number): number {
  const y = year;
  if (y < 1900) return 0;
  if (y < 1920) {
    const t = y - 1900;
    return -2.79 + 1.494119 * t - 0.0598939 * t * t + 0.0061966 * t ** 3 - 0.000197 * t ** 4;
  }
  if (y < 1941) {
    const t = y - 1920;
    return 21.2 + 0.84493 * t - 0.0761 * t * t + 0.0020936 * t ** 3;
  }
  if (y < 1961) {
    const t = y - 1950;
    return 29.07 + 0.407 * t - (t * t) / 233 + t ** 3 / 2547;
  }
  if (y < 1986) {
    const t = y - 1975;
    return 45.45 + 1.067 * t - (t * t) / 260 - t ** 3 / 718;
  }
  if (y < 2005) {
    const t = y - 2000;
    return (
      63.86 +
      0.3345 * t -
      0.060374 * t * t +
      0.0017275 * t ** 3 +
      0.000651814 * t ** 4 +
      0.00002373599 * t ** 5
    );
  }
  if (y < 2050) {
    const t = y - 2000;
    return 62.92 + 0.32217 * t + 0.005589 * t * t;
  }
  const t = (y - 1820) / 100;
  return -20 + 32 * t * t - 0.5628 * (2150 - y);
}

function jdToKstDayNum(jde: number, approxYear: number): number {
  const jdUT = jde - deltaTSeconds(approxYear) / 86400;
  const kstMs = Math.round((jdUT - JD_UNIX_EPOCH) * MS_PER_DAY) + KST_OFFSET_MS;
  return Math.floor(kstMs / MS_PER_DAY);
}

export function ymdToDayNum(year: number, month: number, day: number): number {
  return Math.floor(Date.UTC(year, month - 1, day) / MS_PER_DAY);
}

export function dayNumToSolar(dayNum: number): SolarDate {
  const dt = new Date(dayNum * MS_PER_DAY);
  const year = dt.getUTCFullYear();
  const month = dt.getUTCMonth() + 1;
  const day = dt.getUTCDate();
  const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  return { year, month, day, dateStr };
}

/**
 * Jean Meeus (Astronomical Algorithms, Ch. 49) 합삭(New Moon) JDE 계산
 */
function newMoonJDE(k: number): number {
  const T = k / 1236.85;
  const T2 = T * T;
  const T3 = T2 * T;
  const T4 = T3 * T;

  const JDE =
    2451550.09766 +
    29.530588861 * k +
    0.00015437 * T2 -
    0.00000015 * T3 +
    0.00000000073 * T4;

  const E = 1 - 0.002516 * T - 0.0000074 * T2;
  const M = mod360(2.5534 + 29.1053567 * k - 0.0000014 * T2 - 0.00000011 * T3) * DEG;
  const Mp =
    mod360(201.5643 + 385.81693528 * k + 0.0107582 * T2 + 0.00001238 * T3 - 0.000000058 * T4) *
    DEG;
  const F =
    mod360(160.7108 + 390.67050284 * k - 0.0016118 * T2 - 0.00000227 * T3 + 0.000000011 * T4) *
    DEG;
  const Om = mod360(124.7746 - 1.56375588 * k + 0.0020672 * T2 + 0.00000215 * T3) * DEG;

  let corr =
    -0.4072 * Math.sin(Mp) +
    0.17241 * E * Math.sin(M) +
    0.01608 * Math.sin(2 * Mp) +
    0.01039 * Math.sin(2 * F) +
    0.00739 * E * Math.sin(Mp - M) -
    0.00514 * E * Math.sin(Mp + M) +
    0.00208 * E * E * Math.sin(2 * M) -
    0.00111 * Math.sin(Mp - 2 * F) -
    0.00057 * Math.sin(Mp + 2 * F) +
    0.00056 * E * Math.sin(2 * Mp + M) -
    0.00042 * Math.sin(3 * Mp) +
    0.00042 * E * Math.sin(M + 2 * F) +
    0.00038 * E * Math.sin(M - 2 * F) -
    0.00024 * E * Math.sin(2 * Mp - M) -
    0.00017 * Math.sin(Om) -
    0.00007 * Math.sin(Mp + 2 * M) +
    0.00004 * Math.sin(2 * Mp - 2 * F) +
    0.00004 * Math.sin(3 * M) +
    0.00003 * Math.sin(Mp + M - 2 * F) +
    0.00003 * Math.sin(2 * Mp + 2 * F) -
    0.00003 * Math.sin(Mp + M + 2 * F) +
    0.00003 * Math.sin(Mp - M + 2 * F) -
    0.00002 * Math.sin(Mp - M - 2 * F) -
    0.00002 * Math.sin(3 * Mp + M) +
    0.00002 * Math.sin(4 * Mp);

  const A1 = (299.77 + 0.107408 * k - 0.009173 * T2) * DEG;
  const A2 = (251.88 + 0.016321 * k) * DEG;
  const A3 = (251.83 + 26.651886 * k) * DEG;
  const A4 = (349.42 + 36.412478 * k) * DEG;
  const A5 = (84.66 + 18.206239 * k) * DEG;
  const A6 = (141.74 + 53.303771 * k) * DEG;
  const A7 = (207.14 + 2.453732 * k) * DEG;
  const A8 = (154.84 + 7.30686 * k) * DEG;
  const A9 = (34.52 + 27.261239 * k) * DEG;
  const A10 = (207.19 + 0.121824 * k) * DEG;
  const A11 = (291.34 + 1.844379 * k) * DEG;
  const A12 = (161.72 + 24.198154 * k) * DEG;
  const A13 = (239.56 + 25.513099 * k) * DEG;
  const A14 = (331.55 + 3.592518 * k) * DEG;

  corr +=
    0.000325 * Math.sin(A1) +
    0.000165 * Math.sin(A2) +
    0.000164 * Math.sin(A3) +
    0.000126 * Math.sin(A4) +
    0.00011 * Math.sin(A5) +
    0.000062 * Math.sin(A6) +
    0.00006 * Math.sin(A7) +
    0.000056 * Math.sin(A8) +
    0.000047 * Math.sin(A9) +
    0.000042 * Math.sin(A10) +
    0.00004 * Math.sin(A11) +
    0.000037 * Math.sin(A12) +
    0.000035 * Math.sin(A13) +
    0.000023 * Math.sin(A14);

  return JDE + corr;
}

/**
 * Jean Meeus (Ch. 25) 태양 시황경 (도 단위)
 */
function solarApparentLongitude(jde: number): number {
  const T = (jde - 2451545.0) / 36525.0;
  const T2 = T * T;
  const L0 = mod360(280.46646 + 36000.76983 * T + 0.0003032 * T2);
  const M = mod360(357.52911 + 35999.05029 * T - 0.0001537 * T2) * DEG;
  const C =
    (1.914602 - 0.004817 * T - 0.000014 * T2) * Math.sin(M) +
    (0.019993 - 0.000101 * T) * Math.sin(2 * M) +
    0.000289 * Math.sin(3 * M);
  const sunTrueLon = L0 + C;
  const omega = (125.04 - 1934.136 * T) * DEG;
  return mod360(sunTrueLon - 0.00569 - 0.00478 * Math.sin(omega));
}

function findSolarTermDayNum(approxYear: number, approxMonth: number, targetDeg: number): number {
  let jde = Date.UTC(approxYear, approxMonth - 1, 21) / MS_PER_DAY + JD_UNIX_EPOCH;
  for (let i = 0; i < 12; i++) {
    const lon = solarApparentLongitude(jde);
    let diff = targetDeg - lon;
    if (diff > 180) diff -= 360;
    if (diff < -180) diff += 360;
    if (Math.abs(diff) < 1e-7) break;
    jde += (diff / 360) * 365.2422;
  }
  return jdToKstDayNum(jde, approxYear);
}

// 연도별(전년 동지달 ~ 금년 동지달 직전) 음력 월 목록 캐시
const suiCache = new Map<number, LunarMonthSpan[]>();

/**
 * 양력 연도 `baseYear`의 전년 동지달(음력 baseYear-1년 11월)부터
 * 금년 동지달(음력 baseYear년 11월) 직전까지의 음력 월 목록을 반환
 */
function getSuiMonths(baseYear: number): LunarMonthSpan[] {
  const cached = suiCache.get(baseYear);
  if (cached) return cached;

  const prevDongzhiDay = findSolarTermDayNum(baseYear - 1, 12, 270);
  const currDongzhiDay = findSolarTermDayNum(baseYear, 12, 270);

  // 전년 동지 전후로 충분한 합삭 목록 생성 (약 16개월)
  const kStart = Math.floor((baseYear - 1 + 11 / 12 - 2000) * 12.3685) - 2;
  const nmDays: number[] = [];
  for (let i = 0; i < 18; i++) {
    const k = kStart + i;
    const approxYr = 2000 + k / 12.3685;
    nmDays.push(jdToKstDayNum(newMoonJDE(k), approxYr));
  }

  const findMonthIdx = (dayNum: number): number => {
    for (let i = 0; i < nmDays.length - 1; i++) {
      if (nmDays[i] <= dayNum && dayNum < nmDays[i + 1]) return i;
    }
    throw new Error(`음력 월 구간 계산 오류: dayNum=${dayNum}`);
  };

  const idxPrev11 = findMonthIdx(prevDongzhiDay);
  const idxCurr11 = findMonthIdx(currDongzhiDay);
  const totalMonths = idxCurr11 - idxPrev11; // 12 (평년) 또는 13 (윤년)

  // 전년 동지(270°) ~ 금년 동지(270°) 사이의 12중기 KST 날짜 집합
  const majorTermDays = new Set<number>();
  const termSpecs: [number, number, number][] = [
    [baseYear - 1, 12, 270],
    [baseYear, 1, 300],
    [baseYear, 2, 330],
    [baseYear, 3, 0],
    [baseYear, 4, 30],
    [baseYear, 5, 60],
    [baseYear, 6, 90],
    [baseYear, 7, 120],
    [baseYear, 8, 150],
    [baseYear, 9, 180],
    [baseYear, 10, 210],
    [baseYear, 11, 240],
  ];
  for (const [ty, tm, deg] of termSpecs) {
    majorTermDays.add(findSolarTermDayNum(ty, tm, deg));
  }

  let leapOffset = -1;
  if (totalMonths === 13) {
    for (let off = 1; off < totalMonths; off++) {
      const start = nmDays[idxPrev11 + off];
      const end = nmDays[idxPrev11 + off + 1];
      let hasMajorTerm = false;
      for (const td of majorTermDays) {
        if (start <= td && td < end) {
          hasMajorTerm = true;
          break;
        }
      }
      if (!hasMajorTerm) {
        leapOffset = off;
        break;
      }
    }
  }

  const spans: LunarMonthSpan[] = [];
  let seq = 0; // 0 -> 전년 11월, 1 -> 전년 12월, 2 -> 금년 1월, ..., 11 -> 금년 10월
  for (let off = 0; off < totalMonths; off++) {
    const isLeap = off === leapOffset;
    if (!isLeap && off > 0) {
      seq += 1;
    }
    const rawMonth = 11 + seq;
    const lunarYear = rawMonth <= 12 ? baseYear - 1 : baseYear;
    const lunarMonth = rawMonth <= 12 ? rawMonth : rawMonth - 12;
    const startDayNum = nmDays[idxPrev11 + off];
    const endDayNum = nmDays[idxPrev11 + off + 1];

    spans.push({
      lunarYear,
      lunarMonth,
      isLeapMonth: isLeap,
      startDayNum,
      endDayNum,
      length: endDayNum - startDayNum,
    });
  }

  suiCache.set(baseYear, spans);
  return spans;
}

function getLunarYearMonths(lunarYear: number): LunarMonthSpan[] {
  if (lunarYear < 1900 || lunarYear > 2100) {
    throw new Error(`음력 지원 범위(1900~2100)를 벗어난 연도입니다: ${lunarYear}`);
  }
  const all = [...getSuiMonths(lunarYear), ...getSuiMonths(lunarYear + 1)];
  return all.filter((m) => m.lunarYear === lunarYear);
}

/**
 * 양력 → 한국 음력(KASI/KST 기준) 변환
 */
export function solarToLunar(year: number, month: number, day: number): LunarDate {
  if (year < 1900 || year > 2100) {
    throw new Error(`지원 범위(1900~2100)를 벗어난 연도입니다: ${year}`);
  }
  const dayNum = ymdToDayNum(year, month, day);
  for (const baseYear of [year, year + 1]) {
    const spans = getSuiMonths(baseYear);
    for (const s of spans) {
      if (s.startDayNum <= dayNum && dayNum < s.endDayNum) {
        return {
          year: s.lunarYear,
          month: s.lunarMonth,
          day: dayNum - s.startDayNum + 1,
          isLeapMonth: s.isLeapMonth,
          monthLength: s.length,
        };
      }
    }
  }
  throw new Error(`음력 변환에 실패했습니다: ${year}-${month}-${day}`);
}

/**
 * 한국 음력(KASI/KST 기준) → 양력 변환
 */
export function lunarToSolar(
  lunarYear: number,
  lunarMonth: number,
  lunarDay: number,
  isLeapMonth = false
): SolarDate {
  if (lunarMonth < 1 || lunarMonth > 12) {
    throw new Error(`유효하지 않은 음력 월입니다: ${lunarMonth}월`);
  }
  const months = getLunarYearMonths(lunarYear);
  const target = months.find(
    (m) => m.lunarMonth === lunarMonth && m.isLeapMonth === isLeapMonth
  );
  if (!target) {
    if (isLeapMonth) {
      throw new Error(`음력 ${lunarYear}년 ${lunarMonth}월은 윤달이 아닙니다.`);
    }
    throw new Error(`음력 ${lunarYear}년 ${lunarMonth}월 정보를 찾을 수 없습니다.`);
  }
  if (lunarDay < 1 || lunarDay > target.length) {
    throw new Error(
      `음력 ${lunarYear}년 ${isLeapMonth ? '윤' : ''}${lunarMonth}월은 ${target.length}일까지입니다.`
    );
  }
  return dayNumToSolar(target.startDayNum + lunarDay - 1);
}

/**
 * 해당 음력 연도에 윤달이 있다면 윤달 월 번호(1~12) 반환, 없으면 null
 */
export function getLunarLeapMonth(lunarYear: number): number | null {
  if (lunarYear < 1900 || lunarYear > 2100) return null;
  const months = getLunarYearMonths(lunarYear);
  const leap = months.find((m) => m.isLeapMonth);
  return leap ? leap.lunarMonth : null;
}

/**
 * 해당 음력 년/월(평달 또는 윤달)의 일수(29 또는 30) 반환
 */
export function getLunarMonthDays(
  lunarYear: number,
  lunarMonth: number,
  isLeapMonth = false
): number {
  const months = getLunarYearMonths(lunarYear);
  const target = months.find(
    (m) => m.lunarMonth === lunarMonth && m.isLeapMonth === isLeapMonth
  );
  return target ? target.length : 29;
}
