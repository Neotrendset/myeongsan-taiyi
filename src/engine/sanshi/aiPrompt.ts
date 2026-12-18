import type { SanshiIntegratedAnalysis } from './types';

export type AiPromptAudience = 'client' | 'expert';

export function buildSanshiAiPrompt(
  analysis: SanshiIntegratedAnalysis,
  question: string,
  audience: AiPromptAudience = 'client'
): string {
  const taiyi = analysis.taiyi.chart;
  const qimen = analysis.qimen;
  const yukim = analysis.yukim.plotResult;

  const qimenPalaceLines = [1, 2, 3, 4, 6, 7, 8, 9]
    .map((pId) => {
      const p = qimen.board.palaces[pId];
      const d = qimen.directions[pId];
      return `- ${p.trigram}${pId}궁(${p.directionKo}): ${d.grade}(${d.score}점) | 팔신:${p.spirit ?? '-'} | 구성:${p.star} | 팔문:${p.gate ?? '-'} | 천반:${p.heaven}/지반:${p.earth}`;
    })
    .join('\n');

  const yukimLessonLines = yukim
    ? yukim.lessons
        .map((l) => `- ${l.id}과: 상신 ${l.upper}(${l.general.name}) / 하신 ${l.lower} [${l.relationLabel}]`)
        .join('\n')
    : '- 사과 정보 없음';

  const yukimTransLines = yukim
    ? yukim.transmissions
        .map((t) => `- ${t.step}: ${t.branch}(${t.general.name}${t.dungan ? `/${t.dungan}` : '/공망'})`)
        .join('\n')
    : '- 삼전 정보 없음';

  const matrixLines = analysis.domainMatrix
    .map((row) => `- ${row.domain}: 태을(${row.taiyi}) · 기문(${row.qimen}) · 육임(${row.yukim}) → 종합[${row.combined}] (${row.note})`)
    .join('\n');

  const audienceInstruction =
    audience === 'client'
      ? '대상 독자는 일반 상담자입니다. 전문 용어(격국·천장·팔문 등)는 쉬운 일상 언어로 풀어서 설명하고, 구체적인 행동 제안과 주의할 점 중심으로 감명서를 작성해 주십시오.'
      : '대상 독자는 술수 전문가 및 연구자입니다. 한자 술어, 포국 근거, 삼식 간 일치/상충 논리, 각 술수의 판단 규칙을 명확히 인용하여 심층 감명서를 작성해 주십시오.';

  return [
    '# 명산컨설팅 삼식(三式) 통합 AI 해설 요청 프롬프트',
    '',
    '## 0. 작성 원칙 (필수 준수)',
    '- 아래 제공된 태을신수·기문명리·육임신과의 포국 수치, 간지, 국수, 방위 점수, 삼전·과체만 근거로 해석하십시오.',
    '- 제공되지 않은 간지, 국수, 천장, 방위를 임의로 생성하거나 수정하지 마십시오.',
    '- 삼식 역할 분담 원칙: 태을(거시적 흐름·주객·장기 운한), 기문(구궁 환경·구성 역량·팔문 활동 양상), 육임(사과 내외관계·삼전 초중말전 전개·필법부 생극/공망/구응)을 구분해 교차 해석하십시오.',
    '- 기문 해석 시 흉문(두문·경문 등)이라도 연구·보안·협상 등 상담 목적에 따른 기능적 적합도와 전통 길흉을 분리해 판단하십시오.',
    `- ${audienceInstruction}`,
    '',
    '## 1. 상담 개요',
    `- 상담 분야: ${analysis.weights.label} (가중치: 태을 ${Math.round(analysis.weights.taiyi * 100)}% · 기문 ${Math.round(analysis.weights.qimen * 100)}% · 육임 ${Math.round(analysis.weights.yukim * 100)}%)`,
    `- 상담 질문: ${question.trim() || '종합 운세 및 의사결정 검토'}`,
    `- 기준 간지: ${taiyi.calendar.yearPillar.hanja}年 ${taiyi.calendar.monthPillar.hanja}月 ${taiyi.calendar.dayPillar.hanja}日 ${taiyi.calendar.hourPillar.hanja}時`,
    analysis.subjectDestinySummary ? `- 선천 인도명법: ${analysis.subjectDestinySummary}` : '- 선천 인도명법: 미입력',
    '',
    '## 2. 삼식 통합 판정 요약',
    `- 종합 지수: ${analysis.compositeScore}점 / 최종 판정: ${analysis.overallVerdict}`,
    `- 27조합 진단: ${analysis.combination.code} (${analysis.combination.title})`,
    `- 기본 지침: ${analysis.combination.guidance}`,
    analysis.conflicts.vetoFlags.length > 0
      ? `- 위험/주의 경보:\n${analysis.conflicts.vetoFlags.map((f) => `  * ${f}`).join('\n')}`
      : '- 위험/주의 경보: 특이 경보 없음',
    '',
    '## 3. 제1층 · 천시(天時) · 태을신수',
    `- 포국: ${taiyi.dun === 'yang' ? '양둔' : '음둔'} ${taiyi.bureau}국 · 태을 ${taiyi.taiyiPalace}궁`,
    `- 주객 산수: 주산 ${taiyi.counts.hostCount}(${taiyi.counts.hostHarmony}) vs 객산 ${taiyi.counts.guestCount}(${taiyi.counts.guestHarmony})`,
    `- 직문: ${taiyi.gates.directGateName}(${taiyi.gates.directGateNature}) · TAS 총합 ${taiyi.tasIndex.total}점(${taiyi.tasIndex.grade})`,
    '',
    '## 4. 제2층 · 지리(地利) · 기문명리',
    `- 포국: ${qimen.board.dun} ${qimen.board.guksu}국 (${qimen.optionsUsed.boardType === 'iphyang' ? '입향반' : '좌산반'}, 순수 ${qimen.board.leaderGanzhi})`,
    `- 최길방위: ${qimen.bestDirection.directionKo}(${qimen.bestDirection.trigram}${qimen.bestDirection.palace}궁 · ${qimen.bestDirection.grade} ${qimen.bestDirection.score}점)`,
    `- 최흉방위: ${qimen.worstDirection.directionKo}(${qimen.worstDirection.trigram}${qimen.worstDirection.palace}궁 · ${qimen.worstDirection.grade} ${qimen.worstDirection.score}점)`,
    '- 외곽 8궁 세부:',
    qimenPalaceLines,
    '',
    '## 5. 제3층 · 인사(人事) · 육임신과',
    `- 일진·월장: ${analysis.yukim.dayGanzhi}일 · 월장 ${analysis.yukim.monthGeneral} (${yukim?.meta.isDaytime ? '주간' : '야간'})`,
    `- 과체: ${analysis.yukim.lessonName ?? '-'}${analysis.yukim.subType ? ` (${analysis.yukim.subType})` : ''}`,
    '- 삼전:',
    yukimTransLines,
    '- 사과:',
    yukimLessonLines,
    yukim ? `- 귀계문(1과↔말전): ${yukim.interpretation.l1VsMaljeon.primary} · 공망: ${yukim.meta.gongmangBranches.join('·')}` : '',
    '',
    '## 6. 영역별 비교 매트릭스',
    matrixLines,
    '',
    '## 7. 요청 출력 구조',
    '1) 핵심 결론 요약 (3줄 이내)',
    '2) 천시(태을)·지리(기문)·인사(육임) 층위별 해석',
    '3) 삼식 간 일치점과 상충점(또는 위험 변수) 분석',
    '4) 실행 전략: 추천 시기·유리한 방위·계약/대인 주의사항',
  ]
    .filter(Boolean)
    .join('\n');
}
