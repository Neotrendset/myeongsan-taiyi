import { describe, expect, it } from 'vitest';
import bureau144 from '../data/taiyi_bureau_144.json';
import { getDateInputError, lunarToSolar } from '../src/calendar';
import { analyzePeriodFlow, calculateTaiyiChart } from '../src/engine';
import { isAdjacentPalace, ringAngleDeg } from '../src/engine/math';
import { buildSanshiDirectionComparison } from '../src/engine/sanshi/directionsAndTiming';
import { analyzeSanshiV2 } from '../src/engine/sanshi/integration';
import { formatKstDateTime } from '../src/storage/consultationHistory';
import type { TaiyiInput } from '../src/types/taiyi';
import worker from '../worker/index';

const BASE: TaiyiInput = {
  mode: 'month', calendarType: 'solar', isLeapMonth: false,
  year: 2027, month: 1, day: 1, hour: 12, minute: 0,
  gender: 'male', region: '대한민국 (서울)', longitude: 126.978, latitude: 37.5665, timezoneOffset: 9,
  useTrueSolarTime: false, question: '', school: 'jinjing', calendarMode: 'modern',
  yearBoundary: 'source', dayBoundary: '23:00', dunOverride: 'auto', orientation: 'southTop',
  hanjaDisplay: 'both', interpretationLevel: 'expert', hostLabel: '주', guestLabel: '객', swapHostGuest: false,
};
const chart = (o: Partial<TaiyiInput>) => calculateTaiyiChart({ ...BASE, ...o });

describe('역법 경계', () => {
  it.each(['source', 'solar', 'lichun', 'dongzhi'] as const)('연주·월주는 연도 경계 설정(%s)과 무관하게 입춘에 바뀐다', (yearBoundary) => {
    const jan = chart({ yearBoundary }).calendar;
    expect([jan.yearPillar.hanja, jan.monthPillar.hanja]).toEqual(['丙午', '庚子']);
    const feb = chart({ yearBoundary, month: 2, day: 20 }).calendar;
    expect([feb.yearPillar.hanja, feb.monthPillar.hanja]).toEqual(['丁未', '壬寅']);
  });

  it('세계의 태세는 적년과 같은 해의 간지를 쓴다', () => {
    const c = chart({ mode: 'year' });
    expect(c.accumulatedNumber).toBe(1936557 + 2027);
    expect(c.spirits.find((s) => s.id === 'taisui')!.ruleTrace.formula).toContain('丁未');
  });

  it.each(['source', 'solar', 'lichun', 'dongzhi'] as const)('월계 적월은 해가 바뀌어도 한 달에 1씩 늘어난다(%s)', (yearBoundary) => {
    const acc = Array.from({ length: 30 }, (_, i) =>
      chart({ yearBoundary, year: 2026 + Math.floor(i / 12), month: (i % 12) + 1, day: 20 }).accumulatedNumber
    );
    acc.slice(1).forEach((v, i) => expect(v - acc[i]).toBe(1));
  });

  it.each(['23:00', '23:30', '00:00'] as const)('시계 적시는 자시 경계(%s)에서 뒤로 가지 않는다', (dayBoundary) => {
    const at = (day: number, hour: number, minute = 0) =>
      chart({ mode: 'hour', year: 2026, month: 3, day, hour, minute, dayBoundary });
    const hai = at(10, 21).accumulatedNumber;
    expect(at(10, 23, 10).accumulatedNumber).toBe(hai + 1);
    expect(at(10, 23, 40).accumulatedNumber).toBe(hai + 1);
    expect(at(11, 0).accumulatedNumber).toBe(hai + 1);
    expect(at(11, 1).accumulatedNumber).toBe(hai + 2);
    expect(at(10, 23, 10).calendar.hourPillar.hanja).toBe('甲子');
  });

  it('00:00 자시 설정에서 23시의 일주는 당일을 유지한다', () => {
    expect(chart({ year: 2026, month: 3, day: 10, hour: 23, dayBoundary: '00:00' }).calendar.dayPillar.hanja).toBe('癸未');
  });
});

describe('고전 역법 상수', () => {
  const classic = (o: Partial<TaiyiInput>) => chart({ calendarMode: 'classical', ...o });
  it('한 해는 평균 12.37달이다', () => {
    const a = classic({ year: 1957, month: 6, day: 15 }).accumulatedNumber;
    const b = classic({ year: 2024, month: 6, day: 15 }).accumulatedNumber;
    expect((b - a) / 67).toBeCloseTo(12.368, 1);
  });
  it('적일은 양력 월말이 아니라 음력 초하루에 달이 바뀌며 하루에 1씩 늘어난다', () => {
    // 2026-06-15 = 음력 5월 1일
    const day = (month: number, d: number) => classic({ mode: 'day', year: 2026, month, day: d }).accumulatedNumber;
    expect(day(6, 1) - day(5, 31)).toBe(1);
    expect(day(6, 6) - day(6, 5)).toBe(1);
    expect(Math.abs(day(6, 15) - day(6, 14) - 1)).toBeLessThanOrEqual(1);
  });
});

