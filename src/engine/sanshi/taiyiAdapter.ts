import { calculateTaiyiChart } from '../index';
import type { TaiyiInput } from '../../types/taiyi';
import type { ArtVerdict, NormalizedArtAssessment, SanshiInput, TaiyiAdapterOutput } from './types';

function mapTasGradeToVerdict(grade: string): ArtVerdict {
  if (grade === '大吉' || grade === '吉') return '길';
  if (grade === '平') return '평';
  return '흉';
}

export function runTaiyiAdapter(sanshiInput: SanshiInput): TaiyiAdapterOutput {
  const dt = sanshiInput.targetTime ?? sanshiInput.consultationTime;
  const taiyiInput: TaiyiInput = {
    ...sanshiInput.taiyiBase,
    year: dt.year,
    month: dt.month,
    day: dt.day,
    hour: dt.hour,
    minute: dt.minute,
    question: sanshiInput.question ?? sanshiInput.taiyiBase.question,
  };

  const chart = calculateTaiyiChart(taiyiInput);
  const verdict = mapTasGradeToVerdict(chart.tasIndex.grade);

  const severePatterns = chart.patterns
    .filter((p) => p.polarity === '凶')
    .map((p) => `${p.nameKr}(${p.nameHanja})`);

  const riskFlags: string[] = [...severePatterns];
  if (chart.counts.advantage === 'guest' && chart.tasIndex.total < 50) {
    riskFlags.push('객산 우세 및 총합지수 저하');
  }

  const cal = chart.calendar;
  const highlights = [
    `${chart.dun === 'yang' ? '양둔' : '음둔'} ${chart.bureau}국 · 태을 ${chart.taiyiPalace}궁`,
    `주산 ${chart.counts.hostCount} vs 객산 ${chart.counts.guestCount} (${chart.counts.advantage === 'host' ? '주세 유리' : chart.counts.advantage === 'guest' ? '객세 유리' : '주객 대등'})`,
    `직문 ${chart.gates.directGateName}(${chart.gates.directGateNature}) · TAS ${chart.tasIndex.total}점(${chart.tasIndex.grade})`,
  ];

  const assessment: NormalizedArtAssessment = {
    art: 'taiyi',
    label: '태을신수 (太乙神數)',
    status: 'ready',
    verdict,
    score: chart.tasIndex.total,
    summary: `${chart.dun === 'yang' ? '양둔' : '음둔'} ${chart.bureau}국, 태을 ${chart.taiyiPalace}궁 · 직문 ${chart.gates.directGateName} (${chart.tasIndex.grade})`,
    highlights,
    riskFlags,
    calendarMeta: {
      ganzhiSummary: `${cal.yearPillar.hanja}年 ${cal.monthPillar.hanja}月 ${cal.dayPillar.hanja}日 ${cal.hourPillar.hanja}時`,
      calendarBasis: `${taiyiInput.calendarMode === 'classical' ? '고전역' : '현대역'} · 자시경계 ${taiyiInput.dayBoundary}`,
    },
  };

  return { chart, assessment };
}
