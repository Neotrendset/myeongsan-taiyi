import { describe, expect, it } from 'vitest';
import myeongjingData from '../src/data/qimen/myeongjing_tupa_qimen.json';
import { plotQimenBoard } from '../src/engine/qimen-core/qimen/plotBoard';
import { plotYukim } from '../src/engine/yukim-core/engine/yukim.js';
import { analyzeSanshiV2 } from '../src/engine/sanshi/integration';
import { classifyConsultationQuestion } from '../src/engine/sanshi/classifier';
import { getSanshiCombinationInsight } from '../src/engine/sanshi/combinations';
import { buildSanshiDirectionComparison, scanSanshiTimingWindow } from '../src/engine/sanshi/directionsAndTiming';
import { formatChar, formatGanzhi, formatGeneralShort } from '../src/engine/sanshi/displayFormat';
import { buildSanshiAiPrompt } from '../src/engine/sanshi/aiPrompt';
import { QIMEN_100_PATTERN_ENTRIES, QIMEN_CORE_ENTRIES, YUKIM_CORE_ENTRIES } from '../src/data/sanshiGlossary';
import { calculateTaiyiChart } from '../src/engine';
import { lunarToSolar } from '../src/calendar';
import { analyzeSanshiIntegration } from '../src/engine/research';
import { exportConsultationsCsv } from '../src/storage/consultationHistory';
import type { TaiyiInput } from '../src/types/taiyi';

const SAMPLE_INPUT: TaiyiInput = {
  mode: 'hour',
  calendarType: 'solar',
  isLeapMonth: false,
  year: 2026,
  month: 12,
  day: 18,
  hour: 9,
  minute: 30,
  gender: 'male',
  region: '대구',
  longitude: 128.6,
  latitude: 35.87,
  timezoneOffset: 9,
  useTrueSolarTime: true,
  question: '2027년 사업 확장을 추진해도 되는가?',
  school: 'jinjing',
  calendarMode: 'modern',
  yearBoundary: 'source',
  dayBoundary: '23:00',
  dunOverride: 'auto',
  orientation: 'southTop',
  hanjaDisplay: 'both',
  interpretationLevel: 'expert',
  hostLabel: '주(나)',
  guestLabel: '객(상대)',
  swapHostGuest: false,
};

