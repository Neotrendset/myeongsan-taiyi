import { getCalendarInfo, lunarToSolar } from '../../calendar';
import { getFullPillars, getSolarLongitude, getWoljangBySolarLongitude } from '../yukim-core/engine/calendar.js';
import { plotYukim } from '../yukim-core/engine/yukim.js';
import type { ArtVerdict, NormalizedArtAssessment, SanshiInput, YukimAdapterOutput } from './types';

function mapScoreToVerdict(score: number): ArtVerdict {
  if (score >= 65) return '길';
  if (score >= 45) return '평';
  return '흉';
}

export function runYukimAdapter(sanshiInput: SanshiInput): YukimAdapterOutput {
  const dt = sanshiInput.consultationTime;
  const cal = getCalendarInfo({
    ...sanshiInput.taiyiBase,
    year: dt.year,
    month: dt.month,
    day: dt.day,
    hour: dt.hour,
    minute: dt.minute,
  });

  // 진태양시·지역 경도 보정된 시각으로 태양 황경 및 월장 산출
  const utc = new Date(
    Date.UTC(
      cal.solarDate.year,
      cal.solarDate.month - 1,
      cal.solarDate.day,
      cal.adjustedTime.hour - sanshiInput.taiyiBase.timezoneOffset,
      cal.adjustedTime.minute,
      0
    )
  );
  const woljangInfo = getWoljangBySolarLongitude(getSolarLongitude(utc));

  // 출생일시가 지정된 경우 생년 지지(년명)를 산출해 변체문에 전달 (음력 시 양력 변환)
  let nyeonmyeong: string | null = null;
  if (sanshiInput.subjectBirth) {
    const sb = sanshiInput.subjectBirth;
    const solarBirth =
      sb.calendarType === 'lunar'
        ? lunarToSolar(sb.year, sb.month, sb.day, Boolean(sb.isLeapMonth))
        : { year: sb.year, month: sb.month, day: sb.day };
    nyeonmyeong = getFullPillars(solarBirth.year, solarBirth.month, solarBirth.day, sb.hour).year.branch.hanja;
  }

  const plotResult = plotYukim({
    yearGanzhi: cal.yearPillar.hanja,
    monthGanzhi: cal.monthPillar.hanja,
    dayGanzhi: cal.dayPillar.hanja,
    hourGanzhi: cal.hourPillar.hanja,
    woljang: woljangInfo.woljang,
    jeomsi: cal.hourPillar.branch,
    dayNightMode: 'auto',
    nyeonmyeong,
  });

  const interp = plotResult.interpretation;
  const triFlowScore = (interp.choVsJung.score + interp.jungVsMal.score) / 2;
  const lessonScore = (interp.l1VsL2.score + interp.l3VsL4.score) / 2;
  const rawComposite = interp.l1VsMaljeon.score * 0.4 + triFlowScore * 0.3 + lessonScore * 0.3;

  const score = Math.max(5, Math.min(95, Math.round(50 + rawComposite * 13)));
  const verdict = mapScoreToVerdict(score);

  const sanChuan: [string, string, string] = [
    plotResult.transmissions[0]?.branch ?? '-',
    plotResult.transmissions[1]?.branch ?? '-',
    plotResult.transmissions[2]?.branch ?? '-',
  ];

  const riskFlags: string[] = [];
  if (plotResult.classInfo.key === '복음과') {
    riskFlags.push('복음과(伏吟課) — 정체·반복·지연 주의');
  } else if (plotResult.classInfo.key === '반음과') {
    riskFlags.push('반음과(反吟課) — 변동·충돌·반복 주의');
  }
  if (interp.l1VsMaljeon.score <= -2) {
    riskFlags.push(`귀계문 불리 (${interp.l1VsMaljeon.primary})`);
  }
  const gongmangTrans = plotResult.transmissions.filter((t) => t.dungan === null);
  if (gongmangTrans.length > 0) {
    riskFlags.push(`삼전 공망(${gongmangTrans.map((t) => `${t.step} ${t.branch}`).join(', ')})`);
  }

  const triSummary = plotResult.transmissions
    .map((t) => `${t.step}:${t.branch}(${t.general.name}${t.dungan ? `/${t.dungan}` : '/공망'})`)
    .join(' → ');

  const highlights = [
    `과체: ${plotResult.classInfo.key}${plotResult.classInfo.subType ? ` (${plotResult.classInfo.subType})` : ''}`,
    `삼전: ${triSummary}`,
    `귀계문(1과↔말전): ${interp.l1VsMaljeon.primary}`,
    `공망: ${plotResult.meta.gongmangBranches.join('·')} · ${plotResult.meta.isDaytime ? '주간(낮)' : '야간(밤)'}`,
  ];

  const assessment: NormalizedArtAssessment = {
    art: 'yukim',
    label: '육임신과 (六壬神課)',
    status: 'ready',
    verdict,
    score,
    summary: `${cal.dayPillar.hanja}일 · 월장 ${woljangInfo.woljang} · ${plotResult.classInfo.key} · 삼전 ${sanChuan.join('→')}`,
    highlights,
    riskFlags,
    calendarMeta: {
      ganzhiSummary: `${cal.yearPillar.hanja}年 ${cal.monthPillar.hanja}月 ${cal.dayPillar.hanja}日 ${cal.hourPillar.hanja}時`,
      calendarBasis: `${sanshiInput.taiyiBase.calendarMode === 'classical' ? '고전역' : '현대역'} · 자시경계 ${sanshiInput.taiyiBase.dayBoundary} · 월장 ${woljangInfo.woljang}`,
    },
  };

  return {
    status: 'ready',
    dayGanzhi: cal.dayPillar.hanja,
    monthGeneral: woljangInfo.woljang,
    sanChuan,
    lessonName: plotResult.classInfo.key,
    subType: plotResult.classInfo.subType,
    plotResult,
    assessment,
  };
}
