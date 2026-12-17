import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Info, RotateCcw, Sparkles } from 'lucide-react';
import { BottomAnalysisTabs, RightComparisonPanel } from './components/AnalysisPanels';
import { GlossaryDrawer, GlossaryView, TermLink } from './components/GlossaryView';
import { Bureau144ExplorerView, PeriodAnalysisView, SchoolComparisonView } from './components/PeriodAndSchoolViews';
import { HistoricalCasesView, SanshiIntegrationView } from './components/ResearchAndSanshiViews';
import { TaiyiChartSvg } from './components/TaiyiChartSvg';
import { calculateTaiyiChart } from './engine';
import type {
  ChartOrientation,
  DayBoundary,
  DunType,
  HanjaDisplay,
  InterpretationLevel,
  RuleTrace,
  SchoolId,
  TaiyiInput,
  TaiyiMode,
  YearBoundary,
} from './types/taiyi';

type ActiveView = TaiyiMode | 'period' | 'schools' | 'bureau144' | 'history' | 'sanshi' | 'glossary';

const REGION_PRESETS: Record<string, { lon: number; lat: number; tz: number }> = {
  '대한민국 (서울)': { lon: 126.978, lat: 37.5665, tz: 9 },
  '대한민국 (부산)': { lon: 129.0756, lat: 35.1796, tz: 9 },
  '중국 (베이징)': { lon: 116.4074, lat: 39.9042, tz: 8 },
  '일본 (도쿄)': { lon: 139.6917, lat: 35.6895, tz: 9 },
  '미국 (뉴욕)': { lon: -74.006, lat: 40.7128, tz: -5 },
};

const INITIAL_INPUT: TaiyiInput = {
  mode: 'year',
  calendarType: 'solar',
  isLeapMonth: false,
  year: 2026,
  month: 12,
  day: 17,
  hour: 16,
  minute: 56,
  gender: 'male',
  region: '대한민국 (서울)',
  longitude: 126.978,
  latitude: 37.5665,
  timezoneOffset: 9,
  useTrueSolarTime: false,
  question: '',
  school: 'jinjing',
  yearBoundary: 'source',
  dayBoundary: '23:00',
  dunOverride: 'auto',
  orientation: 'southTop',
  hanjaDisplay: 'both',
  interpretationLevel: 'expert',
  hostLabel: '주체(나)',
  guestLabel: '상대(환경)',
  swapHostGuest: false,
};

