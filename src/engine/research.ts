import type { TaiyiChartResult, TaiyiInput } from '../types/taiyi';
import { toSolarInput } from '../calendar';
import { analyzeSanshiV2 } from './sanshi/integration';
import type { SanshiIntegratedAnalysis } from './sanshi/types';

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
  v2: SanshiIntegratedAnalysis;
}

export function analyzeSanshiIntegration(rawInput: TaiyiInput): SanshiIntegratedResult {
  const input = toSolarInput(rawInput);
  const v2 = analyzeSanshiV2({
    taiyiBase: input,
    category: 'business_start',
    question: input.question,
    consultationTime: {
      year: input.year,
      month: input.month,
      day: input.day,
      hour: input.hour,
      minute: input.minute,
    },
  });

  const taiyi = v2.taiyi.chart;
  const qimenBoard = v2.qimen.board;
  const bestDir = v2.qimen.bestDirection;
  const jikbuPalace = Object.values(qimenBoard.palaces).find((p) => p.spirit === '直符');
  const zhifuGate = jikbuPalace?.gate ?? `${bestDir.directionKo}(${bestDir.trigram}${bestDir.palace}궁)`;

  const strategyFocus =
    `${qimenBoard.dun} ${qimenBoard.guksu}국 실제 포국 기준, 최길방은 ${bestDir.directionKo}(${bestDir.trigram}${bestDir.palace}궁 · ${bestDir.grade} ${bestDir.score}점)입니다.` +
    (bestDir.humanAffairDesc ? ` ${bestDir.humanAffairDesc}` : '');

  const relationSummary = v2.yukim.assessment.summary;

  return {
    taiyi,
    qimen: {
      dun: qimenBoard.dun,
      bureau: qimenBoard.guksu,
      zhifuGate,
      strategyFocus,
    },
    liuren: {
      dayGanzhi: v2.yukim.dayGanzhi,
      monthGeneral: v2.yukim.monthGeneral,
      relationSummary,
    },
    synthesis: v2.synthesis,
    v2,
  };
}