describe('존재하지 않는 날짜', () => {
  it('없는 윤달·음력일은 양력으로 바꿔 처리하지 않고 오류를 낸다', () => {
    expect(() => lunarToSolar(2026, 2, 1, true)).toThrow();
    expect(() => lunarToSolar(2026, 13, 1, false)).toThrow();
    expect(() => lunarToSolar(1592, 4, 13, true)).toThrow();
  });
  it('입력 검사기는 잘못된 날짜만 한국어로 알린다', () => {
    const err = (o: Partial<TaiyiInput>) => getDateInputError({ ...BASE, ...o });
    expect(err({ calendarType: 'lunar', month: 2, isLeapMonth: true })).toContain('음력');
    expect(err({ month: 2, day: 31 })).toContain('양력');
    expect(err({ year: 50, month: 3, day: 1 })).toBeNull();
    expect(err({ calendarType: 'lunar', year: 1592, month: 4, day: 13 })).toBeNull();
  });
  it('기간 흐름은 말일이 없는 달을 건너뛰거나 멈추지 않는다', () => {
    const solar = analyzePeriodFlow({ ...BASE, day: 31 }, 'month', 2026, 12);
    solar.slice(1).forEach((r, i) => expect(r.chart.accumulatedNumber).toBeGreaterThan(solar[i].chart.accumulatedNumber));
    expect(analyzePeriodFlow({ ...BASE, calendarType: 'lunar', month: 2, day: 30, isLeapMonth: true }, 'year', 2020, 12)).toHaveLength(12);
  });
});

describe('방위', () => {
  it('명반 바깥 고리와 안쪽 구궁의 동서남북이 같은 쪽에 놓인다', () => {
    const xy = (deg: number) => [Math.cos, Math.sin].map((f) => Math.round(f((deg * Math.PI) / 180)) + 0);
    // angleDeg: 午 0, 卯 90, 子 180, 酉 270 / 화면은 y가 아래로 증가
    expect([0, 90, 180, 270].map((a) => xy(ringAngleDeg(a, 'southTop')))).toEqual([[0, -1], [-1, 0], [0, 1], [1, 0]]);
    expect([0, 90, 180, 270].map((a) => xy(ringAngleDeg(a, 'northTop')))).toEqual([[0, 1], [1, 0], [0, -1], [-1, 0]]);
  });

  it('이웃 궁은 태을 구궁의 실제 방위로 판정한다', () => {
    const ring = [8, 3, 4, 9, 2, 7, 6, 1]; // 북→동북→동→동남→남→서남→서→서북
    for (const a of ring) for (const b of ring) {
      const d = Math.abs(ring.indexOf(a) - ring.indexOf(b));
      expect(isAdjacentPalace(a, b), `${a}-${b}`).toBe(d === 1 || d === 7);
    }
  });

  it('삼식 8방위 비교표는 태을 궁수를 실제 방위에 놓는다', () => {
    const t = { year: 2026, month: 12, day: 17, hour: 16, minute: 56 };
    const a = analyzeSanshiV2({ taiyiBase: { ...BASE, ...t, mode: 'year' }, category: 'business_start', consultationTime: t });
    const dir: Record<number, string> = { 1: '북서', 2: '남', 3: '북동', 4: '동', 6: '서', 7: '남서', 8: '북', 9: '남동' };
    const row = buildSanshiDirectionComparison(a).find((r) => r.taiyiMarkers.includes('태을궁'))!;
    expect(row.directionKo).toBe(dir[a.taiyi.chart.taiyiPalace]);
  });
});

describe('144국 조견표', () => {
  it('직문을 뺀 모든 항목이 포국 엔진과 같다', () => {
    for (const dun of ['yang', 'yin'] as const) for (let y = 1990; y < 2062; y++) {
      const c = chart({ mode: 'year', year: y, month: 6, dunOverride: dun });
      const b = bureau144.bureaus.find((x) => x.dun === dun && x.bureau === c.bureau)!;
      const pos = (id: string) => c.spirits.find((s) => s.id === id)!.spiritOrder;
      expect({ ...b, directGate: '', verification: null, governingOrder: '' }, b.id).toMatchObject({
        taiyiPalace: c.taiyiPalace,
        hostCount: c.counts.hostCount, guestCount: c.counts.guestCount,
        hostGeneral: c.counts.hostGeneral, hostViceGeneral: c.counts.hostViceGeneral,
        guestGeneral: c.counts.guestGeneral, guestViceGeneral: c.counts.guestViceGeneral,
      });
      expect(pos('wenchang')).toBeGreaterThan(0);
      expect(c.spirits.find((s) => s.id === 'shiji')!.ruleTrace.value, b.id).toContain(`${b.shiji}(${b.shijiPos})`);
      expect(c.spirits.find((s) => s.id === 'wenchang')!.ruleTrace.value, b.id).toContain(`${b.wenchang}(${b.wenchangPos})`);
    }
  });
});

