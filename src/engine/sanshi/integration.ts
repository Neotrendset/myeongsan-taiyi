import { calculateTaiyiChart } from '../index';
import { getSanshiCombinationInsight } from './combinations';
import { runQimenAdapter } from './qimenAdapter';
import { runTaiyiAdapter } from './taiyiAdapter';
import { runYukimAdapter } from './yukimAdapter';
import type {
  ArtVerdict,
  ConsultationCategory,
  DomainComparisonRow,
  NormalizedArtAssessment,
  QimenAdapterOutput,
  SanshiCategoryWeight,
  SanshiConflictReport,
  SanshiInput,
  SanshiIntegratedAnalysis,
  TaiyiAdapterOutput,
  YukimAdapterOutput,
} from './types';

export const SANSHI_CATEGORY_WEIGHTS: Record<ConsultationCategory, SanshiCategoryWeight> = {
  national: { label: '국가·사회 흐름', taiyi: 0.7, qimen: 0.2, yukim: 0.1 },
  annual: { label: '연간 운세', taiyi: 0.35, qimen: 0.5, yukim: 0.15 },
  lifetime: { label: '평생 운세', taiyi: 0.25, qimen: 0.65, yukim: 0.1 },
  business_start: { label: '사업 개시', taiyi: 0.35, qimen: 0.35, yukim: 0.3 },
  investment: { label: '투자·재물', taiyi: 0.3, qimen: 0.35, yukim: 0.35 },
  contract: { label: '계약 성사', taiyi: 0.15, qimen: 0.25, yukim: 0.6 },
  career: { label: '취업·이직', taiyi: 0.2, qimen: 0.4, yukim: 0.4 },
  relationship: { label: '연애·결혼', taiyi: 0.1, qimen: 0.4, yukim: 0.5 },
  litigation: { label: '소송·분쟁', taiyi: 0.15, qimen: 0.25, yukim: 0.6 },
  moving: { label: '이사·방위', taiyi: 0.2, qimen: 0.6, yukim: 0.2 },
  timing: { label: '택일', taiyi: 0.3, qimen: 0.45, yukim: 0.25 },
  short_term: { label: '단기 사건', taiyi: 0.1, qimen: 0.2, yukim: 0.7 },
};

function buildConflictReport(
  assessments: NormalizedArtAssessment[],
  calendarWarnings: string[]
): SanshiConflictReport {
  const ready = assessments.filter((a) => a.status === 'ready');
  const verdicts = new Set(ready.map((a) => a.verdict));
  const hasConflict = verdicts.has('길') && verdicts.has('흉');

  const vetoFlags = ready.flatMap((a) =>
    a.riskFlags.map((flag) => `[${a.label}] ${flag}`)
  );

  const reasons: string[] = [];
  if (hasConflict) {
    const goodArts = ready.filter((a) => a.verdict === '길').map((a) => a.label).join(', ');
    const badArts = ready.filter((a) => a.verdict === '흉').map((a) => a.label).join(', ');
    reasons.push(`${goodArts}에서는 유리하나 ${badArts}에서 불리한 신호가 교차합니다.`);
  }

  let recommendation = '연동된 술수의 핵심 지표를 종합해 실행 조건을 점검하십시오.';
  if (hasConflict) {
    recommendation = '긍정 신호가 있어도 불리한 술수의 위험 요인(방위·시진·상대방 변수)을 먼저 해소한 뒤 추진하십시오.';
  } else if (vetoFlags.length > 0) {
    recommendation = '전반적 흐름은 유지하되 경고 플래그가 표시된 시진/격국 리스크를 피해서 일정을 조정하십시오.';
  }

  return {
    hasConflict,
    vetoFlags,
    reasons,
    calendarWarnings,
    recommendation,
  };
}

function scoreToVerdict(score: number): ArtVerdict {
  if (score >= 65) return '길';
  if (score >= 45) return '평';
  return '흉';
}

function combineDomainVerdict(t: ArtVerdict, q: ArtVerdict, y: ArtVerdict): DomainComparisonRow['combined'] {
  const list = [t, q, y];
  const good = list.filter((v) => v === '길').length;
  const bad = list.filter((v) => v === '흉').length;
  if (bad >= 2) return '재검토';
  if (bad === 1 && good >= 1) return '조건부';
  if (bad === 1) return '주의';
  if (good >= 2) return '유리';
  return '조건부';
}

