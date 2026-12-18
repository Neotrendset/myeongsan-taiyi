import jinjeonRules from '../../../data/qimen/Jinjeon-rules.json';
import type { CalendarResult, PillarInfo, PillarUnit, TimeMode } from '../types';

const STEMS = jinjeonRules.stems; // ['甲','乙','丙','丁','戊','己','庚','辛','壬','癸']
const BRANCHES = jinjeonRules.branches; // ['子','丑','寅','卯','辰','巳','午','未','申','酉','戌','亥']
const TERMS = jinjeonRules.terms;

const STEM_HANGUL: Record<string, string> = {
  甲: '갑', 乙: '을', 丙: '병', 丁: '정', 戊: '무',
  己: '기', 庚: '경', 辛: '신', 壬: '임', 癸: '계',
};

const BRANCH_HANGUL: Record<string, string> = {
  子: '자', 丑: '축', 寅: '인', 卯: '묘', 辰: '진', 巳: '사',
  午: '오', 未: '미', 申: '신', 酉: '유', 戌: '술', 亥: '해',
};

export function toHangulGanzhi(hanja: string): string {
  if (!hanja || hanja.length < 2) return hanja;
  return (STEM_HANGUL[hanja[0]] ?? hanja[0]) + (BRANCH_HANGUL[hanja[1]] ?? hanja[1]);
}

export function mod(n: number, m: number): number {
  return ((n % m) + m) % m;
}

export function gz(k: number): string {
  return STEMS[mod(k, 10)] + BRANCHES[mod(k, 12)];
}

export function parseDateUTC(dateStr: string): number {
  const [y, m, d] = dateStr.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

export function diffDays(a: string, b: string): number {
  return Math.round((parseDateUTC(a) - parseDateUTC(b)) / 86400000);
}

/**
 * 균시차(Equation of Time, 초 단위) 근사 계산
 */
export function getEquationOfTimeSeconds(year: number, month: number, day: number): number {
  const startOfYear = Date.UTC(year, 0, 1);
  const current = Date.UTC(year, month - 1, day);
  const dayOfYear = Math.floor((current - startOfYear) / 86400000) + 1;
  const b = (2 * Math.PI * (dayOfYear - 81)) / 365;
  const eotMin = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b);
  return Math.round(eotMin * 60);
}

/**
 * KST 문자열(또는 Date + 오프셋)에서 보정 시각 계산
 * 현대시(한국 기준 동경 127°30'): -1800초 (-30분)
 * 고전시: 0초 보정
 * useEquationOfTime: true 시 균시차(진태양시) 추가 보정
 */
export function applySolarCorrection(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  second: number,
  timeMode: TimeMode,
  longitudeDeg = 127.5,
  useEquationOfTime = false
): { dateStr: string; secondsOfDay: number; correctedIso: string } {
  const lonCorrSec = timeMode === 'modern' ? Math.round((longitudeDeg - 135) * 240) : 0;
  const eotSec = useEquationOfTime ? getEquationOfTimeSeconds(year, month, day) : 0;
  const corrSec = lonCorrSec + eotSec;
  const utcMs = Date.UTC(year, month - 1, day, hour, minute, second) + corrSec * 1000;
  const dt = new Date(utcMs);
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  const hh = String(dt.getUTCHours()).padStart(2, '0');
  const mm = String(dt.getUTCMinutes()).padStart(2, '0');
  const ss = String(dt.getUTCSeconds()).padStart(2, '0');
  const secondsOfDay = dt.getUTCHours() * 3600 + dt.getUTCMinutes() * 60 + dt.getUTCSeconds();
  return {
    dateStr: `${y}-${m}-${d}`,
    secondsOfDay,
    correctedIso: `${y}-${m}-${d} ${hh}:${mm}:${ss}`,
  };
}

/**
 * 오자/오서법으로 상위 간지(년->월, 일->시, 시->각)의 하위 간지 계산
 */
