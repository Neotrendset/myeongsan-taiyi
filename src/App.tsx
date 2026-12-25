import { lazy, Suspense, useMemo, useRef, useState } from 'react';
import { BookmarkPlus, ChevronDown, ChevronUp, Info, RotateCcw, Sparkles, Trash2 } from 'lucide-react';
import { BottomAnalysisTabs, DestinySummaryCard, RightComparisonPanel } from './components/AnalysisPanels';
import { GlossaryDrawer, TermLink } from './components/GlossaryShared';
import { NumericField } from './components/NumericField';
import { TaiyiChartSvg, type LocationInspection } from './components/TaiyiChartSvg';
import { getDateInputError } from './calendar';
import { calculateTaiyiChart } from './engine';
import { deleteConsultation, formatKstDateTime, importConsultationsJson, loadConsultations, saveConsultation, type SavedConsultation } from './storage/consultationHistory';
import type {
  CalendarMode,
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

const GlossaryView = lazy(() => import('./components/GlossaryView').then((m) => ({ default: m.GlossaryView })));
const Bureau144ExplorerView = lazy(() =>
  import('./components/PeriodAndSchoolViews').then((m) => ({ default: m.Bureau144ExplorerView }))
);
const PeriodAnalysisView = lazy(() =>
  import('./components/PeriodAndSchoolViews').then((m) => ({ default: m.PeriodAnalysisView }))
);
const SchoolComparisonView = lazy(() =>
  import('./components/PeriodAndSchoolViews').then((m) => ({ default: m.SchoolComparisonView }))
);
const HistoricalCasesView = lazy(() =>
  import('./components/ResearchAndSanshiViews').then((m) => ({ default: m.HistoricalCasesView }))
);
const SanshiIntegrationView = lazy(() =>
  import('./components/ResearchAndSanshiViews').then((m) => ({ default: m.SanshiIntegrationView }))
);
const InterpretationGuideView = lazy(() =>
  import('./components/InterpretationGuideView').then((m) => ({ default: m.InterpretationGuideView }))
);

type ActiveView = TaiyiMode | 'period' | 'schools' | 'bureau144' | 'history' | 'sanshi' | 'guide' | 'glossary';

const REGION_PRESETS: Record<string, { lon: number; lat: number; tz: number }> = {
  '대한민국 (서울)': { lon: 126.978, lat: 37.5665, tz: 9 },
  '대한민국 (부산)': { lon: 129.0756, lat: 35.1796, tz: 9 },
  '중국 (베이징)': { lon: 116.4074, lat: 39.9042, tz: 8 },
  '일본 (도쿄)': { lon: 139.6917, lat: 35.6895, tz: 9 },
  '미국 (뉴욕)': { lon: -74.006, lat: 40.7128, tz: -5 },
};

function currentDateFields(): Pick<TaiyiInput, 'calendarType' | 'isLeapMonth' | 'year' | 'month' | 'day' | 'hour' | 'minute'> {
  const now = new Date();
  return {
    calendarType: 'solar',
    isLeapMonth: false,
    year: now.getFullYear(),
    month: now.getMonth() + 1,
    day: now.getDate(),
    hour: now.getHours(),
    minute: now.getMinutes(),
  };
}

const INITIAL_SETTINGS: Omit<TaiyiInput, keyof ReturnType<typeof currentDateFields>> = {
  mode: 'year',
  gender: 'male',
  region: '대한민국 (서울)',
  longitude: 126.978,
  latitude: 37.5665,
  timezoneOffset: 9,
  useTrueSolarTime: false,
  question: '',
  school: 'jinjing',
  calendarMode: 'modern',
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
  const [input, setInput] = useState<TaiyiInput>(() => ({ ...INITIAL_SETTINGS, ...currentDateFields() }));
  const [selectedTrace, setSelectedTrace] = useState<RuleTrace | null>(null);
  const [locationInspection, setLocationInspection] = useState<LocationInspection | null>(null);
  const [mobileSettingsOpen, setMobileSettingsOpen] = useState<boolean>(false);
  const [drawerTermId, setDrawerTermId] = useState<string | null>(null);
  const [highlightedGlossaryId, setHighlightedGlossaryId] = useState<string | null>(null);
  const [glossaryReturnView, setGlossaryReturnView] = useState<ActiveView | null>(null);

  const VIEW_LABELS: Record<ActiveView, string> = {
    year: '세계(歲計)',
    month: '월계(月計)',
    day: '일계(日計)',
    hour: '시계(時計)',
    destiny: '인도명법',
    period: '기간 검색',
    schools: '유파 비교',
    bureau144: '144국 탐색',
    history: '역사 검증',
    sanshi: '삼식 통합',
    guide: '해석법',
    glossary: '용어사전',
  };

  const openGlossaryTerm = (termId: string) => {
    if (activeView !== 'glossary') {
      setGlossaryReturnView(activeView);
    }
    setHighlightedGlossaryId(termId);
    setDrawerTermId(null);
    setActiveView('glossary');
  };
  const [savedConsultations, setSavedConsultations] = useState<SavedConsultation[]>(() => loadConsultations());
  const [saveTitle, setSaveTitle] = useState('');

  // 달력에 없는 날짜면 계산을 멈추고, 마지막으로 올바랐던 날짜의 결과를 그대로 둔다.
  const dateError = useMemo(() => getDateInputError(input), [input]);
  const lastValidInput = useRef(input);
  if (!dateError) lastValidInput.current = input;
  const calcInput = lastValidInput.current;
  const chart = useMemo(() => calculateTaiyiChart(calcInput), [calcInput]);

  const handleModeSwitch = (view: ActiveView) => {
    setActiveView(view);
    if (view !== 'period' && view !== 'schools' && view !== 'bureau144' && view !== 'history' && view !== 'sanshi' && view !== 'guide' && view !== 'glossary') {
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
    setInput((prev) => ({ ...prev, ...currentDateFields() }));
  };

  const isChartView =
    activeView !== 'period' &&
    activeView !== 'schools' &&
    activeView !== 'bureau144' &&
    activeView !== 'history' &&
    activeView !== 'sanshi' &&
    activeView !== 'guide' &&
    activeView !== 'glossary';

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
          </div>
          <div style={{ fontSize: '0.8rem', color: '#cbd5e1', display: 'flex', gap: '12px', alignItems: 'center' }}>
            <span className="header-subtitle">원전 기반 포국 · 산출 근거 추적 · 4대 유파 비교</span>
            <button type="button" className="btn-secondary" onClick={handleSetNow} style={{ padding: '5px 10px' }}>
              <RotateCcw size={12} /> 현재 시각
            </button>
          </div>
        </div>
      </header>

      {/* Mode Tabs */}
      <nav className="mode-nav no-print" aria-label="주 메뉴">
        <div className="mode-nav-inner">
          {[
            {
              group: '포국',
              tabs: [
                { id: 'year', label: '세계(歲計)' },
                { id: 'month', label: '월계(月計)' },
                { id: 'day', label: '일계(日計)' },
                { id: 'hour', label: '시계(時計)' },
                { id: 'destiny', label: '태을인도명법' },
              ],
            },
            {
              group: '연구·비교',
              tabs: [
                { id: 'period', label: '기간·역검색' },
                { id: 'schools', label: '4대 유파 비교' },
                { id: 'bureau144', label: '144국 조견표' },
                { id: 'history', label: '역사 검증' },
              ],
            },
            {
              group: '삼식·해설',
              tabs: [
                { id: 'sanshi', label: '삼식 통합' },
                { id: 'guide', label: '해석법' },
                { id: 'glossary', label: '용어사전' },
              ],
            },
          ].map((grp) => (
            <div key={grp.group} className="mode-tab-group">
              <span className="mode-tab-group-label">{grp.group}</span>
              {grp.tabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  className={`mode-tab ${activeView === tab.id ? 'active' : ''}`}
                  onClick={() => handleModeSwitch(tab.id as ActiveView)}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          ))}
        </div>
      </nav>

      {/* Main Content */}
      <main className="main-container">
        {dateError && (
          <div role="alert" className="date-error no-print">
            <strong>{dateError}</strong> 날짜를 고칠 때까지 바로 전의 올바른 날짜로 계산한 결과를 보여 드립니다.
          </div>
        )}
        <Suspense fallback={<div className="card" style={{ textAlign: 'center', padding: '40px' }}>모듈을 불러오는 중...</div>}>
          {activeView === 'schools' ? (
            <SchoolComparisonView input={calcInput} />
          ) : activeView === 'period' ? (
            <PeriodAnalysisView input={calcInput} />
          ) : activeView === 'bureau144' ? (
            <Bureau144ExplorerView />
          ) : activeView === 'history' ? (
            <HistoricalCasesView input={calcInput} />
          ) : activeView === 'sanshi' ? (
            <SanshiIntegrationView
              input={calcInput}
              onOpenTerm={openGlossaryTerm}
              onChangeInput={(patch) => setInput((prev) => ({ ...prev, ...patch }))}
            />
          ) : activeView === 'guide' ? (
            <InterpretationGuideView
              onNavigate={(view) => handleModeSwitch(view)}
              onOpenTerm={openGlossaryTerm}
            />
          ) : activeView === 'glossary' ? (
            <GlossaryView
              highlightedTermId={highlightedGlossaryId}
              returnLabel={glossaryReturnView ? VIEW_LABELS[glossaryReturnView] : null}
              onReturnBack={
                glossaryReturnView
                  ? () => {
                      const target = glossaryReturnView;
                      setGlossaryReturnView(null);
                      setActiveView(target);
                    }
                  : undefined
              }
            />
          ) : (
            <></>
          )}
        </Suspense>
        {isChartView && (
          <>
            {input.mode === 'destiny' && chart.destiny && (
              <DestinySummaryCard destiny={chart.destiny} onOpenTerm={openGlossaryTerm} />
            )}
            <div className="workspace-grid">
              {/* Left Panel: Inputs & Settings */}
              <aside className="card no-print">
                <div className="mobile-toggle-bar">
                  <div style={{ fontSize: '0.82rem', fontWeight: 700 }}>
                    {input.year}.{String(input.month).padStart(2, '0')}.{String(input.day).padStart(2, '0')}{' '}
                    {String(input.hour).padStart(2, '0')}:{String(input.minute).padStart(2, '0')} · {chart.schoolName}
                  </div>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => setMobileSettingsOpen((v) => !v)}
                  >
                    {mobileSettingsOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                    {mobileSettingsOpen ? '설정 접기' : '입력·산법 설정'}
                  </button>
                </div>

                <div className={`sidebar-body ${mobileSettingsOpen ? '' : 'mobile-collapsed'}`}>
                  <div className="card-title">
                    <span>기본 정보 및 산법 설정</span>
                    <span style={{ fontSize: '0.75rem', color: '#9e2a2b' }}>{chart.schoolName}</span>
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
                    </div>
                  </div>

                  <div className="form-row-3">
                    <div className="form-group">
                      <label className="form-label">{input.mode === 'destiny' ? '출생 연도' : '연도'}</label>
                      <NumericField
                        value={input.year}
                        min={1}
                        max={2999}
                        ariaLabel="연도"
                        onCommit={(year) => setInput((p) => ({ ...p, year }))}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">월</label>
                      <NumericField
                        value={input.month}
                        min={1}
                        max={12}
                        ariaLabel="월"
                        onCommit={(month) => setInput((p) => ({ ...p, month }))}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">일</label>
                      <NumericField
                        value={input.day}
                        min={1}
                        max={31}
                        ariaLabel="일"
                        onCommit={(day) => setInput((p) => ({ ...p, day }))}
                      />
                    </div>
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">시 (0~23)</label>
                      <NumericField
                        value={input.hour}
                        min={0}
                        max={23}
                        ariaLabel="시"
                        onCommit={(hour) => setInput((p) => ({ ...p, hour }))}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">분 (0~59)</label>
                      <NumericField
                        value={input.minute}
                        min={0}
                        max={59}
                        ariaLabel="분"
                        onCommit={(minute) => setInput((p) => ({ ...p, minute }))}
                      />
                    </div>
                  </div>

                  {input.calendarType === 'lunar' && input.year < 1900 && (
                    <p className="form-hint">
                      1900년 이전의 음력은 윤달 위치가 옛 기록과 다를 수 있습니다. 양력 날짜를 아시면 양력으로 넣어 주세요.
                    </p>
                  )}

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
                    </div>
                  </div>

                  <hr style={{ border: 'none', borderTop: '1px solid var(--border-color)', margin: '10px 0' }} />

                  {/* Calculation Settings */}
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">적용 원전 (유파)</label>
                      <select
                        className="form-select"
                        value={input.school}
                        onChange={(e) => setInput((p) => ({ ...p, school: e.target.value as SchoolId }))}
                      >
                        <option value="jinjing">태을금경식경</option>
                        <option value="tongzong">태을통종보감</option>
                        <option value="taojinge">태을도금가</option>
                        <option value="taiyiju">태을국</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">역법 계산 모드</label>
                      <select
                        className="form-select"
                        value={input.calendarMode}
                        onChange={(e) => setInput((p) => ({ ...p, calendarMode: e.target.value as CalendarMode }))}
                      >
                        <option value="modern">현대 천문·JDN</option>
                        <option value="classical">고전 상수(장세·삭법)</option>
                      </select>
                    </div>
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
                    </div>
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
                    </div>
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
                    </div>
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
                  </div>

                  <button
                    type="button"
                    className="btn-primary"
                    disabled={Boolean(dateError)}
                    onClick={() => {
                      setSelectedTrace(chart.traces[0] ?? null);
                      setMobileSettingsOpen(false);
                    }}
                  >
                    <Sparkles size={16} /> 실시간 포국 갱신 완료
                  </button>

                  {/* Saved Consultations */}
                  <div style={{ marginTop: '14px', paddingTop: '12px', borderTop: '1px solid var(--border-color)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                      <span className="form-label" style={{ margin: 0 }}>상담 명반 저장 · 불러오기 ({savedConsultations.length})</span>
                      <div style={{ display: 'flex', gap: '4px' }}>
                        {savedConsultations.length > 0 && (
                          <button
                            type="button"
                            className="btn-secondary"
                            style={{ padding: '2px 6px', fontSize: '0.7rem' }}
                            onClick={() => {
                              const blob = new Blob([JSON.stringify(savedConsultations, null, 2)], { type: 'application/json' });
                              const url = URL.createObjectURL(blob);
                              const a = document.createElement('a');
                              a.href = url;
                              a.download = `mtas-consultations-${formatKstDateTime(new Date()).slice(0, 10)}.json`;
                              a.click();
                              URL.revokeObjectURL(url);
                            }}
                          >
                            백업
                          </button>
                        )}
                        <label className="btn-secondary" style={{ padding: '2px 6px', fontSize: '0.7rem', cursor: 'pointer' }}>
                          복원
                          <input
                            type="file"
                            accept="application/json"
                            style={{ display: 'none' }}
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              file.text().then((txt) => {
                                try {
                                  setSavedConsultations(importConsultationsJson(txt));
                                } catch {
                                  // ignore invalid JSON
                                }
                              });
                              e.target.value = '';
                            }}
                          />
                        </label>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '6px', marginBottom: '8px' }}>
                      <input
                        className="form-input"
                        value={saveTitle}
                        onChange={(e) => setSaveTitle(e.target.value)}
                        placeholder="예: 홍길동 2027 사업운"
                      />
                      <button
                        type="button"
                        className="btn-secondary"
                        style={{ flexShrink: 0 }}
                        disabled={Boolean(dateError)}
                        onClick={() => {
                          const title =
                            saveTitle.trim() ||
                            input.question.trim() ||
                            `${input.year}.${input.month}.${input.day} (${chart.dun === 'yang' ? '양' : '음'}${chart.bureau}국)`;
                          const next = saveConsultation({
                            title,
                            summary: `${chart.schoolName} · ${chart.dun === 'yang' ? '양' : '음'}${chart.bureau}국 · 태을 ${chart.taiyiPalace}궁`,
                            input,
                          });
                          setSavedConsultations(next);
                          setSaveTitle('');
                        }}
                      >
                        <BookmarkPlus size={14} /> 저장
                      </button>
                    </div>
                    {savedConsultations.length > 0 && (
                      <div style={{ maxHeight: '150px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '5px' }}>
                        {savedConsultations.map((sc) => (
                          <div
                            key={sc.id}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: '6px',
                              padding: '5px 8px',
                              background: '#faf7f0',
                              borderRadius: '6px',
                              border: '1px solid #dfd8ca',
                              fontSize: '0.76rem',
                            }}
                          >
                            <button
                              type="button"
                              style={{ background: 'none', border: 'none', padding: 0, textAlign: 'left', cursor: 'pointer', flex: 1, color: '#1e293b' }}
                              onClick={() => {
                                setInput(sc.input);
                                setActiveView(sc.input.mode);
                                setMobileSettingsOpen(false);
                              }}
                            >
                              <div style={{ fontWeight: 700 }}>{sc.title}</div>
                              <div style={{ color: '#64748b', fontSize: '0.71rem' }}>{sc.summary}</div>
                            </button>
                            <button
                              type="button"
                              className="btn-secondary"
                              style={{ padding: '3px 5px' }}
                              onClick={() => setSavedConsultations(deleteConsultation(sc.id))}
                              aria-label="삭제"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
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
                </div>

                {chart.classicalSampleMatch && (
                  <div style={{ fontSize: '0.76rem', color: '#15803d', background: '#f0fdf4', padding: '5px 10px', borderRadius: '6px', marginBottom: '8px', border: '1px solid #bbf7d0' }}>
                    ✓ {chart.classicalSampleMatch}
                  </div>
                )}

                {/* Quick Korean / Hanja / Orientation Toggle Bar */}
                <div
                  className="no-print"
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '8px',
                    marginBottom: '10px',
                    padding: '6px 10px',
                    background: '#faf7f0',
                    borderRadius: '8px',
                    border: '1px solid #dfd8ca',
                  }}
                >
                  <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#64748b', marginRight: '4px' }}>표기:</span>
                    {(
                      [
                        { id: 'kr', label: '한글' },
                        { id: 'both', label: '병기' },
                        { id: 'hanja', label: '한자' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        className={input.hanjaDisplay === opt.id ? 'btn-primary' : 'btn-secondary'}
                        style={
                          input.hanjaDisplay === opt.id
                            ? { width: 'auto', padding: '4px 10px', fontSize: '0.78rem' }
                            : { padding: '4px 10px', fontSize: '0.78rem' }
                        }
                        onClick={() => setInput((p) => ({ ...p, hanjaDisplay: opt.id }))}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ padding: '4px 10px', fontSize: '0.78rem' }}
                    onClick={() =>
                      setInput((p) => ({ ...p, orientation: p.orientation === 'southTop' ? 'northTop' : 'southTop' }))
                    }
                  >
                    {input.orientation === 'southTop' ? '남상북하 ↕' : '북상남하 ↕'}
                  </button>
                </div>

                <TaiyiChartSvg chart={chart} onSelectTrace={setSelectedTrace} onInspectLocation={setLocationInspection} />

                {/* Full Location Inspector (all overlapping spirits/generals/gates) */}
                {locationInspection && locationInspection.items.length > 0 && (
                  <div
                    style={{
                      marginTop: '10px',
                      padding: '10px 12px',
                      background: '#f8fafc',
                      border: '1px solid #cbd5e1',
                      borderRadius: '8px',
                      fontSize: '0.8rem',
                    }}
                  >
                    <div style={{ fontWeight: 700, marginBottom: '6px', color: '#1e293b' }}>
                      {locationInspection.title}
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                      {locationInspection.items.map((item, idx) => (
                        <button
                          key={idx}
                          type="button"
                          className="btn-secondary"
                          style={{ padding: '4px 8px', fontSize: '0.76rem' }}
                          onClick={() => item.trace && setSelectedTrace(item.trace)}
                        >
                          <strong>{item.label}</strong>
                          <span style={{ color: '#64748b' }}>· {item.role}</span>
                          {item.grade && <span className="badge badge-neutral">{item.grade}</span>}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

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
                    </div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.77rem', color: '#334155', marginBottom: '3px' }}>
                      {selectedTrace.formula}
                    </div>
                    <div style={{ color: '#475569' }}>{selectedTrace.detail}</div>
                  </div>
                )}
              </section>

              {/* Right Panel */}
              <RightComparisonPanel
                chart={chart}
                onToggleSwap={() => setInput((p) => ({ ...p, swapHostGuest: !p.swapHostGuest }))}
                onUpdateLabels={(hostLabel, guestLabel) => setInput((p) => ({ ...p, hostLabel, guestLabel }))}
                onSelectTrace={setSelectedTrace}
                onOpenTerm={openGlossaryTerm}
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
                </div>
                <div style={{ display: 'flex', gap: '10px', alignItems: 'center', fontSize: '0.82rem' }}>
                  <span>360주기: <strong>{chart.cycle360}</strong></span>
                  <span>24주기: <strong>{chart.taiyiCycle24}</strong></span>
                  <span>{chart.calendar.lunarText}{chart.calendar.solarDate.year < 1900 && ' (참고)'}</span>
                </div>
              </div>
            )}

            {/* Bottom Tabs */}
            <BottomAnalysisTabs
              chart={chart}
              input={calcInput}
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
              </div>
              <div style={{ fontSize: '0.74rem', color: '#94a3b8', marginTop: '2px' }}>
                명산컨설팅 태을신수 종합 분석 시스템 (M-TAS) · 본 시스템의 포국 엔진, 데이터베이스 구조 및 UI/UX의 저작권은 명산컨설팅에 귀속됩니다.
              </div>
            </div>
          </div>
          <div style={{ fontSize: '0.73rem', color: '#94a3b8', maxWidth: '440px', lineHeight: 1.45 }}>
            원전(《태을금경식경》·《태을통종보감》·《고금도서집성》) 기반 연구 및 상담 보조 플랫폼으로, 실제 의사결정의 최종 판단과 책임은 사용자에게 있습니다.
          </div>
        </div>
      </footer>

      {/* Glossary Slide-over Drawer */}
      <GlossaryDrawer
        termId={drawerTermId}
        onClose={() => setDrawerTermId(null)}
        onSelectTerm={(id) => setDrawerTermId(id)}
        onGoToGlossaryTab={openGlossaryTerm}
      />
    </div>
  );
}

export default App;
