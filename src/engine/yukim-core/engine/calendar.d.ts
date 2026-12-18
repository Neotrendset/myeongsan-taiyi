export interface YukimPillar {
  index: number;
  hanja: string;
  hangul: string;
  stem: { hanja: string; hangul: string; index: number };
  branch: { hanja: string; hangul: string; index: number };
}

export interface YukimPillarsResult {
  year: YukimPillar;
  month: YukimPillar;
  day: YukimPillar;
  hour: YukimPillar;
  termName: string;
  woljangInfo: {
    woljang: string;
    name?: string;
    solarTerm?: string;
  };
}

export function getFullPillars(
  year: number,
  month: number,
  day: number,
  hour?: number
): YukimPillarsResult;

export function getSolarLongitude(dateUtc: Date): number;
export function getWoljangBySolarLongitude(lon: number): {
  woljang: string;
  name?: string;
  solarTerm?: string;
};
