import type { TaiyiInput } from '../types/taiyi';

export interface SanshiSnapshot {
  category: string;
  compositeScore: number;
  overallVerdict: string;
  taiyiVerdict: string;
  qimenVerdict: string;
  yukimVerdict: string;
  actualOutcome?: string;
  optionsSnapshot?: {
    taiyiMode?: 'year' | 'month' | 'day' | 'hour';
    categoryKey?: string;
    qimenCalendarMode?: 'civil' | 'jinjeon';
    qimenBoardType?: 'iphyang' | 'jwasan';
    yukimDayNightMode?: 'auto' | 'day' | 'night';
    yukimJeomsiOverride?: string | null;
    useSubjectBirth?: boolean;
    birthCalendar?: 'solar' | 'lunar';
    birthLeap?: boolean;
    birthDate?: string;
    birthHour?: number;
  };
}

export interface SavedConsultation {
  id: string;
  title: string;
  savedAt: string;
  summary: string;
  input: TaiyiInput;
  sanshi?: SanshiSnapshot;
}

/** 한국 시각 'YYYY-MM-DD HH:mm' */
export function formatKstDateTime(date: Date): string {
  return new Date(date.getTime() + 9 * 3600000).toISOString().slice(0, 16).replace('T', ' ');
}

const STORAGE_KEY = 'mtas_saved_consultations_v1';

export function loadConsultations(): SavedConsultation[] {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as SavedConsultation[]) : [];
  } catch {
    return [];
  }
}

export function saveConsultation(item: Omit<SavedConsultation, 'id' | 'savedAt'>): SavedConsultation[] {
  const current = loadConsultations();
  const entry: SavedConsultation = {
    ...item,
    id: `cons-${Date.now()}`,
    savedAt: formatKstDateTime(new Date()),
  };
  const next = [entry, ...current].slice(0, 500);
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    }
  } catch {
    // ignore storage quota errors
  }
  return next;
}

export function deleteConsultation(id: string): SavedConsultation[] {
  const next = loadConsultations().filter((c) => c.id !== id);
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    }
  } catch {
    // ignore
  }
  return next;
}

export function importConsultationsJson(jsonText: string): SavedConsultation[] {
  const parsed = JSON.parse(jsonText) as SavedConsultation[];
  if (!Array.isArray(parsed)) throw new Error('올바른 상담 기록 JSON 배열이 아닙니다.');
  const current = loadConsultations();
  const existingIds = new Set(current.map((c) => c.id));
  const merged = [...parsed.filter((p) => p && p.id && p.input && !existingIds.has(p.id)), ...current].slice(0, 500);
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
  }
  return merged;
}

export function updateConsultationOutcome(id: string, actualOutcome: string): SavedConsultation[] {
  const next = loadConsultations().map((c) =>
    c.id === id
      ? {
          ...c,
          sanshi: c.sanshi ? { ...c.sanshi, actualOutcome } : undefined,
        }
      : c
  );
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    }
  } catch {
    // ignore
  }
  return next;
}

export function exportConsultationsCsv(items: SavedConsultation[]): string {
  const header = ['id', 'savedAt', 'title', 'category', 'compositeScore', 'overallVerdict', 'taiyi', 'qimen', 'yukim', 'actualOutcome', 'summary'];
  const escape = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows = items.map((c) => [
    c.id,
    c.savedAt,
    c.title,
    c.sanshi?.category ?? '',
    c.sanshi?.compositeScore ?? '',
    c.sanshi?.overallVerdict ?? '',
    c.sanshi?.taiyiVerdict ?? '',
    c.sanshi?.qimenVerdict ?? '',
    c.sanshi?.yukimVerdict ?? '',
    c.sanshi?.actualOutcome ?? '',
    c.summary,
  ].map(escape).join(','));
  return [header.join(','), ...rows].join('\n');
}
