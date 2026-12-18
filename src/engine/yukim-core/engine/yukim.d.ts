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

export interface YukimTransmission {
  order: number;
  label: string;
  branch: string;
  general: string;
  sixRelative: string;
  isGongmang?: boolean;
  dungan?: string | null;
}

export interface YukimLesson {
  id: number;
  lower: string;
  upper: string;
  general: string;
  relation: string;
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
    woljang: string;
    jeomsi: string;
    isDaytime: boolean;
    sunsu: string;
    gongmangBranches: string[];
    byeongbuBranch: string;
    paswaeBranch: string;
    wolyeomBranch: string;
  };
  lessons: YukimLesson[];
  transmissions: YukimTransmission[];
  classInfo: {
    key: string;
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
