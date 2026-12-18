export type CalendarMode = 'jinjeon' | 'civil';
export type TimeMode = 'modern' | 'classical';
export type CivilGuksuMode = 'ryu_tupa' | 'chiyun';
export type BoardType = 'iphyang' | 'jwasan';
export type PillarUnit = 'year' | 'month' | 'day' | 'hour' | 'minute' | 'gak';
export type SectorMode = 'iphyang_30_60' | 'jwasan_45' | '24san_15';

export type PurposeId = 'general' | '求財' | '求知' | '求官' | '出行' | '婚談' | '訟事';

export interface PillarInfo {
  unit: PillarUnit;
  label: string;
  hanja: string;
  hangul: string;
  iphyangGuksu: number;
  jwasanGuksu: number;
  ninePalace: number;
  dun: '양둔' | '음둔';
  yuan: '상원' | '중원' | '하원';
}

export interface CalendarResult {
  mode: CalendarMode;
  inputKstIso: string;
  correctedIso: string;
  correctedDateStr: string;
  jinjeonYear?: number;
  canonicalDayOfYear?: number;
  termIndex: number;
  termName: string;
  dun: '양둔' | '음둔';
  yuan: '상원' | '중원' | '하원';
  hourIndex: number;
  minuteIndex: number; // 0..29 within 2-hour branch (4-min each)
  gakIndex: number; // 0..7 within 2-hour branch (15-min each)
  pillars: Record<PillarUnit, PillarInfo>;
}

export interface PalaceData {
  palace: number; // 1..9
  trigram: string;
  directionKo: string;
  earth: string;
  heaven: string;
  spirit: string | null;
  star: string;
  gate: string | null;
  purpleWhite: number;
}

export interface QimenBoard {
  unit: PillarUnit;
  boardType: BoardType;
  dun: '양둔' | '음둔';
  guksu: number;
  ninePalaceCenter: number;
  targetGanzhi: string;
  leaderGanzhi: string;
  leaderStem: string;
  palaces: Record<number, PalaceData>;
}

export type AuspiciousGrade = '대길' | '소길' | '평' | '소흉' | '대흉';

export interface DirectionEval {
  palace: number;
  trigram: string;
  directionKo: string;
  grade: AuspiciousGrade;
  score: number; // 0..100
  colorHex: string;
  bgHex: string;
  stemPairName: string | null;
  stemPairGrade: string | null;
  hexagramName: string | null;
  hexagramGrade: string | null;
  humanAffairDesc: string | null;
  favorableMatches: string[];
  adverseMatches: string[];
  tupaPatterns: string[];
  palaceStates: string[]; // 공망, 문박, 입묘
  purposeBonus: boolean;
  summary: string;
}

export interface HourTimingStatus {
  isHwangdo: boolean;
  isObulwusi: boolean;
  isJeolro: boolean;
  badges: { label: string; tone: 'good' | 'bad' }[];
}
