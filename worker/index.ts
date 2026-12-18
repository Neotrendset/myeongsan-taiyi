export interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  DB?: {
    prepare(query: string): {
      bind(...values: unknown[]): {
        all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
        run(): Promise<{ success: boolean }>;
      };
      all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
    };
  };
  GEMINI_API_KEY?: string;
  OPENAI_API_KEY?: string;
}

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/api/v1/health' && request.method === 'GET') {
      return jsonResponse({
        ok: true,
        hasD1: Boolean(env.DB),
        hasAiKey: Boolean(env.GEMINI_API_KEY || env.OPENAI_API_KEY),
      });
    }

    if (url.pathname === '/api/v1/cases' && request.method === 'GET') {
      if (!env.DB) {
        return jsonResponse({ cases: [], storage: 'local_only' });
      }
      const { results } = await env.DB.prepare(
        'SELECT id, title, category, question, composite_score, overall_verdict, taiyi_verdict, qimen_verdict, yukim_verdict, actual_outcome, summary, input_json, created_at FROM sanshi_cases ORDER BY created_at DESC LIMIT 200'
      ).all();
      return jsonResponse({ cases: results, storage: 'd1' });
    }

    if (url.pathname === '/api/v1/cases' && request.method === 'POST') {
      if (!env.DB) {
        return jsonResponse({ error: 'D1_NOT_CONFIGURED' }, 501);
      }
      const body = (await request.json()) as {
        id?: string;
        title?: string;
        category?: string;
        question?: string;
        compositeScore?: number;
        overallVerdict?: string;
        taiyiVerdict?: string;
        qimenVerdict?: string;
        yukimVerdict?: string;
        actualOutcome?: string;
        summary?: string;
        input?: unknown;
        createdAt?: string;
      };
      const id = body.id || `cons-${Date.now()}`;
      const createdAt = body.createdAt || new Date().toISOString().slice(0, 16).replace('T', ' ');
      await env.DB.prepare(
        `INSERT OR REPLACE INTO sanshi_cases
         (id, title, category, question, composite_score, overall_verdict, taiyi_verdict, qimen_verdict, yukim_verdict, actual_outcome, summary, input_json, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
        .bind(
          id,
          body.title ?? '삼식 통합 상담',
          body.category ?? '',
          body.question ?? '',
          body.compositeScore ?? 0,
          body.overallVerdict ?? '',
          body.taiyiVerdict ?? '',
          body.qimenVerdict ?? '',
          body.yukimVerdict ?? '',
          body.actualOutcome ?? null,
          body.summary ?? '',
          JSON.stringify(body.input ?? {}),
          createdAt
        )
        .run();
      return jsonResponse({ ok: true, id, createdAt });
    }

    if (url.pathname.startsWith('/api/v1/cases/') && request.method === 'PATCH') {
      if (!env.DB) {
        return jsonResponse({ error: 'D1_NOT_CONFIGURED' }, 501);
      }
      const id = decodeURIComponent(url.pathname.slice('/api/v1/cases/'.length));
      const body = (await request.json()) as { actualOutcome?: string };
      await env.DB.prepare('UPDATE sanshi_cases SET actual_outcome = ? WHERE id = ?')
        .bind(body.actualOutcome ?? null, id)
        .run();
      return jsonResponse({ ok: true, id });
    }

    if (url.pathname === '/api/v1/interpret' && request.method === 'POST') {
      const body = (await request.json()) as { prompt?: string };
      const prompt = body.prompt?.trim();
      if (!prompt) {
        return jsonResponse({ error: 'PROMPT_REQUIRED' }, 400);
      }

      if (env.GEMINI_API_KEY) {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY)}`,
          {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: { temperature: 0.4 },
            }),
          }
        );
        if (!res.ok) {
          return jsonResponse({ error: 'GEMINI_API_FAILED', status: res.status }, 502);
        }
        const data = (await res.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
        return jsonResponse({ ok: true, model: 'gemini-2.5-flash', text });
      }

      if (env.OPENAI_API_KEY) {
        const res = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            authorization: `Bearer ${env.OPENAI_API_KEY}`,
          },
          body: JSON.stringify({
            model: 'gpt-4o-mini',
            messages: [{ role: 'user', content: prompt }],
            temperature: 0.4,
          }),
        });
        if (!res.ok) {
          return jsonResponse({ error: 'OPENAI_API_FAILED', status: res.status }, 502);
        }
        const data = (await res.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const text = data.choices?.[0]?.message?.content ?? '';
        return jsonResponse({ ok: true, model: 'gpt-4o-mini', text });
      }

      return jsonResponse(
        {
          error: 'AI_KEY_NOT_CONFIGURED',
          message: 'Worker 시크릿(GEMINI_API_KEY 또는 OPENAI_API_KEY)이 아직 설정되지 않았습니다.',
        },
        501
      );
    }

    return env.ASSETS.fetch(request);
  },
};
