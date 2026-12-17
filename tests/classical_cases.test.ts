import { describe, expect, it } from 'vitest';
import classicalSamples from '../data/classical_144_samples.json';
import { calculateTaiyiChart, compareAllSchools, searchAuspiciousPeriods } from '../src/engine';
import { calculateThreeCounts } from '../src/engine/counts';
import { PALACES, SIXTEEN_SPIRITS } from '../src/engine/math';
import { calculateSpirits } from '../src/engine/spirits';
import { calculateTaiyiPalace } from '../src/engine/taiyi';
import type { TaiyiInput } from '../src/types/taiyi';

const BASE_INPUT: TaiyiInput = {
  mode: 'year',
  calendarType: 'solar',
  isLeapMonth: false,
  year: 2026,
  month: 6,
  day: 15,
  hour: 12,
  minute: 0,
  gender: 'male',
  region: '대한민국 (서울)',
  longitude: 126.978,
  latitude: 37.5665,
  timezoneOffset: 9,
  useTrueSolarTime: false,
  question: '',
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

describe('원전 적년 및 치천·치지·치인 검증', () => {
  it('2026년(丙午) 세계 계산이 금경식경 원전 예시와 100% 일치해야 한다', () => {
    const res = calculateTaiyiChart({ ...BASE_INPUT, year: 2026 });
    expect(res.calendar.yearPillar.hanja).toBe('丙午');
    expect(res.accumulatedNumber).toBe(1938583);
    expect(res.cycle360).toBe(343);
    expect(res.dun).toBe('yang');
    expect(res.bureau).toBe(55);
    expect(res.governingOrder).toBe('치천(治天)');
    expect(res.taiyiCycle24).toBe(7);
    expect(res.taiyiPalace).toBe(3);
  });

  it('2027년(丁未) 세계 계산이 금경식경 원전 예시와 100% 일치해야 한다', () => {
    const res = calculateTaiyiChart({ ...BASE_INPUT, year: 2027 });
    expect(res.calendar.yearPillar.hanja).toBe('丁未');
    expect(res.accumulatedNumber).toBe(1938584);
    expect(res.cycle360).toBe(344);
    expect(res.dun).toBe('yang');
    expect(res.bureau).toBe(56);
    expect(res.governingOrder).toBe('치지(治地)');
    expect(res.taiyiCycle24).toBe(8);
    expect(res.taiyiPalace).toBe(3);
  });

  it('태을통종보감(1303년 적년 11,155,219) 2026·2027년 적년이 정밀 조사표와 일치해야 한다', () => {
    const c2026 = compareAllSchools({ ...BASE_INPUT, year: 2026 });
    const c2027 = compareAllSchools({ ...BASE_INPUT, year: 2027 });
    expect(c2026.tongzong.accumulatedNumber).toBe(11155942);
    expect(c2027.tongzong.accumulatedNumber).toBe(11155943);
  });
});

describe('제2장 4절 원전 144국 상세 데이터 표본 대조', () => {
  const sampleChart = calculateTaiyiChart(BASE_INPUT);

  it('양둔 국식 표본(1·16·23·27·30국)의 태을·천목·주산이 원전과 일치해야 한다', () => {
    for (const row of classicalSamples.yang) {
      const taiyi = calculateTaiyiPalace(row.bureau, 'yang');
      expect(taiyi.taiyiPalace).toBe(row.taiyi);

      const spirits = calculateSpirits({
        accumulatedNumber: row.bureau,
        accumulatedYear: row.bureau,
        bureau: row.bureau,
        dun: 'yang',
        taiyiPalace: taiyi.taiyiPalace,
        calendar: sampleChart.calendar,
        mode: 'year',
      });
      const wenchang = spirits.find((s) => s.id === 'wenchang')!;
      const shiji = spirits.find((s) => s.id === 'shiji')!;
      expect(wenchang.ruleTrace.value.startsWith(row.wenchang)).toBe(true);
      expect(shiji.ruleTrace.value.startsWith(row.shiji)).toBe(true);

      const counts = calculateThreeCounts({
        spirits,
        taiyiPalace: taiyi.taiyiPalace,
        dun: 'yang',
        bureau: row.bureau,
      });
      expect(counts.hostCount).toBe(row.hostCount);
      expect(counts.guestCount).toBe(row.guestCount);

      // 양둔 1국의 장수·참장·객산 대조 (Section 19·21)
      if (row.bureau === 1) {
        expect(counts.guestCount).toBe(13);
        expect(counts.hostGeneral).toBe(7);
        expect(counts.hostViceGeneral).toBe(1);
        expect(counts.guestGeneral).toBe(3);
        expect(counts.guestViceGeneral).toBe(9);
      }
    }
  });

  it('음둔 국식 표본(2~12·71·72국)의 태을·천목·계신이 원전과 100% 일치해야 한다', () => {
    for (const row of classicalSamples.yin) {
      const taiyi = calculateTaiyiPalace(row.bureau, 'yin');
      expect(taiyi.taiyiPalace).toBe(row.taiyi);

      const spirits = calculateSpirits({
        accumulatedNumber: row.bureau,
        accumulatedYear: row.bureau,
        bureau: row.bureau,
        dun: 'yin',
        taiyiPalace: taiyi.taiyiPalace,
        calendar: sampleChart.calendar,
        mode: 'year',
      });
      const wenchang = spirits.find((s) => s.id === 'wenchang')!;
      const jishen = spirits.find((s) => s.id === 'jishen')!;
      const shiji = spirits.find((s) => s.id === 'shiji')!;
      expect(wenchang.ruleTrace.value.startsWith(row.wenchang)).toBe(true);
      expect(jishen.ruleTrace.value.startsWith(row.jishen)).toBe(true);
      expect(shiji.ruleTrace.value.startsWith(row.shiji)).toBe(true);

      const counts = calculateThreeCounts({
        spirits,
        taiyiPalace: taiyi.taiyiPalace,
        dun: 'yin',
        bureau: row.bureau,
      });
      expect(counts.hostCount).toBe(row.hostCount);
      expect(counts.guestCount).toBe(row.guestCount);
    }
  });
});

describe('태을 구궁·십육신·음양둔 절기 경계 검증', () => {
  it('양둔·음둔 24주기 전수 검사에서 중궁(5궁)을 제외하고 순행해야 한다', () => {
    for (let i = 1; i <= 24; i++) {
      expect(calculateTaiyiPalace(i, 'yang').taiyiPalace).not.toBe(5);
      expect(calculateTaiyiPalace(i, 'yin').taiyiPalace).not.toBe(5);
    }
    expect(SIXTEEN_SPIRITS).toHaveLength(16);
    expect(PALACES).toHaveLength(9);
  });

  it('시계 포국에서 동지 이후(1월)는 양둔, 하지 이후(8월)는 음둔이어야 한다', () => {
    const jan = calculateTaiyiChart({ ...BASE_INPUT, mode: 'hour', month: 1, day: 15 });
    const aug = calculateTaiyiChart({ ...BASE_INPUT, mode: 'hour', month: 8, day: 15 });
    expect(jan.dun).toBe('yang');
    expect(aug.dun).toBe('yin');
  });

  it('기간 검색 기능이 정상적으로 조건에 맞는 날짜를 반환해야 한다', () => {
    const found = searchAuspiciousPeriods({
      baseInput: BASE_INPUT,
      startDate: '2026-12-01',
      days: 15,
      targetPalaces: [],
      requireHostAdvantage: false,
      excludeBadPatterns: false,
      mode: 'day',
    });
    expect(found.length).toBeGreaterThan(0);
  });

  it('고전 상수(장세·삭법) 역법 모드와 현대 JDN 역법 모드가 각각 독립적으로 계산되어야 한다', () => {
    const modernMonth = calculateTaiyiChart({ ...BASE_INPUT, mode: 'month', calendarMode: 'modern' });
    const classicalMonth = calculateTaiyiChart({ ...BASE_INPUT, mode: 'month', calendarMode: 'classical' });
    expect(modernMonth.accumulatedNumber).not.toBe(classicalMonth.accumulatedNumber);
    expect(classicalMonth.traces[0].title).toContain('고전 장세법');
  });
});
