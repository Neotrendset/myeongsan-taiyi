export interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  DB?: unknown;
  GEMINI_API_KEY?: string;
  OPENAI_API_KEY?: string;
  /** AI 해설을 쓸 사람에게만 알려 주는 접근 코드. 없으면 AI 해설을 열지 않는다. */
  AI_ACCESS_CODE?: string;
}

const MAX_PROMPT_LENGTH = 20000;

async function sameSecret(a: string, b: string): Promise<boolean> {
  const digest = async (v: string) =>
    new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(v)));
  const [x, y] = await Promise.all([digest(a), digest(b)]);
  return x.reduce((diff, byte, i) => diff | (byte ^ y[i]), 0) === 0;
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

    // 로그인 기능이 생기기 전까지 상담 기록 API는 닫아 둔다. (고객 상담 내용이 공개되는 것을 막기 위함)
    if (url.pathname === '/api/v1/cases' || url.pathname.startsWith('/api/v1/cases/')) {
      return jsonResponse({ error: 'CASES_API_DISABLED' }, 403);
    }

    if (url.pathname === '/api/v1/interpret' && request.method === 'POST') {
      if (env.GEMINI_API_KEY || env.OPENAI_API_KEY) {
        if (!env.AI_ACCESS_CODE) {
          return jsonResponse(
            { error: 'AI_ACCESS_CODE_NOT_CONFIGURED', message: '접근 코드(AI_ACCESS_CODE)가 설정되지 않아 서버 AI 해설을 열지 않았습니다.' },
            503
          );
        }
        if (!(await sameSecret(request.headers.get('x-access-code') ?? '', env.AI_ACCESS_CODE))) {
          return jsonResponse({ error: 'INVALID_ACCESS_CODE', message: '접근 코드가 맞지 않습니다.' }, 401);
        }
      }

      const body = (await request.json()) as { prompt?: string };
      const prompt = body.prompt?.trim();
      if (!prompt) {
        return jsonResponse({ error: 'PROMPT_REQUIRED' }, 400);
      }
      if (prompt.length > MAX_PROMPT_LENGTH) {
        return jsonResponse({ error: 'PROMPT_TOO_LONG', message: '요청 내용이 너무 깁니다.' }, 413);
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
