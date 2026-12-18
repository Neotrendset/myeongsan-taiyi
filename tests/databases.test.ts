import { describe, expect, it } from 'vitest';
import bureau144 from '../data/taiyi_bureau_144.json';
import calcRules from '../data/taiyi_calculation_rules.json';
import destiny720 from '../data/taiyi_destiny_720.json';
import glossaryData from '../data/glossary.json';
import historicalCases from '../data/historical_cases.json';
import patternRulesDb from '../data/taiyi_pattern_rules.json';
import { analyzeFourLayers, calculateTaiyiChart } from '../src/engine';
import { analyzeSanshiIntegration, computeWeightedFourLayerScore } from '../src/engine/research';
import type { TaiyiInput } from '../src/types/taiyi';

const BASE_DESTINY_INPUT: TaiyiInput = {
  mode: 'destiny',
  calendarType: 'solar',
  isLeapMonth: false,
  year: 1990,
  month: 5,
  day: 12,
  hour: 14,
  minute: 30,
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

describe('4대 핵심 데이터베이스 무결성 검증', () => {
  it('taiyi_bureau_144.json은 양둔 72국·음둔 72국 총 144국과 18개 원전대조 표본을 포함해야 한다', () => {
    expect(bureau144.bureaus).toHaveLength(144);
    expect(bureau144.bureaus.filter((b) => b.dun === 'yang')).toHaveLength(72);
    expect(bureau144.bureaus.filter((b) => b.dun === 'yin')).toHaveLength(72);
    expect(bureau144.bureaus.filter((b) => b.verification.source_confirmed)).toHaveLength(18);
    expect(bureau144.bureaus.every((b) => b.taiyiPalace !== 5)).toBe(true);
  });

  it('taiyi_calculation_rules, taiyi_pattern_rules, taiyi_destiny_720 스키마가 완전해야 한다', () => {
    expect(calcRules.accumulationRules.length).toBeGreaterThanOrEqual(5);
    expect(calcRules.spiritRules.length).toBeGreaterThanOrEqual(6);
    expect(patternRulesDb.eightGates.baseMapping).toHaveLength(8);
    expect(patternRulesDb.patterns.length).toBeGreaterThanOrEqual(12);
    expect(destiny720.fiveYuan).toHaveLength(5);
    expect(destiny720.twelvePalaces).toHaveLength(12);
  });

  it('glossary.json의 모든 용어 ID가 고유하고 연관 용어(relatedIds)가 유효해야 한다', () => {
    const ids = new Set(glossaryData.map((g) => g.id));
    expect(ids.size).toBe(glossaryData.length);
    expect(glossaryData.length).toBeGreaterThanOrEqual(30);
    for (const entry of glossaryData) {
      for (const rel of entry.relatedIds) {
        expect(ids.has(rel)).toBe(true);
      }
    }
  });
});

describe('인도명법 720수 천지인 삼수 및 한운 엔진 검증', () => {
  it('destiny 모드에서 720 천수·72 지수·12 인수·명궁·신궁·한운을 산출해야 한다', () => {
    const res = calculateTaiyiChart(BASE_DESTINY_INPUT);
    expect(res.destiny).toBeDefined();
    expect(res.destiny!.threeNumbers.heaven720).toBeGreaterThanOrEqual(1);
    expect(res.destiny!.threeNumbers.heaven720).toBeLessThanOrEqual(720);
    expect(res.destiny!.threeNumbers.earth72).toBeGreaterThanOrEqual(1);
    expect(res.destiny!.threeNumbers.earth72).toBeLessThanOrEqual(72);
    expect(res.destiny!.threeNumbers.human12).toBeGreaterThanOrEqual(1);
    expect(res.destiny!.threeNumbers.human12).toBeLessThanOrEqual(12);
    expect(res.destiny!.lifePalace).toBeTruthy();
    expect(res.destiny!.bodyPalace).toBeTruthy();
    expect(res.destiny!.limits.length).toBe(5);
    expect(res.destiny!.twelvePalaces.length).toBe(12);
    expect(res.destiny!.fiveBlessingsAndThreeBases.fiveBlessings).toBeTruthy();
  });

  it('역사 검증 데이터셋(사건군·대조군), 사계 가중치 모형, 삼식 통합 분석이 정상 동작해야 한다', () => {
    expect(historicalCases.some((c) => c.type === 'event')).toBe(true);
    expect(historicalCases.some((c) => c.type === 'control')).toBe(true);

    const layers = analyzeFourLayers({ ...BASE_DESTINY_INPUT, mode: 'year' });
    const weighted = computeWeightedFourLayerScore(layers, 'annual_biz');
    expect(weighted.score).toBeGreaterThanOrEqual(5);
    expect(weighted.score).toBeLessThanOrEqual(98);

    const sanshi = analyzeSanshiIntegration({ ...BASE_DESTINY_INPUT, mode: 'hour' });
    expect(sanshi.qimen.bureau).toBeGreaterThanOrEqual(1);
    expect(sanshi.qimen.bureau).toBeLessThanOrEqual(9);
    expect(sanshi.liuren.monthGeneral).toBeTruthy();
    expect(sanshi.synthesis).toContain('천시·태을수');
  });
});
