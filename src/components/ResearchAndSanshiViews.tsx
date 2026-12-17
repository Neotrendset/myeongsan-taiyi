import React, { useMemo, useState } from 'react';
import { Compass, History, PlusCircle, ShieldCheck, Trash2 } from 'lucide-react';
import historicalCasesData from '../../data/historical_cases.json';
import { calculateTaiyiChart } from '../engine';
import { analyzeSanshiIntegration } from '../engine/research';
import type { TaiyiInput } from '../types/taiyi';

interface HistoricalCaseItem {
  id: string;
  title: string;
  date: string;
  category: string;
  type: 'event' | 'control';
  region: string;
  source: string;
  outcome: string;
  note: string;
}

const STORAGE_KEY = 'mtas_custom_historical_cases_v1';

function loadCustomCases(): HistoricalCaseItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as HistoricalCaseItem[]) : [];
  } catch {
    return [];
  }
}

export const HistoricalCasesView: React.FC<{ input: TaiyiInput }> = ({ input }) => {
  const [customCases, setCustomCases] = useState<HistoricalCaseItem[]>(() => loadCustomCases());
  const [filterType, setFilterType] = useState<'all' | 'event' | 'control'>('all');
  const [calcMode, setCalcMode] = useState<'year' | 'day'>('day');

  // New custom case form
  const [newTitle, setNewTitle] = useState('');
  const [newDate, setNewDate] = useState('2026-12-17');
  const [newType, setNewType] = useState<'event' | 'control'>('event');
  const [newOutcome, setNewOutcome] = useState('');

  const allCases = useMemo(() => {
    const base = historicalCasesData as HistoricalCaseItem[];
    return [...base, ...customCases].filter((c) => (filterType === 'all' ? true : c.type === filterType));
  }, [customCases, filterType]);

  const evaluated = useMemo(() => {
    return allCases.map((c) => {
      const [y, m, d] = c.date.split('-').map((n) => parseInt(n, 10));
      const chart = calculateTaiyiChart({
        ...input,
        mode: calcMode,
        calendarType: 'solar',
        year: y || 2026,
        month: m || 1,
        day: d || 1,
      });
      return { item: c, chart };
    });
  }, [allCases, input, calcMode]);

  const groupStats = useMemo(() => {
    const summarize = (list: typeof evaluated) => {
      if (list.length === 0) return { count: 0, avgTas: 0, avgBad: 0, hostAdvPct: 0 };
      const avgTas = Math.round(list.reduce((s, r) => s + r.chart.tasIndex.total, 0) / list.length);
      const avgBad = Number(
        (list.reduce((s, r) => s + r.chart.patterns.filter((p) => p.polarity === '凶').length, 0) / list.length).toFixed(1)
      );
      const hostAdvPct = Math.round(
        (list.filter((r) => r.chart.counts.advantage === 'host').length / list.length) * 100
      );
      return { count: list.length, avgTas, avgBad, hostAdvPct };
    };
    const ev = evaluated.filter((e) => e.item.type === 'event');
    const ct = evaluated.filter((e) => e.item.type === 'control');

    // 격국별 사건군 vs 대조군 출현 빈도 집계
    const patternCounts: Record<string, { name: string; eventCount: number; controlCount: number }> = {};
    for (const r of ev) {
      for (const p of r.chart.patterns) {
        if (!patternCounts[p.id]) patternCounts[p.id] = { name: p.nameKr, eventCount: 0, controlCount: 0 };
        patternCounts[p.id].eventCount += 1;
      }
    }
    for (const r of ct) {
      for (const p of r.chart.patterns) {
        if (!patternCounts[p.id]) patternCounts[p.id] = { name: p.nameKr, eventCount: 0, controlCount: 0 };
        patternCounts[p.id].controlCount += 1;
      }
    }

    return {
      events: summarize(ev),
      controls: summarize(ct),
      patternFreq: Object.values(patternCounts).sort((a, b) => b.eventCount - a.eventCount),
    };
  }, [evaluated]);

  const handleAddCase = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newDate) return;
    const item: HistoricalCaseItem = {
      id: `custom-${Date.now()}`,
      title: newTitle.trim(),
      date: newDate,
      category: newType === 'event' ? '사용자 사건' : '사용자 대조군',
      type: newType,
      region: input.region,
      source: '사용자 등록 사례',
      outcome: newOutcome.trim() || '-',
      note: '브라우저 로컬 저장',
    };
    const next = [...customCases, item];
    setCustomCases(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
    setNewTitle('');
    setNewOutcome('');
  };

  const handleDeleteCustom = (id: string) => {
    const next = customCases.filter((c) => c.id !== id);
    setCustomCases(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div className="card">
        <div className="card-title">
          <span>
            <History size={17} style={{ verticalAlign: '-3px', marginRight: '6px' }} />
            태을수 역사 사건 검증 시스템 (사건군 vs 대조군)
          </span>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <select className="form-select" style={{ width: 'auto' }} value={calcMode} onChange={(e) => setCalcMode(e.target.value as 'year' | 'day')}>
              <option value="day">일계(日計) 기준 포국</option>
              <option value="year">세계(歲計) 기준 포국</option>
            </select>
            <select className="form-select" style={{ width: 'auto' }} value={filterType} onChange={(e) => setFilterType(e.target.value as 'all' | 'event' | 'control')}>
              <option value="all">사건군 + 대조군 전체</option>
              <option value="event">실제 사건군만</option>
              <option value="control">비교 대조군만</option>
            </select>
          </div>
        </div>

        <p style={{ margin: '0 0 12px', fontSize: '0.82rem', color: '#475569' }}>
          선택 편향(Selection Bias)을 방지하기 위해 역사적 사건일과 사건이 발생하지 않은 비교 대조 시점의 태을 명반을 나란히 검증합니다.
        </p>

        {/* Event vs Control Group Statistical Summary */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px', marginBottom: '14px' }}>
          <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '8px', padding: '10px 12px', fontSize: '0.82rem' }}>
            <strong style={{ color: '#991b1b' }}>사건군 ({groupStats.events.count}건)</strong>
            <div style={{ marginTop: '4px', color: '#334155' }}>
              평균 TAS: <strong>{groupStats.events.avgTas}점</strong> · 평균 흉격: <strong>{groupStats.events.avgBad}개</strong> · 주산우세: <strong>{groupStats.events.hostAdvPct}%</strong>
            </div>
          </div>
          <div style={{ background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '10px 12px', fontSize: '0.82rem' }}>
            <strong style={{ color: '#334155' }}>비교 대조군 ({groupStats.controls.count}건)</strong>
            <div style={{ marginTop: '4px', color: '#334155' }}>
              평균 TAS: <strong>{groupStats.controls.avgTas}점</strong> · 평균 흉격: <strong>{groupStats.controls.avgBad}개</strong> · 주산우세: <strong>{groupStats.controls.hostAdvPct}%</strong>
            </div>
          </div>
        </div>

        {groupStats.patternFreq.length > 0 && (
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '12px', fontSize: '0.76rem' }}>
            <span style={{ fontWeight: 700, color: '#64748b', alignSelf: 'center' }}>격국 출현 비교:</span>
            {groupStats.patternFreq.map((pf) => (
              <span key={pf.name} className="badge badge-neutral">
                {pf.name}: 사건 {pf.eventCount} / 대조 {pf.controlCount}
              </span>
            ))}
          </div>
        )}

        <div style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>구분</th>
                <th>사건명 · 일자</th>
                <th>국수 · 태을</th>
                <th>주산 vs 객산</th>
                <th>직문</th>
                <th>성립 격국</th>
                <th>TAS</th>
                <th>관리</th>
              </tr>
            </thead>
            <tbody>
              {evaluated.map(({ item, chart }) => (
                <tr key={item.id}>
                  <td>
                    <span className={`badge ${item.type === 'event' ? 'badge-bad' : 'badge-neutral'}`}>
                      {item.type === 'event' ? '사건군' : '대조군'}
                    </span>
                  </td>
                  <td>
                    <strong>{item.title}</strong>
                    <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                      {item.date} · {item.source}
                    </div>
                  </td>
                  <td>{chart.dun === 'yang' ? '양' : '음'} {chart.bureau}국 · <strong>{chart.taiyiPalace}궁</strong></td>
                  <td>{chart.counts.hostCount}({chart.counts.hostHarmony}) vs {chart.counts.guestCount}({chart.counts.guestHarmony})</td>
                  <td>{chart.gates.directGateName}({chart.gates.directGateNature})</td>
                  <td>{chart.patterns.slice(0, 3).map((p) => p.nameKr).join(', ') || '-'}</td>
                  <td><strong>{chart.tasIndex.total}</strong></td>
                  <td>
                    {item.id.startsWith('custom-') ? (
                      <button type="button" className="btn-secondary" style={{ padding: '3px 6px' }} onClick={() => handleDeleteCustom(item.id)}>
                        <Trash2 size={12} />
                      </button>
                    ) : (
                      <span style={{ fontSize: '0.74rem', color: '#94a3b8' }}>기본</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add custom historical/consultation case */}
      <form className="card" onSubmit={handleAddCase}>
        <div className="card-title">
          <span>
            <PlusCircle size={16} style={{ verticalAlign: '-3px', marginRight: '6px' }} />
            새 검증 사례 / 상담 기록 추가 (로컬 저장)
          </span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '10px', alignItems: 'end' }}>
          <div>
            <label className="form-label">사례명</label>
            <input className="form-input" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="예: 2020년 팬데믹 선언일" required />
          </div>
          <div>
            <label className="form-label">일자</label>
            <input type="date" className="form-input" value={newDate} onChange={(e) => setNewDate(e.target.value)} required />
          </div>
          <div>
            <label className="form-label">유형</label>
            <select className="form-select" value={newType} onChange={(e) => setNewType(e.target.value as 'event' | 'control')}>
              <option value="event">사건군</option>
              <option value="control">비교 대조군</option>
            </select>
          </div>
          <div>
            <label className="form-label">결과 메모</label>
            <input className="form-input" value={newOutcome} onChange={(e) => setNewOutcome(e.target.value)} placeholder="선택 사항" />
          </div>
          <button type="submit" className="btn-primary">사례 추가</button>
        </div>
      </form>
    </div>
  );
};

