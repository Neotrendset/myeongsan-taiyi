import type { SavedConsultation } from './consultationHistory';

export interface CloudHealthStatus {
  ok: boolean;
  hasD1: boolean;
  hasAiKey: boolean;
}

export async function checkSanshiCloudHealth(): Promise<CloudHealthStatus | null> {
  try {
    const res = await fetch('/api/v1/health');
    if (!res.ok) return null;
    return (await res.json()) as CloudHealthStatus;
  } catch {
    return null;
  }
}

export async function syncCaseToCloud(item: SavedConsultation): Promise<boolean> {
  if (!item.sanshi) return false;
  try {
    const res = await fetch('/api/v1/cases', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        id: item.id,
        title: item.title,
        category: item.sanshi.category,
        question: item.input.question,
        compositeScore: item.sanshi.compositeScore,
        overallVerdict: item.sanshi.overallVerdict,
        taiyiVerdict: item.sanshi.taiyiVerdict,
        qimenVerdict: item.sanshi.qimenVerdict,
        yukimVerdict: item.sanshi.yukimVerdict,
        actualOutcome: item.sanshi.actualOutcome,
        summary: item.summary,
        input: item.input,
        createdAt: item.savedAt,
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function syncOutcomeToCloud(id: string, actualOutcome: string): Promise<boolean> {
  try {
    const res = await fetch(`/api/v1/cases/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ actualOutcome }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function fetchCloudCases(): Promise<SavedConsultation[]> {
  try {
    const res = await fetch('/api/v1/cases');
    if (!res.ok) return [];
    const data = (await res.json()) as {
      cases?: Array<{
        id: string;
        title: string;
        category: string;
        composite_score: number;
        overall_verdict: string;
        taiyi_verdict: string;
        qimen_verdict: string;
        yukim_verdict: string;
        actual_outcome: string | null;
        summary: string;
        input_json: string;
        created_at: string;
      }>;
    };
    return (data.cases ?? []).map((row) => ({
      id: row.id,
      title: row.title,
      savedAt: row.created_at,
      summary: row.summary,
      input: JSON.parse(row.input_json || '{}'),
      sanshi: {
        category: row.category,
        compositeScore: row.composite_score,
        overallVerdict: row.overall_verdict,
        taiyiVerdict: row.taiyi_verdict,
        qimenVerdict: row.qimen_verdict,
        yukimVerdict: row.yukim_verdict,
        actualOutcome: row.actual_outcome ?? undefined,
      },
    }));
  } catch {
    return [];
  }
}

export async function requestAiInterpretation(prompt: string, accessCode: string): Promise<{
  ok: boolean;
  text?: string;
  model?: string;
  error?: string;
}> {
  try {
    const res = await fetch('/api/v1/interpret', {
      method: 'POST',
      // 헤더에는 한글을 넣을 수 없으므로 접근 코드는 영문·숫자로 정한다.
      headers: { 'content-type': 'application/json', 'x-access-code': accessCode },
      body: JSON.stringify({ prompt }),
    });
    const data = (await res.json()) as { ok?: boolean; text?: string; model?: string; error?: string; message?: string };
    if (!res.ok) {
      return { ok: false, error: data.message || data.error || `HTTP ${res.status}` };
    }
    return { ok: true, text: data.text, model: data.model };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : '네트워크 오류' };
  }
}
