export interface YukimPlotParams {
  yearGanzhi: string;
  monthGanzhi: string;
  dayGanzhi: string;
  hourGanzhi: string;
  woljang: string;
  jeomsi?: string;
  dayNightMode?: 'auto' | 'day' | 'night';
  nyeonmyeong?: string | null;
}

export interface YukimGeneral {
  order: number;
  name: string;
  hanja: string;
  element: string;
  auspicious: boolean;
  keywords: string[];
}

export interface YukimTransmission {
  step: string;
  branch: string;
  general: YukimGeneral;
  dungan: string | null;
}

export interface YukimLesson {
  id: number;
  name: string;
  lower: string;
  upper: string;
  general: YukimGeneral;
  relationLabel: string;
  dungan: string | null;
  isHajeoksang: boolean;
  isSanggeukha: boolean;
}

export interface YukimBranchComparison {
  subject: string;
  object: string;
  primary: string;
  score: number;
}

export interface YukimPlotResult {
  meta: {
    yearGanzhi: string;
    monthGanzhi: string;
    dayGanzhi: string;
    hourGanzhi: string;
    dayStem: string;
    dayBranch: string;
    woljang: string;
    jeomsi: string;
    isDaytime: boolean;
    sunsu: string;
    gongmangBranches: string[];
    byeongbuBranch: string;
    paswaeBranch: string;
    wolyeomBranch: string;
  };
  palaces: Record<
    string,
    {
      earth: string;
      heaven: string;
      dungan: string | null;
      isGongmang: boolean;
      general: YukimGeneral;
    }
  >;
  lessons: YukimLesson[];
  transmissions: YukimTransmission[];
  classInfo: {
    key: string;
    name?: string;
    meaning?: string;
    hanja?: string;
    subType?: string;
    nature?: string;
    summary?: string;
  };
  interpretation: {
    specialOverrides: Array<{ name: string; triggered: boolean; reason: string }>;
    lesson1Seasonal: string;
    maljeonSeasonal: string;
    l1VsMaljeon: YukimBranchComparison;
    l1VsL2: YukimBranchComparison;
    l3VsL4: YukimBranchComparison;
    l1VsL3: YukimBranchComparison;
    choVsJung: YukimBranchComparison;
    jungVsMal: YukimBranchComparison;
  };
  directionalAnalysis: Array<{
    earth: string;
    direction: string;
    heaven: string;
    totalScore: number;
    grade: string;
  }>;
}

export function plotYukim(params: YukimPlotParams): YukimPlotResult;
