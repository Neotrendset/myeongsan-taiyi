export type TaiyiMode = 'year' | 'month' | 'day' | 'hour' | 'destiny';
export type SchoolId = 'jinjing' | 'tongzong' | 'taojinge' | 'taiyiju';
export type DunType = 'yang' | 'yin';
export type YearBoundary = 'source' | 'lichun' | 'dongzhi' | 'solar';
export type DayBoundary = '23:00' | '23:30' | '00:00';
export type ChartOrientation = 'southTop' | 'northTop';
export type HanjaDisplay = 'both' | 'kr' | 'hanja';
export type InterpretationLevel = 'beginner' | 'expert' | 'researcher';
export type CalendarMode = 'modern' | 'classical';
export type VerificationStatus = 'source_reviewed' | 'classical_formula' | 'experimental_model';
export type VerificationGrade = 'A' | 'B' | 'C' | 'D';

export interface TaiyiInput {
  mode: TaiyiMode;
  calendarType: 'solar' | 'lunar';
  isLeapMonth: boolean;
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  gender: 'male' | 'female';
  region: string;
  longitude: number;
  latitude: number;
  timezoneOffset: number; // hours, e.g., 9 for UTC+9
  useTrueSolarTime: boolean;
  question: string;
  // Calculation settings
  school: SchoolId;
  calendarMode: CalendarMode;
  yearBoundary: YearBoundary;
  dayBoundary: DayBoundary;
  dunOverride: 'auto' | DunType;
  orientation: ChartOrientation;
  hanjaDisplay: HanjaDisplay;
  interpretationLevel: InterpretationLevel;
  // Role customization for Host vs Guest
  hostLabel: string;
  guestLabel: string;
  swapHostGuest: boolean;
}

export interface GanzhiPillar {
  stem: string;
  branch: string;
  stemKr: string;
  branchKr: string;
  hanja: string;
  korean: string;
  index60: number; // 0..59
}

export interface CalendarInfo {
  solarDate: { year: number; month: number; day: number; hour: number; minute: number };
  adjustedTime: { hour: number; minute: number; correctionMinutes: number };
  lunarText: string;
  julianDay: number;
  yearPillar: GanzhiPillar;
  monthPillar: GanzhiPillar;
  dayPillar: GanzhiPillar;
  hourPillar: GanzhiPillar;
  solarTerm: string;
  isYangSolarHalf: boolean; // true if between Winter Solstice and Summer Solstice
  taiyiYearUsed: number;
  /** 입춘에 바뀌는 해. 연주·월주와 월계 적월의 기준 (연도 경계 설정과 무관) */
  solarTermYear: number;
  /** 자시(23시)가 시작됐지만 일진은 아직 바뀌지 않은 때 1, 그 외 0 */
  hourDayOffset: 0 | 1;
}

export interface PalaceInfo {
  id: number;
  trigram: string;
  trigramKr: string;
  direction: string;
  element: string;
  yinYang: string;
  type: '正宮' | '間宮' | '中宮';
}

export interface SixteenSpiritInfo {
  order: number; // 1..16
  position: string;
  positionKr: string;
  name: string;
  nameKr: string;
  palace: number;
  isIntercardinal: boolean;
  element: string;
  angleDeg: number;
}

export interface RuleTrace {
  id: string;
  title: string;
  value: string;
  formula: string;
  source: string;
  verificationStatus: VerificationStatus;
  grade?: VerificationGrade;
  detail: string;
}

export interface SpiritPlacement {
  id: string;
  name: string;
  nameKr: string;
  hanja: string;
  role: string;
  spiritOrder: number; // 1..16 on 16-spirit ring
  palace: number; // 1..9
  ruleTrace: RuleTrace;
}

