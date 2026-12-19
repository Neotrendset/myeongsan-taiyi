import type { SanshiCombinationInsight } from './combinations';
import type { YukimPlotResult } from '../yukim-core/engine/yukim';
import type { TaiyiChartResult, TaiyiInput } from '../../types/taiyi';
import type {
  BoardType,
  CalendarMode as QimenCalendarMode,
  CalendarResult as QimenCalendarResult,
  CivilGuksuMode,
  DirectionEval,
  HourTimingStatus,
  PurposeId,
  QimenBoard,
} from '../qimen-core/types';

export type ConsultationCategory =
  | 'national'
  | 'annual'
  | 'lifetime'
  | 'business_start'
  | 'investment'
  | 'contract'
  | 'career'
  | 'relationship'
  | 'litigation'
  | 'moving'
  | 'timing'
  | 'short_term';

export type ArtVerdict = '길' | '평' | '흉';
export type EngineStatus = 'ready' | 'pending_engine' | 'error';

export interface SanshiDateTime {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
}

export interface SanshiQimenOptions {
  calendarMode: QimenCalendarMode;
  boardType: BoardType;
  civilGuksuMode: CivilGuksuMode;
  purpose: PurposeId;
}

export interface SanshiInput {
  /** 태을신수 기본 설정 및 역법·지역 컨텍스트 */
  taiyiBase: TaiyiInput;
  /** 상담 분야 (가중치 적용 기준) */
  category: ConsultationCategory;
  /** 상담 질문 */
  question?: string;
  /** 출생일시 (선천명/원국 분석용, 선택) */
  subjectBirth?: SanshiDateTime & {
    gender?: 'male' | 'female';
    calendarType?: 'solar' | 'lunar';
    isLeapMonth?: boolean;
  };
  /** 점사일시 (육임 점시·현시점 포국용) */
  consultationTime: SanshiDateTime;
  /** 분석대상일시 (사계·택일·미래 시점 검토용, 미지정 시 consultationTime 사용) */
  targetTime?: SanshiDateTime;
  /** 기문둔갑 엔진 옵션 */
  qimenOptions?: Partial<SanshiQimenOptions>;
  /** 육임신과 엔진 옵션 */
  yukimOptions?: {
    dayNightMode?: 'auto' | 'day' | 'night';
    jeomsiOverride?: string | null;
  };
  /** 연구·AHP 검증용 사용자 정의 가중치 (미지정 시 분야 기본 가중치 적용) */
  customWeights?: { taiyi: number; qimen: number; yukim: number };
}

export interface NormalizedArtAssessment {
  art: 'taiyi' | 'qimen' | 'yukim';
  label: string;
  status: EngineStatus;
  verdict: ArtVerdict;
  /** 0..100 정규화 점수 (pending_engine 또는 error 시 null) */
  score: number | null;
  summary: string;
  highlights: string[];
  riskFlags: string[];
  calendarMeta: {
    ganzhiSummary: string;
    calendarBasis: string;
  };
}

export interface TaiyiAdapterOutput {
  chart: TaiyiChartResult;
  assessment: NormalizedArtAssessment;
}

export interface QimenAdapterOutput {
  calendar: QimenCalendarResult;
  board: QimenBoard;
  directions: Record<number, DirectionEval>;
  bestDirection: DirectionEval;
  worstDirection: DirectionEval;
  hourTiming: HourTimingStatus;
  optionsUsed: SanshiQimenOptions;
  assessment: NormalizedArtAssessment;
}

export interface YukimAdapterOutput {
  status: EngineStatus;
  dayGanzhi: string;
  monthGeneral: string;
  sanChuan?: [string, string, string];
  lessonName?: string;
  subType?: string;
  plotResult?: YukimPlotResult;
  birthMeta?: {
    nyeonmyeong: string;
    haengnyeonGanzhi: string;
    haengnyeonBranch: string;
    age: number;
  };
  assessment: NormalizedArtAssessment;
}

export interface SanshiCategoryWeight {
  label: string;
  taiyi: number;
  qimen: number;
  yukim: number;
}

export interface SanshiConflictReport {
  hasConflict: boolean;
  /** 총점이 높더라도 주의/재검토로 하향해야 하는 치명 위험 요소 */
  vetoFlags: string[];
  reasons: string[];
  calendarWarnings: string[];
  recommendation: string;
}

export interface DomainComparisonRow {
  domain: string;
  taiyi: ArtVerdict;
  qimen: ArtVerdict;
  yukim: ArtVerdict;
  combined: '유리' | '조건부' | '주의' | '재검토';
  note: string;
}

export interface SanshiIntegratedAnalysis {
  category: ConsultationCategory;
  weights: SanshiCategoryWeight;
  taiyi: TaiyiAdapterOutput;
  qimen: QimenAdapterOutput;
  yukim: YukimAdapterOutput;
  /** 출생일시 입력 시 태을 인도명법 요약 */
  subjectDestinySummary?: string;
  /** 가중 평균 종합지수 (연동 완료된 술수 기준 재정규화) */
  compositeScore: number;
  /** 실제 점수 산출에 참여한 술수 목록 */
  activeArts: Array<'taiyi' | 'qimen' | 'yukim'>;
  overallVerdict: '유리' | '조건부 유리' | '보류·주의' | '재검토 권장';
  combination: SanshiCombinationInsight;
  domainMatrix: DomainComparisonRow[];
  conflicts: SanshiConflictReport;
  synthesis: string;
}
