import { HEAVENLY_STEMS, EARTHLY_BRANCHES, WOLJANG_TABLE } from "../data/rules.js";

export function getGanzhiByIndex(idx) {
  const norm = ((idx % 60) + 60) % 60;
  const stem = HEAVENLY_STEMS[norm % 10];
  const branch = EARTHLY_BRANCHES[norm % 12];
  return {
    index: norm,
    hanja: stem.hanja + branch.hanja,
    hangul: stem.hangul + branch.hangul,
    stem,
    branch,
  };
}

export function findGanzhiIndex(hanja) {
  if (!hanja || hanja.length !== 2) return 0;
  const sIdx = HEAVENLY_STEMS.findIndex((s) => s.hanja === hanja[0]);
  const bIdx = EARTHLY_BRANCHES.findIndex((b) => b.hanja === hanja[1]);
  if (sIdx < 0 || bIdx < 0) return 0;
  for (let i = 0; i < 60; i++) {
    if (i % 10 === sIdx && i % 12 === bIdx) return i;
  }
  return 0;
}

// 1900-01-01(甲戌, index 10) 기준 일진 인덱스 계산
export function getDayGanzhiIndex(year, month, day) {
  const utcTarget = Date.UTC(year, month - 1, day);
  const utcBase = Date.UTC(1900, 0, 1);
  const diffDays = Math.round((utcTarget - utcBase) / 86400000);
  return ((10 + diffDays) % 60 + 60) % 60;
}

// 시지 인덱스 (23:00~00:59 -> 0(子), 01:00~02:59 -> 1(丑), ...)
export function getHourBranchIndex(hour) {
  return Math.floor(((hour + 1) % 24) / 2);
}

// 오자둔법(五鼠遁法)
export function getHourGanzhiIndex(dayStemIndex, hourBranchIndex) {
  const ziStartStem = (dayStemIndex % 5) * 2;
  const hourStemIndex = (ziStartStem + hourBranchIndex) % 10;
  for (let i = 0; i < 60; i++) {
    if (i % 10 === hourStemIndex && i % 12 === hourBranchIndex) return i;
  }
  return 0;
}

// 태양 황경(도, 0~360) 근사 계산
export function getSolarLongitude(dateUtc) {
  const jd = dateUtc.getTime() / 86400000 + 2440587.5;
  const n = jd - 2451545.0;
  const L = ((280.460 + 0.9856474 * n) % 360 + 360) % 360;
  const g = (((357.528 + 0.9856003 * n) % 360 + 360) % 360) * (Math.PI / 180);
  const lambda = L + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g);
  return ((lambda % 360) + 360) % 360;
}

const SOLAR_TERM_FROM_VERNAL = [
  "춘분", "청명", "곡우", "입하", "소만", "망종",
  "하지", "소서", "대서", "입추", "처서", "백로",
  "추분", "한로", "상강", "입동", "소설", "대설",
  "동지", "소한", "대한", "입춘", "우수", "경칩",
];

export function getSolarTermInfo(year, month, day, hour = 12) {
  const utc = new Date(Date.UTC(year, month - 1, day, hour - 9, 0, 0));
  const lon = getSolarLongitude(utc);
  const idx = Math.floor(lon / 15) % 24;
  return {
    longitude: lon,
    termName: SOLAR_TERM_FROM_VERNAL[idx],
    solarMonthOffset: Math.floor((((lon - 315) % 360) + 360) % 360 / 30),
    isBeforeLichun: lon >= 270 && lon < 315 && month <= 2,
  };
}

export function getWoljangBySolarLongitude(lon) {
  const norm = ((lon % 360) + 360) % 360;
  for (const row of WOLJANG_TABLE) {
    if (norm >= row.minLon && norm < row.maxLon) {
      return row;
    }
  }
  return WOLJANG_TABLE[0];
}

export function getFullPillars(year, month, day, hour = 12) {
  const term = getSolarTermInfo(year, month, day, hour);
  const effectiveYear = term.isBeforeLichun ? year - 1 : year;
  const yearIndex = ((effectiveYear - 4) % 60 + 60) % 60;
  const yearGz = getGanzhiByIndex(yearIndex);

  const yinMonthStemStart = ((yearGz.stem.index % 5) * 2 + 2) % 10;
  const monthStemIndex = (yinMonthStemStart + term.solarMonthOffset) % 10;
  const monthBranchIndex = (2 + term.solarMonthOffset) % 12;
  let monthIndex = 0;
  for (let i = 0; i < 60; i++) {
    if (i % 10 === monthStemIndex && i % 12 === monthBranchIndex) {
      monthIndex = i;
      break;
    }
  }
  const monthGz = getGanzhiByIndex(monthIndex);

  const dayIndex = getDayGanzhiIndex(year, month, day);
  const dayGz = getGanzhiByIndex(dayIndex);

  const hourBranchIndex = getHourBranchIndex(hour);
  const hourIndex = getHourGanzhiIndex(dayGz.stem.index, hourBranchIndex);
  const hourGz = getGanzhiByIndex(hourIndex);

  const woljangInfo = getWoljangBySolarLongitude(term.longitude);

  return {
    year: yearGz,
    month: monthGz,
    day: dayGz,
    hour: hourGz,
    solarTerm: term.termName,
    solarLongitude: term.longitude,
    woljangInfo,
  };
}