function buildDomainMatrix(
  taiyi: TaiyiAdapterOutput,
  qimen: QimenAdapterOutput,
  yukim: YukimAdapterOutput
): DomainComparisonRow[] {
  const tVerdict = taiyi.assessment.verdict;
  const qVerdict = qimen.assessment.verdict;
  const yVerdict = yukim.assessment.verdict;
  const interp = yukim.plotResult?.interpretation;

  const envT: ArtVerdict = taiyi.chart.counts.advantage === 'host' ? '길' : taiyi.chart.counts.advantage === 'balanced' ? '평' : '흉';
  const envQ = qVerdict;
  const envY = yVerdict;

  const contractY: ArtVerdict = interp ? scoreToVerdict(Math.round(50 + interp.l1VsMaljeon.score * 13)) : yVerdict;
  const relationY: ArtVerdict = interp ? scoreToVerdict(Math.round(50 + interp.l1VsL2.score * 13)) : yVerdict;
  const dirQ: ArtVerdict = scoreToVerdict(qimen.bestDirection.score);
  const timingQ: ArtVerdict = qimen.hourTiming.isObulwusi || qimen.hourTiming.isJeolro ? '흉' : qimen.hourTiming.isHwangdo ? '길' : '평';

  return [
    {
      domain: '사업·환경',
      taiyi: envT,
      qimen: envQ,
      yukim: envY,
      combined: combineDomainVerdict(envT, envQ, envY),
      note: `태을 ${taiyi.chart.counts.advantage === 'host' ? '주산 우세' : '객산/균형'} · 기문 ${qimen.board.dun} ${qimen.board.guksu}국`,
    },
    {
      domain: '재물·실행',
      taiyi: tVerdict,
      qimen: qVerdict,
      yukim: yVerdict,
      combined: combineDomainVerdict(tVerdict, qVerdict, yVerdict),
      note: `태을 TAS ${taiyi.chart.tasIndex.total}점 · 기문 최길 ${qimen.bestDirection.score}점`,
    },
    {
      domain: '계약·문서',
      taiyi: tVerdict,
      qimen: timingQ,
      yukim: contractY,
      combined: combineDomainVerdict(tVerdict, timingQ, contractY),
      note: interp ? `육임 귀계문(${interp.l1VsMaljeon.primary})` : '육임 귀계문 기준',
    },
    {
      domain: '인간·협력',
      taiyi: envT,
      qimen: qVerdict,
      yukim: relationY,
      combined: combineDomainVerdict(envT, qVerdict, relationY),
      note: interp ? `육임 1↔2과(${interp.l1VsL2.primary})` : '상대방 관계 점검',
    },
    {
      domain: '이동·방위',
      taiyi: tVerdict,
      qimen: dirQ,
      yukim: yVerdict,
      combined: combineDomainVerdict(tVerdict, dirQ, yVerdict),
      note: `기문 최길방 ${qimen.bestDirection.directionKo}(${qimen.bestDirection.trigram}${qimen.bestDirection.palace}궁 · ${qimen.bestDirection.grade})`,
    },
    {
      domain: '추진 타이밍',
      taiyi: tVerdict,
      qimen: timingQ,
      yukim: yVerdict,
      combined: combineDomainVerdict(tVerdict, timingQ, yVerdict),
      note: qimen.hourTiming.badges.map((b) => b.label).join(', ') || '기문 평시 · 육임 삼전 흐름',
    },
  ];
}