export const SanshiIntegrationView: React.FC<{ input: TaiyiInput }> = ({ input }) => {
  const result = useMemo(() => analyzeSanshiIntegration(input), [input]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div className="card">
        <div className="card-title">
          <span>
            <Compass size={17} style={{ verticalAlign: '-3px', marginRight: '6px' }} />
            삼식(三式) 통합 의사결정 분석 · 천시(太乙) × 지리(奇門) × 인사(六壬)
          </span>
          <span className="badge badge-neutral">
            {result.taiyi.calendar.yearPillar.hanja}年 {result.taiyi.calendar.monthPillar.hanja}月 {result.taiyi.calendar.dayPillar.hanja}日 {result.taiyi.calendar.hourPillar.hanja}時
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '14px', marginBottom: '16px' }}>
          {/* 1. 태을수 */}
          <div style={{ background: '#fffaf9', border: '1px solid #fecaca', borderRadius: '10px', padding: '14px' }}>
            <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#9e2a2b', marginBottom: '4px' }}>제1층 · 천시(天時) · 거시환경</div>
            <h4 style={{ margin: '0 0 8px', fontFamily: 'var(--font-serif)' }}>태을수 (太乙數)</h4>
            <div style={{ fontSize: '0.84rem', lineHeight: 1.6 }}>
              <div><strong>국수:</strong> {result.taiyi.dun === 'yang' ? '양둔' : '음둔'} {result.taiyi.bureau}국 · 태을 {result.taiyi.taiyiPalace}궁</div>
              <div><strong>주객:</strong> 주산 {result.taiyi.counts.hostCount}({result.taiyi.counts.hostHarmony}) vs 객산 {result.taiyi.counts.guestCount}({result.taiyi.counts.guestHarmony})</div>
              <div><strong>직문:</strong> {result.taiyi.gates.directGateName}({result.taiyi.gates.directGateNature})</div>
            </div>
          </div>

          {/* 2. 기문둔갑 */}
          <div style={{ background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '14px' }}>
            <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#1d4ed8', marginBottom: '4px' }}>제2층 · 지리(地利) · 행동전략</div>
            <h4 style={{ margin: '0 0 8px', fontFamily: 'var(--font-serif)' }}>기문둔갑 (奇門遁甲)</h4>
            <div style={{ fontSize: '0.84rem', lineHeight: 1.6 }}>
              <div><strong>국수:</strong> {result.qimen.dun} {result.qimen.bureau}국</div>
              <div><strong>직사문:</strong> {result.qimen.zhifuGate}</div>
              <div><strong>전략 요지:</strong> {result.qimen.strategyFocus}</div>
            </div>
          </div>

          {/* 3. 육임신과 */}
          <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '10px', padding: '14px' }}>
            <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#15803d', marginBottom: '4px' }}>제3층 · 인사(人事) · 사건전개</div>
            <h4 style={{ margin: '0 0 8px', fontFamily: 'var(--font-serif)' }}>육임신과 (六壬神課)</h4>
            <div style={{ fontSize: '0.84rem', lineHeight: 1.6 }}>
              <div><strong>일진:</strong> {result.liuren.dayGanzhi}일</div>
              <div><strong>월장:</strong> {result.liuren.monthGeneral}</div>
              <div><strong>관계 분석:</strong> {result.liuren.relationSummary}</div>
            </div>
          </div>
        </div>

        <div style={{ background: '#faf7f0', borderLeft: '4px solid #b45309', padding: '12px 14px', borderRadius: '0 8px 8px 0', fontSize: '0.86rem', lineHeight: 1.6 }}>
          <div style={{ fontWeight: 700, marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <ShieldCheck size={15} color="#b45309" /> 삼식 통합 판단 요약
          </div>
          {result.synthesis}
        </div>
      </div>
    </div>
  );
};
