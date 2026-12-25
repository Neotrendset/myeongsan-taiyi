import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, BookmarkPlus, CalendarClock, Compass, Download, Eye, FileText, History, PlusCircle, ShieldCheck, Sparkles, Trash2 } from 'lucide-react';
import historicalCasesData from '../../data/historical_cases.json';
import { calculateTaiyiChart } from '../engine';
import { classifyConsultationQuestion } from '../engine/sanshi/classifier';
import { formatChar, formatGanzhi, formatGeneralShort } from '../engine/sanshi/displayFormat';
import { buildSanshiDirectionComparison, scanSanshiTimingWindow } from '../engine/sanshi/directionsAndTiming';
import { analyzeSanshiV2, SANSHI_CATEGORY_WEIGHTS } from '../engine/sanshi/integration';
import type { ConsultationCategory, SanshiDateTime } from '../engine/sanshi/types';
import type { BoardType, CalendarMode as QimenCalendarMode } from '../engine/qimen-core/types';
import { getDateInputError, toSolarInput } from '../calendar';
import { deleteConsultation, exportConsultationsCsv, formatKstDateTime, loadConsultations, saveConsultation, updateConsultationOutcome } from '../storage/consultationHistory';
import type { HanjaDisplay, TaiyiInput } from '../types/taiyi';
import {
  DomainComparisonMatrix,
  QimenNinePalaceGrid,
  SanshiCompassSvg,
  SanshiDirectionTable,
  SanshiTimingScannerTable,
  YukimLessonAndTransmissions,
} from './sanshi/SanshiDetailCharts';
import { NumericField } from './NumericField';
import { TermLink } from './GlossaryShared';
import { SanshiAiPromptModal } from './sanshi/SanshiAiPromptModal';
import { SanshiReportModal } from './sanshi/SanshiReportModal';

interface HistoricalCaseItem {
  id: string;
  title: string;
  era?: string;
  date: string;
  hour?: number | null;
  minute?: number | null;
  precision?: string;
  reliability?: 'A' | 'B' | 'C';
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
  const [calcMode, setCalcMode] = useState<'year' | 'day' | 'hour'>('day');
  const [reliabilityFilter, setReliabilityFilter] = useState<'all' | 'A' | 'AB' | 'C'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('전체');
  const [applyCodebook, setApplyCodebook] = useState(true);

  // New custom case form
  const [newTitle, setNewTitle] = useState('');
  const [newDate, setNewDate] = useState('2026-12-17');
  const [newType, setNewType] = useState<'event' | 'control'>('event');
  const [newOutcome, setNewOutcome] = useState('');

  const availableCategories = useMemo(() => {
    const base = historicalCasesData as HistoricalCaseItem[];
    return ['전체', ...Array.from(new Set(base.map((c) => c.category)))];
  }, []);

