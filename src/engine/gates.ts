import eightGatesData from '../../data/eight_gates.json';
import type { DunType, EightGatePlacement } from '../types/taiyi';
import { mod1, TAIYI_PALACE_ORDER } from './math';

export function calculateEightGates(params: {
  accumulatedNumber: number;
  bureau: number;
  dun: DunType;
  taiyiPalace: number;
}): EightGatePlacement {
  const { bureau, dun, taiyiPalace } = params;

  // 직문(直門) 산출: 태을 72국 중 8문 순환 (휴·생·상·두·경·사·경·개)
  const gateIdx = mod1(bureau, 8) - 1;
  const directGate = eightGatesData[gateIdx];

  // 직문 궁위를 중심으로 8궁에 팔문 순배
  const ring = TAIYI_PALACE_ORDER[dun];
  const taiyiRingIdx = ring.indexOf(taiyiPalace);
  const startRingIdx = taiyiRingIdx >= 0 ? taiyiRingIdx : 0;

  const palaceGates: Record<number, { id: string; nameKr: string; nameHanja: string; nature: string }> = {};
  for (let i = 0; i < 8; i++) {
    const p = ring[(startRingIdx + i) % 8];
    const g = eightGatesData[(gateIdx + i) % 8];
    palaceGates[p] = {
      id: g.id,
      nameKr: g.nameKr,
      nameHanja: g.nameHanja,
      nature: g.nature,
    };
  }

  return {
    directGateId: directGate.id,
    directGateName: directGate.nameKr,
    directGateHanja: directGate.nameHanja,
    directGateNature: directGate.nature,
    directGateMeaning: directGate.meaning,
    directGateAdvice: directGate.advice,
    directPalace: taiyiPalace,
    palaceGates,
    trace: {
      id: 'trace-eight-gates',
      title: '팔문(八門) 및 직문 산출',
      value: `${directGate.nameKr}(${directGate.nameHanja}) · ${directGate.nature}`,
      formula: `mod1(국수 ${bureau}, 8) = ${gateIdx + 1}번째 문 (${directGate.nameHanja}) → 태을궁(${taiyiPalace}궁) 기점으로 ${dun === 'yang' ? '순배' : '역배'}`,
      source: '太乙金鏡式經 · 八門直事法',
      verificationStatus: 'classical_formula',
      detail: `${directGate.meaning}. ${directGate.advice}`,
    },
  };
}