export function analyzeSanshiV2(input: SanshiInput): SanshiIntegratedAnalysis {
  const baseWeights = SANSHI_CATEGORY_WEIGHTS[input.category];
  let weights = baseWeights;
  if (input.customWeights) {
    const sum = input.customWeights.taiyi + input.customWeights.qimen + input.customWeights.yukim;
    if (sum > 0) {
      weights = {
        label: `${baseWeights.label} (사용자 가중치)`,
        taiyi: Number((input.customWeights.taiyi / sum).toFixed(2)),
        qimen: Number((input.customWeights.qimen / sum).toFixed(2)),
        yukim: Number((input.customWeights.yukim / sum).toFixed(2)),
      };
    }
  }
  const taiyi = runTaiyiAdapter(input);
  const qimen = runQimenAdapter(input);
  const yukim = runYukimAdapter(input);

  let subjectDestinySummary: string | undefined;
  if (input.subjectBirth) {
    const destinyChart = calculateTaiyiChart({
      ...input.taiyiBase,
      mode: 'destiny',
      calendarType: input.subjectBirth.calendarType ?? 'solar',
      isLeapMonth: Boolean(input.subjectBirth.isLeapMonth),
      year: input.subjectBirth.year,
      month: input.subjectBirth.month,
      day: input.subjectBirth.day,
      hour: input.subjectBirth.hour,
      minute: input.subjectBirth.minute,
      gender: input.subjectBirth.gender ?? input.taiyiBase.gender,
    });
    if (destinyChart.destiny) {
      subjectDestinySummary =
        `${destinyChart.destiny.elementOrigin} · ${destinyChart.destiny.lifePalace} · ${destinyChart.destiny.bodyPalace} · ` +
        `삼수(${destinyChart.destiny.threeNumbers.heaven720}/${destinyChart.destiny.threeNumbers.earth72}/${destinyChart.destiny.threeNumbers.human12})`;
    }
  }

  const entries: Array<{ key: 'taiyi' | 'qimen' | 'yukim'; weight: number; assessment: NormalizedArtAssessment }> = [
    { key: 'taiyi', weight: weights.taiyi, assessment: taiyi.assessment },
    { key: 'qimen', weight: weights.qimen, assessment: qimen.assessment },
    { key: 'yukim', weight: weights.yukim, assessment: yukim.assessment },
  ];

  const active = entries.filter((e) => e.assessment.status === 'ready' && e.assessment.score !== null);
  const totalActiveWeight = active.reduce((sum, e) => sum + e.weight, 0);

  const compositeScore =
    totalActiveWeight > 0
      ? Math.round(
          active.reduce((sum, e) => sum + (e.assessment.score ?? 0) * (e.weight / totalActiveWeight), 0)
        )
      : 0;

  const calendarWarnings: string[] = [];
  if (taiyi.assessment.calendarMeta.ganzhiSummary !== qimen.assessment.calendarMeta.ganzhiSummary) {
    calendarWarnings.push(
      `역법 차이 감지: 태을(${taiyi.assessment.calendarMeta.ganzhiSummary}) vs 기문(${qimen.assessment.calendarMeta.ganzhiSummary})`
    );
  }

  const conflicts = buildConflictReport(
    [taiyi.assessment, qimen.assessment, yukim.assessment],
    calendarWarnings
  );

  let overallVerdict: SanshiIntegratedAnalysis['overallVerdict'] = '조건부 유리';
  if (compositeScore >= 70 && !conflicts.hasConflict && conflicts.vetoFlags.length === 0) {
    overallVerdict = '유리';
  } else if (compositeScore < 45 || (conflicts.hasConflict && compositeScore < 55)) {
    overallVerdict = '재검토 권장';
  } else if (conflicts.hasConflict || conflicts.vetoFlags.length > 0) {
    overallVerdict = '보류·주의';
  }

  const synthesis =
    `[천시·태을수] ${taiyi.assessment.summary} | ` +
    `[지리·기문명리] ${qimen.assessment.summary} | ` +
    `[인사·육임신과] ${yukim.assessment.summary} → ` +
    `종합(${weights.label} 기준 ${compositeScore}점 · ${overallVerdict})`;

  const domainMatrix = buildDomainMatrix(taiyi, qimen, yukim);
  const combination = getSanshiCombinationInsight(
    taiyi.assessment.verdict,
    qimen.assessment.verdict,
    yukim.assessment.verdict
  );

  return {
    category: input.category,
    weights,
    taiyi,
    qimen,
    yukim,
    subjectDestinySummary,
    compositeScore,
    activeArts: active.map((e) => e.key),
    overallVerdict,
    combination,
    domainMatrix,
    conflicts,
    synthesis,
  };
}
