import React, { useMemo, useState } from 'react';
import { BookMarked, CalendarSearch, GitCompare, TrendingUp } from 'lucide-react';
import bureau144Data from '../../data/taiyi_bureau_144.json';
import { analyzePeriodFlow, compareAllSchools, searchAuspiciousPeriods } from '../engine';
import type { SchoolId, TaiyiInput } from '../types/taiyi';

export const SchoolComparisonView: React.FC<{ input: TaiyiInput }> = ({ input }) => {
  const comparison = useMemo(() => compareAllSchools(input), [input]);
  const schools: SchoolId[] = ['jinjing', 'tongzong', 'taojinge', 'taiyiju'];

  return (
    <div className="card">
      <div className="card-title">
        <span>
          <GitCompare size={17} style={{ verticalAlign: '-3px', marginRight: '6px' }} />
          4대 유파(太乙四大流派) 동시 비교
        </span>
        <span style={{ fontSize: '0.78rem', color: '#64748b' }}>
          동일 일시({input.year}-{String(input.month).padStart(2, '0')}-{String(input.day).padStart(2, '0')}) 기준 · 평균내지 않고 유파별 원형 유지
        </span>
      </div>

      <div style={{ overflowX: 'auto' }}>
        <table className="data-table">
          <thead>
            <tr>
              <th>비교 항목</th>
              {schools.map((s) => (
                <th key={s}>
                  {comparison[s].schoolName} ({comparison[s].schoolHanja})
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>적수</strong></td>
              {schools.map((s) => (
                <td key={s} style={{ fontFamily: 'var(--font-mono)' }}>{comparison[s].accumulatedNumber.toLocaleString()}</td>
              ))}
            </tr>
            <tr>
              <td><strong>360주기</strong></td>
              {schools.map((s) => (
                <td key={s}>{comparison[s].cycle360}</td>
              ))}
            </tr>
            <tr>
              <td><strong>국수 · 음양둔</strong></td>
              {schools.map((s) => (
                <td key={s}>{comparison[s].dun === 'yang' ? '양둔' : '음둔'} {comparison[s].bureau}국</td>
              ))}
            </tr>
            <tr>
              <td><strong>태을 위치</strong></td>
              {schools.map((s) => (
                <td key={s}><strong>{comparison[s].taiyiPalace}궁</strong></td>
              ))}
            </tr>
            <tr>
              <td><strong>문창(천목)</strong></td>
              {schools.map((s) => {
                const wc = comparison[s].spirits.find((sp) => sp.id === 'wenchang');
                return <td key={s}>{wc?.palace}궁 ({wc?.ruleTrace.value.split('·')[0]})</td>;
              })}
            </tr>
            <tr>
              <td><strong>시격(객목)</strong></td>
              {schools.map((s) => {
                const sj = comparison[s].spirits.find((sp) => sp.id === 'shiji');
                return <td key={s}>{sj?.palace}궁 ({sj?.ruleTrace.value.split('·')[0]})</td>;
              })}
            </tr>
            <tr>
              <td><strong>주산 / 객산</strong></td>
              {schools.map((s) => (
                <td key={s}>
                  주 {comparison[s].counts.hostCount}({comparison[s].counts.hostHarmony}) / 객 {comparison[s].counts.guestCount}({comparison[s].counts.guestHarmony})
                </td>
              ))}
            </tr>
            <tr>
              <td><strong>직문</strong></td>
              {schools.map((s) => (
                <td key={s}>{comparison[s].gates.directGateName} ({comparison[s].gates.directGateNature})</td>
              ))}
            </tr>
            <tr>
              <td><strong>성립 격국</strong></td>
              {schools.map((s) => (
                <td key={s}>
                  {comparison[s].patterns.length > 0
                    ? comparison[s].patterns.map((p) => p.nameKr).join(', ')
                    : '특이 격국 없음'}
                </td>
              ))}
            </tr>
            <tr>
              <td><strong>연구 TAS</strong></td>
              {schools.map((s) => (
                <td key={s}><strong>{comparison[s].tasIndex.total}점</strong> ({comparison[s].tasIndex.grade})</td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const PeriodAnalysisView: React.FC<{ input: TaiyiInput }> = ({ input }) => {
  const [flowMode, setFlowMode] = useState<'year' | 'month'>('year');
  const [startYear, setStartYear] = useState<number>(input.year);
  const [flowCount, setFlowCount] = useState<number>(12);

  // Reverse / Auspicious search state
  const [searchStart, setSearchStart] = useState<string>(
    `${input.year}-${String(input.month).padStart(2, '0')}-${String(input.day).padStart(2, '0')}`
  );
  const [searchDays, setSearchDays] = useState<number>(30);
  const [searchMode, setSearchMode] = useState<'day' | 'hour'>('day');
  const [targetPalace, setTargetPalace] = useState<number>(0); // 0 = any
  const [requireHostAdv, setRequireHostAdv] = useState<boolean>(false);
  const [excludeBad, setExcludeBad] = useState<boolean>(true);

  const flowData = useMemo(
    () => analyzePeriodFlow(input, flowMode, startYear, flowCount),
    [input, flowMode, startYear, flowCount]
  );

  const searchResults = useMemo(
    () =>
      searchAuspiciousPeriods({
        baseInput: input,
        startDate: searchStart,
        days: searchDays,
        targetPalaces: targetPalace > 0 ? [targetPalace] : [],
        requireHostAdvantage: requireHostAdv,
        excludeBadPatterns: excludeBad,
        mode: searchMode,
      }),
    [input, searchStart, searchDays, targetPalace, requireHostAdv, excludeBad, searchMode]
  );

  // SVG chart dimensions
  const svgW = 760;
  const svgH = 210;
  const padX = 44;
  const padY = 24;
  const plotW = svgW - padX * 2;
  const plotH = svgH - padY * 2;

  const hostPoints = flowData
    .map((d, i) => {
      const x = padX + (i / Math.max(1, flowData.length - 1)) * plotW;
      const y = padY + plotH - (Math.min(45, d.chart.counts.hostCount) / 45) * plotH;
      return `${x},${y}`;
    })
    .join(' ');

  const guestPoints = flowData
    .map((d, i) => {
      const x = padX + (i / Math.max(1, flowData.length - 1)) * plotW;
      const y = padY + plotH - (Math.min(45, d.chart.counts.guestCount) / 45) * plotH;
      return `${x},${y}`;
    })
    .join(' ');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      {/* 연도별·월별 흐름 분석 */}
      <div className="card">
        <div className="card-title">
          <span>
            <TrendingUp size={17} style={{ verticalAlign: '-3px', marginRight: '6px' }} />
            연도별·월별 태을 흐름 분석
          </span>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <select
              className="form-select"
              style={{ width: 'auto' }}
              value={flowMode}
              onChange={(e) => setFlowMode(e.target.value as 'year' | 'month')}
            >
              <option value="year">연도별(세계)</option>
              <option value="month">월별(월계)</option>
            </select>
            <input
              type="number"
              className="form-input"
              style={{ width: '84px' }}
              value={startYear}
              onChange={(e) => setStartYear(Number(e.target.value) || 2026)}
            />
            <select
              className="form-select"
              style={{ width: 'auto' }}
              value={flowCount}
              onChange={(e) => setFlowCount(Number(e.target.value))}
            >
              <option value={10}>10구간</option>
              <option value={12}>12구간</option>
              <option value={20}>20구간</option>
            </select>
          </div>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <svg viewBox={`0 0 ${svgW} ${svgH}`} style={{ width: '100%', minWidth: '520px', maxHeight: '220px' }}>
            <line x1={padX} y1={padY} x2={padX} y2={padY + plotH} stroke="#cbd5e1" />
            <line x1={padX} y1={padY + plotH} x2={padX + plotW} y2={padY + plotH} stroke="#cbd5e1" />
            <polyline fill="none" stroke="#9e2a2b" strokeWidth="2.5" points={hostPoints} />
            <polyline fill="none" stroke="#1d4ed8" strokeWidth="2" strokeDasharray="5,4" points={guestPoints} />
            {flowData.map((d, i) => {
              const x = padX + (i / Math.max(1, flowData.length - 1)) * plotW;
              const yH = padY + plotH - (Math.min(45, d.chart.counts.hostCount) / 45) * plotH;
              return (
                <g key={d.label}>
                  <circle cx={x} cy={yH} r="3.5" fill="#9e2a2b" />
                  <text x={x} y={svgH - 5} textAnchor="middle" fontSize="9.5" fill="#475569">
                    {d.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        <div style={{ display: 'flex', gap: '16px', fontSize: '0.78rem', color: '#475569', marginBottom: '10px' }}>
          <span><strong style={{ color: '#9e2a2b' }}>━━</strong> 주산(主算)</span>
          <span><strong style={{ color: '#1d4ed8' }}>┄┄</strong> 객산(客算)</span>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>시점</th>
                <th>국수</th>
                <th>태을 위치</th>
                <th>주산 / 객산</th>
                <th>직문</th>
                <th>주요 격국</th>
                <th>TAS</th>
              </tr>
            </thead>
            <tbody>
              {flowData.map((d) => (
                <tr key={d.label}>
                  <td><strong>{d.label}</strong></td>
                  <td>{d.chart.dun === 'yang' ? '양' : '음'} {d.chart.bureau}국</td>
                  <td>{d.chart.taiyiPalace}궁</td>
                  <td>{d.chart.counts.hostCount} vs {d.chart.counts.guestCount}</td>
                  <td>{d.chart.gates.directGateName}({d.chart.gates.directGateNature})</td>
                  <td>{d.chart.patterns.slice(0, 2).map((p) => p.nameKr).join(', ') || '-'}</td>
                  <td><strong>{d.chart.tasIndex.total}</strong></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 기간 검색 & 격국 역검색 */}
      <div className="card">
        <div className="card-title">
          <span>
            <CalendarSearch size={17} style={{ verticalAlign: '-3px', marginRight: '6px' }} />
            택일 보조 · 격국 역검색 시스템
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '10px', marginBottom: '14px' }}>
          <div>
            <label className="form-label">검색 시작일</label>
            <input
              type="date"
              className="form-input"
              value={searchStart}
              onChange={(e) => setSearchStart(e.target.value)}
            />
          </div>
          <div>
            <label className="form-label">검색 일수</label>
            <select className="form-select" value={searchDays} onChange={(e) => setSearchDays(Number(e.target.value))}>
              <option value={14}>14일</option>
              <option value={30}>30일</option>
              <option value={60}>60일</option>
            </select>
          </div>
          <div>
            <label className="form-label">포국 단위</label>
            <select className="form-select" value={searchMode} onChange={(e) => setSearchMode(e.target.value as 'day' | 'hour')}>
              <option value="day">일계 (일 단위)</option>
              <option value="hour">시계 (주요 시진)</option>
            </select>
          </div>
          <div>
            <label className="form-label">목표 태을 궁위</label>
            <select className="form-select" value={targetPalace} onChange={(e) => setTargetPalace(Number(e.target.value))}>
              <option value={0}>전체 궁위</option>
              {[1, 2, 3, 4, 6, 7, 8, 9].map((p) => (
                <option key={p} value={p}>{p}궁</option>
              ))}
            </select>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', gap: '6px' }}>
            <label style={{ fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '5px' }}>
              <input type="checkbox" checked={requireHostAdv} onChange={(e) => setRequireHostAdv(e.target.checked)} />
              주산 우세만 보기
            </label>
            <label style={{ fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '5px' }}>
              <input type="checkbox" checked={excludeBad} onChange={(e) => setExcludeBad(e.target.checked)} />
              흉격(掩·迫·格·囚) 제외
            </label>
          </div>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>일시</th>
                <th>국수</th>
                <th>주산 vs 객산</th>
                <th>부합 사유</th>
                <th>TAS 점수</th>
              </tr>
            </thead>
            <tbody>
              {searchResults.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', color: '#64748b' }}>
                    조건에 부합하는 일시가 없습니다. 흉격 제외 옵션을 완화하거나 기간을 넓혀보세요.
                  </td>
                </tr>
              ) : (
                searchResults.map((r) => (
                  <tr key={r.dateLabel}>
                    <td style={{ fontFamily: 'var(--font-mono)' }}>{r.dateLabel}</td>
                    <td>{r.chart.dun === 'yang' ? '양' : '음'} {r.chart.bureau}국</td>
                    <td>{r.chart.counts.hostCount} vs {r.chart.counts.guestCount}</td>
                    <td>
                      <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                        {r.matchReasons.map((mr) => (
                          <span key={mr} className="badge badge-good">{mr}</span>
                        ))}
                      </div>
                    </td>
                    <td><strong>{r.score}</strong></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};


export const Bureau144ExplorerView: React.FC = () => {
  const [dunFilter, setDunFilter] = useState<'all' | 'yang' | 'yin'>('all');
  const [palaceFilter, setPalaceFilter] = useState<number>(0);
  const [onlyConfirmed, setOnlyConfirmed] = useState<boolean>(false);

  const filtered = useMemo(() => {
    return bureau144Data.bureaus.filter((b) => {
      if (dunFilter !== 'all' && b.dun !== dunFilter) return false;
      if (palaceFilter > 0 && b.taiyiPalace !== palaceFilter) return false;
      if (onlyConfirmed && !b.verification.source_confirmed) return false;
      return true;
    });
  }, [dunFilter, palaceFilter, onlyConfirmed]);

  return (
    <div className="card">
      <div className="card-title">
        <span>
          <BookMarked size={17} style={{ verticalAlign: '-3px', marginRight: '6px' }} />
          양둔·음둔 144국 조견표 데이터베이스 ({filtered.length} / {bureau144Data.metadata.total}국)
        </span>
        <span style={{ fontSize: '0.78rem', color: '#64748b' }}>
          원전 표본 대조 완료: {bureau144Data.metadata.sourceConfirmedSamples}국 · 공식 산출: {144 - bureau144Data.metadata.sourceConfirmedSamples}국
        </span>
      </div>

      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '14px', alignItems: 'center' }}>
        <select className="form-select" style={{ width: 'auto' }} value={dunFilter} onChange={(e) => setDunFilter(e.target.value as 'all' | 'yang' | 'yin')}>
          <option value="all">양둔·음둔 전체 (144국)</option>
          <option value="yang">양둔 72국</option>
          <option value="yin">음둔 72국</option>
        </select>

        <select className="form-select" style={{ width: 'auto' }} value={palaceFilter} onChange={(e) => setPalaceFilter(Number(e.target.value))}>
          <option value={0}>태을 궁위 전체</option>
          {[1, 2, 3, 4, 6, 7, 8, 9].map((p) => (
            <option key={p} value={p}>{p}궁</option>
          ))}
        </select>

        <label style={{ fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <input type="checkbox" checked={onlyConfirmed} onChange={(e) => setOnlyConfirmed(e.target.checked)} />
          원전 표본 대조 완료 국식만 보기 (18국)
        </label>
      </div>

      <div style={{ maxHeight: '560px', overflowY: 'auto' }}>
        <table className="data-table">
          <thead>
            <tr>
              <th>국식</th>
              <th>태을 · 치령</th>
              <th>천목(문창)</th>
              <th>계신</th>
              <th>시격</th>
              <th>주산 / 주장</th>
              <th>객산 / 객장</th>
              <th>직문</th>
              <th>검증 상태</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((b) => (
              <tr key={b.id}>
                <td><strong>{b.dun === 'yang' ? '양둔' : '음둔'} {b.bureau}국</strong></td>
                <td>{b.taiyiPalace}궁 ({b.governingOrder})</td>
                <td>{b.wenchang}({b.wenchangPos})</td>
                <td>{b.jishen}</td>
                <td>{b.shiji}({b.shijiPos})</td>
                <td>{b.hostCount} / {b.hostGeneral}궁(참 {b.hostViceGeneral})</td>
                <td>{b.guestCount} / {b.guestGeneral}궁(참 {b.guestViceGeneral})</td>
                <td>{b.directGate}</td>
                <td>
                  {b.verification.source_confirmed ? (
                    <span className="badge badge-good" title={b.verification.classical_note ?? ''}>원전대조</span>
                  ) : (
                    <span className="badge badge-neutral">공식산출</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
