import { describe, expect, it } from 'vitest';
import { analyzePeriodFlow, calculateTaiyiChart } from '../src/engine';
import { deleteConsultation, importConsultationsJson, loadConsultations, saveConsultation } from '../src/storage/consultationHistory';
import type { SchoolId, TaiyiInput, TaiyiMode } from '../src/types/taiyi';

const BASE: TaiyiInput = {
  mode: 'year',
  calendarType: 'solar',
  isLeapMonth: false,
  year: 2026,
  month: 12,
  day: 17,
  hour: 16,
  minute: 56,
  gender: 'male',
  region: '대한민국 (서울)',
  longitude: 126.978,
  latitude: 37.5665,
  timezoneOffset: 9,
  useTrueSolarTime: true,
  question: '통합 검증',
  school: 'jinjing',
  calendarMode: 'modern',
  yearBoundary: 'source',
  dayBoundary: '23:00',
  dunOverride: 'auto',
  orientation: 'southTop',
  hanjaDisplay: 'both',
  interpretationLevel: 'expert',
  hostLabel: '주체',
  guestLabel: '상대',
  swapHostGuest: false,
};

describe('전 모드(5) × 전 유파(4) 통합 포국 검증', () => {
  const modes: TaiyiMode[] = ['year', 'month', 'day', 'hour', 'destiny'];
  const schools: SchoolId[] = ['jinjing', 'tongzong', 'taojinge', 'taiyiju'];

  it('20가지 모드·유파 조합이 오류 없이 유효한 명반과 지수를 산출해야 한다', () => {
    for (const mode of modes) {
      for (const school of schools) {
        const res = calculateTaiyiChart({ ...BASE, mode, school });
        expect(res.taiyiPalace).toBeGreaterThanOrEqual(1);
        expect(res.taiyiPalace).toBeLessThanOrEqual(9);
        expect(res.taiyiPalace).not.toBe(5);
        expect(res.bureau).toBeGreaterThanOrEqual(1);
        expect(res.bureau).toBeLessThanOrEqual(72);
        expect(res.tasIndex.total).toBeGreaterThanOrEqual(5);
        expect(res.tasIndex.total).toBeLessThanOrEqual(98);
        expect(res.traces.length).toBeGreaterThanOrEqual(10);
      }
    }
  });

  it('기간 흐름 분석(연도별·월별)이 정확한 개수의 명반을 생성해야 한다', () => {
    const yearFlow = analyzePeriodFlow(BASE, 'year', 2026, 10);
    const monthFlow = analyzePeriodFlow(BASE, 'month', 2026, 12);
    expect(yearFlow).toHaveLength(10);
    expect(monthFlow).toHaveLength(12);
    expect(yearFlow[0].year).toBe(2026);
    expect(yearFlow[9].year).toBe(2035);
  });

  it('상담 기록 저장·불러오기 모듈이 Node 환경에서도 안전하게 동작해야 한다', () => {
    expect(Array.isArray(loadConsultations())).toBe(true);
    const saved = saveConsultation({ title: '테스트', summary: '요약', input: BASE });
    expect(saved.length).toBeGreaterThanOrEqual(1);
    const afterDel = deleteConsultation(saved[0].id);
    expect(Array.isArray(afterDel)).toBe(true);

    const imported = importConsultationsJson(JSON.stringify([{ id: 'imp-1', title: '복원 사례', savedAt: '2026-12-17 20:50', summary: '요약', input: BASE }]));
    expect(imported.some((c) => c.id === 'imp-1')).toBe(true);
    expect(() => importConsultationsJson('{"not":"array"}')).toThrow();
  });
});
