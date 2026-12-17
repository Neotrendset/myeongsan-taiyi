import type { DetectedPattern, EightGatePlacement, SpiritPlacement, TasIndex, ThreeCounts } from '../types/taiyi';

/**
 * 연구용 태을수 길흉지수 (TAS: Taiyi Analysis Score)
 * 기획서 제4부 21-⑪: TAS = 0.20*TPI + 0.30*HGI + 0.20*SRI + 0.10*GSI + 0.20*PCI
 * ※ 원전 공식이 아닌 현대적 연구모형으로, 참고용 해석지수로만 활용합니다.
 */
export function calculateTasIndex(params: {
  taiyiPalace: number;
  counts: ThreeCounts;
  spirits: SpiritPlacement[];
  gates: EightGatePlacement;
  patterns: DetectedPattern[];
}): TasIndex {
  const { taiyiPalace, counts, spirits, gates, patterns } = params;

  // 1. TPI (Taiyi Palace Index, 20%)
  const yangPalaces = [1, 3, 4, 8];
  let tpi = yangPalaces.includes(taiyiPalace) ? 74 : 64;
  const wufu = spirits.find((s) => s.id === 'wufu');
  if (wufu && wufu.palace === taiyiPalace) tpi += 16;

  // 2. HGI (Host Guest Index, 30%)
  let hgi = 55;
  if (counts.hostHarmony === '和') hgi += 20;
  if (counts.guestHarmony === '不和') hgi += 10;
  if (counts.advantage === 'host') hgi += 12;
  else if (counts.advantage === 'guest') hgi -= 14;

  // 3. SRI (Spirit Relation Index, 20%)
  let sri = 65;
  const tianyi = spirits.find((s) => s.id === 'tianyi');
  const heshen = spirits.find((s) => s.id === 'heshen');
  if (tianyi && tianyi.palace === taiyiPalace) sri += 15;
  if (heshen && heshen.palace === taiyiPalace) sri += 10;

  // 4. GSI (Gate Structure Index, 10%)
  const gateScoreMap: Record<string, number> = {
    大吉: 92,
    吉: 82,
    中吉: 74,
    平: 55,
    凶: 35,
    大凶: 22,
  };
  const gsi = gateScoreMap[gates.directGateNature] ?? 60;

  // 5. PCI (Pattern Condition Index, 20%)
  let pci = 70;
  for (const p of patterns) {
    if (p.polarity === '吉') pci += 14;
    else if (p.polarity === '凶') pci -= 12;
    else pci -= 5;
  }

  const clamp = (v: number) => Math.max(5, Math.min(98, Math.round(v)));
  const cTpi = clamp(tpi);
  const cHgi = clamp(hgi);
  const cSri = clamp(sri);
  const cGsi = clamp(gsi);
  const cPci = clamp(pci);

  const total = Math.round(0.2 * cTpi + 0.3 * cHgi + 0.2 * cSri + 0.1 * cGsi + 0.2 * cPci);

  let grade: TasIndex['grade'] = '平';
  if (total >= 80) grade = '大吉';
  else if (total >= 65) grade = '吉';
  else if (total >= 50) grade = '平';
  else if (total >= 35) grade = '注意';
  else grade = '凶';

  return {
    tpi: cTpi,
    hgi: cHgi,
    sri: cSri,
    gsi: cGsi,
    pci: cPci,
    total,
    grade,
    disclaimer:
      'TAS 지수는 원전 공식이 아닌 현대적 연구모형(가중치: TPI 20% + HGI 30% + SRI 20% + GSI 10% + PCI 20%)으로, 확률이나 단정적 예측치가 아닌 참고용 정량 지표입니다.',
  };
}
