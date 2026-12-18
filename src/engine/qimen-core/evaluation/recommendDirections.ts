import type {
  CalendarMode,
  CivilGuksuMode,
  DirectionEval,
  PurposeId,
  TimeMode,
} from '../types';
import { calculateJinjeonCalendar } from '../calendar/jinjeonCalendar';
import { calculateCivilCalendar } from '../calendar/civilCalendar';
import { plotQimenBoard } from '../qimen/plotBoard';
import { evaluateBoardDirections } from './evaluateDirections';

const BRANCH_TIME_LABELS = [
  '00:00~02:00 (子시)',
  '02:00~04:00 (丑시)',
  '04:00~06:00 (寅시)',
  '06:00~08:00 (卯시)',
  '08:00~10:00 (辰시)',
  '10:00~12:00 (巳시)',
  '12:00~14:00 (午시)',
  '14:00~16:00 (未시)',
  '16:00~18:00 (申시)',
  '18:00~20:00 (酉시)',
  '20:00~22:00 (戌시)',
  '22:00~24:00 (亥시)',
];

export interface RecommendedSlot {
  dateStr: string;
  timeStr: string;
  timeRangeLabel: string;
  yearHanja: string;
  monthHanja: string;
  dayHanja: string;
  hourHanja: string;
  dun: '양둔' | '음둔';
  guksu: number;
  palace: number;
  directionKo: string;
  trigram: string;
  gate: string | null;
  spirit: string | null;
  heaven: string;
  earth: string;
  eval: DirectionEval;
}

export function findBestDirectionsInRange(params: {
  startDateStr: string;
  days?: number; // default 90 (3개월)
  calendarMode: CalendarMode;
  civilGuksuMode: CivilGuksuMode;
  timeMode: TimeMode;
  purpose: PurposeId;
  targetPalace?: number | 'all';
  limit?: number;
}): RecommendedSlot[] {
  const {
    startDateStr,
    days = 90,
    calendarMode,
    civilGuksuMode,
    timeMode,
    purpose,
    targetPalace = 'all',
    limit = 24,
  } = params;

  const [sy, sm, sd] = startDateStr.split('-').map(Number);
  const startDt = new Date(sy, sm - 1, sd);
  const candidates: RecommendedSlot[] = [];

  const targetPalaces =
    targetPalace === 'all' ? [1, 2, 3, 4, 6, 7, 8, 9] : [targetPalace];

  for (let dOffset = 0; dOffset < days; dOffset++) {
    const cur = new Date(startDt);
    cur.setDate(startDt.getDate() + dOffset);
    const y = cur.getFullYear();
    if (y < 1900 || y > 2100) continue;
    const m = cur.getMonth() + 1;
    const d = cur.getDate();
    const curDateStr = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

    for (let hIdx = 0; hIdx < 12; hIdx++) {
      // 현대시 보정(-30분) 고려하여 각 시진 중앙 시각(01:30, 03:30, ...)으로 샘플링
      const sampleHour = hIdx * 2 + 1;
      const sampleMin = 30;
      const timeStr = `${String(sampleHour).padStart(2, '0')}:${String(sampleMin).padStart(2, '0')}:00`;

      try {
        const cal =
          calendarMode === 'jinjeon'
            ? calculateJinjeonCalendar(y, m, d, sampleHour, sampleMin, 0, timeMode, 127.5)
            : calculateCivilCalendar(
                y,
                m,
                d,
                sampleHour,
                sampleMin,
                0,
                timeMode,
                civilGuksuMode,
                127.5
              );

        const hp = cal.pillars.hour;
        const board = plotQimenBoard({
          unit: 'hour',
          boardType: 'iphyang',
          dun: hp.dun,
          guksu: hp.iphyangGuksu,
          ninePalaceCenter: hp.ninePalace,
          targetGanzhi: hp.hanja,
        });

        const evals = evaluateBoardDirections(board, purpose);

        for (const pNum of targetPalaces) {
          const ev = evals[pNum];
          if (!ev || ev.score < 60 || ev.adverseMatches.length > 0) continue;

          const pData = board.palaces[pNum];
          candidates.push({
            dateStr: curDateStr,
            timeStr,
            timeRangeLabel: BRANCH_TIME_LABELS[cal.hourIndex] ?? timeStr,
            yearHanja: cal.pillars.year.hanja,
            monthHanja: cal.pillars.month.hanja,
            dayHanja: cal.pillars.day.hanja,
            hourHanja: hp.hanja,
            dun: hp.dun,
            guksu: hp.iphyangGuksu,
            palace: pNum,
            directionKo: ev.directionKo,
            trigram: ev.trigram,
            gate: pData.gate,
            spirit: pData.spirit,
            heaven: pData.heaven,
            earth: pData.earth,
            eval: ev,
          });
        }
      } catch {
        // Ignore out-of-range dates
      }
    }
  }

  candidates.sort((a, b) => {
    if (b.eval.score !== a.eval.score) return b.eval.score - a.eval.score;
    if (b.eval.purposeBonus !== a.eval.purposeBonus) return b.eval.purposeBonus ? 1 : -1;
    return b.eval.favorableMatches.length - a.eval.favorableMatches.length;
  });

  return candidates.slice(0, limit);
}
