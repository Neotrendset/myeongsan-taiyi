import type { TaiyiInput } from '../types/taiyi';

export interface SavedConsultation {
  id: string;
  title: string;
  savedAt: string;
  summary: string;
  input: TaiyiInput;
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
    savedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
  };
  const next = [entry, ...current].slice(0, 30);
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
  const merged = [...parsed.filter((p) => p && p.id && p.input && !existingIds.has(p.id)), ...current].slice(0, 50);
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
  }
  return merged;
}