describe('저장 시각과 서버', () => {
  it('저장 시각은 한국 시각이다', () => {
    expect(formatKstDateTime(new Date('2026-12-25T15:30:00Z'))).toBe('2026-12-26 00:30');
  });

  const ASSETS = { fetch: async () => new Response('asset') };
  const call = (path: string, init: RequestInit, env: object) =>
    worker.fetch(new Request(`https://example.test${path}`, init), { ASSETS, ...env } as never);
  const DB = { prepare: () => { throw new Error('DB에 접근하면 안 된다'); } };

  it('상담 기록 API는 데이터베이스에 닿지 않고 거절한다', async () => {
    for (const [p, method] of [['/api/v1/cases', 'GET'], ['/api/v1/cases', 'POST'], ['/api/v1/cases/x', 'PATCH']]) {
      expect((await call(p, { method, body: method === 'GET' ? undefined : '{}' }, { DB })).status).toBe(403);
    }
  });

  const ask = (headers: Record<string, string>, env: object, prompt = '질문') =>
    call('/api/v1/interpret', { method: 'POST', headers, body: JSON.stringify({ prompt }) }, env);
  it('AI 해설은 접근 코드가 없거나 틀리면 외부 API를 부르지 않는다', async () => {
    expect((await ask({}, { GEMINI_API_KEY: 'k' })).status).toBe(503);
    expect((await ask({}, { GEMINI_API_KEY: 'k', AI_ACCESS_CODE: 'abc' })).status).toBe(401);
    expect((await ask({ 'x-access-code': 'abd' }, { GEMINI_API_KEY: 'k', AI_ACCESS_CODE: 'abc' })).status).toBe(401);
  });
  it('AI 해설은 지나치게 긴 요청을 거절한다', async () => {
    expect((await ask({ 'x-access-code': 'abc' }, { GEMINI_API_KEY: 'k', AI_ACCESS_CODE: 'abc' }, 'ㄱ'.repeat(20001))).status).toBe(413);
  });
  it('AI 키가 없으면 501로 안내한다', async () => {
    expect((await ask({}, {})).status).toBe(501);
  });
});

describe('현대 일계 기준일(60갑자)', () => {
  const on = (iso: string, o: Partial<TaiyiInput> = {}) => {
    const [year, month, day] = iso.split('-').map(Number);
    return chart({ mode: 'day', year, month, day, ...o });
  };

  it.each(['1592-05-23', '1900-06-20', '1950-06-25', '2026-12-31', '2027-01-01', '2100-03-01'])(
    '금경식경 적일의 60주기는 그날 일진 순서와 같다(%s, 甲子=1)',
    (iso) => {
      for (const mode of ['day', 'destiny'] as const) {
        const c = on(iso, { mode });
        expect(c.accumulatedNumber).toBeGreaterThan(0);
        expect(c.cycle60).toBe(c.calendar.dayPillar.index60 + 1);
      }
    }
  );

  it('360일 주기는 1900-06-20 甲子일에 1국으로 시작한다', () => {
    const c = on('1900-06-20');
    expect(c.calendar.dayPillar.hanja).toBe('甲子');
    expect([c.cycle360, c.bureau]).toEqual([1, 1]);
  });

  it.each(['jinjing', 'tongzong', 'taojinge', 'taiyiju'] as const)('새해·윤년·연도 경계 설정에서도 하루에 1씩 늘어난다(%s)', (school) => {
    for (const yearBoundary of ['source', 'solar', 'lichun', 'dongzhi'] as const) {
      const acc = Array.from({ length: 460 }, (_, i) => {
        const d = new Date(Date.UTC(2027, 10, 20 + i)).toISOString().slice(0, 10);
        return on(d, { school, yearBoundary }).accumulatedNumber;
      });
      acc.slice(1).forEach((v, i) => expect(v - acc[i]).toBe(1));
    }
  });

  it('시계는 새해를 지나도 한 시진에 1씩 늘고, 60주기가 시주 순서와 같다', () => {
    const at = (iso: string, hour: number) => on(iso, { mode: 'hour', hour });
    const seq = [at('2026-12-31', 21), at('2026-12-31', 23), at('2027-01-01', 0), at('2027-01-01', 1)];
    expect(seq.map((c) => c.accumulatedNumber - seq[0].accumulatedNumber)).toEqual([0, 1, 1, 2]);
    seq.forEach((c) => expect(c.cycle60).toBe(c.calendar.hourPillar.index60 + 1));
  });
});
