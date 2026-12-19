import React, { useState } from 'react';
import { ArrowLeftRight, BookOpen, CheckCircle2, Copy, Download, FileText, Layers, Printer, ShieldAlert, Sparkles } from 'lucide-react';
import { analyzeFourLayers } from '../engine';
import { computeWeightedFourLayerScore, FOUR_LAYER_WEIGHTS, type FourLayerPurpose } from '../engine/research';
import type { DestinyAnalysis, RuleTrace, TaiyiChartResult, TaiyiInput } from '../types/taiyi';
import { findGlossaryIdForPattern, TermLink } from './GlossaryShared';

interface RightComparisonPanelProps {
  chart: TaiyiChartResult;
  onToggleSwap: () => void;
  onUpdateLabels: (hostLabel: string, guestLabel: string) => void;
  onSelectTrace: (trace: RuleTrace) => void;
  onOpenTerm: (termId: string) => void;
}

export const DestinySummaryCard: React.FC<{
  destiny: DestinyAnalysis;
  onOpenTerm: (termId: string) => void;
}> = ({ destiny, onOpenTerm }) => (
  <div className="card" style={{ background: '#f0f9ff', border: '1.5px solid #7dd3fc', marginBottom: '16px' }}>
    <div className="card-title" style={{ color: '#0369a1' }}>
      <span>
        <TermLink termId="destiny_method" label="태을인도명법(太乙人道命法)" onOpenTerm={onOpenTerm} /> 개인 명운
      </span>
      <span className="badge badge-neutral">
        <TermLink termId="five_yuan" label={destiny.elementOrigin} onOpenTerm={onOpenTerm} /> ·{' '}
        <TermLink termId="destiny_personal_bureau" label={`당생 ${destiny.personalBureau}국`} onOpenTerm={onOpenTerm} /> ({destiny.lifeDirection})
      </span>
    </div>
    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '8px' }}>
      <span className="badge badge-neutral">
        <TermLink termId="destiny_three_numbers" label={`720 천수: ${destiny.threeNumbers.heaven720}`} onOpenTerm={onOpenTerm} />
      </span>
      <span className="badge badge-neutral">
        <TermLink termId="destiny_three_numbers" label={`72 지수: ${destiny.threeNumbers.earth72}`} onOpenTerm={onOpenTerm} />
      </span>
      <span className="badge badge-neutral">
        <TermLink termId="destiny_three_numbers" label={`12 인수: ${destiny.threeNumbers.human12}`} onOpenTerm={onOpenTerm} />
      </span>
      <span className="badge badge-good">
        <TermLink termId="destiny_life_body_palace" label={`명궁: ${destiny.lifePalace}`} onOpenTerm={onOpenTerm} />
      </span>
      <span className="badge badge-good">
        <TermLink termId="destiny_life_body_palace" label={`신궁: ${destiny.bodyPalace}`} onOpenTerm={onOpenTerm} />
      </span>
    </div>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '6px', marginBottom: '10px', fontSize: '0.76rem' }}>
      <div style={{ background: '#ffffff', padding: '5px 8px', borderRadius: '6px', border: '1px solid #bae6fd' }}>
        <strong><TermLink termId="destiny_five_blessings_bases" label="오복(천수)" onOpenTerm={onOpenTerm} />:</strong> {destiny.fiveBlessingsAndThreeBases.fiveBlessings}
      </div>
      <div style={{ background: '#ffffff', padding: '5px 8px', borderRadius: '6px', border: '1px solid #bae6fd' }}>
        <strong><TermLink termId="destiny_five_blessings_bases" label="군기(천수)" onOpenTerm={onOpenTerm} />:</strong> {destiny.fiveBlessingsAndThreeBases.kingBase}
      </div>
      <div style={{ background: '#ffffff', padding: '5px 8px', borderRadius: '6px', border: '1px solid #bae6fd' }}>
        <strong><TermLink termId="destiny_five_blessings_bases" label="신기(지수)" onOpenTerm={onOpenTerm} />:</strong> {destiny.fiveBlessingsAndThreeBases.ministerBase}
      </div>
      <div style={{ background: '#ffffff', padding: '5px 8px', borderRadius: '6px', border: '1px solid #bae6fd' }}>
        <strong><TermLink termId="destiny_five_blessings_bases" label="민기(인수)" onOpenTerm={onOpenTerm} />:</strong> {destiny.fiveBlessingsAndThreeBases.peopleBase}
      </div>
    </div>

    <p style={{ margin: '0 0 6px', fontSize: '0.84rem', lineHeight: 1.55 }}>{destiny.innateTemperament}</p>
    <p style={{ margin: '0 0 4px', fontSize: '0.81rem' }}><strong>직업:</strong> {destiny.career}</p>
    <p style={{ margin: '0 0 4px', fontSize: '0.81rem' }}><strong>재물:</strong> {destiny.wealth}</p>
    <p style={{ margin: '0 0 8px', fontSize: '0.81rem' }}><strong>인간관계:</strong> {destiny.relationships}</p>
    {destiny.patterns && destiny.patterns.length > 0 && (
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '8px' }}>
        {destiny.patterns.map((pt) => (
          <span
            key={pt.name}
            className={`badge ${pt.verdict === '길' ? 'badge-good' : pt.verdict === '주의' ? 'badge-bad' : 'badge-neutral'}`}
            title={pt.desc}
          >
            {pt.name}({pt.hanja})
          </span>
        ))}
      </div>
    )}
    {destiny.movingSpirits && (
      <div style={{ fontSize: '0.76rem', color: '#334155', marginBottom: '8px', background: '#ffffff', padding: '6px 8px', borderRadius: '6px', border: '1px solid #bae6fd' }}>
        <strong>올해 이동 신장:</strong> 비록 {destiny.movingSpirits.biru} · 비마 {destiny.movingSpirits.bima} · 흑부 {destiny.movingSpirits.heukbu}
      </div>
    )}
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center', marginBottom: '10px', fontSize: '0.77rem', color: '#0369a1' }}>
      <strong>해석 용어사전:</strong>
      <TermLink termId="destiny_huayao" label="일간 화요(천원녹주·기성)" onOpenTerm={onOpenTerm} />
      <TermLink termId="destiny_wangxian" label="묘왕함" onOpenTerm={onOpenTerm} />
      <TermLink termId="destiny_sangmo_palace" label="상모궁" onOpenTerm={onOpenTerm} />
      <TermLink termId="destiny_sanyuan_shiyuan" label="사원(시원)" onOpenTerm={onOpenTerm} />
      <TermLink termId="destiny_sunwu_yitang" label="순우일당격" onOpenTerm={onOpenTerm} />
      <TermLink termId="destiny_biru_bima_heukbu" label="비록·비마·흑부" onOpenTerm={onOpenTerm} />
    </div>

    <div style={{ fontWeight: 700, fontSize: '0.82rem', color: '#0369a1', marginBottom: '6px' }}>5대 다중 운한 병렬 비교</div>
    <div style={{ overflowX: 'auto', marginBottom: '10px' }}>
      <table style={{ width: '100%', minWidth: '520px', borderCollapse: 'collapse', fontSize: '0.76rem', background: '#ffffff' }}>
        <thead>
          <tr style={{ background: '#e0f2fe', borderBottom: '1px solid #bae6fd', textAlign: 'left' }}>
            <th style={{ padding: '5px 6px' }}>운한</th>
            <th style={{ padding: '5px 6px' }}>현재 궁 · 사항궁</th>
            <th style={{ padding: '5px 6px' }}>적용 연령</th>
            <th style={{ padding: '5px 6px' }}>산출 기준</th>
          </tr>
        </thead>
        <tbody>
          {destiny.parallelLimits.map((pl) => {
            const limitTermId = pl.name.includes('대유진한')
              ? 'destiny_dayou_limit'
              : pl.name.includes('일반 대운')
                ? 'destiny_major_limit'
                : pl.name.includes('한례태을')
                  ? 'destiny_hanrye_limit'
                  : pl.name.includes('양구한')
                    ? 'destiny_yanggu_limit'
                    : 'destiny_baekyuk_limit';
            return (
              <tr key={pl.name} style={{ borderBottom: '1px solid #f1f5f9' }}>
                <td style={{ padding: '5px 6px', fontWeight: 700 }}>
                  <TermLink termId={limitTermId} label={pl.name} onOpenTerm={onOpenTerm} />
                </td>
                <td style={{ padding: '5px 6px' }}>{pl.currentBranch}궁 · {pl.currentPalaceName}</td>
                <td style={{ padding: '5px 6px', fontWeight: 600 }}>{pl.ageSpan}</td>
                <td style={{ padding: '5px 6px', color: '#475569' }}>{pl.ruleNote}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>

    <details open style={{ marginBottom: '10px' }}>
      <summary style={{ cursor: 'pointer', fontSize: '0.8rem', fontWeight: 700, color: '#0369a1' }}>
        <TermLink termId="destiny_twelve_palaces" label="천반·지반 12사항궁" onOpenTerm={onOpenTerm} /> 배치표 보기
      </summary>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '6px', marginTop: '8px' }}>
        {destiny.twelvePalaces.map((cell) => (
          <div key={cell.earthBranch} style={{ background: '#ffffff', border: '1px solid #bae6fd', borderRadius: '6px', padding: '6px 8px', fontSize: '0.74rem' }}>
            <div style={{ fontWeight: 700 }}>
              지반 {cell.earthBranch} / 천반 {cell.heavenBranch} · {cell.palaceName}({cell.palaceHanja})
            </div>
            <div style={{ color: '#475569' }}>{cell.modernMeaning}</div>
            {cell.spirits.length > 0 && (
              <div style={{ color: '#9e2a2b', fontWeight: 700, marginTop: '2px' }}>{cell.spirits.join(' · ')}</div>
            )}
          </div>
        ))}
      </div>
    </details>

    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
      {destiny.yearlyFlow.map((yf) => (
        <span key={yf.year} className="badge badge-neutral">
          {yf.year}({yf.age}세): {yf.palace}궁
        </span>
      ))}
    </div>
  </div>
);

export const RightComparisonPanel: React.FC<RightComparisonPanelProps> = ({
  chart,
  onToggleSwap,
  onUpdateLabels,
  onSelectTrace,
  onOpenTerm,
}) => {
  const { counts, patterns, gates, tasIndex, input } = chart;
  const maxCount = Math.max(counts.hostCount, counts.guestCount, counts.fixedCount, 1);

  const hostName = input.swapHostGuest ? input.guestLabel || '객(상대)' : input.hostLabel || '주(나)';
  const guestName = input.swapHostGuest ? input.hostLabel || '주(나)' : input.guestLabel || '객(상대)';

  return (
    <div className="right-panel" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      {/* 주객 비교 카드 */}
      <div className="card">
        <div className="card-title">
          <span>주객 세력 비교 (三算)</span>
          <button type="button" className="btn-secondary" onClick={onToggleSwap} title="주객 역할 반전 비교">
            <ArrowLeftRight size={13} /> 주객 반전
          </button>
        </div>

        <div className="form-row" style={{ marginBottom: '10px' }}>
          <div>
            <label className="form-label">주체(主) 역할</label>
            <input
              className="form-input"
              value={input.hostLabel}
              onChange={(e) => onUpdateLabels(e.target.value, input.guestLabel)}
              placeholder="예: 사업주 / 나"
            />
          </div>
          <div>
            <label className="form-label">상대(客) 역할</label>
            <input
              className="form-input"
              value={input.guestLabel}
              onChange={(e) => onUpdateLabels(input.hostLabel, e.target.value)}
              placeholder="예: 경쟁사 / 시장"
            />
          </div>
        </div>

        {/* Bars */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '9px' }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: '3px' }}>
              <span>
                <TermLink termId="host_count" label="주산(主算)" onOpenTerm={onOpenTerm} /> · {hostName}
              </span>
              <span>
                <strong>{counts.hostCount}</strong>{' '}
                <span className={`badge ${counts.hostHarmony === '和' ? 'badge-good' : 'badge-bad'}`}>
                  {counts.hostHarmony}
                </span>
              </span>
            </div>
            <div style={{ height: '9px', background: '#efeae0', borderRadius: '99px', overflow: 'hidden' }}>
              <div
                style={{
                  width: `${Math.round((counts.hostCount / maxCount) * 100)}%`,
                  height: '100%',
                  background: '#9e2a2b',
                }}
              />
            </div>
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: '3px' }}>
              <span>
                <TermLink termId="guest_count" label="객산(客算)" onOpenTerm={onOpenTerm} /> · {guestName}
              </span>
              <span>
                <strong>{counts.guestCount}</strong>{' '}
                <span className={`badge ${counts.guestHarmony === '和' ? 'badge-good' : 'badge-bad'}`}>
                  {counts.guestHarmony}
                </span>
              </span>
            </div>
            <div style={{ height: '9px', background: '#efeae0', borderRadius: '99px', overflow: 'hidden' }}>
              <div
                style={{
                  width: `${Math.round((counts.guestCount / maxCount) * 100)}%`,
                  height: '100%',
                  background: '#1d4ed8',
                }}
              />
            </div>
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: '3px' }}>
              <span>
                <TermLink termId="fixed_count" label="정산(定算)" onOpenTerm={onOpenTerm} /> · 기준점
              </span>
              <span>
                <strong>{counts.fixedCount}</strong>
              </span>
            </div>
            <div style={{ height: '7px', background: '#efeae0', borderRadius: '99px', overflow: 'hidden' }}>
              <div
                style={{
                  width: `${Math.round((counts.fixedCount / maxCount) * 100)}%`,
                  height: '100%',
                  background: '#64748b',
                }}
              />
            </div>
          </div>
        </div>

        <div
          style={{
            marginTop: '12px',
            padding: '8px 10px',
            background: '#faf7f0',
            borderRadius: '8px',
            fontSize: '0.79rem',
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '6px',
          }}
        >
          <div><TermLink termId="generals" label="주장" onOpenTerm={onOpenTerm} />: {counts.hostGeneral}궁 / 주참: {counts.hostViceGeneral}궁</div>
          <div>객장: {counts.guestGeneral}궁 / 객참: {counts.guestViceGeneral}궁</div>
          <div><TermLink termId="three_talents" label="삼재" onOpenTerm={onOpenTerm} />: {counts.threeTalents.heaven}</div>
          <div><TermLink termId="eight_gates" label="직문" onOpenTerm={onOpenTerm} />: {gates.directGateName}({gates.directGateNature})</div>
        </div>

        <button
          type="button"
          className="btn-secondary"
          style={{ marginTop: '10px', width: '100%', justifyContent: 'center' }}
          onClick={() => onSelectTrace(counts.traces[0])}
        >
          주산·객산 산출 근거 보기
        </button>
      </div>

      {/* 성립 격국 */}
      <div className="card">
        <div className="card-title">
          <span>성립 격국 (格局)</span>
          <span style={{ fontSize: '0.76rem', color: '#64748b' }}>{patterns.length}건 감지</span>
        </div>
        {patterns.length === 0 ? (
          <p style={{ margin: 0, fontSize: '0.82rem', color: '#64748b' }}>
            특수 흉격이나 제약 조건이 강하게 걸리지 않은 평온한 국입니다.
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {patterns.map((p) => (
              <div
                key={p.id}
                style={{
                  padding: '8px 10px',
                  borderRadius: '8px',
                  border: '1px solid #e7e0d3',
                  background: p.polarity === '吉' ? '#f0fdf4' : p.polarity === '凶' ? '#fef2f2' : '#fffbeb',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '3px' }}>
                  <strong style={{ fontSize: '0.84rem' }}>
                    <TermLink termId={findGlossaryIdForPattern(p.id)} label={p.nameKr} onOpenTerm={onOpenTerm} />
                  </strong>
                  <span
                    className={`badge ${
                      p.polarity === '吉' ? 'badge-good' : p.polarity === '凶' ? 'badge-bad' : 'badge-warn'
                    }`}
                  >
                    {p.polarity} · {p.summary}
                  </span>
                </div>
                <div style={{ fontSize: '0.78rem', color: '#475569' }}>{p.reason}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 연구용 TAS 지수 */}
      <div className="card">
        <div className="card-title">
          <span>
            <TermLink termId="tas_index" label="태을 길흉 연구지수 (TAS)" onOpenTerm={onOpenTerm} />
          </span>
          <span
            className={`badge ${
              tasIndex.grade.includes('吉') ? 'badge-good' : tasIndex.grade === '平' ? 'badge-neutral' : 'badge-bad'
            }`}
          >
            {tasIndex.total}점 ({tasIndex.grade})
          </span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '4px', textAlign: 'center', fontSize: '0.75rem' }}>
          <div style={{ background: '#f8f5ee', padding: '6px 2px', borderRadius: '6px' }}>
            <div style={{ color: '#64748b' }}>TPI</div>
            <strong>{tasIndex.tpi}</strong>
          </div>
          <div style={{ background: '#f8f5ee', padding: '6px 2px', borderRadius: '6px' }}>
            <div style={{ color: '#64748b' }}>HGI</div>
            <strong>{tasIndex.hgi}</strong>
          </div>
          <div style={{ background: '#f8f5ee', padding: '6px 2px', borderRadius: '6px' }}>
            <div style={{ color: '#64748b' }}>SRI</div>
            <strong>{tasIndex.sri}</strong>
          </div>
          <div style={{ background: '#f8f5ee', padding: '6px 2px', borderRadius: '6px' }}>
            <div style={{ color: '#64748b' }}>GSI</div>
            <strong>{tasIndex.gsi}</strong>
          </div>
          <div style={{ background: '#f8f5ee', padding: '6px 2px', borderRadius: '6px' }}>
            <div style={{ color: '#64748b' }}>PCI</div>
            <strong>{tasIndex.pci}</strong>
          </div>
        </div>
        <p style={{ margin: '8px 0 0', fontSize: '0.72rem', color: '#64748b', lineHeight: 1.4 }}>
          <ShieldAlert size={11} style={{ verticalAlign: '-1px', marginRight: '3px' }} />
          {tasIndex.disclaimer}
        </p>
      </div>
    </div>
  );
};

