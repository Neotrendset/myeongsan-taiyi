import type { TaiyiChartResult, TaiyiInput } from '../types/taiyi';
import { calculateTaiyiChart } from './index';
import { mod1 } from './math';

export type FourLayerPurpose = 'national' | 'annual_biz' | 'monthly_biz' | 'negotiation' | 'timing';

export const FOUR_LAYER_WEIGHTS: Record<
  FourLayerPurpose,
  { label: string; year: number; month: number; day: number; hour: number }
> = {
  national: { label: '국가운·거시환경 분석', year: 0.7, month: 0.2, day: 0.07, hour: 0.03 },
  annual_biz: { label: '연간 사업운 분석', year: 0.5, month: 0.3, day: 0.15, hour: 0.05 },
  monthly_biz: { label: '월별 사업 운영', year: 0.2, month: 0.5, day: 0.2, hour: 0.1 },
  negotiation: { label: '계약·협상 판단', year: 0.1, month: 0.15, day: 0.35, hour: 0.4 },
  timing: { label: '특정 시점 택일', year: 0.05, month: 0.1, day: 0.35, hour: 0.5 },
};

export function computeWeightedFourLayerScore(
  layers: Record<'year' | 'month' | 'day' | 'hour', TaiyiChartResult>,
  purpose: FourLayerPurpose
): { score: number; weights: (typeof FOUR_LAYER_WEIGHTS)[FourLayerPurpose] } {
  const w = FOUR_LAYER_WEIGHTS[purpose];
  const score = Math.round(
    layers.year.tasIndex.total * w.year +
      layers.month.tasIndex.total * w.month +
      layers.day.tasIndex.total * w.day +
      layers.hour.tasIndex.total * w.hour
  );
  return { score, weights: w };
}

export interface SanshiIntegratedResult {
  taiyi: TaiyiChartResult;
  qimen: {
    dun: '양둔' | '음둔';
    bureau: number;
    zhifuGate: string;
    strategyFocus: string;
  };
  liuren: {
    dayGanzhi: string;
    monthGeneral: string;
    relationSummary: string;
  };
  synthesis: string;
}

const QIMEN_GATES = ['휴문(休)', '생문(生)', '상문(傷)', '두문(杜)', '경문(景)', '사문(死)', '경문(驚)', '개문(開)'];
const LIUREN_GENERALS = ['登明(亥)', '河魁(戌)', '從魁(酉)', '傳送(申)', '小吉(未)', '勝光(午)', '太乙(巳)', '天罡(辰)', '太衝(卯)', '功曹(寅)', '大吉(丑)', '神后(子)'];

export function analyzeSanshiIntegration(input: TaiyiInput): SanshiIntegratedResult {
  const taiyi = calculateTaiyiChart(input);
  const cal = taiyi.calendar;

  // 기문둔갑(地利) 시가둔갑 기본 요약 (동지~하지 양둔, 하지~동지 음둔, 1~9국)
  const qimenDun: '양둔' | '음둔' = cal.isYangSolarHalf ? '양둔' : '음둔';
  const qimenBureau = mod1(cal.dayPillar.index60 + cal.hourPillar.index60 + 1, 9);
  const qimenGate = QIMEN_GATES[mod1(cal.hourPillar.index60 + qimenBureau, 8) - 1];

  // 육임신과(人事) 월장·일진 기본 요약
  const monthIdx = cal.monthPillar.index60 % 12;
  const monthGeneral = LIUREN_GENERALS[monthIdx];

  const strategyFocus =
    taiyi.counts.advantage === 'host'
      ? `태을수 주산(${taiyi.counts.hostCount}) 우세 흐름에 맞춰 ${qimenGate} 방위로 적극적 행동 전략 수립 가능`
      : `태을수 객산(${taiyi.counts.guestCount}) 또는 대치 국면이므로 ${qimenGate} 기준 우회·내실 전략 권장`;

  const relationSummary = `${cal.dayPillar.hanja}일 · 월장 ${monthGeneral} 기준, 계약·협상 상대방의 의도와 사건 전개 과정을 점검하는 인사(人事) 층위`;

  const synthesis =
    `[천시·태을수] ${taiyi.dun === 'yang' ? '양둔' : '음둔'} ${taiyi.bureau}국(태을 ${taiyi.taiyiPalace}궁, ${taiyi.counts.hostCount} vs ${taiyi.counts.guestCount}) → ` +
    `[지리·기문둔갑] ${qimenDun} ${qimenBureau}국(${qimenGate}) → ` +
    `[인사·육임신과] ${cal.dayPillar.hanja}일(월장 ${monthGeneral}). 거시 환경과 행동 타이밍을 분리해 점검하십시오.`;

  return {
    taiyi,
    qimen: {
      dun: qimenDun,
      bureau: qimenBureau,
      zhifuGate: qimenGate,
      strategyFocus,
    },
    liuren: {
      dayGanzhi: cal.dayPillar.hanja,
      monthGeneral,
      relationSummary,
    },
    synthesis,
  };
}
