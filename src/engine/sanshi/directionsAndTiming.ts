import { QIMEN_TO_TAIYI_PALACE } from '../math';
import { analyzeSanshiV2 } from './integration';
import type { SanshiInput, SanshiIntegratedAnalysis } from './types';

export interface SanshiDirectionRow {
  palace: number;
  trigram: string;
  directionKo: string;
  qimenScore: number;
  qimenGrade: string;
  yukimBranches: string;
  yukimAvgScore: number;
  yukimLabel: string;
  taiyiMarkers: string[];
  combinedScore: number;
  consensus: '공통 길방' | '조건부 길방' | '주의·회피';
}

export interface SanshiTimingDayResult {
  dateStr: string;
  dayGanzhi: string;
  compositeScore: number;
  overallVerdict: SanshiIntegratedAnalysis['overallVerdict'];
  combinationCode: string;
  taiyiVerdict: string;
  qimenVerdict: string;
  yukimVerdict: string;
}

const PALACE_TO_BRANCHES: Record<number, { directionKo: string; trigram: string; branches: string[] }> = {
  1: { directionKo: '북', trigram: '坎', branches: ['子'] },
  8: { directionKo: '북동', trigram: '艮', branches: ['丑', '寅'] },
  3: { directionKo: '동', trigram: '震', branches: ['卯'] },
  4: { directionKo: '남동', trigram: '巽', branches: ['辰', '巳'] },
  9: { directionKo: '남', trigram: '離', branches: ['午'] },
  2: { directionKo: '남서', trigram: '坤', branches: ['未', '申'] },
  7: { directionKo: '서', trigram: '兌', branches: ['酉'] },
  6: { directionKo: '북서', trigram: '乾', branches: ['戌', '亥'] },
};

export function buildSanshiDirectionComparison(analysis: SanshiIntegratedAnalysis): SanshiDirectionRow[] {
  const taiyi = analysis.taiyi.chart;
  const qimenDirs = analysis.qimen.directions;
  const yukimDirs = analysis.yukim.plotResult?.directionalAnalysis ?? [];

  const rows: SanshiDirectionRow[] = Object.entries(PALACE_TO_BRANCHES).map(([pStr, meta]) => {
    const palace = Number(pStr);
    const qDir = qimenDirs[palace];
    const qimenScore = qDir?.score ?? 50;
    const qimenGrade = qDir?.grade ?? '평';

    const matchedYukim = yukimDirs.filter((d) => meta.branches.includes(d.earth));
    const yukimAvgRaw =
      matchedYukim.length > 0
        ? matchedYukim.reduce((sum, d) => sum + d.totalScore, 0) / matchedYukim.length
        : 0;
    const yukimNorm = Math.max(0, Math.min(100, Math.round(50 + yukimAvgRaw * 10)));
    const yukimLabel =
      yukimAvgRaw >= 1.5 ? '길' : yukimAvgRaw <= -1.5 ? '흉' : '평';

    // 표의 palace는 기문(낙서) 번호이므로 같은 방위의 태을 궁 번호로 바꿔 견준다.
    const taiyiPalace = QIMEN_TO_TAIYI_PALACE[palace];
    const taiyiMarkers: string[] = [];
    if (taiyi.taiyiPalace === taiyiPalace) taiyiMarkers.push('태을궁');
    if (taiyi.counts.hostGeneral === taiyiPalace) taiyiMarkers.push('주장');
    if (taiyi.counts.guestGeneral === taiyiPalace) taiyiMarkers.push('객장');
    if (taiyi.gates.directPalace === taiyiPalace) taiyiMarkers.push(`직문(${taiyi.gates.directGateName})`);

    const taiyiBonus =
      taiyi.taiyiPalace === taiyiPalace || taiyi.counts.hostGeneral === taiyiPalace ? 5 : 0;
    const combinedScore = Math.min(100, Math.round(qimenScore * 0.55 + yukimNorm * 0.45 + taiyiBonus));

    const consensus: SanshiDirectionRow['consensus'] =
      qimenScore >= 60 && yukimAvgRaw >= 0.5
        ? '공통 길방'
        : qimenScore < 40 || yukimAvgRaw <= -1.5
          ? '주의·회피'
          : '조건부 길방';

    return {
      palace,
      trigram: meta.trigram,
      directionKo: meta.directionKo,
      qimenScore,
      qimenGrade,
      yukimBranches: meta.branches.join('·'),
      yukimAvgScore: Number(yukimAvgRaw.toFixed(1)),
      yukimLabel,
      taiyiMarkers,
      combinedScore,
      consensus,
    };
  });

  return rows.sort((a, b) => b.combinedScore - a.combinedScore);
}

export function scanSanshiTimingWindow(baseInput: SanshiInput, days = 7): SanshiTimingDayResult[] {
  const start = baseInput.targetTime ?? baseInput.consultationTime;
  const results: SanshiTimingDayResult[] = [];
  const startUtc = new Date(Date.UTC(start.year, start.month - 1, start.day));

  for (let i = 0; i < days; i++) {
    const d = new Date(startUtc.getTime() + i * 86400000);
    const year = d.getUTCFullYear();
    const month = d.getUTCMonth() + 1;
    const day = d.getUTCDate();
    const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

    const dayAnalysis = analyzeSanshiV2({
      ...baseInput,
      taiyiBase: { ...baseInput.taiyiBase, mode: 'day' },
      consultationTime: { year, month, day, hour: start.hour, minute: start.minute },
      targetTime: { year, month, day, hour: start.hour, minute: start.minute },
    });

    results.push({
      dateStr,
      dayGanzhi: dayAnalysis.taiyi.chart.calendar.dayPillar.hanja,
      compositeScore: dayAnalysis.compositeScore,
      overallVerdict: dayAnalysis.overallVerdict,
      combinationCode: dayAnalysis.combination.code,
      taiyiVerdict: dayAnalysis.taiyi.assessment.verdict,
      qimenVerdict: dayAnalysis.qimen.assessment.verdict,
      yukimVerdict: dayAnalysis.yukim.assessment.verdict,
    });
  }

  return results;
}