export function deriveChildGanzhi(parentGanzhi: string, childIndex: number): string {
  const stemIdx = STEMS.indexOf(parentGanzhi[0]);
  const startStemIdx = mod(stemIdx, 5) * 2; // 甲己->甲(0), 乙庚->丙(2), 丙辛->戊(4), 丁壬->庚(6), 戊癸->壬(8)
  return STEMS[mod(startStemIdx + childIndex, 10)] + BRANCHES[mod(childIndex, 12)];
}

/**
 * 천간/지지 기반 낙서 구궁수 및 국수 보조 산출 (년반·월반·각반용)
 */
function calcGuksuFromTermAndYuan(termIndex: number, yuanIndex: number): number {
  // 명징투파 절기 국수표 (동지~대설, 24절기)
  const termGuksuTable: [number, number, number][] = [
    [1, 7, 4], [2, 8, 5], [3, 9, 6], // 동지, 소한, 대한
    [8, 5, 2], [9, 6, 3], [1, 7, 4], // 입춘, 우수, 경칩
    [3, 9, 6], [4, 1, 7], [5, 2, 8], // 춘분, 청명, 곡우
    [4, 1, 7], [5, 2, 8], [6, 3, 9], // 입하, 소만, 망종
    [9, 3, 6], [8, 2, 5], [7, 1, 4], // 하지, 소서, 대서
    [2, 5, 8], [1, 4, 7], [9, 3, 6], // 입추, 처서, 백로
    [7, 1, 4], [6, 9, 3], [5, 8, 2], // 추분, 한로, 상강
    [6, 9, 3], [5, 8, 2], [4, 7, 1], // 입동, 소설, 대설
  ];
  const row = termGuksuTable[mod(termIndex, 24)];
  return row[mod(yuanIndex, 3)];
}

export function getYuanFromGanzhi(ganzhi: string): { yuan: '상원' | '중원' | '하원'; yuanIndex: number } {
  const sIdx = STEMS.indexOf(ganzhi[0]);
  const bIdx = BRANCHES.indexOf(ganzhi[1]);
  // 60갑자 인덱스 계산: (6*s - 5*b) mod 60
  const idx60 = mod(6 * sIdx - 5 * bIdx, 60);
  const posIn15 = mod(idx60, 15);
  if (posIn15 < 5) return { yuan: '상원', yuanIndex: 0 };
  if (posIn15 < 10) return { yuan: '중원', yuanIndex: 1 };
  return { yuan: '하원', yuanIndex: 2 };
}