export function App() {
  const [activeView, setActiveView] = useState<ActiveView>('year');
  const [input, setInput] = useState<TaiyiInput>(INITIAL_INPUT);
  const [selectedTrace, setSelectedTrace] = useState<RuleTrace | null>(null);
  const [mobileSettingsOpen, setMobileSettingsOpen] = useState<boolean>(false);
  const [drawerTermId, setDrawerTermId] = useState<string | null>(null);
  const [highlightedGlossaryId, setHighlightedGlossaryId] = useState<string | null>(null);

  const chart = useMemo(() => calculateTaiyiChart(input), [input]);

  const handleModeSwitch = (view: ActiveView) => {
    setActiveView(view);
    if (view !== 'period' && view !== 'schools' && view !== 'bureau144' && view !== 'history' && view !== 'sanshi' && view !== 'glossary') {
      setInput((prev) => ({ ...prev, mode: view }));
    }
  };

  const handleRegionChange = (region: string) => {
    const preset = REGION_PRESETS[region];
    if (preset) {
      setInput((prev) => ({
        ...prev,
        region,
        longitude: preset.lon,
        latitude: preset.lat,
        timezoneOffset: preset.tz,
      }));
    }
  };

  const handleSetNow = () => {
    const now = new Date();
    setInput((prev) => ({
      ...prev,
      calendarType: 'solar',
      year: now.getFullYear(),
      month: now.getMonth() + 1,
      day: now.getDate(),
      hour: now.getHours(),
      minute: now.getMinutes(),
    }));
  };

  const isChartView = activeView !== 'period' && activeView !== 'schools' && activeView !== 'bureau144' && activeView !== 'history' && activeView !== 'sanshi' && activeView !== 'glossary';

  return (
    <div className="app-shell">
      {/* Header */}
      <header className="top-header no-print">
        <div className="header-inner">
          <div className="brand-title">
            <span className="logo-pill">
              <img src="/images/myeongsan-logo.png" alt="명산컨설팅" className="logo-img" />
            </span>
            <span>太乙神數 종합 분석</span>
            <span className="brand-badge">M-TAS</span>
            {/* Glossary Slide-over Drawer */}
      <GlossaryDrawer
        termId={drawerTermId}
        onClose={() => setDrawerTermId(null)}
        onSelectTerm={(id) => setDrawerTermId(id)}
        onGoToGlossaryTab={(id) => {
          setHighlightedGlossaryId(id);
          setDrawerTermId(null);
          setActiveView('glossary');
        }}
      />
    </div>
          <div style={{ fontSize: '0.8rem', color: '#cbd5e1', display: 'flex', gap: '12px', alignItems: 'center' }}>
            <span className="header-subtitle">원전 기반 포국 · 산출 근거 추적 · 4대 유파 비교</span>
            <button type="button" className="btn-secondary" onClick={handleSetNow} style={{ padding: '5px 10px' }}>
              <RotateCcw size={12} /> 현재 시각
            </button>
            {/* Glossary Slide-over Drawer */}
      <GlossaryDrawer
        termId={drawerTermId}
        onClose={() => setDrawerTermId(null)}
        onSelectTerm={(id) => setDrawerTermId(id)}
        onGoToGlossaryTab={(id) => {
          setHighlightedGlossaryId(id);
          setDrawerTermId(null);
          setActiveView('glossary');
        }}
      />
    </div>
          {/* Glossary Slide-over Drawer */}
      <GlossaryDrawer
        termId={drawerTermId}
        onClose={() => setDrawerTermId(null)}
        onSelectTerm={(id) => setDrawerTermId(id)}
        onGoToGlossaryTab={(id) => {
          setHighlightedGlossaryId(id);
          setDrawerTermId(null);
          setActiveView('glossary');
        }}
      />
    </div>
      </header>

      {/* Mode Tabs */}
      <nav className="mode-nav no-print">
        <div className="mode-nav-inner">
          {[
            { id: 'year', label: '세계(歲計)' },
            { id: 'month', label: '월계(月計)' },
            { id: 'day', label: '일계(日計)' },
            { id: 'hour', label: '시계(時計)' },
            { id: 'destiny', label: '태을인도명법' },
            { id: 'period', label: '기간·역검색' },
            { id: 'schools', label: '4대 유파 비교' },
            { id: 'bureau144', label: '144국 조견표' },
            { id: 'history', label: '역사 검증' },
            { id: 'sanshi', label: '삼식 통합' },
            { id: 'glossary', label: '용어사전' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`mode-tab ${activeView === tab.id ? 'active' : ''}`}
              onClick={() => handleModeSwitch(tab.id as ActiveView)}
            >
              {tab.label}
            </button>
          ))}
          {/* Glossary Slide-over Drawer */}
      <GlossaryDrawer
        termId={drawerTermId}
        onClose={() => setDrawerTermId(null)}
        onSelectTerm={(id) => setDrawerTermId(id)}
        onGoToGlossaryTab={(id) => {
          setHighlightedGlossaryId(id);
          setDrawerTermId(null);
          setActiveView('glossary');
        }}
      />
    </div>
      </nav>

      {/* Main Content */}
      <main className="main-container">
        {activeView === 'schools' ? (
          <SchoolComparisonView input={input} />
        ) : activeView === 'period' ? (
          <PeriodAnalysisView input={input} />
        ) : activeView === 'bureau144' ? (
          <Bureau144ExplorerView />
        ) : activeView === 'history' ? (
          <HistoricalCasesView input={input} />
        ) : activeView === 'sanshi' ? (
          <SanshiIntegrationView input={input} />
        ) : activeView === 'glossary' ? (
          <GlossaryView highlightedTermId={highlightedGlossaryId} />
        ) : (
          <>
            <div className="workspace-grid">
              {/* Left Panel: Inputs & Settings */}
              <aside className="card no-print">
                <div className="mobile-toggle-bar">
                  <div style={{ fontSize: '0.82rem', fontWeight: 700 }}>
                    {input.year}.{String(input.month).padStart(2, '0')}.{String(input.day).padStart(2, '0')} {String(input.hour).padStart(2, '0')}:{String(input.minute).padStart(2, '0')} · {chart.schoolName}
                    {/* Glossary Slide-over Drawer */}
      <GlossaryDrawer
        termId={drawerTermId}
        onClose={() => setDrawerTermId(null)}
        onSelectTerm={(id) => setDrawerTermId(id)}
        onGoToGlossaryTab={(id) => {
          setHighlightedGlossaryId(id);
          setDrawerTermId(null);
          setActiveView('glossary');
        }}
      />
    </div>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => setMobileSettingsOpen((v) => !v)}
                  >
                    {mobileSettingsOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                    {mobileSettingsOpen ? '설정 접기' : '입력·산법 설정'}
                  </button>
                  {/* Glossary Slide-over Drawer */}
      <GlossaryDrawer
        termId={drawerTermId}
        onClose={() => setDrawerTermId(null)}
        onSelectTerm={(id) => setDrawerTermId(id)}
        onGoToGlossaryTab={(id) => {
          setHighlightedGlossaryId(id);
          setDrawerTermId(null);
          setActiveView('glossary');
        }}
      />
    </div>

                <div className={`sidebar-body ${mobileSettingsOpen ? '' : 'mobile-collapsed'}`}>
                <div className="card-title">
                  <span>기본 정보 및 산법 설정</span>
                  <span style={{ fontSize: '0.75rem', color: '#9e2a2b' }}>{chart.schoolName}</span>
                  {/* Glossary Slide-over Drawer */}
      <GlossaryDrawer
        termId={drawerTermId}
        onClose={() => setDrawerTermId(null)}
        onSelectTerm={(id) => setDrawerTermId(id)}
        onGoToGlossaryTab={(id) => {
          setHighlightedGlossaryId(id);
          setDrawerTermId(null);
          setActiveView('glossary');
        }}
      />
    </div>

                {/* Date & Time */}
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">날짜 유형</label>
                    <select
                      className="form-select"
                      value={input.calendarType}
                      onChange={(e) => setInput((p) => ({ ...p, calendarType: e.target.value as 'solar' | 'lunar' }))}
                    >
                      <option value="solar">양력</option>
                      <option value="lunar">음력</option>
                    </select>
                    {/* Glossary Slide-over Drawer */}
      <GlossaryDrawer
        termId={drawerTermId}
        onClose={() => setDrawerTermId(null)}
        onSelectTerm={(id) => setDrawerTermId(id)}
        onGoToGlossaryTab={(id) => {
          setHighlightedGlossaryId(id);
          setDrawerTermId(null);
          setActiveView('glossary');
        }}
      />
    </div>
                  <div className="form-group">
                    <label className="form-label">윤달 여부</label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.82rem', paddingTop: '7px' }}>
                      <input
                        type="checkbox"
                        disabled={input.calendarType === 'solar'}
                        checked={input.isLeapMonth}
                        onChange={(e) => setInput((p) => ({ ...p, isLeapMonth: e.target.checked }))}
                      />
                      윤달 적용
                    </label>
                    {/* Glossary Slide-over Drawer */}
      <GlossaryDrawer
        termId={drawerTermId}
        onClose={() => setDrawerTermId(null)}
        onSelectTerm={(id) => setDrawerTermId(id)}
        onGoToGlossaryTab={(id) => {
          setHighlightedGlossaryId(id);
          setDrawerTermId(null);
          setActiveView('glossary');
        }}
      />
    </div>
                  {/* Glossary Slide-over Drawer */}
      <GlossaryDrawer
        termId={drawerTermId}
        onClose={() => setDrawerTermId(null)}
        onSelectTerm={(id) => setDrawerTermId(id)}
        onGoToGlossaryTab={(id) => {
          setHighlightedGlossaryId(id);
          setDrawerTermId(null);
          setActiveView('glossary');
        }}
      />
    </div>

                <div className="form-row-3">
                  <div className="form-group">
                    <label className="form-label">연도</label>
                    <input
                      type="number"
                      className="form-input"
                      value={input.year}
                      onChange={(e) => setInput((p) => ({ ...p, year: Number(e.target.value) || 2026 }))}
                    />
                    {/* Glossary Slide-over Drawer */}
      <GlossaryDrawer
        termId={drawerTermId}
        onClose={() => setDrawerTermId(null)}
        onSelectTerm={(id) => setDrawerTermId(id)}
        onGoToGlossaryTab={(id) => {
          setHighlightedGlossaryId(id);
          setDrawerTermId(null);
          setActiveView('glossary');
        }}
      />
    </div>
                  <div className="form-group">
                    <label className="form-label">월</label>
                    <input
                      type="number"
                      min={1}
                      max={12}
                      className="form-input"
                      value={input.month}
                      onChange={(e) => setInput((p) => ({ ...p, month: Math.min(12, Math.max(1, Number(e.target.value) || 1)) }))}
                    />
                    {/* Glossary Slide-over Drawer */}
      <GlossaryDrawer
        termId={drawerTermId}
        onClose={() => setDrawerTermId(null)}
        onSelectTerm={(id) => setDrawerTermId(id)}
        onGoToGlossaryTab={(id) => {
          setHighlightedGlossaryId(id);
          setDrawerTermId(null);
          setActiveView('glossary');
        }}
      />
    </div>
                  <div className="form-group">
                    <label className="form-label">일</label>
                    <input
                      type="number"
                      min={1}
                      max={31}
                      className="form-input"
                      value={input.day}
                      onChange={(e) => setInput((p) => ({ ...p, day: Math.min(31, Math.max(1, Number(e.target.value) || 1)) }))}
                    />
                    {/* Glossary Slide-over Drawer */}
      <GlossaryDrawer
        termId={drawerTermId}
        onClose={() => setDrawerTermId(null)}
        onSelectTerm={(id) => setDrawerTermId(id)}
        onGoToGlossaryTab={(id) => {
          setHighlightedGlossaryId(id);
          setDrawerTermId(null);
          setActiveView('glossary');
        }}
      />
    </div>
                  {/* Glossary Slide-over Drawer */}
      <GlossaryDrawer
        termId={drawerTermId}
        onClose={() => setDrawerTermId(null)}
        onSelectTerm={(id) => setDrawerTermId(id)}
        onGoToGlossaryTab={(id) => {
          setHighlightedGlossaryId(id);
          setDrawerTermId(null);
          setActiveView('glossary');
        }}
      />
    </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">시 (0~23)</label>
                    <input
                      type="number"
                      min={0}
                      max={23}
                      className="form-input"
                      value={input.hour}
                      onChange={(e) => setInput((p) => ({ ...p, hour: Math.min(23, Math.max(0, Number(e.target.value) || 0)) }))}
                    />
                    {/* Glossary Slide-over Drawer */}
      <GlossaryDrawer
        termId={drawerTermId}
        onClose={() => setDrawerTermId(null)}
        onSelectTerm={(id) => setDrawerTermId(id)}
        onGoToGlossaryTab={(id) => {
          setHighlightedGlossaryId(id);
          setDrawerTermId(null);
          setActiveView('glossary');
        }}
      />
    </div>
                  <div className="form-group">
                    <label className="form-label">분 (0~59)</label>
                    <input
                      type="number"
                      min={0}
                      max={59}
                      className="form-input"
                      value={input.minute}
                      onChange={(e) => setInput((p) => ({ ...p, minute: Math.min(59, Math.max(0, Number(e.target.value) || 0)) }))}
                    />
                    {/* Glossary Slide-over Drawer */}
      <GlossaryDrawer
        termId={drawerTermId}
        onClose={() => setDrawerTermId(null)}
        onSelectTerm={(id) => setDrawerTermId(id)}
        onGoToGlossaryTab={(id) => {
          setHighlightedGlossaryId(id);
          setDrawerTermId(null);
          setActiveView('glossary');
        }}
      />
    </div>
                  {/* Glossary Slide-over Drawer */}
      <GlossaryDrawer
        termId={drawerTermId}
        onClose={() => setDrawerTermId(null)}
        onSelectTerm={(id) => setDrawerTermId(id)}
        onGoToGlossaryTab={(id) => {
          setHighlightedGlossaryId(id);
          setDrawerTermId(null);
          setActiveView('glossary');
        }}
      />
    </div>

                {input.mode === 'destiny' && (
                  <div className="form-group">
                    <label className="form-label">성별 (인도명법)</label>
                    <select
                      className="form-select"
                      value={input.gender}
                      onChange={(e) => setInput((p) => ({ ...p, gender: e.target.value as 'male' | 'female' }))}
                    >
                      <option value="male">남성 (乾命)</option>
                      <option value="female">여성 (坤命)</option>
                    </select>
                    {/* Glossary Slide-over Drawer */}
      <GlossaryDrawer
        termId={drawerTermId}
        onClose={() => setDrawerTermId(null)}
        onSelectTerm={(id) => setDrawerTermId(id)}
        onGoToGlossaryTab={(id) => {
          setHighlightedGlossaryId(id);
          setDrawerTermId(null);
          setActiveView('glossary');
        }}
      />
    </div>
                )}

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">지역 (경도/시간대)</label>
                    <select
                      className="form-select"
                      value={input.region}
                      onChange={(e) => handleRegionChange(e.target.value)}
                    >
                      {Object.keys(REGION_PRESETS).map((r) => (
                        <option key={r} value={r}>{r}</option>
                      ))}
                    </select>
                    {/* Glossary Slide-over Drawer */}
      <GlossaryDrawer
        termId={drawerTermId}
        onClose={() => setDrawerTermId(null)}
        onSelectTerm={(id) => setDrawerTermId(id)}
        onGoToGlossaryTab={(id) => {
          setHighlightedGlossaryId(id);
          setDrawerTermId(null);
          setActiveView('glossary');
        }}
      />
    </div>
                  <div className="form-group">
                    <label className="form-label">진태양시 보정</label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', paddingTop: '7px' }}>
                      <input
                        type="checkbox"
                        checked={input.useTrueSolarTime}
                        onChange={(e) => setInput((p) => ({ ...p, useTrueSolarTime: e.target.checked }))}
                      />
                      적용 ({chart.calendar.adjustedTime.correctionMinutes}분)
                    </label>
                    {/* Glossary Slide-over Drawer */}
      <GlossaryDrawer
        termId={drawerTermId}
        onClose={() => setDrawerTermId(null)}
        onSelectTerm={(id) => setDrawerTermId(id)}
        onGoToGlossaryTab={(id) => {
          setHighlightedGlossaryId(id);
          setDrawerTermId(null);
          setActiveView('glossary');
        }}
      />
    </div>
                  {/* Glossary Slide-over Drawer */}
      <GlossaryDrawer
        termId={drawerTermId}
        onClose={() => setDrawerTermId(null)}
        onSelectTerm={(id) => setDrawerTermId(id)}
        onGoToGlossaryTab={(id) => {
          setHighlightedGlossaryId(id);
          setDrawerTermId(null);
          setActiveView('glossary');
        }}
      />
    </div>

                <hr style={{ border: 'none', borderTop: '1px solid var(--border-color)', margin: '10px 0' }} />

                {/* Calculation Settings */}
                <div className="form-group">
                  <label className="form-label">적용 원전 (유파 프로필)</label>
                  <select
                    className="form-select"
                    value={input.school}
                    onChange={(e) => setInput((p) => ({ ...p, school: e.target.value as SchoolId }))}
                  >
                    <option value="jinjing">태을금경식경 (太乙金鏡式經)</option>
                    <option value="tongzong">태을통종보감 (太乙統宗寶鑑)</option>
                    <option value="taojinge">태을도금가 (太乙淘金歌)</option>
                    <option value="taiyiju">태을국 (太乙局)</option>
                  </select>
                  {/* Glossary Slide-over Drawer */}
      <GlossaryDrawer
        termId={drawerTermId}
        onClose={() => setDrawerTermId(null)}
        onSelectTerm={(id) => setDrawerTermId(id)}
        onGoToGlossaryTab={(id) => {
          setHighlightedGlossaryId(id);
          setDrawerTermId(null);
          setActiveView('glossary');
        }}
      />
    </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">연도 경계</label>
                    <select
                      className="form-select"
                      value={input.yearBoundary}
                      onChange={(e) => setInput((p) => ({ ...p, yearBoundary: e.target.value as YearBoundary }))}
                    >
                      <option value="source">원전 기본</option>
                      <option value="lichun">입춘 기준</option>
                      <option value="dongzhi">동지 기준</option>
                      <option value="solar">양력 1월 1일</option>
                    </select>
                    {/* Glossary Slide-over Drawer */}
      <GlossaryDrawer
        termId={drawerTermId}
        onClose={() => setDrawerTermId(null)}
        onSelectTerm={(id) => setDrawerTermId(id)}
        onGoToGlossaryTab={(id) => {
          setHighlightedGlossaryId(id);
          setDrawerTermId(null);
          setActiveView('glossary');
        }}
      />
    </div>
                  <div className="form-group">
                    <label className="form-label">일진 변경(자시)</label>
                    <select
                      className="form-select"
                      value={input.dayBoundary}
                      onChange={(e) => setInput((p) => ({ ...p, dayBoundary: e.target.value as DayBoundary }))}
                    >
                      <option value="23:00">23:00 (야자시)</option>
                      <option value="23:30">23:30 (진전력 비교)</option>
                      <option value="00:00">00:00 (정자시)</option>
                    </select>
                    {/* Glossary Slide-over Drawer */}
      <GlossaryDrawer
        termId={drawerTermId}
        onClose={() => setDrawerTermId(null)}
        onSelectTerm={(id) => setDrawerTermId(id)}
        onGoToGlossaryTab={(id) => {
          setHighlightedGlossaryId(id);
          setDrawerTermId(null);
          setActiveView('glossary');
        }}
      />
    </div>
                  {/* Glossary Slide-over Drawer */}
      <GlossaryDrawer
        termId={drawerTermId}
        onClose={() => setDrawerTermId(null)}
        onSelectTerm={(id) => setDrawerTermId(id)}
        onGoToGlossaryTab={(id) => {
          setHighlightedGlossaryId(id);
          setDrawerTermId(null);
          setActiveView('glossary');
        }}
      />
    </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">음양둔 설정</label>
                    <select
                      className="form-select"
                      value={input.dunOverride}
                      onChange={(e) => setInput((p) => ({ ...p, dunOverride: e.target.value as 'auto' | DunType }))}
                    >
                      <option value="auto">원전 규칙 자동</option>
                      <option value="yang">양둔 고정(비교)</option>
                      <option value="yin">음둔 고정(비교)</option>
                    </select>
                    {/* Glossary Slide-over Drawer */}
      <GlossaryDrawer
        termId={drawerTermId}
        onClose={() => setDrawerTermId(null)}
        onSelectTerm={(id) => setDrawerTermId(id)}
        onGoToGlossaryTab={(id) => {
          setHighlightedGlossaryId(id);
          setDrawerTermId(null);
          setActiveView('glossary');
        }}
      />
    </div>
                  <div className="form-group">
                    <label className="form-label">명반 방향</label>
                    <select
                      className="form-select"
                      value={input.orientation}
                      onChange={(e) => setInput((p) => ({ ...p, orientation: e.target.value as ChartOrientation }))}
                    >
                      <option value="southTop">남상북하 (전통)</option>
                      <option value="northTop">북상남하 (현대)</option>
                    </select>
                    {/* Glossary Slide-over Drawer */}
      <GlossaryDrawer
        termId={drawerTermId}
        onClose={() => setDrawerTermId(null)}
        onSelectTerm={(id) => setDrawerTermId(id)}
        onGoToGlossaryTab={(id) => {
          setHighlightedGlossaryId(id);
          setDrawerTermId(null);
          setActiveView('glossary');
        }}
      />
    </div>
                  {/* Glossary Slide-over Drawer */}
      <GlossaryDrawer
        termId={drawerTermId}
        onClose={() => setDrawerTermId(null)}
        onSelectTerm={(id) => setDrawerTermId(id)}
        onGoToGlossaryTab={(id) => {
          setHighlightedGlossaryId(id);
          setDrawerTermId(null);
          setActiveView('glossary');
        }}
      />
    </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">한자 표시</label>
                    <select
                      className="form-select"
                      value={input.hanjaDisplay}
                      onChange={(e) => setInput((p) => ({ ...p, hanjaDisplay: e.target.value as HanjaDisplay }))}
                    >
                      <option value="both">한글·한자 병기</option>
                      <option value="kr">한글 전용</option>
                      <option value="hanja">한자 전용</option>
                    </select>
                    {/* Glossary Slide-over Drawer */}
      <GlossaryDrawer
        termId={drawerTermId}
        onClose={() => setDrawerTermId(null)}
        onSelectTerm={(id) => setDrawerTermId(id)}
        onGoToGlossaryTab={(id) => {
          setHighlightedGlossaryId(id);
          setDrawerTermId(null);
          setActiveView('glossary');
        }}
      />
    </div>
                  <div className="form-group">
                    <label className="form-label">해석 수준</label>
                    <select
                      className="form-select"
                      value={input.interpretationLevel}
                      onChange={(e) => setInput((p) => ({ ...p, interpretationLevel: e.target.value as InterpretationLevel }))}
                    >
                      <option value="beginner">초급</option>
                      <option value="expert">전문가</option>
                      <option value="researcher">연구자</option>
                    </select>
                    {/* Glossary Slide-over Drawer */}
      <GlossaryDrawer
        termId={drawerTermId}
        onClose={() => setDrawerTermId(null)}
        onSelectTerm={(id) => setDrawerTermId(id)}
        onGoToGlossaryTab={(id) => {
          setHighlightedGlossaryId(id);
          setDrawerTermId(null);
          setActiveView('glossary');
        }}
      />
    </div>
                  {/* Glossary Slide-over Drawer */}
      <GlossaryDrawer
        termId={drawerTermId}
        onClose={() => setDrawerTermId(null)}
        onSelectTerm={(id) => setDrawerTermId(id)}
        onGoToGlossaryTab={(id) => {
          setHighlightedGlossaryId(id);
          setDrawerTermId(null);
          setActiveView('glossary');
        }}
      />
    </div>

                <div className="form-group">
                  <label className="form-label">문점 내용 (선택)</label>
                  <textarea
                    rows={2}
                    className="form-textarea"
                    value={input.question}
                    onChange={(e) => setInput((p) => ({ ...p, question: e.target.value }))}
                    placeholder="예: 2027년 신규 사업 런칭 및 경쟁 구도 분석"
                  />
                  {/* Glossary Slide-over Drawer */}
      <GlossaryDrawer
        termId={drawerTermId}
        onClose={() => setDrawerTermId(null)}
        onSelectTerm={(id) => setDrawerTermId(id)}
        onGoToGlossaryTab={(id) => {
          setHighlightedGlossaryId(id);
          setDrawerTermId(null);
          setActiveView('glossary');
        }}
      />
    </div>

                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => {
                    setSelectedTrace(chart.traces[0] ?? null);
                    setMobileSettingsOpen(false);
                  }}
                >
                  <Sparkles size={16} /> 실시간 포국 갱신 완료
                </button>
                  {/* Glossary Slide-over Drawer */}
      <GlossaryDrawer
        termId={drawerTermId}
        onClose={() => setDrawerTermId(null)}
        onSelectTerm={(id) => setDrawerTermId(id)}
        onGoToGlossaryTab={(id) => {
          setHighlightedGlossaryId(id);
          setDrawerTermId(null);
          setActiveView('glossary');
        }}
      />
    </div>
              </aside>

              {/* Center Panel: SVG Chart */}
              <section className="card chart-panel">
                <div className="card-title">
                  <span>
                    태을신수 명반 ({chart.calendar.yearPillar.hanja}年 {chart.calendar.monthPillar.hanja}月 {chart.calendar.dayPillar.hanja}日 {chart.calendar.hourPillar.hanja}時)
                  </span>
                  <span className="badge badge-warn">
                    {chart.dun === 'yang' ? '양둔' : '음둔'} {chart.bureau}국 ·{' '}
                    <TermLink termId="governing_order" label={chart.governingOrder} onOpenTerm={setDrawerTermId} /> · {chart.calendar.solarTerm}
                  </span>
                  {/* Glossary Slide-over Drawer */}
      <GlossaryDrawer
        termId={drawerTermId}
        onClose={() => setDrawerTermId(null)}
        onSelectTerm={(id) => setDrawerTermId(id)}
        onGoToGlossaryTab={(id) => {
          setHighlightedGlossaryId(id);
          setDrawerTermId(null);
          setActiveView('glossary');
        }}
      />
    </div>
                {chart.classicalSampleMatch && (
                  <div style={{ fontSize: '0.76rem', color: '#15803d', background: '#f0fdf4', padding: '5px 10px', borderRadius: '6px', marginBottom: '8px', border: '1px solid #bbf7d0' }}>
                    ✓ {chart.classicalSampleMatch}
                    {/* Glossary Slide-over Drawer */}
      <GlossaryDrawer
        termId={drawerTermId}
        onClose={() => setDrawerTermId(null)}
        onSelectTerm={(id) => setDrawerTermId(id)}
        onGoToGlossaryTab={(id) => {
          setHighlightedGlossaryId(id);
          setDrawerTermId(null);
          setActiveView('glossary');
        }}
      />
    </div>
                )}

                <TaiyiChartSvg chart={chart} onSelectTrace={setSelectedTrace} />

                {/* Selected Trace Quick Inspector */}
                {selectedTrace && (
                  <div
                    style={{
                      marginTop: '12px',
                      padding: '10px 12px',
                      background: '#faf7f0',
                      border: '1px solid #dfd8ca',
                      borderRadius: '8px',
                      fontSize: '0.8rem',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                      <strong>
                        <Info size={13} style={{ verticalAlign: '-2px', marginRight: '4px' }} />
                        {selectedTrace.title}: {selectedTrace.value}
                      </strong>
                      <span style={{ color: '#9e2a2b', fontWeight: 600 }}>{selectedTrace.source}</span>
                      {/* Glossary Slide-over Drawer */}
      <GlossaryDrawer
        termId={drawerTermId}
        onClose={() => setDrawerTermId(null)}
        onSelectTerm={(id) => setDrawerTermId(id)}
        onGoToGlossaryTab={(id) => {
          setHighlightedGlossaryId(id);
          setDrawerTermId(null);
          setActiveView('glossary');
        }}
      />
    </div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.77rem', color: '#334155', marginBottom: '3px' }}>
                      {selectedTrace.formula}
                      {/* Glossary Slide-over Drawer */}
      <GlossaryDrawer
        termId={drawerTermId}
        onClose={() => setDrawerTermId(null)}
        onSelectTerm={(id) => setDrawerTermId(id)}
        onGoToGlossaryTab={(id) => {
          setHighlightedGlossaryId(id);
          setDrawerTermId(null);
          setActiveView('glossary');
        }}
      />
    </div>
                    <div style={{ color: '#475569' }}>{selectedTrace.detail}</div>
                    {/* Glossary Slide-over Drawer */}
      <GlossaryDrawer
        termId={drawerTermId}
        onClose={() => setDrawerTermId(null)}
        onSelectTerm={(id) => setDrawerTermId(id)}
        onGoToGlossaryTab={(id) => {
          setHighlightedGlossaryId(id);
          setDrawerTermId(null);
          setActiveView('glossary');
        }}
      />
    </div>
                )}
              </section>

              {/* Right Panel */}
              <RightComparisonPanel
                chart={chart}
                onToggleSwap={() => setInput((p) => ({ ...p, swapHostGuest: !p.swapHostGuest }))}
                onUpdateLabels={(hostLabel, guestLabel) => setInput((p) => ({ ...p, hostLabel, guestLabel }))}
                onSelectTrace={setSelectedTrace}
                onOpenTerm={setDrawerTermId}
              />
              {/* Glossary Slide-over Drawer */}
      <GlossaryDrawer
        termId={drawerTermId}
        onClose={() => setDrawerTermId(null)}
        onSelectTerm={(id) => setDrawerTermId(id)}
        onGoToGlossaryTab={(id) => {
          setHighlightedGlossaryId(id);
          setDrawerTermId(null);
          setActiveView('glossary');
        }}
      />
    </div>

            {/* Summary Strip */}
            {isChartView && (
              <div className="summary-strip">
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                  <span className="summary-pill">적년 {chart.accumulatedBreakdown.year.toLocaleString()}</span>
                  <span className="summary-pill">적월 {chart.accumulatedBreakdown.month.toLocaleString()}</span>
                  <span className="summary-pill">적일 {chart.accumulatedBreakdown.day.toLocaleString()}</span>
                  <span className="summary-pill">적시 {chart.accumulatedBreakdown.hour.toLocaleString()}</span>
                  {/* Glossary Slide-over Drawer */}
      <GlossaryDrawer
        termId={drawerTermId}
        onClose={() => setDrawerTermId(null)}
        onSelectTerm={(id) => setDrawerTermId(id)}
        onGoToGlossaryTab={(id) => {
          setHighlightedGlossaryId(id);
          setDrawerTermId(null);
          setActiveView('glossary');
        }}
      />
    </div>
                <div style={{ display: 'flex', gap: '10px', alignItems: 'center', fontSize: '0.82rem' }}>
                  <span>360주기: <strong>{chart.cycle360}</strong></span>
                  <span>24주기: <strong>{chart.taiyiCycle24}</strong></span>
                  <span>{chart.calendar.lunarText}</span>
                  {/* Glossary Slide-over Drawer */}
      <GlossaryDrawer
        termId={drawerTermId}
        onClose={() => setDrawerTermId(null)}
        onSelectTerm={(id) => setDrawerTermId(id)}
        onGoToGlossaryTab={(id) => {
          setHighlightedGlossaryId(id);
          setDrawerTermId(null);
          setActiveView('glossary');
        }}
      />
    </div>
                {/* Glossary Slide-over Drawer */}
      <GlossaryDrawer
        termId={drawerTermId}
        onClose={() => setDrawerTermId(null)}
        onSelectTerm={(id) => setDrawerTermId(id)}
        onGoToGlossaryTab={(id) => {
          setHighlightedGlossaryId(id);
          setDrawerTermId(null);
          setActiveView('glossary');
        }}
      />
    </div>
            )}

            {/* Bottom Tabs */}
            <BottomAnalysisTabs
              chart={chart}
              input={input}
              selectedTrace={selectedTrace}
              onSelectTrace={setSelectedTrace}
            />
          </>
        )}
      </main>

      {/* Footer with Logo & Copyright */}
      <footer className="app-footer no-print">
        <div className="footer-inner">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap', justifyContent: 'center' }}>
            <span className="logo-pill">
              <img src="/images/myeongsan-logo.png" alt="명산컨설팅" style={{ height: '22px', width: 'auto', display: 'block' }} />
            </span>
            <div>
              <div style={{ fontWeight: 700, color: '#f8f5ee' }}>
                © 2026 명산컨설팅 (Myeongsan Consulting). All rights reserved.
                {/* Glossary Slide-over Drawer */}
      <GlossaryDrawer
        termId={drawerTermId}
        onClose={() => setDrawerTermId(null)}
        onSelectTerm={(id) => setDrawerTermId(id)}
        onGoToGlossaryTab={(id) => {
          setHighlightedGlossaryId(id);
          setDrawerTermId(null);
          setActiveView('glossary');
        }}
      />
    </div>
              <div style={{ fontSize: '0.74rem', color: '#94a3b8', marginTop: '2px' }}>
                명산컨설팅 태을신수 종합 분석 시스템 (M-TAS) · 본 시스템의 포국 엔진, 데이터베이스 구조 및 UI/UX의 저작권은 명산컨설팅에 귀속됩니다.
                {/* Glossary Slide-over Drawer */}
      <GlossaryDrawer
        termId={drawerTermId}
        onClose={() => setDrawerTermId(null)}
        onSelectTerm={(id) => setDrawerTermId(id)}
        onGoToGlossaryTab={(id) => {
          setHighlightedGlossaryId(id);
          setDrawerTermId(null);
          setActiveView('glossary');
        }}
      />
    </div>
              {/* Glossary Slide-over Drawer */}
      <GlossaryDrawer
        termId={drawerTermId}
        onClose={() => setDrawerTermId(null)}
        onSelectTerm={(id) => setDrawerTermId(id)}
        onGoToGlossaryTab={(id) => {
          setHighlightedGlossaryId(id);
          setDrawerTermId(null);
          setActiveView('glossary');
        }}
      />
    </div>
            {/* Glossary Slide-over Drawer */}
      <GlossaryDrawer
        termId={drawerTermId}
        onClose={() => setDrawerTermId(null)}
        onSelectTerm={(id) => setDrawerTermId(id)}
        onGoToGlossaryTab={(id) => {
          setHighlightedGlossaryId(id);
          setDrawerTermId(null);
          setActiveView('glossary');
        }}
      />
    </div>
          <div style={{ fontSize: '0.73rem', color: '#94a3b8', maxWidth: '440px', lineHeight: 1.45 }}>
            원전(《태을금경식경》·《태을통종보감》·《고금도서집성》) 기반 연구 및 상담 보조 플랫폼으로, 실제 의사결정의 최종 판단과 책임은 사용자에게 있습니다.
            {/* Glossary Slide-over Drawer */}
      <GlossaryDrawer
        termId={drawerTermId}
        onClose={() => setDrawerTermId(null)}
        onSelectTerm={(id) => setDrawerTermId(id)}
        onGoToGlossaryTab={(id) => {
          setHighlightedGlossaryId(id);
          setDrawerTermId(null);
          setActiveView('glossary');
        }}
      />
    </div>
          {/* Glossary Slide-over Drawer */}
      <GlossaryDrawer
        termId={drawerTermId}
        onClose={() => setDrawerTermId(null)}
        onSelectTerm={(id) => setDrawerTermId(id)}
        onGoToGlossaryTab={(id) => {
          setHighlightedGlossaryId(id);
          setDrawerTermId(null);
          setActiveView('glossary');
        }}
      />
    </div>
      </footer>
      {/* Glossary Slide-over Drawer */}
      <GlossaryDrawer
        termId={drawerTermId}
        onClose={() => setDrawerTermId(null)}
        onSelectTerm={(id) => setDrawerTermId(id)}
        onGoToGlossaryTab={(id) => {
          setHighlightedGlossaryId(id);
          setDrawerTermId(null);
          setActiveView('glossary');
        }}
      />
    </div>
  );
}

export default App;