export interface ThreeCounts {
  hostCount: number; // 주산
  guestCount: number; // 객산
  fixedCount: number; // 정산
  hostHarmony: '和' | '不和';
  guestHarmony: '和' | '不和';
  threeTalents: {
    heaven: string;
    earth: string;
    human: string;
  };
  hostGeneral: number; // 주장 (궁)
  hostViceGeneral: number; // 주참장 (궁)
  guestGeneral: number; // 객장 (궁)
  guestViceGeneral: number; // 객참장 (궁)
  fixedGeneral: number; // 정장 (궁)
  fixedViceGeneral: number; // 정참장 (궁)
  advantage: 'host' | 'guest' | 'balanced';
  traces: RuleTrace[];
}

export interface EightGatePlacement {
  directGateId: string;
  directGateName: string;
  directGateHanja: string;
  directGateNature: string;
  directGateMeaning: string;
  directGateAdvice: string;
  directPalace: number;
  palaceGates: Record<number, { id: string; nameKr: string; nameHanja: string; nature: string }>;
  trace: RuleTrace;
}

export interface DetectedPattern {
  id: string;
  nameKr: string;
  nameHanja: string;
  polarity: '吉' | '凶' | '注意';
  summary: string;
  description: string;
  source: string;
  reason: string;
}

export interface TasIndex {
  tpi: number; // 20%
  hgi: number; // 30%
  sri: number; // 20%
  gsi: number; // 10%
  pci: number; // 20%
  total: number;
  grade: '大吉' | '吉' | '平' | '注意' | '凶';
  disclaimer: string;
}

export interface DestinyPalaceCell {
  earthBranch: string;
  heavenBranch: string;
  palaceName: string;
  palaceHanja: string;
  modernMeaning: string;
  spirits: string[];
}

export interface DestinyParallelLimit {
  name: string;
  currentBranch: string;
  currentPalaceName: string;
  ageSpan: string;
  ruleNote: string;
}

export interface DestinyAnalysis {
  elementOrigin: string; // 오자원 (갑자·병자·무자·경자·임자원)
  bureauNumber: number;
  personalBureau: number; // 지수 = 당생 72국 번호
  threeNumbers: {
    totalNumber: number;
    heaven720: number;
    earth72: number;
    human12: number;
  };
  fiveBlessingsAndThreeBases: {
    fiveBlessings: string; // 오복 (천수)
    kingBase: string;      // 군기 (천수)
    ministerBase: string;  // 신기 (지수)
    peopleBase: string;    // 민기 (인수)
  };
  lifePalace: string;
  bodyPalace: string;
  lifeDirection: '순행' | '역행';
  twelvePalaces: DestinyPalaceCell[];
  parallelLimits: DestinyParallelLimit[];
  limits: Array<{ name: string; currentSpan: string; note: string }>;
  innateTemperament: string;
  career: string;
  wealth: string;
  relationships: string;
  yearlyFlow: Array<{ age: number; year: number; palace: number; theme: string }>;
  huayao?: { luHost: string; jiStar: string; element: string };
  patterns?: Array<{ name: string; hanja: string; verdict: '길' | '중립' | '주의'; desc: string }>;
  movingSpirits?: { biru: string; bima: string; heukbu: string };
}

export interface TaiyiChartResult {
  input: TaiyiInput;
  calendar: CalendarInfo;
  schoolName: string;
  schoolHanja: string;
  accumulatedNumber: number;
  accumulatedBreakdown: {
    year: number;
    month: number;
    day: number;
    hour: number;
  };
  cycle360: number;
  cycle60: number;
  bureau: number; // 1..72
  dun: DunType;
  taiyiCycle24: number;
  taiyiPalace: number; // 1..9 (never 5)
  governingOrder: '치천(治天)' | '치지(治地)' | '치인(治人)';
  classicalSampleMatch?: string;
  spirits: SpiritPlacement[];
  counts: ThreeCounts;
  gates: EightGatePlacement;
  patterns: DetectedPattern[];
  tasIndex: TasIndex;
  destiny?: DestinyAnalysis;
  traces: RuleTrace[];
  interpretation: {
    summary: string;
    hostGuestSummary: string;
    classicalQuotes: Array<{ book: string; quote: string; translation: string }>;
    actionAdvice: string[];
  };
}