  const allCases = useMemo(() => {
    const base = historicalCasesData as HistoricalCaseItem[];
    return [...base, ...customCases].filter((c) => {
      if (filterType !== 'all' && c.type !== filterType) return false;
      if (categoryFilter !== '전체' && c.category !== categoryFilter) return false;
      if (reliabilityFilter === 'A' && c.reliability !== 'A') return false;
      if (reliabilityFilter === 'AB' && c.reliability !== 'A' && c.reliability !== 'B') return false;
      if (reliabilityFilter === 'C' && c.reliability !== 'C') return false;
      if (applyCodebook && !c.id.startsWith('custom-')) {
        if (calcMode === 'hour' && c.precision !== '분' && c.precision !== '초') return false;
        if (calcMode === 'day' && (c.reliability === 'C' || c.precision === '연도' || c.precision === '월')) return false;
      }
      return true;
    });
  }, [customCases, filterType, categoryFilter, reliabilityFilter, applyCodebook, calcMode]);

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
        hour: c.hour ?? input.hour,
        minute: c.minute ?? input.minute,
      });
      return { item: c, chart };
    });
  }, [allCases, input, calcMode]);

  const groupStats = useMemo(() => {
    const summarize = (list: typeof evaluated) => {
      if (list.length === 0) return { count: 0, avgTas: 0, avgBad: 0, hostAdvPct: 0, guestAdvPct: 0 };
      const avgTas = Math.round(list.reduce((s, r) => s + r.chart.tasIndex.total, 0) / list.length);
      const avgBad = Number(
        (list.reduce((s, r) => s + r.chart.patterns.filter((p) => p.polarity === '凶').length, 0) / list.length).toFixed(1)
      );
      const hostAdvPct = Math.round(
        (list.filter((r) => r.chart.counts.advantage === 'host').length / list.length) * 100
      );
      const guestAdvPct = Math.round(
        (list.filter((r) => r.chart.counts.advantage === 'guest').length / list.length) * 100
      );
      return { count: list.length, avgTas, avgBad, hostAdvPct, guestAdvPct };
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
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
            <select className="form-select" style={{ width: 'auto' }} value={calcMode} onChange={(e) => setCalcMode(e.target.value as 'year' | 'day' | 'hour')}>
              <option value="day">일계(日計) 포국</option>
              <option value="hour">시계(時計) 포국</option>
              <option value="year">세계(歲計) 포국</option>
            </select>
            <select className="form-select" style={{ width: 'auto' }} value={reliabilityFilter} onChange={(e) => setReliabilityFilter(e.target.value as 'all' | 'A' | 'AB' | 'C')}>
              <option value="all">신뢰등급 전체</option>
              <option value="A">A등급만 (핵심)</option>
              <option value="AB">A+B등급</option>
              <option value="C">C등급 (연·월)</option>
            </select>
            <select className="form-select" style={{ width: 'auto' }} value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
              {availableCategories.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
            <select className="form-select" style={{ width: 'auto' }} value={filterType} onChange={(e) => setFilterType(e.target.value as 'all' | 'event' | 'control')}>
              <option value="all">사건군 + 대조군 전체</option>
              <option value="event">실제 사건군만</option>
              <option value="control">비교 대조군만</option>
            </select>
            <label style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.78rem', cursor: 'pointer' }}>
              <input type="checkbox" checked={applyCodebook} onChange={(e) => setApplyCodebook(e.target.checked)} />
              <span>코드북 정밀도 원칙 적용</span>
            </label>
          </div>
        </div>

        <p style={{ margin: '0 0 12px', fontSize: '0.82rem', color: '#475569' }}>
          한국 국가사건 표본 78건 + 비교 대조군 6건을 수록했습니다. 코드북 원칙 적용 시 시계(분·초), 일계(일 이상·C등급 제외), 세계(전체)로 자동 필터링됩니다.
        </p>

        {/* Event vs Control Group Statistical Summary */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '10px', marginBottom: '14px' }}>
          <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '8px', padding: '10px 12px', fontSize: '0.82rem' }}>
            <strong style={{ color: '#991b1b' }}>사건군 ({groupStats.events.count}건)</strong>
            <div style={{ marginTop: '4px', color: '#334155' }}>
              평균 TAS: <strong>{groupStats.events.avgTas}점</strong> · 평균 흉격: <strong>{groupStats.events.avgBad}개</strong> · 주산우세: <strong>{groupStats.events.hostAdvPct}%</strong> · 객산우세: <strong>{groupStats.events.guestAdvPct}%</strong>
            </div>
          </div>
          <div style={{ background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '10px 12px', fontSize: '0.82rem' }}>
            <strong style={{ color: '#334155' }}>비교 대조군 ({groupStats.controls.count}건)</strong>
            <div style={{ marginTop: '4px', color: '#334155' }}>
              평균 TAS: <strong>{groupStats.controls.avgTas}점</strong> · 평균 흉격: <strong>{groupStats.controls.avgBad}개</strong> · 주산우세: <strong>{groupStats.controls.hostAdvPct}%</strong> · 객산우세: <strong>{groupStats.controls.guestAdvPct}%</strong>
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

function toDateInputValue(dt: SanshiDateTime): string {
  return `${dt.year}-${String(dt.month).padStart(2, '0')}-${String(dt.day).padStart(2, '0')}`;
}

type SanshiTaiyiMode = 'year' | 'month' | 'day' | 'hour';

export const SanshiIntegrationView: React.FC<{
  input: TaiyiInput;
  onOpenTerm?: (termId: string) => void;
  onChangeInput?: (patch: Partial<TaiyiInput>) => void;
}> = ({ input: rawInput, onOpenTerm, onChangeInput }) => {
  // 기문·육임은 양력 날짜로 계산하므로 음력 입력은 먼저 양력으로 바꾼다.
  const input = useMemo(() => toSolarInput(rawInput), [rawInput]);
  const openTerm = onOpenTerm ?? (() => {});
  const [category, setCategory] = useState<ConsultationCategory>('business_start');
  const [taiyiMode, setTaiyiMode] = useState<SanshiTaiyiMode>('year');
  const [qimenCalendarMode, setQimenCalendarMode] = useState<QimenCalendarMode>('civil');
  const [qimenBoardType, setQimenBoardType] = useState<BoardType>('iphyang');
  const [hanjaMode, setHanjaMode] = useState<HanjaDisplay>(input.hanjaDisplay);
  useEffect(() => {
    setHanjaMode(input.hanjaDisplay);
  }, [input.hanjaDisplay]);
  const [useSubjectBirth, setUseSubjectBirth] = useState(false);
  const [birthCalendar, setBirthCalendar] = useState<'solar' | 'lunar'>('solar');
  const [birthLeap, setBirthLeap] = useState(false);
  const [birthDate, setBirthDate] = useState('1972-04-04');
  const [birthHour, setBirthHour] = useState(18);
  const [useSeparateTarget, setUseSeparateTarget] = useState(false);
  const [targetDate, setTargetDate] = useState(
    toDateInputValue({ year: input.year, month: input.month, day: input.day, hour: input.hour, minute: input.minute })
  );
  const [targetHour, setTargetHour] = useState(input.hour);
  const [showDetailCharts, setShowDetailCharts] = useState(true);
  const [showTimingScan, setShowTimingScan] = useState(false);
  const [timingDays, setTimingDays] = useState<7 | 14 | 30>(7);
  const [showWeightLab, setShowWeightLab] = useState(false);
  const [useCustomWeights, setUseCustomWeights] = useState(false);
  const [customW, setCustomW] = useState({ taiyi: 35, qimen: 35, yukim: 30 });
  const [showReportModal, setShowReportModal] = useState(false);
  const [showAiPromptModal, setShowAiPromptModal] = useState(false);
  const [yukimDayNightMode, setYukimDayNightMode] = useState<'auto' | 'day' | 'night'>('auto');
  const [yukimJeomsiOverride, setYukimJeomsiOverride] = useState<string | null>(null);
  const [clientViewMode, setClientViewMode] = useState(false);
  const [savedList, setSavedList] = useState(() => loadConsultations().filter((c) => Boolean(c.sanshi)));
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  const outcomeStats = useMemo(() => {
    const total = savedList.length;
    const recorded = savedList.filter((c) => Boolean(c.sanshi?.actualOutcome));
    const successCount = recorded.filter((c) => c.sanshi?.actualOutcome === '성사·유리').length;
    const avgScore =
      total > 0
        ? Math.round(savedList.reduce((sum, c) => sum + (c.sanshi?.compositeScore ?? 0), 0) / total)
        : 0;
    return {
      total,
      recordedCount: recorded.length,
      successRate: recorded.length > 0 ? Math.round((successCount / recorded.length) * 100) : null,
      avgScore,
    };
  }, [savedList]);

  const classification = useMemo(
    () => classifyConsultationQuestion(input.question ?? ''),
    [input.question]
  );

  const birthDateError = useMemo(() => {
    if (!useSubjectBirth) return null;
    const [year, month, day] = birthDate.split('-').map(Number);
    if (!year || !month || !day) return '출생일을 입력해 주세요.';
    return getDateInputError({ calendarType: birthCalendar, isLeapMonth: birthCalendar === 'lunar' && birthLeap, year, month, day });
  }, [useSubjectBirth, birthDate, birthCalendar, birthLeap]);

  const sanshiRequest = useMemo(() => {
    const [by, bm, bd] = birthDate.split('-').map(Number);
    const [ty, tm, td] = targetDate.split('-').map(Number);
    const isValidBirth = Boolean(useSubjectBirth && by >= 1900 && by <= 2100 && bm >= 1 && bm <= 12 && bd >= 1 && bd <= 31 && !birthDateError);
    const isValidTarget = Boolean(useSeparateTarget && ty >= 1900 && ty <= 2100 && tm >= 1 && tm <= 12 && td >= 1 && td <= 31);
    return {
      taiyiBase: { ...input, mode: taiyiMode },
      category,
      question: input.question,
      subjectBirth: isValidBirth
        ? {
            year: by,
            month: bm,
            day: bd,
            hour: birthHour,
            minute: 0,
            gender: input.gender,
            calendarType: birthCalendar,
            isLeapMonth: birthLeap,
          }
        : undefined,
      consultationTime: {
        year: input.year,
        month: input.month,
        day: input.day,
        hour: input.hour,
        minute: input.minute,
      },
      targetTime: isValidTarget
        ? { year: ty, month: tm, day: td, hour: targetHour, minute: 0 }
        : undefined,
      qimenOptions: {
        calendarMode: qimenCalendarMode,
        boardType: qimenBoardType,
      },
      yukimOptions: {
        dayNightMode: yukimDayNightMode,
        jeomsiOverride: yukimJeomsiOverride,
      },
      customWeights: useCustomWeights ? customW : undefined,
    };
  }, [input, taiyiMode, birthDateError, category, qimenCalendarMode, qimenBoardType, yukimDayNightMode, yukimJeomsiOverride, useSubjectBirth, birthCalendar, birthLeap, birthDate, birthHour, useSeparateTarget, targetDate, targetHour, useCustomWeights, customW]);

  const result = useMemo(() => analyzeSanshiV2(sanshiRequest), [sanshiRequest]);
  const directionRows = useMemo(() => buildSanshiDirectionComparison(result), [result]);
  const timingRows = useMemo(
    () => (showTimingScan ? scanSanshiTimingWindow(sanshiRequest, timingDays) : []),
    [showTimingScan, sanshiRequest, timingDays]
  );

  const handleSaveSanshi = () => {
    const next = saveConsultation({
      title: input.question?.trim() || `${result.weights.label} 삼식 통합 상담`,
      summary: result.synthesis,
      input,
      sanshi: {
        category: result.weights.label,
        compositeScore: result.compositeScore,
        overallVerdict: result.overallVerdict,
        taiyiVerdict: result.taiyi.assessment.verdict,
        qimenVerdict: result.qimen.assessment.verdict,
        yukimVerdict: result.yukim.assessment.verdict,
        optionsSnapshot: {
          categoryKey: category,
          taiyiMode,
          qimenCalendarMode,
          qimenBoardType,
          yukimDayNightMode,
          yukimJeomsiOverride,
          useSubjectBirth,
          birthCalendar,
          birthLeap,
          birthDate,
          birthHour,
        },
      },
    });
    setSavedList(next.filter((c) => Boolean(c.sanshi)));
    setSaveNotice('삼식 통합 상담 이력을 현재 기기에 저장했습니다.');
    setTimeout(() => setSaveNotice(null), 3000);
  };

  const handleLoadSaved = (item: (typeof savedList)[number]) => {
    if (onChangeInput) {
      onChangeInput(item.input);
    }
    const snap = item.sanshi?.optionsSnapshot;
    if (snap) {
      const savedMode = item.input.mode === 'destiny' ? 'year' : item.input.mode;
      setTaiyiMode(snap.taiyiMode ?? savedMode);
      if (snap.categoryKey) setCategory(snap.categoryKey as ConsultationCategory);
      if (snap.qimenCalendarMode) setQimenCalendarMode(snap.qimenCalendarMode);
      if (snap.qimenBoardType) setQimenBoardType(snap.qimenBoardType);
      if (snap.yukimDayNightMode) setYukimDayNightMode(snap.yukimDayNightMode);
      setYukimJeomsiOverride(snap.yukimJeomsiOverride ?? null);
      if (typeof snap.useSubjectBirth === 'boolean') setUseSubjectBirth(snap.useSubjectBirth);
      if (snap.birthCalendar) setBirthCalendar(snap.birthCalendar);
      if (typeof snap.birthLeap === 'boolean') setBirthLeap(snap.birthLeap);
      if (snap.birthDate) setBirthDate(snap.birthDate);
      if (typeof snap.birthHour === 'number') setBirthHour(snap.birthHour);
    }
    setSaveNotice(`'${item.title}' 상담 설정을 불러왔습니다.`);
    setTimeout(() => setSaveNotice(null), 2500);
  };

  const handleOutcomeChange = (id: string, outcome: string) => {
    const next = updateConsultationOutcome(id, outcome);
    setSavedList(next.filter((c) => Boolean(c.sanshi)));
  };

  const handleDeleteSaved = (id: string) => {
    const next = deleteConsultation(id);
    setSavedList(next.filter((c) => Boolean(c.sanshi)));
  };

  const handleChagaekNext = () => {
    const branches = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
    const cur = yukimJeomsiOverride ?? result.yukim.plotResult?.meta.jeomsi ?? '子';
    const idx = Math.max(0, branches.indexOf(cur));
    const nextIdx = idx % 2 === 0 ? (idx + 4) % 12 : (idx + 6) % 12;
    setYukimJeomsiOverride(branches[nextIdx]);
  };

  const handleExportCsv = () => {
    const csv = exportConsultationsCsv(loadConsultations());
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sanshi-consultations-${formatKstDateTime(new Date()).slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const taiyiChart = result.taiyi.chart;
  const qimen = result.qimen;
  const yukim = result.yukim;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div className={showReportModal ? 'card no-print' : 'card'}>
        <div className="card-title">
          <span>
            <Compass size={17} style={{ verticalAlign: '-3px', marginRight: '6px' }} />
            삼식(三式) 통합 의사결정 분석 · 천시(太乙) × 지리(奇門) × 인사(六壬)
          </span>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
            <span className="badge badge-neutral">
              {formatGanzhi(taiyiChart.calendar.yearPillar.hanja, hanjaMode)}年 {formatGanzhi(taiyiChart.calendar.monthPillar.hanja, hanjaMode)}月 {formatGanzhi(taiyiChart.calendar.dayPillar.hanja, hanjaMode)}日 {formatGanzhi(taiyiChart.calendar.hourPillar.hanja, hanjaMode)}時
            </span>
            <button
              type="button"
              className={clientViewMode ? 'btn-primary' : 'btn-secondary'}
              style={{ padding: '4px 10px', fontSize: '0.76rem' }}
              onClick={() => setClientViewMode((prev) => !prev)}
            >
              <Eye size={13} style={{ verticalAlign: '-2px', marginRight: '4px' }} />
              {clientViewMode ? '상담가 모드 복귀' : '내담자 리포트'}
            </button>
          </div>
        </div>

        {/* 내담자 리포트 전용 상담 개요 배너 */}
        {clientViewMode && (
          <div
            style={{
              marginBottom: '14px',
              padding: '10px 14px',
              background: '#f8fafc',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              fontSize: '0.84rem',
              lineHeight: 1.6,
              color: '#1e293b',
            }}
          >
            <div>
              <strong>상담 분야:</strong> {result.weights.label} · <strong>통합 지수:</strong> {result.compositeScore}점 ({result.overallVerdict})
            </div>
            <div>
              <strong>상담 질문:</strong> {input.question?.trim() || '종합 운세 및 의사결정 검토'}
            </div>
            {result.subjectDestinySummary && (
              <div style={{ fontSize: '0.78rem', color: '#475569' }}>
                <strong>선천 인도명법:</strong> {result.subjectDestinySummary}
              </div>
            )}
          </div>
        )}

        {/* 공통 상담 정보 입력 바 (삼식 탭 내 직접 입력) */}
        {!clientViewMode && onChangeInput && (
          <div
            className="no-print"
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
              marginBottom: '12px',
              padding: '12px',
              background: '#fffaf9',
              borderRadius: '8px',
              border: '1px solid #fecaca',
            }}
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'end' }}>
              <div style={{ flex: '1 1 220px', minWidth: '200px' }}>
                <label className="form-label">상담 질문 (입력 시 분야 자동 추천)</label>
                <input
                  type="text"
                  className="form-input"
                  value={input.question}
                  onChange={(e) => onChangeInput({ question: e.target.value })}
                  placeholder="예: 내년에 사업을 확장하면서 동업 계약을 맺어도 될까요?"
                />
              </div>
              <div>
                <label className="form-label">점사일자</label>
                <input
                  type="date"
                  className="form-input"
                  value={toDateInputValue({ year: input.year, month: input.month, day: input.day, hour: input.hour, minute: input.minute })}
                  onChange={(e) => {
                    const [y, m, d] = e.target.value.split('-').map(Number);
                    if (y && m && d) onChangeInput({ calendarType: 'solar', isLeapMonth: false, year: y, month: m, day: d });
                  }}
                />
              </div>
              <div>
                <label className="form-label">시(0~23)</label>
                <NumericField
                  value={input.hour}
                  min={0}
                  max={23}
                  style={{ width: '68px' }}
                  ariaLabel="점사 시"
                  onCommit={(hour) => onChangeInput({ hour })}
                />
              </div>
              <div>
                <label className="form-label">분(0~59)</label>
                <NumericField
                  value={input.minute}
                  min={0}
                  max={59}
                  style={{ width: '68px' }}
                  ariaLabel="점사 분"
                  onCommit={(minute) => onChangeInput({ minute })}
                />
              </div>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  const now = new Date();
                  onChangeInput({
                    calendarType: 'solar',
                    isLeapMonth: false,
                    year: now.getFullYear(),
                    month: now.getMonth() + 1,
                    day: now.getDate(),
                    hour: now.getHours(),
                    minute: now.getMinutes(),
                  });
                }}
              >
                현재 시각
              </button>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center', fontSize: '0.76rem', color: '#64748b' }}>
              <span>빠른 질문 예시:</span>
              {[
                '내년에 사업을 확장해도 될까요?',
                '이번 달 동업 계약 서명이 유리한가요?',
                '사무실 이사 및 방위 선택이 궁금합니다.',
              ].map((sampleQ) => (
                <button
                  key={sampleQ}
                  type="button"
                  className="btn-secondary"
                  style={{ padding: '2px 8px', fontSize: '0.75rem' }}
                  onClick={() => onChangeInput({ question: sampleQ })}
                >
                  {sampleQ}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* 상담 분야, 기문·육임 옵션 및 3시간축 입력 컨트롤 */}
        {!clientViewMode && (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
            marginBottom: '16px',
            padding: '12px',
            background: '#f8fafc',
            borderRadius: '8px',
            border: '1px solid #e2e8f0',
          }}
        >
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '10px' }}>
            <div>
              <label className="form-label">상담 분야 (가중치 기준)</label>
              <select
                className="form-select"
                value={category}
                onChange={(e) => setCategory(e.target.value as ConsultationCategory)}
              >
                {Object.entries(SANSHI_CATEGORY_WEIGHTS).map(([key, item]) => (
                  <option key={key} value={key}>
                    {item.label} (태{Math.round(item.taiyi * 100)}·기{Math.round(item.qimen * 100)}·육{Math.round(item.yukim * 100)})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="form-label" htmlFor="sanshi-taiyi-mode">태을 기준 판</label>
              <select
                id="sanshi-taiyi-mode"
                className="form-select"
                value={taiyiMode}
                onChange={(e) => setTaiyiMode(e.target.value as SanshiTaiyiMode)}
              >
                <option value="year">세계 (한 해)</option>
                <option value="month">월계 (한 달)</option>
                <option value="day">일계 (하루)</option>
                <option value="hour">시계 (두 시간)</option>
              </select>
            </div>
            <div>
              <label className="form-label">기문 역법</label>
              <select
                className="form-select"
                value={qimenCalendarMode}
                onChange={(e) => setQimenCalendarMode(e.target.value as QimenCalendarMode)}
              >
                <option value="civil">민간력 (명징투파 류씨)</option>
                <option value="jinjeon">진전력 (眞傳曆)</option>
              </select>
            </div>
            <div>
              <label className="form-label">기문 반법</label>
              <select
                className="form-select"
                value={qimenBoardType}
                onChange={(e) => setQimenBoardType(e.target.value as BoardType)}
              >
                <option value="iphyang">입향반 (立向盤)</option>
                <option value="jwasan">좌산반 (坐山盤)</option>
              </select>
            </div>
            <div>
              <label className="form-label">육임 주야 귀인</label>
              <select
                className="form-select"
                value={yukimDayNightMode}
                onChange={(e) => setYukimDayNightMode(e.target.value as 'auto' | 'day' | 'night')}
              >
                <option value="auto">자동 (시각 기준)</option>
                <option value="day">주간 (낮 귀인)</option>
                <option value="night">야간 (밤 귀인)</option>
              </select>
            </div>
            <div>
              <label className="form-label">육임 점시 / 차객법</label>
              <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                <select
                  className="form-select"
                  value={yukimJeomsiOverride ?? ''}
                  onChange={(e) => setYukimJeomsiOverride(e.target.value || null)}
                >
                  <option value="">자동 ({taiyiChart.calendar.hourPillar.branch}시)</option>
                  {['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'].map((b) => (
                    <option key={b} value={b}>{b}시</option>
                  ))}
                </select>
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ padding: '6px 8px', fontSize: '0.74rem', whiteSpace: 'nowrap', flexShrink: 0 }}
                  onClick={handleChagaekNext}
                  title="차객법 다음 점시 (양전4위·음후6위)"
                >
                  차객법
                </button>
              </div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '4px' }}>
              <div style={{ fontSize: '0.75rem', color: '#64748b' }}>표기 방식 (한글·한자·병기)</div>
              <div style={{ display: 'flex', gap: '4px', flexWrap: 'nowrap' }}>
                {([
                  { id: 'kr', label: '한글' },
                  { id: 'hanja', label: '한자' },
                  { id: 'both', label: '병기' },
                ] as const).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    className={hanjaMode === opt.id ? 'btn-primary' : 'btn-secondary'}
                    style={{ padding: '5px 11px', fontSize: '0.78rem', width: 'auto', whiteSpace: 'nowrap', flex: '0 0 auto' }}
                    onClick={() => setHanjaMode(opt.id)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
              <div style={{ fontSize: '0.75rem', color: '#64748b' }}>통합 지수 ({result.weights.label})</div>
              <div style={{ fontSize: '1.2rem', fontWeight: 800, color: '#0f172a' }}>
                {result.compositeScore}점 · <span style={{ color: '#9e2a2b' }}>{result.overallVerdict}</span>
              </div>
            </div>
          </div>

          {/* 3시간축 입력 (출생일시 · 점사일시 · 분석대상일시) */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '14px', alignItems: 'center', fontSize: '0.82rem', paddingTop: '6px', borderTop: '1px dashed #cbd5e1' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
              <input type="checkbox" checked={useSubjectBirth} onChange={(e) => setUseSubjectBirth(e.target.checked)} />
              <span>출생일시 반영 (인도명법·육임 변체문)</span>
            </label>
            {birthDateError && (
              <span role="alert" style={{ color: '#b91c1c', fontWeight: 600 }}>
                {birthDateError} 출생일시는 계산에 넣지 않았습니다.
              </span>
            )}
            {useSubjectBirth && (
              <span style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
                <select
                  className="form-select"
                  style={{ width: 'auto' }}
                  value={birthCalendar}
                  onChange={(e) => setBirthCalendar(e.target.value as 'solar' | 'lunar')}
                >
                  <option value="solar">양력</option>
                  <option value="lunar">음력</option>
                </select>
                {birthCalendar === 'lunar' && (
                  <label style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <input type="checkbox" checked={birthLeap} onChange={(e) => setBirthLeap(e.target.checked)} />
                    <span>윤달</span>
                  </label>
                )}
                <input type="date" className="form-input" style={{ width: 'auto' }} value={birthDate} onChange={(e) => setBirthDate(e.target.value)} />
                <NumericField value={birthHour} min={0} max={23} style={{ width: '70px' }} ariaLabel="출생 시" onCommit={setBirthHour} />시
              </span>
            )}

            <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
              <input type="checkbox" checked={useSeparateTarget} onChange={(e) => setUseSeparateTarget(e.target.checked)} />
              <span>분석대상일시 별도 지정 (태을·기문 택일)</span>
            </label>
            {useSeparateTarget && (
              <span style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                <input type="date" className="form-input" style={{ width: 'auto' }} value={targetDate} onChange={(e) => setTargetDate(e.target.value)} />
                <NumericField value={targetHour} min={0} max={23} style={{ width: '70px' }} ariaLabel="분석대상 시" onCommit={setTargetHour} />시
              </span>
            )}
          </div>

          {result.subjectDestinySummary && (
            <div style={{ fontSize: '0.8rem', color: '#475569', background: '#ffffff', padding: '6px 10px', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
              <strong>선천 인도명법:</strong> {result.subjectDestinySummary}
            </div>
          )}

          {classification.detectedKeywords.length > 0 && classification.recommendedCategory !== category && (
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '8px', fontSize: '0.8rem', background: '#eff6ff', border: '1px solid #bfdbfe', padding: '6px 10px', borderRadius: '6px' }}>
              <span>
                <Sparkles size={13} style={{ verticalAlign: '-2px', marginRight: '4px', color: '#2563eb' }} />
                질문 키워드({classification.detectedKeywords.join(', ')}) 기반 추천 분야: <strong>{SANSHI_CATEGORY_WEIGHTS[classification.recommendedCategory].label}</strong>
                {classification.secondaryElements.length > 0 ? ` (연관: ${classification.secondaryElements.join(', ')})` : ''}
              </span>
              <button
                type="button"
                className="btn-secondary"
                style={{ padding: '2px 8px', fontSize: '0.76rem' }}
                onClick={() => setCategory(classification.recommendedCategory)}
              >
                추천 분야 적용
              </button>
            </div>
          )}
        </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '14px', marginBottom: '16px' }}>
          {/* 1. 태을수 */}
          <div style={{ background: '#fffaf9', border: '1px solid #fecaca', borderRadius: '10px', padding: '14px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
              <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#9e2a2b' }}>제1층 · 천시(天時) · 거시환경</span>
              <span className="badge badge-neutral">{result.taiyi.assessment.verdict} ({result.taiyi.assessment.score}점)</span>
            </div>
            <h4 style={{ margin: '0 0 8px', fontFamily: 'var(--font-serif)' }}>태을수 (太乙數)</h4>
            <div style={{ fontSize: '0.84rem', lineHeight: 1.6 }}>
              <div><strong><TermLink termId="bureau_72" label="국수" onOpenTerm={openTerm} />:</strong> {taiyiChart.dun === 'yang' ? '양둔' : '음둔'} {taiyiChart.bureau}국 · <TermLink termId="taiyi" label={`태을 ${taiyiChart.taiyiPalace}궁`} onOpenTerm={openTerm} /></div>
              <div><strong><TermLink termId="host_guest" label="주객" onOpenTerm={openTerm} />:</strong> <TermLink termId="host_count" label={`주산 ${taiyiChart.counts.hostCount}`} onOpenTerm={openTerm} />({taiyiChart.counts.hostHarmony}) vs <TermLink termId="guest_count" label={`객산 ${taiyiChart.counts.guestCount}`} onOpenTerm={openTerm} />({taiyiChart.counts.guestHarmony})</div>
              <div><strong><TermLink termId="eight_gates" label="직문" onOpenTerm={openTerm} />:</strong> {taiyiChart.gates.directGateName}({taiyiChart.gates.directGateNature})</div>
            </div>
          </div>

          {/* 2. 기문명리 (실제 qimen-app 엔진 연결) */}
          <div style={{ background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '14px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
              <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#1d4ed8' }}>제2층 · 지리(地利) · 명징투파 실포국</span>
              <span className="badge badge-neutral">{qimen.assessment.verdict} ({qimen.assessment.score}점)</span>
            </div>
            <h4 style={{ margin: '0 0 8px', fontFamily: 'var(--font-serif)' }}>기문명리 (奇門遁甲)</h4>
            <div style={{ fontSize: '0.84rem', lineHeight: 1.6 }}>
              <div><strong><TermLink termId="qimen_samgi_yukeui" label="국수" onOpenTerm={openTerm} />:</strong> {qimen.board.dun} {qimen.board.guksu}국 (<TermLink termId="qimen_iphyang_jwasan" label={qimen.optionsUsed.boardType === 'iphyang' ? '입향' : '좌산'} onOpenTerm={openTerm} /> · 순수 {qimen.board.leaderGanzhi})</div>
              <div><strong><TermLink termId="qimen_jikbu_jiksa" label="최길방위" onOpenTerm={openTerm} />:</strong> {qimen.bestDirection.directionKo}({qimen.bestDirection.trigram}{qimen.bestDirection.palace}궁 · {qimen.bestDirection.grade} {qimen.bestDirection.score}점)</div>
              {qimen.bestDirection.stemPairName && (
                <div>
                  <strong>최길 백격:</strong>{' '}
                  <TermLink
                    termId={`qimen_100_${qimen.board.palaces[qimen.bestDirection.palace].heaven.replace('(甲)', '').trim().slice(0, 1)}_${qimen.board.palaces[qimen.bestDirection.palace].earth.replace('(甲)', '').trim().slice(0, 1)}`}
                    label={`${qimen.bestDirection.stemPairName}${qimen.bestDirection.stemPairGrade ? ` (${qimen.bestDirection.stemPairGrade})` : ''}`}
                    onOpenTerm={openTerm}
                  />
                </div>
              )}
              <div><strong>최흉방위:</strong> {qimen.worstDirection.directionKo}({qimen.worstDirection.trigram}{qimen.worstDirection.palace}궁 · {qimen.worstDirection.grade} {qimen.worstDirection.score}점)</div>
              <div><strong><TermLink termId="qimen_obulwusi_jeolro" label="시진" onOpenTerm={openTerm} />:</strong> {qimen.hourTiming.badges.map((b) => b.label).join(', ') || '특이사항 없음'}</div>
            </div>
          </div>

          {/* 3. 육임신과 (실제 yukim-shingwa-app 엔진 연결) */}
          <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '10px', padding: '14px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
              <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#15803d' }}>제3층 · 인사(人事) · 육임 실포국</span>
              <span className="badge badge-neutral">{yukim.assessment.verdict} ({yukim.assessment.score}점)</span>
            </div>
            <h4 style={{ margin: '0 0 8px', fontFamily: 'var(--font-serif)' }}>육임신과 (六壬神課)</h4>
            <div style={{ fontSize: '0.84rem', lineHeight: 1.6 }}>
              <div><strong>일진·<TermLink termId="yukim_woljang_gasi" label="월장" onOpenTerm={openTerm} />:</strong> {formatGanzhi(yukim.dayGanzhi, hanjaMode)} · 월장 {formatChar(yukim.monthGeneral, hanjaMode)} ({yukim.plotResult?.meta.isDaytime ? '주간' : '야간'})</div>
              <div><strong>과체:</strong> {yukim.plotResult ? <TermLink termId={`yukim_class_${yukim.lessonName === '중심과' ? 1 : yukim.lessonName === '원수과' ? 2 : yukim.lessonName === '지일과' ? 3 : yukim.lessonName === '섭해과' ? 4 : yukim.lessonName === '요극과' ? 5 : yukim.lessonName === '묘성과' ? 6 : yukim.lessonName === '별책과' ? 7 : yukim.lessonName === '팔전과' ? 8 : yukim.lessonName === '복음과' ? 9 : 10}`} label={yukim.lessonName ?? ''} onOpenTerm={openTerm} /> : yukim.lessonName}{yukim.subType ? ` (${yukim.subType})` : ''}</div>
              <div>
                <strong><TermLink termId="yukim_sagua_samjeon" label="삼전" onOpenTerm={openTerm} />:</strong>{' '}
                {yukim.plotResult?.transmissions.map((t) => `${formatChar(t.branch, hanjaMode)}(${formatGeneralShort(t.general.name, hanjaMode)}${t.dungan ? `/${formatChar(t.dungan, hanjaMode)}` : '/공망'})`).join(' → ')}
              </div>
              <div><strong><TermLink termId="yukim_jeongdan_palmun" label="귀계문" onOpenTerm={openTerm} />:</strong> {yukim.plotResult?.interpretation.l1VsMaljeon.primary} · <TermLink termId="yukim_sinsal" label="공망" onOpenTerm={openTerm} /> {yukim.plotResult?.meta.gongmangBranches.map((b) => formatChar(b, hanjaMode)).join('·')}</div>
            </div>
          </div>
        </div>

        {(result.conflicts.hasConflict || result.conflicts.vetoFlags.length > 0 || result.conflicts.calendarWarnings.length > 0) && (
          <div style={{ background: '#fff7ed', border: '1px solid #fed7aa', borderRadius: '8px', padding: '12px 14px', marginBottom: '12px', fontSize: '0.84rem' }}>
            <div style={{ fontWeight: 700, color: '#c2410c', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <AlertTriangle size={15} /> 상충·위험 경보 및 역법 점검
            </div>
            <ul style={{ margin: 0, paddingLeft: '18px', lineHeight: 1.6 }}>
              {result.conflicts.reasons.map((r, idx) => <li key={`r-${idx}`}>{r}</li>)}
              {result.conflicts.vetoFlags.map((v, idx) => <li key={`v-${idx}`}>{v}</li>)}
              {result.conflicts.calendarWarnings.map((w, idx) => <li key={`c-${idx}`}>{w}</li>)}
            </ul>
          </div>
        )}

        <div style={{ background: '#faf7f0', borderLeft: '4px solid #b45309', padding: '12px 14px', borderRadius: '0 8px 8px 0', fontSize: '0.86rem', lineHeight: 1.6, marginBottom: '16px' }}>
          <div style={{ fontWeight: 700, marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <ShieldCheck size={15} color="#b45309" /> 삼식 통합 판단 요약 · {result.combination.code} ({result.combination.title})
          </div>
          <div>{result.combination.guidance}</div>
          <div style={{ marginTop: '4px', color: '#475569', fontSize: '0.82rem' }}>{result.synthesis}</div>
          <div style={{ marginTop: '2px', color: '#78350f', fontSize: '0.82rem' }}>{result.conflicts.recommendation}</div>
        </div>

        {/* 영역별 비교 매트릭스 */}
        <div style={{ marginBottom: '16px' }}>
          <div style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: '8px' }}>영역별 삼식(三式) 비교 매트릭스</div>
          <DomainComparisonMatrix rows={result.domainMatrix} />
        </div>

        {/* 저장/내보내기 및 상세 명반 토글 */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center', justifyContent: 'space-between', marginBottom: showDetailCharts ? '14px' : 0 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
            <button type="button" className="btn-primary" onClick={() => setShowReportModal(true)}>
              <FileText size={14} style={{ verticalAlign: '-2px', marginRight: '4px' }} />
              종합 감명서 (PDF)
            </button>
            {!clientViewMode && (
              <>
                <button type="button" className="btn-secondary" onClick={() => setShowAiPromptModal(true)}>
                  <Sparkles size={14} style={{ verticalAlign: '-2px', marginRight: '4px' }} />
                  AI 해설 프롬프트
                </button>
                <button type="button" className="btn-secondary" onClick={handleSaveSanshi}>
                  <BookmarkPlus size={14} style={{ verticalAlign: '-2px', marginRight: '4px' }} />
                  삼식 상담 저장
                </button>
                <button type="button" className="btn-secondary" onClick={handleExportCsv}>
                  <Download size={14} style={{ verticalAlign: '-2px', marginRight: '4px' }} />
                  연구용 CSV 내보내기
                </button>
              </>
            )}
            {saveNotice && <span style={{ fontSize: '0.8rem', color: '#15803d', fontWeight: 600 }}>{saveNotice}</span>}
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {!clientViewMode && (
              <>
                <button type="button" className="btn-secondary" onClick={() => setShowWeightLab((prev) => !prev)}>
                  {showWeightLab ? '가중치·연구 패널 닫기' : '가중치·연구 통계'}
                </button>
                <button type="button" className="btn-secondary" onClick={() => setShowTimingScan((prev) => !prev)}>
                  <CalendarClock size={14} style={{ verticalAlign: '-2px', marginRight: '4px' }} />
                  {showTimingScan ? '응기 스캔 닫기' : `향후 ${timingDays}일 응기·택일 스캔`}
                </button>
              </>
            )}
            <button type="button" className="btn-secondary" onClick={() => setShowDetailCharts((prev) => !prev)}>
              <Eye size={14} style={{ verticalAlign: '-2px', marginRight: '4px' }} />
              {showDetailCharts ? '상세 명반 접기' : '상세 명반 펼치기'}
            </button>
          </div>
        </div>

        {!clientViewMode && showWeightLab && (
          <div style={{ marginBottom: '16px', padding: '12px', background: '#f8fafc', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
              <strong>AHP 가중치 실험 · 사후 검증 통계</strong>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                <input type="checkbox" checked={useCustomWeights} onChange={(e) => setUseCustomWeights(e.target.checked)} />
                <span>사용자 가중치 적용</span>
              </label>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '10px', marginBottom: '8px' }}>
              <div>
                <label className="form-label">태을 비중 ({customW.taiyi})</label>
                <input type="range" min={0} max={100} value={customW.taiyi} disabled={!useCustomWeights} onChange={(e) => setCustomW((p) => ({ ...p, taiyi: Number(e.target.value) }))} style={{ width: '100%' }} />
              </div>
              <div>
                <label className="form-label">기문 비중 ({customW.qimen})</label>
                <input type="range" min={0} max={100} value={customW.qimen} disabled={!useCustomWeights} onChange={(e) => setCustomW((p) => ({ ...p, qimen: Number(e.target.value) }))} style={{ width: '100%' }} />
              </div>
              <div>
                <label className="form-label">육임 비중 ({customW.yukim})</label>
                <input type="range" min={0} max={100} value={customW.yukim} disabled={!useCustomWeights} onChange={(e) => setCustomW((p) => ({ ...p, yukim: Number(e.target.value) }))} style={{ width: '100%' }} />
              </div>
            </div>
            <div style={{ color: '#475569' }}>
              누적 삼식 사례: <strong>{outcomeStats.total}건</strong> · 평균 통합지수 <strong>{outcomeStats.avgScore}점</strong> · 실제 결과 기록 <strong>{outcomeStats.recordedCount}건</strong>
              {outcomeStats.successRate !== null && <> · 성사·유리 비율 <strong>{outcomeStats.successRate}%</strong></>}
            </div>
          </div>
        )}

        {!clientViewMode && showTimingScan && (
          <div style={{ marginBottom: '16px', paddingTop: '12px', borderTop: '1px solid #e2e8f0' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', flexWrap: 'wrap', gap: '8px' }}>
              <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>향후 {timingDays}일 삼식(三式) 응기·택일 비교</span>
              <div style={{ display: 'flex', gap: '4px' }}>
                {([7, 14, 30] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    className={timingDays === d ? 'btn-primary' : 'btn-secondary'}
                    style={{ padding: '3px 10px', fontSize: '0.76rem' }}
                    onClick={() => setTimingDays(d)}
                  >
                    {d}일
                  </button>
                ))}
              </div>
            </div>
            <SanshiTimingScannerTable days={timingRows} />
          </div>
        )}

        {showDetailCharts && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', paddingTop: '12px', borderTop: '1px solid #e2e8f0' }}>
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: '8px' }}>삼식 통합 8방위 나침반 · 비교표 (기문 · 육임 · 태을)</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '16px', alignItems: 'center' }}>
                <SanshiCompassSvg rows={directionRows} />
                <SanshiDirectionTable rows={directionRows} />
              </div>
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: '8px' }}>기문명리 9궁 명반 (항목 클릭 시 용어사전·백격 이동)</div>
              <QimenNinePalaceGrid qimen={qimen} hanjaMode={hanjaMode} onOpenTerm={openTerm} />
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: '8px' }}>육임신과 삼전(三傳)·사과(四課) 명반 (천장 클릭 시 용어사전 이동)</div>
              <YukimLessonAndTransmissions yukim={yukim} hanjaMode={hanjaMode} onOpenTerm={openTerm} />
            </div>
          </div>
        )}

        {!clientViewMode && savedList.length > 0 && (
          <div style={{ marginTop: '16px', paddingTop: '12px', borderTop: '1px solid #e2e8f0' }}>
            <div style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: '8px' }}>저장된 삼식 상담 · 사후 실제 결과 기록 (현재 기기 저장)</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {savedList.slice(0, 10).map((item) => (
                <div key={item.id} style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '8px', padding: '8px 10px', background: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '0.82rem' }}>
                  <div>
                    <strong>{item.title}</strong> ({item.savedAt}) · {item.sanshi?.compositeScore}점 ({item.sanshi?.overallVerdict})
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <select
                      className="form-select"
                      style={{ width: 'auto', fontSize: '0.8rem' }}
                      value={item.sanshi?.actualOutcome ?? ''}
                      onChange={(e) => handleOutcomeChange(item.id, e.target.value)}
                    >
                      <option value="">실제 결과 미기록</option>
                      <option value="성사·유리">성사·유리</option>
                      <option value="부분 성사·보류">부분 성사·보류</option>
                      <option value="무산·불리">무산·불리</option>
                    </select>
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ padding: '4px 8px', fontSize: '0.75rem' }}
                      onClick={() => handleLoadSaved(item)}
                      title="저장 당시 상담 조건으로 불러오기"
                    >
                      불러오기
                    </button>
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ padding: '4px 6px' }}
                      onClick={() => handleDeleteSaved(item.id)}
                      aria-label="상담 이력 삭제"
                      title="현재 기기에서 삭제"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {showReportModal && (
        <SanshiReportModal
          analysis={result}
          question={input.question}
          hanjaMode={hanjaMode}
          onClose={() => setShowReportModal(false)}
        />
      )}

      {showAiPromptModal && (
        <SanshiAiPromptModal
          analysis={result}
          question={input.question}
          onClose={() => setShowAiPromptModal(false)}
        />
      )}
    </div>
  );
};
