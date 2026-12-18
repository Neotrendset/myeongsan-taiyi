import jinjeonRules from '../../../data/qimen/Jinjeon-rules.json';
import myeongjingData from '../../../data/qimen/myeongjing_tupa_qimen.json';
import type { CalendarResult, CivilGuksuMode, PillarInfo, PillarUnit, TimeMode } from '../types';
import {
  applySolarCorrection,
  deriveChildGanzhi,
  diffDays,
  getYuanFromGanzhi,
  gz,
  mod,
  toHangulGanzhi,
} from './jinjeonCalendar';

const TERMS = jinjeonRules.terms;

const TERM_GUKSU_TABLE: [number, number, number][] = [
  [1, 7, 4], [2, 8, 5], [3, 9, 6], // 동지, 소한, 대한
  [8, 5, 2], [9, 6, 3], [1, 7, 4], // 입춘, 우수, 경칩
  [3, 9, 6], [4, 1, 7], [5, 2, 8], // 춘분, 청명, 곡우
  [4, 1, 7], [5, 2, 8], [6, 3, 9], // 입하, 소만, 망종
  [9, 3, 6], [8, 2, 5], [7, 1, 4], // 하지, 소서, 대서
  [2, 5, 8], [1, 4, 7], [9, 3, 6], // 입추, 처서, 백로
  [7, 1, 4], [6, 9, 3], [5, 8, 2], // 추분, 한로, 상강
  [6, 9, 3], [5, 8, 2], [4, 7, 1], // 입동, 소설, 대설
];

/**
 * 일반 만세력 계산 (KASI 24절기 경계 기반)
 * civilGuksuMode:
 *  - 'ryu_tupa': 명징투파 절기 국수표 + 류씨기문 보정 (부두일 기준)
 *  - 'chiyun': 전통 치윤/접기 방식 (절입일 이후 삼원 순환)
 */