interface BottomAnalysisTabsProps {
  chart: TaiyiChartResult;
  input: TaiyiInput;
  selectedTrace: RuleTrace | null;
  onSelectTrace: (trace: RuleTrace) => void;
}

export const BottomAnalysisTabs: React.FC<BottomAnalysisTabsProps> = ({
  chart,
  input,
  selectedTrace,
  onSelectTrace,
}) => {
  const [activeTab, setActiveTab] = useState<'interpretation' | 'layers' | 'traces' | 'report'>('interpretation');
  const [copied, setCopied] = useState(false);
  const [copiedAiPrompt, setCopiedAiPrompt] = useState(false);
  const [layerPurpose, setLayerPurpose] = useState<FourLayerPurpose>('annual_biz');

  const fourLayers = analyzeFourLayers(input);
  const weightedLayer = computeWeightedFourLayerScore(fourLayers, layerPurpose);

  const generateMarkdownReport = () => {
    const lines = [
      `# 명산컨설팅 태을신수(太乙神數) 감명서`,
      `- **일시**: ${chart.calendar.solarDate.year}-${String(chart.calendar.solarDate.month).padStart(2, '0')}-${String(chart.calendar.solarDate.day).padStart(2, '0')} ${String(chart.calendar.solarDate.hour).padStart(2, '0')}:${String(chart.calendar.solarDate.minute).padStart(2, '0')} (${chart.calendar.lunarText}, 절기: ${chart.calendar.solarTerm})`,
      `- **사주 간지**: ${chart.calendar.yearPillar.hanja}年 ${chart.calendar.monthPillar.hanja}月 ${chart.calendar.dayPillar.hanja}日 ${chart.calendar.hourPillar.hanja}時`,
      `- **적용 원전**: ${chart.schoolName} (${chart.schoolHanja})`,
      `- **국수 및 태을**: ${chart.dun === 'yang' ? '양둔' : '음둔'} ${chart.bureau}국 · 태을 ${chart.taiyiPalace}궁 · 직문 ${chart.gates.directGateName}(${chart.gates.directGateHanja})`,
      `- **적수**: ${chart.accumulatedNumber.toLocaleString()} (360주기: ${chart.cycle360}, 24주기: ${chart.taiyiCycle24})`,
      input.question ? `- **문점 내용**: ${input.question}` : '',
      ``,
      `## 1. 종합 통변`,
      chart.interpretation.summary,
      ``,
      `## 2. 주객 세력 분석`,
      chart.interpretation.hostGuestSummary,
      `- 주산: ${chart.counts.hostCount} (${chart.counts.hostHarmony}) / 주장 ${chart.counts.hostGeneral}궁`,
      `- 객산: ${chart.counts.guestCount} (${chart.counts.guestHarmony}) / 객장 ${chart.counts.guestGeneral}궁`,
      `- 정산: ${chart.counts.fixedCount}`,
      ``,
      `## 3. 성립 격국`,
      ...(chart.patterns.length > 0
        ? chart.patterns.map((p) => `- **${p.nameKr} [${p.polarity}]**: ${p.reason} (${p.description})`)
        : ['- 특이 흉격 없음']),
      ``,
      `## 4. 실천 권고`,
      ...chart.interpretation.actionAdvice.map((a) => `- ${a}`),
    ];
    return lines.filter(Boolean).join('\n');
  };

  const handleCopyMarkdown = async () => {
    await navigator.clipboard.writeText(generateMarkdownReport());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const generateAiPrompt = () => {
    const compactPayload = {
      dateTime: `${chart.calendar.solarDate.year}-${chart.calendar.solarDate.month}-${chart.calendar.solarDate.day} ${chart.calendar.solarDate.hour}:${chart.calendar.solarDate.minute}`,
      pillars: `${chart.calendar.yearPillar.hanja} ${chart.calendar.monthPillar.hanja} ${chart.calendar.dayPillar.hanja} ${chart.calendar.hourPillar.hanja}`,
      school: chart.schoolName,
      bureau: `${chart.dun === 'yang' ? '양둔' : '음둔'} ${chart.bureau}국 (${chart.governingOrder})`,
      taiyiPalace: chart.taiyiPalace,
      hostCount: `${chart.counts.hostCount} (${chart.counts.hostHarmony})`,
      guestCount: `${chart.counts.guestCount} (${chart.counts.guestHarmony})`,
      directGate: `${chart.gates.directGateName}(${chart.gates.directGateNature})`,
      patterns: chart.patterns.map((p) => `${p.nameKr}[${p.polarity}]: ${p.reason}`),
      question: input.question || '일반 거시 운세 및 주객 세력 해석',
    };
    return [
      `당신은 태을수(太乙數) 원전(《태을금경식경》, 《태을통종보감》, 《태을금약시》)에 정통한 전문 역학 연구자입니다.`,
      `아래 계산 엔진이 산출한 검증된 명반 JSON 데이터만을 근거로 ${input.interpretationLevel === 'beginner' ? '초보자도 이해하기 쉬운' : '전문가 수준의'} 통변을 작성하세요.`,
      `[엄격 준수] 제공된 JSON에 없는 신장·격국·수치를 임의로 창작하지 마세요.`,
      ``,
      `\`\`\`json`,
      JSON.stringify(compactPayload, null, 2),
      `\`\`\``,
    ].join('\n');
  };

  const handleCopyAiPrompt = async () => {
    await navigator.clipboard.writeText(generateAiPrompt());
    setCopiedAiPrompt(true);
    setTimeout(() => setCopiedAiPrompt(false), 2000);
  };

  const handleDownloadJson = () => {
    const blob = new Blob([JSON.stringify(chart, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `taiyi-chart-${chart.calendar.solarDate.year}${String(chart.calendar.solarDate.month).padStart(2, '0')}${String(chart.calendar.solarDate.day).padStart(2, '0')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="card" style={{ marginTop: '16px' }}>
      <div style={{ display: 'flex', gap: '6px', borderBottom: '1px solid var(--border-color)', paddingBottom: '10px', marginBottom: '14px', flexWrap: 'wrap' }}>
        <button
          type="button"
          className={activeTab === 'interpretation' ? 'btn-primary' : 'btn-secondary'}
          style={activeTab === 'interpretation' ? { width: 'auto' } : undefined}
          onClick={() => setActiveTab('interpretation')}
        >
          <BookOpen size={14} /> 원전 해석 · 종합 통변
        </button>
        <button
          type="button"
          className={activeTab === 'layers' ? 'btn-primary' : 'btn-secondary'}
          style={activeTab === 'layers' ? { width: 'auto' } : undefined}
          onClick={() => setActiveTab('layers')}
        >
          <Layers size={14} /> 세계·월계·일계·시계 통합
        </button>
        <button
          type="button"
          className={activeTab === 'traces' ? 'btn-primary' : 'btn-secondary'}
          style={activeTab === 'traces' ? { width: 'auto' } : undefined}
          onClick={() => setActiveTab('traces')}
        >
          <CheckCircle2 size={14} /> 산출 근거 추적 ({chart.traces.length})
        </button>
        <button
          type="button"
          className={activeTab === 'report' ? 'btn-primary' : 'btn-secondary'}
          style={activeTab === 'report' ? { width: 'auto' } : undefined}
          onClick={() => setActiveTab('report')}
        >
          <FileText size={14} /> 감명서 · 내보내기
        </button>
      </div>

      {activeTab === 'interpretation' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
          <div>
            <h4 style={{ margin: '0 0 8px', fontFamily: 'var(--font-serif)' }}>종합 통변 ({input.interpretationLevel === 'beginner' ? '초급' : input.interpretationLevel === 'expert' ? '전문가' : '연구자'})</h4>
            <p style={{ fontSize: '0.88rem', lineHeight: 1.6, margin: '0 0 10px' }}>{chart.interpretation.summary}</p>
            <p style={{ fontSize: '0.86rem', lineHeight: 1.6, margin: '0 0 10px', color: '#334155' }}>
              {chart.interpretation.hostGuestSummary}
            </p>
            <h5 style={{ margin: '12px 0 6px', fontSize: '0.84rem' }}>행동 및 전략 제언</h5>
            <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '0.83rem', lineHeight: 1.6 }}>
              {chart.interpretation.actionAdvice.map((adv, idx) => (
                <li key={idx}>{adv}</li>
              ))}
            </ul>
          </div>

          <div>
            <h4 style={{ margin: '0 0 8px', fontFamily: 'var(--font-serif)' }}>원전 조문 근거</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {chart.interpretation.classicalQuotes.map((q, i) => (
                <div key={i} style={{ background: '#faf7f0', borderLeft: '3px solid #b45309', padding: '10px 12px', borderRadius: '0 8px 8px 0' }}>
                  <div style={{ fontSize: '0.76rem', fontWeight: 700, color: '#9e2a2b', marginBottom: '4px' }}>{q.book}</div>
                  <div style={{ fontFamily: 'var(--font-serif)', fontSize: '0.86rem', marginBottom: '4px' }}>{q.quote}</div>
                  <div style={{ fontSize: '0.8rem', color: '#475569' }}>{q.translation}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'layers' && (
        <div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px', background: '#faf7f0', padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
              <strong style={{ fontSize: '0.84rem' }}>사계 중첩 연구모형:</strong>
              <select
                className="form-select"
                style={{ width: 'auto' }}
                value={layerPurpose}
                onChange={(e) => setLayerPurpose(e.target.value as FourLayerPurpose)}
              >
                {(Object.keys(FOUR_LAYER_WEIGHTS) as FourLayerPurpose[]).map((k) => (
                  <option key={k} value={k}>{FOUR_LAYER_WEIGHTS[k].label}</option>
                ))}
              </select>
            </div>
            <div style={{ fontSize: '0.84rem' }}>
              가중 통합 지수: <strong>{weightedLayer.score}점</strong>{' '}
              <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
                (세계 {Math.round(weightedLayer.weights.year * 100)}% · 월계 {Math.round(weightedLayer.weights.month * 100)}% · 일계 {Math.round(weightedLayer.weights.day * 100)}% · 시계 {Math.round(weightedLayer.weights.hour * 100)}% — 연구용 제안값)
              </span>
            </div>
          </div>
          <div style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>사계 층위</th>
                <th>적수</th>
                <th>국수 · 음양둔</th>
                <th>태을 위치</th>
                <th>문창 / 시격</th>
                <th>주산 vs 객산</th>
                <th>직문</th>
                <th>TAS</th>
              </tr>
            </thead>
            <tbody>
              {(['year', 'month', 'day', 'hour'] as const).map((m) => {
                const c = fourLayers[m];
                const label = m === 'year' ? '세계(歲計)' : m === 'month' ? '월계(月計)' : m === 'day' ? '일계(日計)' : '시계(時計)';
                const wc = c.spirits.find((s) => s.id === 'wenchang');
                const sj = c.spirits.find((s) => s.id === 'shiji');
                return (
                  <tr key={m}>
                    <td><strong>{label}</strong></td>
                    <td style={{ fontFamily: 'var(--font-mono)' }}>{c.accumulatedNumber.toLocaleString()}</td>
                    <td>{c.dun === 'yang' ? '양둔' : '음둔'} {c.bureau}국</td>
                    <td><strong>{c.taiyiPalace}궁</strong></td>
                    <td>{wc?.palace}궁 / {sj?.palace}궁</td>
                    <td>{c.counts.hostCount}({c.counts.hostHarmony}) vs {c.counts.guestCount}({c.counts.guestHarmony})</td>
                    <td>{c.gates.directGateName}({c.gates.directGateNature})</td>
                    <td><strong>{c.tasIndex.total}</strong></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        </div>
      )}

      {activeTab === 'traces' && (
        <div className="traces-grid">
          <div style={{ maxHeight: '320px', overflowY: 'auto', border: '1px solid var(--border-color)', borderRadius: '8px' }}>
            {chart.traces.map((t) => (
              <div
                key={t.id}
                onClick={() => onSelectTrace(t)}
                style={{
                  padding: '9px 12px',
                  borderBottom: '1px solid var(--border-color)',
                  cursor: 'pointer',
                  background: selectedTrace?.id === t.id ? '#fff1f0' : 'transparent',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem' }}>
                  <strong>{t.title}</strong>
                  <span className={`badge ${t.grade === 'A' ? 'badge-good' : t.grade === 'B' ? 'badge-neutral' : 'badge-warn'}`}>
                    검증 {t.grade ?? 'B'}등급
                  </span>
                </div>
                <div style={{ fontSize: '0.78rem', color: '#475569', marginTop: '2px' }}>{t.value}</div>
              </div>
            ))}
          </div>
          <div style={{ background: '#faf7f0', padding: '14px', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
            {selectedTrace ? (
              <>
                <div style={{ fontSize: '0.76rem', color: '#9e2a2b', fontWeight: 700 }}>{selectedTrace.source}</div>
                <h4 style={{ margin: '4px 0 8px' }}>{selectedTrace.title}: {selectedTrace.value}</h4>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', background: '#ffffff', padding: '8px 10px', borderRadius: '6px', border: '1px solid #e2e8f0', marginBottom: '10px' }}>
                  {selectedTrace.formula}
                </div>
                <p style={{ margin: 0, fontSize: '0.84rem', lineHeight: 1.55 }}>{selectedTrace.detail}</p>
              </>
            ) : (
              <p style={{ margin: 0, color: '#64748b', fontSize: '0.84rem' }}>
                좌측 목록 또는 명반의 궁위를 클릭하면 산출 공식과 원전 출처가 표시됩니다.
              </p>
            )}
          </div>
        </div>
      )}

      {activeTab === 'report' && (
        <div>
          <div style={{ display: 'flex', gap: '8px', marginBottom: '12px', flexWrap: 'wrap' }}>
            <button type="button" className="btn-secondary" onClick={handleCopyMarkdown}>
              <Copy size={14} /> {copied ? '복사 완료!' : 'Markdown 감명서 복사'}
            </button>
            <button type="button" className="btn-secondary" onClick={handleCopyAiPrompt}>
              <Sparkles size={14} /> {copiedAiPrompt ? 'AI 프롬프트 복사 완료!' : 'AI 통변용 프롬프트 복사'}
            </button>
            <button type="button" className="btn-secondary" onClick={handleDownloadJson}>
              <Download size={14} /> JSON 명반 다운로드
            </button>
            <button type="button" className="btn-secondary" onClick={() => window.print()}>
              <Printer size={14} /> 인쇄 / PDF 저장
            </button>
          </div>
          <pre
            style={{
              background: '#faf7f0',
              padding: '14px',
              borderRadius: '8px',
              border: '1px solid var(--border-color)',
              fontSize: '0.8rem',
              whiteSpace: 'pre-wrap',
              fontFamily: 'var(--font-sans)',
              lineHeight: 1.6,
              margin: 0,
            }}
          >
            {generateMarkdownReport()}
          </pre>
        </div>
      )}
    </div>
  );
};