describe('삼식 통합 엔진 (기문명리 실엔진 연동) 검증', () => {
  it('qimen-app 명징투파 고전 포국 검증 사례(2018-02-04 丁卯 양둔 3국)와 100% 일치해야 한다', () => {
    const ex = myeongjingData.worked_example_verification;
    const board = plotQimenBoard({
      unit: 'day',
      boardType: 'jwasan',
      dun: ex.dun as '양둔' | '음둔',
      guksu: ex.guksu,
      ninePalaceCenter: ex.purple_white_center,
      targetGanzhi: ex.target_ganzhi,
    });

    expect(board.leaderGanzhi).toBe(ex.leader_ganzhi);
    expect(board.leaderStem).toBe(ex.leader_stem);
    for (const [pStr, expected] of Object.entries(ex.board_by_palace)) {
      const actual = board.palaces[Number(pStr)];
      expect(actual.earth).toBe(expected.earth);
      expect(actual.heaven).toBe(expected.heaven);
      expect(actual.spirit).toBe(expected.spirit);
      expect(actual.star).toBe(expected.star);
      expect(actual.gate).toBe(expected.gate);
    }
  });

  it('yukim-shingwa-app 복음과 자묘형 특수규칙(辛卯일 卯장 卯시 -> 卯→子→午)과 100% 일치해야 한다', () => {
    const res = plotYukim({
      yearGanzhi: '丙午',
      monthGanzhi: '己亥',
      dayGanzhi: '辛卯',
      hourGanzhi: '辛卯',
      woljang: '卯',
      jeomsi: '卯',
    });
    expect(res.classInfo.key).toBe('복음과');
    expect(res.transmissions[0].branch).toBe('卯');
    expect(res.transmissions[1].branch).toBe('子');
    expect(res.transmissions[2].branch).toBe('午');
  });

  it('analyzeSanshiV2는 태을수·기문명리·육임신과 3개 실엔진을 모두 가중 합산해 종합 판단을 산출한다', () => {
    const res = analyzeSanshiV2({
      taiyiBase: SAMPLE_INPUT,
      category: 'business_start',
      question: SAMPLE_INPUT.question,
      consultationTime: {
        year: SAMPLE_INPUT.year,
        month: SAMPLE_INPUT.month,
        day: SAMPLE_INPUT.day,
        hour: SAMPLE_INPUT.hour,
        minute: SAMPLE_INPUT.minute,
      },
      qimenOptions: {
        calendarMode: 'jinjeon',
        boardType: 'iphyang',
      },
    });

    expect(res.taiyi.assessment.status).toBe('ready');
    expect(res.qimen.assessment.status).toBe('ready');
    expect(res.yukim.status).toBe('ready');
    expect(res.yukim.sanChuan?.length).toBe(3);
    expect(res.yukim.lessonName).toBeTruthy();
    expect(res.activeArts).toEqual(['taiyi', 'qimen', 'yukim']);
    expect(res.compositeScore).toBeGreaterThanOrEqual(0);
    expect(res.compositeScore).toBeLessThanOrEqual(100);
    expect(res.qimen.bestDirection.score).toBeGreaterThanOrEqual(res.qimen.worstDirection.score);
  });

  it('analyzeSanshiIntegration 하위 호환 API가 실제 기문 국수와 v2 결과를 포함해 반환해야 한다', () => {
    const legacy = analyzeSanshiIntegration(SAMPLE_INPUT);
    expect(legacy.qimen.bureau).toBeGreaterThanOrEqual(1);
    expect(legacy.qimen.bureau).toBeLessThanOrEqual(9);
    expect(legacy.v2.qimen.board.guksu).toBe(legacy.qimen.bureau);
    expect(legacy.synthesis).toContain('천시·태을수');
    expect(legacy.synthesis).toContain('지리·기문명리');
  });

  it('3시간축(출생·점사·분석대상) 입력 시 인도명법 요약, 6개 영역 매트릭스, CSV 내보내기가 동작해야 한다', () => {
    const res = analyzeSanshiV2({
      taiyiBase: SAMPLE_INPUT,
      category: 'contract',
      question: '2027년 6월 계약 체결 여부',
      subjectBirth: { year: 1972, month: 4, day: 4, hour: 18, minute: 0, gender: 'male' },
      consultationTime: { year: 2026, month: 12, day: 18, hour: 9, minute: 30 },
      targetTime: { year: 2027, month: 6, day: 11, hour: 12, minute: 0 },
    });

    expect(res.subjectDestinySummary).toBeTruthy();
    expect(res.domainMatrix).toHaveLength(6);

    const csv = exportConsultationsCsv([
      {
        id: 'c1',
        savedAt: '2026-12-18 10:30',
        title: '계약 상담',
        summary: res.synthesis,
        input: SAMPLE_INPUT,
        sanshi: {
          category: res.weights.label,
          compositeScore: res.compositeScore,
          overallVerdict: res.overallVerdict,
          taiyiVerdict: res.taiyi.assessment.verdict,
          qimenVerdict: res.qimen.assessment.verdict,
          yukimVerdict: res.yukim.assessment.verdict,
        },
      },
    ]);
    expect(csv).toContain('compositeScore');
    expect(csv).toContain('계약 상담');
  });

  it('질문 자동 분류기와 27조합 판정표가 모든 조합에 대해 고유 해석을 반환해야 한다', () => {
    const cls = classifyConsultationQuestion('내년에 동업자와의 계약 서명과 사무실 이전을 해도 될까요?');
    expect(cls.recommendedCategory).toBe('contract');
    expect(cls.detectedKeywords).toContain('계약');
    expect(cls.secondaryElements.length).toBeGreaterThan(0);

    const verdicts = ['길', '평', '흉'] as const;
    const codes = new Set<string>();
    for (const t of verdicts) {
      for (const q of verdicts) {
        for (const y of verdicts) {
          const insight = getSanshiCombinationInsight(t, q, y);
          expect(insight.code).toBeTruthy();
          expect(insight.guidance).toBeTruthy();
          codes.add(insight.code);
        }
      }
    }
    expect(codes.size).toBe(27);
  });

  it('삼식 8방위 비교표와 향후 7일 응기·택일 스캐너가 정상 산출되어야 한다', () => {
    const req = {
      taiyiBase: SAMPLE_INPUT,
      category: 'moving' as const,
      consultationTime: { year: 2026, month: 12, day: 18, hour: 9, minute: 30 },
    };
    const res = analyzeSanshiV2(req);
    const dirs = buildSanshiDirectionComparison(res);
    expect(dirs).toHaveLength(8);
    expect(dirs[0].combinedScore).toBeGreaterThanOrEqual(dirs[7].combinedScore);

    const days = scanSanshiTimingWindow(req, 7);
    expect(days).toHaveLength(7);
    expect(days[0].dateStr).toBe('2026-12-18');
    expect(days[6].dateStr).toBe('2026-12-24');
  });

  it('한글·한자·병기 표기 포맷터가 3가지 옵션을 정확히 변환해야 한다', () => {
    expect(formatChar('甲', 'kr')).toBe('갑');
    expect(formatChar('甲', 'hanja')).toBe('甲');
    expect(formatChar('甲', 'both')).toBe('갑(甲)');

    expect(formatGanzhi('乙丑', 'kr')).toBe('을축');
    expect(formatGanzhi('乙丑', 'hanja')).toBe('乙丑');
    expect(formatGanzhi('乙丑', 'both')).toBe('을축(乙丑)');

    expect(formatGeneralShort('천을귀인', 'kr')).toBe('귀');
    expect(formatGeneralShort('천을귀인', 'hanja')).toBe('貴');
    expect(formatGeneralShort('천을귀인', 'both')).toBe('귀(貴)');
  });

  it('삼식 통합 용어사전(기문 백격 100격 및 육임신과)과 AI 해설 프롬프트 생성기가 정상 동작해야 한다', () => {
    expect(QIMEN_100_PATTERN_ENTRIES).toHaveLength(100);
    expect(QIMEN_CORE_ENTRIES.length).toBeGreaterThanOrEqual(8);
    expect(YUKIM_CORE_ENTRIES.some((e) => e.termKr === '중심과')).toBe(true);
    expect(YUKIM_CORE_ENTRIES.some((e) => e.termKr === '천을귀인')).toBe(true);

    const analysis = analyzeSanshiV2({
      taiyiBase: SAMPLE_INPUT,
      category: 'business_start',
      question: SAMPLE_INPUT.question,
      consultationTime: { year: 2026, month: 12, day: 18, hour: 9, minute: 30 },
    });
    const clientPrompt = buildSanshiAiPrompt(analysis, SAMPLE_INPUT.question, 'client');
    const expertPrompt = buildSanshiAiPrompt(analysis, SAMPLE_INPUT.question, 'expert');

    expect(clientPrompt).toContain('제1층 · 천시(天時) · 태을신수');
    expect(clientPrompt).toContain('제2층 · 지리(地利) · 기문명리');
    expect(clientPrompt).toContain('제3층 · 인사(人事) · 육임신과');
    expect(clientPrompt).toContain('일반 상담자');
    expect(expertPrompt).toContain('전문가 및 연구자');

    const customRes = analyzeSanshiV2({
      taiyiBase: SAMPLE_INPUT,
      category: 'business_start',
      consultationTime: { year: 2026, month: 12, day: 18, hour: 9, minute: 30 },
      customWeights: { taiyi: 80, qimen: 10, yukim: 10 },
    });
    expect(customRes.weights.taiyi).toBe(0.8);
    expect(customRes.weights.qimen).toBe(0.1);
    expect(customRes.weights.yukim).toBe(0.1);
  });

  it('음력 출생일시 변환, 14일 응기 스캔, 자시 경계(23:00 vs 00:00) 일관성이 동작해야 한다', () => {
    const lunarBirthRes = analyzeSanshiV2({
      taiyiBase: SAMPLE_INPUT,
      category: 'lifetime',
      subjectBirth: {
        year: 1972,
        month: 2,
        day: 21,
        hour: 18,
        minute: 0,
        gender: 'male',
        calendarType: 'lunar',
        isLeapMonth: false,
      },
      consultationTime: { year: 2026, month: 12, day: 18, hour: 9, minute: 30 },
    });
    expect(lunarBirthRes.subjectDestinySummary).toBeTruthy();

    const scan14 = scanSanshiTimingWindow(
      {
        taiyiBase: SAMPLE_INPUT,
        category: 'timing',
        consultationTime: { year: 2026, month: 12, day: 18, hour: 9, minute: 30 },
      },
      14
    );
    expect(scan14).toHaveLength(14);

    // 23:15에 자시경계 23:00 적용 시 다음날 자시(일진 동기화) 확인
    const zi2300 = analyzeSanshiV2({
      taiyiBase: { ...SAMPLE_INPUT, dayBoundary: '23:00' },
      category: 'short_term',
      consultationTime: { year: 2026, month: 12, day: 18, hour: 23, minute: 15 },
    });
    expect(zi2300.taiyi.chart.calendar.dayPillar.hanja).toBe(zi2300.yukim.dayGanzhi);

    // 날짜 타이핑 중 불완전 연도(예: year: 2)가 들어와도 예외로 튕기지 않고 안전 처리되어야 함
    const outOfRange = analyzeSanshiV2({
      taiyiBase: SAMPLE_INPUT,
      category: 'business_start',
      consultationTime: { year: 2026, month: 12, day: 18, hour: 9, minute: 30 },
      targetTime: { year: 2, month: 6, day: 11, hour: 12, minute: 0 },
    });
    expect(outOfRange.qimen.assessment.status).toBe('error');
  });

  it('육임 차객법 점시 오버라이드와 기문 甲 연명 치환 및 태을 16신 배치가 정상 동작해야 한다', () => {
    // 1. 기문 甲년생(1984 甲子) 연명 치환 + 육임 차객법/주야귀인 옵션
    const res = analyzeSanshiV2({
      taiyiBase: SAMPLE_INPUT,
      category: 'business_start',
      subjectBirth: {
        year: 1984,
        month: 5,
        day: 15,
        hour: 10,
        minute: 0,
        gender: 'male',
        calendarType: 'solar',
      },
      consultationTime: { year: 2026, month: 12, day: 18, hour: 9, minute: 30 },
      yukimOptions: {
        dayNightMode: 'night',
        jeomsiOverride: '午',
      },
    });
    expect(res.yukim.plotResult?.meta.jeomsi).toBe('午');
    expect(res.yukim.plotResult?.meta.isDaytime).toBe(false);
    expect(res.yukim.assessment.summary).toContain('점시 午(수동)');
    expect(res.yukim.birthMeta?.nyeonmyeong).toBe('子');
    expect(res.qimen.assessment.highlights.some((h) => h.includes('연명(甲→戊간) 낙궁'))).toBe(true);

    // 2. 태을인도명법 16신·합격·이동 신장 검증
    const destinyChart = calculateTaiyiChart({
      ...SAMPLE_INPUT,
      mode: 'destiny',
      year: 1984,
      month: 5,
      day: 15,
      hour: 10,
      minute: 0,
    });
    expect(destinyChart.destiny).toBeDefined();
    const allSpirits = destinyChart.destiny!.twelvePalaces.flatMap((c) => c.spirits);
    expect(allSpirits).toContain('문창');
    expect(allSpirits).toContain('계신');
    expect(allSpirits).toContain('소유');
    expect(allSpirits).toContain('시격');
    expect(destinyChart.destiny!.patterns?.length).toBeGreaterThan(0);
    expect(destinyChart.destiny!.movingSpirits?.biru).toBeTruthy();
  });

  it('한국 기준 음력 변환(1978-03-03→1978-04-10) 및 新路 진전력 비궁·음둔 팔신이 일치해야 한다', () => {
    const solar = lunarToSolar(1978, 3, 3, false);
    expect(solar).toEqual({ year: 1978, month: 4, day: 10 });

    const b1 = plotQimenBoard({
      unit: 'hour',
      boardType: 'iphyang',
      dun: '음둔',
      guksu: 5,
      ninePalaceCenter: 2,
      targetGanzhi: '壬戌',
    });
    expect(b1.palaces[5].star).toBe('天輔');
    expect(b1.palaces[1].star).toBe('天英');
    expect(b1.palaces[1].spirit).toBe('直符');
    expect(b1.palaces[9].spirit).toBe('白虎');
    expect(b1.palaces[4].spirit).toBe('玄武');
  });
});