export function calculateJinjeonCalendar(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  second: number,
  timeMode: TimeMode,
  longitudeDeg = 127.5,
  useEquationOfTime = false
): CalendarResult {
  const { dateStr, secondsOfDay, correctedIso } = applySolarCorrection(
    year, month, day, hour, minute, second, timeMode, longitudeDeg, useEquationOfTime
  );
  const hourIndex = Math.floor(secondsOfDay / 7200); // 0..11
  const minuteIndex = Math.floor((secondsOfDay % 7200) / 240); // 0..29 (4분 = 240초)
  const gakIndex = Math.floor((secondsOfDay % 7200) / 900); // 0..7 (15분 = 900초)

  const calendars = jinjeonRules.yearCalendars as Record<string, { source: string; boundaries: string[] }>;
  let jinjeonYear = year;
  let boundaries: string[] | null = null;

  for (const candidate of [year - 1, year, year + 1]) {
    const cal = calendars[String(candidate)];
    if (cal && cal.boundaries[0] <= dateStr && dateStr < cal.boundaries[24]) {
      jinjeonYear = candidate;
      boundaries = cal.boundaries;
      break;
    }
  }
  if (!boundaries) {
    throw new Error(`진전력 지원 범위(1900~2100)를 벗어난 날짜입니다: ${dateStr}`);
  }

  let termIndex = 0;
  for (let i = 0; i < 24; i++) {
    if (boundaries[i] <= dateStr && dateStr < boundaries[i + 1]) {
      termIndex = i;
      break;
    }
  }

  const ordinal = 1 + diffDays(dateStr, boundaries[termIndex]);
  const length = diffDays(boundaries[termIndex + 1], boundaries[termIndex]);
  const repeatAt = jinjeonRules.rules.repeatByTermModulo3[mod(termIndex, 3)];
  const slot = length === 16 && ordinal > repeatAt ? ordinal - 1 : ordinal;
  const canonicalDayOfYear = 15 * termIndex + slot;

  const yearHanja = gz(jinjeonYear - 1984);
  const monthHanja = gz((jinjeonYear - 1984) * 12 + Math.floor(termIndex / 2));

  const row = (jinjeonRules.rows as any)[termIndex][slot - 1];
  const dayHanja: string = row.day;
  const hourHanja: string = row.hours[hourIndex];
  const minuteHanja: string = deriveChildGanzhi(hourHanja, minuteIndex);
  const gakHanja: string = deriveChildGanzhi(hourHanja, gakIndex);

  const dun: '양둔' | '음둔' = termIndex < 12 ? '양둔' : '음둔';
  const yuanIndex = slot <= 5 ? 0 : slot <= 10 ? 1 : 2;
  const yuan: '상원' | '중원' | '하원' = yuanIndex === 0 ? '상원' : yuanIndex === 1 ? '중원' : '하원';

  const dayFacing = row.facing[0] ?? calcGuksuFromTermAndYuan(termIndex, yuanIndex);
  const daySitting = row.sitting[0] ?? dayFacing;
  const dayNinePalace = row.ninePalace[0] ?? 1;

  const hourFacing = row.facing[1 + hourIndex] ?? dayFacing;
  const hourSitting = row.sitting[1 + hourIndex] ?? daySitting;
  const hourNinePalace = row.ninePalace[1 + hourIndex] ?? 1;

  const yearYuan = getYuanFromGanzhi(yearHanja);
  const yearGuksu = calcGuksuFromTermAndYuan(termIndex, yearYuan.yuanIndex);
  const monthYuan = getYuanFromGanzhi(monthHanja);
  const monthGuksu = calcGuksuFromTermAndYuan(termIndex, monthYuan.yuanIndex);
  const minuteYuan = getYuanFromGanzhi(minuteHanja);
  const minuteGuksu = calcGuksuFromTermAndYuan(termIndex, minuteYuan.yuanIndex);
  const gakYuan = getYuanFromGanzhi(gakHanja);
  const gakGuksu = calcGuksuFromTermAndYuan(termIndex, gakYuan.yuanIndex);

  const makePillar = (
    unit: PillarUnit,
    label: string,
    hanja: string,
    ip: number,
    jw: number,
    np: number,
    pDun: '양둔' | '음둔',
    pYuan: '상원' | '중원' | '하원'
  ): PillarInfo => ({
    unit,
    label,
    hanja,
    hangul: toHangulGanzhi(hanja),
    iphyangGuksu: ip,
    jwasanGuksu: jw,
    ninePalace: np,
    dun: pDun,
    yuan: pYuan,
  });

  const inputKstIso = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')} ${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:${String(second).padStart(2, '0')}`;

  return {
    mode: 'jinjeon',
    inputKstIso,
    correctedIso,
    correctedDateStr: dateStr,
    jinjeonYear,
    canonicalDayOfYear,
    termIndex,
    termName: TERMS[termIndex],
    dun,
    yuan,
    hourIndex,
    minuteIndex,
    gakIndex,
    pillars: {
      year: makePillar('year', '년(年)', yearHanja, yearGuksu, yearGuksu, mod(jinjeonYear - 1984, 9) + 1, dun, yearYuan.yuan),
      month: makePillar('month', '월(月)', monthHanja, monthGuksu, monthGuksu, mod(termIndex, 9) + 1, dun, monthYuan.yuan),
      day: makePillar('day', '일(日)', dayHanja, dayFacing, daySitting, dayNinePalace, dun, yuan),
      hour: makePillar('hour', '시(時)', hourHanja, hourFacing, hourSitting, hourNinePalace, dun, yuan),
      minute: makePillar('minute', '분(分)', minuteHanja, minuteGuksu, minuteGuksu, mod(minuteIndex, 9) + 1, dun, minuteYuan.yuan),
      gak: makePillar('gak', '각(刻)', gakHanja, gakGuksu, gakGuksu, mod(gakIndex, 9) + 1, dun, gakYuan.yuan),
    },
  };
}