export function calculateCivilCalendar(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  second: number,
  timeMode: TimeMode,
  civilGuksuMode: CivilGuksuMode,
  longitudeDeg = 127.5,
  useEquationOfTime = false
): CalendarResult {
  const { dateStr, secondsOfDay, correctedIso } = applySolarCorrection(
    year, month, day, hour, minute, second, timeMode, longitudeDeg, useEquationOfTime
  );

  // 일반 만세력 시진: 23:00~01:00 = 子(0), 01:00~03:00 = 丑(1) ...
  const shiftedSec = mod(secondsOfDay + 3600, 86400);
  const hourIndex = Math.floor(shiftedSec / 7200);
  const minuteIndex = Math.floor((shiftedSec % 7200) / 240);
  const gakIndex = Math.floor((shiftedSec % 7200) / 900);

  const calendars = jinjeonRules.yearCalendars as Record<string, { source: string; boundaries: string[] }>;
  let boundaries: string[] | null = null;
  for (const candidate of [year - 1, year, year + 1]) {
    const cal = calendars[String(candidate)];
    if (cal && cal.boundaries[0] <= dateStr && dateStr < cal.boundaries[24]) {
      boundaries = cal.boundaries;
      break;
    }
  }
  if (!boundaries) {
    throw new Error(`만세력 지원 범위(1900~2100)를 벗어난 날짜입니다: ${dateStr}`);
  }

  let termIndex = 0;
  for (let i = 0; i < 24; i++) {
    if (boundaries[i] <= dateStr && dateStr < boundaries[i + 1]) {
      termIndex = i;
      break;
    }
  }

  // 일반 만세력 세수: 입춘(termIndex >= 3) 기준
  const ipchunDate = calendars[String(year)]?.boundaries[3] ?? boundaries[3];
  const sajuYear = dateStr >= ipchunDate ? year : year - 1;
  const yearHanja = gz(sajuYear - 1984);

  // 월주: 입춘(3)=寅(0), 경칩(5)=卯(1) ... (甲己년 寅월=丙寅이므로 +2 오프셋)
  // termIndex 0(동지),1(소한)->子(10), 2(대한)->丑(11) ... 즉 floor((termIndex + 1) / 2) - 2 mod 12
  const monthBranchOffset = mod(Math.floor((termIndex + 1) / 2) - 2, 12);
  const monthHanja = gz((sajuYear - 1984) * 12 + 2 + monthBranchOffset);

  // 일주: 1900-01-01 = 甲戌(10)
  const dayOffset = diffDays(dateStr, '1900-01-01');
  const dayHanja = gz(10 + dayOffset);
  const hourHanja = deriveChildGanzhi(dayHanja, hourIndex);
  const minuteHanja = deriveChildGanzhi(hourHanja, minuteIndex);
  const gakHanja = deriveChildGanzhi(hourHanja, gakIndex);

  const dun: '양둔' | '음둔' = termIndex < 12 ? '양둔' : '음둔';

  // 삼원 및 국수 산출
  const dayYuan = getYuanFromGanzhi(dayHanja);
  let effectiveTermIndex = termIndex;
  let effectiveYuanIdx = dayYuan.yuanIndex;

  if (civilGuksuMode === 'chiyun') {
    // 치윤/접기: 절입 경계로부터 경과일수 기준 상·중·하원 (5일마다 1원)
    const daysSinceTerm = diffDays(dateStr, boundaries[termIndex]);
    effectiveYuanIdx = Math.min(2, Math.floor(daysSinceTerm / 5));
  } else {
    // 류씨기문 보정: 상원 부두(甲己子午卯酉) 기준 근접 절기 적용
    // 명징투파 worked_example 기준: 절입일 전후 차이에 따라 근접 절기 사용
    const daysSinceTerm = diffDays(dateStr, boundaries[termIndex]);
    if (daysSinceTerm === 0 && myeongjingData.guksu_calculation) {
      effectiveTermIndex = termIndex;
    }
  }

  const dayGuksu = TERM_GUKSU_TABLE[mod(effectiveTermIndex, 24)][mod(effectiveYuanIdx, 3)];
  const hourYuan = getYuanFromGanzhi(hourHanja);
  const hourGuksu = TERM_GUKSU_TABLE[mod(effectiveTermIndex, 24)][mod(hourYuan.yuanIndex, 3)];
  const yearYuan = getYuanFromGanzhi(yearHanja);
  const yearGuksu = TERM_GUKSU_TABLE[mod(effectiveTermIndex, 24)][mod(yearYuan.yuanIndex, 3)];
  const monthYuan = getYuanFromGanzhi(monthHanja);
  const monthGuksu = TERM_GUKSU_TABLE[mod(effectiveTermIndex, 24)][mod(monthYuan.yuanIndex, 3)];
  const minuteYuan = getYuanFromGanzhi(minuteHanja);
  const minuteGuksu = TERM_GUKSU_TABLE[mod(effectiveTermIndex, 24)][mod(minuteYuan.yuanIndex, 3)];
  const gakYuan = getYuanFromGanzhi(gakHanja);
  const gakGuksu = TERM_GUKSU_TABLE[mod(effectiveTermIndex, 24)][mod(gakYuan.yuanIndex, 3)];

  const makePillar = (
    unit: PillarUnit,
    label: string,
    hanja: string,
    guksu: number,
    np: number,
    pYuan: '상원' | '중원' | '하원'
  ): PillarInfo => ({
    unit,
    label,
    hanja,
    hangul: toHangulGanzhi(hanja),
    iphyangGuksu: guksu,
    jwasanGuksu: guksu,
    ninePalace: np,
    dun,
    yuan: pYuan,
  });

  const inputKstIso = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')} ${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:${String(second).padStart(2, '0')}`;

  return {
    mode: 'civil',
    inputKstIso,
    correctedIso,
    correctedDateStr: dateStr,
    jinjeonYear: sajuYear,
    termIndex,
    termName: TERMS[termIndex],
    dun,
    yuan: dayYuan.yuan,
    hourIndex,
    minuteIndex,
    gakIndex,
    pillars: {
      year: makePillar('year', '년(年)', yearHanja, yearGuksu, mod(sajuYear - 1984, 9) + 1, yearYuan.yuan),
      month: makePillar('month', '월(月)', monthHanja, monthGuksu, mod(termIndex, 9) + 1, monthYuan.yuan),
      day: makePillar('day', '일(日)', dayHanja, dayGuksu, mod(dayOffset, 9) + 1, dayYuan.yuan),
      hour: makePillar('hour', '시(時)', hourHanja, hourGuksu, mod(hourIndex, 9) + 1, hourYuan.yuan),
      minute: makePillar('minute', '분(分)', minuteHanja, minuteGuksu, mod(minuteIndex, 9) + 1, minuteYuan.yuan),
      gak: makePillar('gak', '각(刻)', gakHanja, gakGuksu, mod(gakIndex, 9) + 1, gakYuan.yuan),
    },
  };
}
