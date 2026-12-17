import type { DunType, RuleTrace } from '../types/taiyi';
import { getPalaceInfo, mod1, TAIYI_PALACE_ORDER } from './math';

export function calculateTaiyiPalace(
  accumulatedNumber: number,
  dun: DunType
): {
  taiyiCycle24: number;
  taiyiPalace: number;
  trace: RuleTrace;
} {
  const taiyiCycle24 = mod1(accumulatedNumber, 24);
  const index = Math.floor((taiyiCycle24 - 1) / 3);
  const taiyiPalace = TAIYI_PALACE_ORDER[dun][index];
  const palaceInfo = getPalaceInfo(taiyiPalace);

  return {
    taiyiCycle24,
    taiyiPalace,
    trace: {
      id: 'trace-taiyi-palace',
      title: '태을(太乙) 행궁 위치',
      value: `${taiyiPalace}궁 (${palaceInfo.trigram}·${palaceInfo.direction})`,
      formula: `P = mod1(${accumulatedNumber.toLocaleString()}, 24) = ${taiyiCycle24} → ⌊(${taiyiCycle24}-1)/3⌋ = ${index}번째 궁 (${taiyiPalace}궁)`,
      source: '太乙金鏡式經 卷一 · 推太乙所在法',
      verificationStatus: 'source_reviewed',
      detail: `태을은 중궁(5궁)을 제외한 8궁을 3단위씩 총 24주기로 순행(${dun === 'yang' ? '1→2→3→4→6→7→8→9' : '9→8→7→6→4→3→2→1'})합니다.`,
    },
  };
}
