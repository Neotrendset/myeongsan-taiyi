import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, Sparkles, Wand2, X } from 'lucide-react';
import { buildSanshiAiPrompt, type AiPromptAudience } from '../../engine/sanshi/aiPrompt';
import type { SanshiIntegratedAnalysis } from '../../engine/sanshi/types';
import { formatKstDateTime } from '../../storage/consultationHistory';
import { requestAiInterpretation } from '../../storage/sanshiCloudApi';

interface SanshiAiPromptModalProps {
  analysis: SanshiIntegratedAnalysis;
  question: string;
  onClose: () => void;
}

export const SanshiAiPromptModal: React.FC<SanshiAiPromptModalProps> = ({
  analysis,
  question,
  onClose,
}) => {
  const [audience, setAudience] = useState<AiPromptAudience>('client');
  const [copied, setCopied] = useState(false);
  const [accessCode, setAccessCode] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState<{ text: string; model?: string } | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  const generatedPrompt = useMemo(
    () => buildSanshiAiPrompt(analysis, question, audience),
    [analysis, question, audience]
  );

  const handleGenerateAi = async () => {
    setAiLoading(true);
    setAiError(null);
    const res = await requestAiInterpretation(generatedPrompt, accessCode.trim());
    setAiLoading(false);
    if (res.ok && res.text) {
      setAiResult({ text: res.text, model: res.model });
    } else {
      setAiError(res.error || 'AI 해설 생성에 실패했습니다.');
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(generatedPrompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleDownload = (ext: 'md' | 'txt') => {
    const blob = new Blob([generatedPrompt], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sanshi-ai-prompt-${formatKstDateTime(new Date()).slice(0, 10)}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(15, 23, 42, 0.55)',
        zIndex: 1000,
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'flex-start',
        overflowY: 'auto',
        padding: '24px 12px',
      }}
    >
      <div
        style={{
          background: '#ffffff',
          width: '100%',
          maxWidth: '820px',
          borderRadius: '12px',
          padding: '24px',
          boxShadow: '0 20px 45px rgba(0,0,0,0.25)',
          color: '#0f172a',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Sparkles size={18} color="#9e2a2b" />
            <h3 style={{ margin: 0, fontFamily: 'var(--font-serif)' }}>삼식(三式) AI 해설 프롬프트 내보내기</h3>
          </div>
          <button type="button" className="btn-secondary" onClick={onClose}>
            <X size={14} style={{ verticalAlign: '-2px', marginRight: '2px' }} />
            닫기
          </button>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
          <div style={{ display: 'flex', gap: '6px' }}>
            <button
              type="button"
              className={audience === 'client' ? 'btn-primary' : 'btn-secondary'}
              onClick={() => setAudience('client')}
            >
              일반 상담자용
            </button>
            <button
              type="button"
              className={audience === 'expert' ? 'btn-primary' : 'btn-secondary'}
              onClick={() => setAudience('expert')}
            >
              전문가·연구자용
            </button>
          </div>
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            <input
              type="password"
              className="form-input"
              style={{ width: '130px' }}
              value={accessCode}
              onChange={(e) => setAccessCode(e.target.value)}
              placeholder="AI 접근 코드"
              aria-label="AI 접근 코드"
              autoComplete="off"
            />
            <button type="button" className="btn-primary" onClick={handleGenerateAi} disabled={aiLoading}>
              <Wand2 size={14} style={{ verticalAlign: '-2px', marginRight: '4px' }} />
              {aiLoading ? 'AI 해설 생성 중...' : '서버 AI 해설 생성'}
            </button>
            <button type="button" className="btn-secondary" onClick={handleCopy}>
              {copied ? <Check size={14} style={{ verticalAlign: '-2px', marginRight: '4px' }} /> : <Copy size={14} style={{ verticalAlign: '-2px', marginRight: '4px' }} />}
              {copied ? '복사 완료' : '프롬프트 복사'}
            </button>
            <button type="button" className="btn-secondary" onClick={() => handleDownload('md')}>
              <Download size={14} style={{ verticalAlign: '-2px', marginRight: '4px' }} />
              .md 저장
            </button>
            <button type="button" className="btn-secondary" onClick={() => handleDownload('txt')}>
              <Download size={14} style={{ verticalAlign: '-2px', marginRight: '4px' }} />
              .txt 저장
            </button>
          </div>
        </div>

        {aiError && (
          <div style={{ marginBottom: '10px', padding: '8px 12px', borderRadius: '6px', background: '#fff7ed', border: '1px solid #fed7aa', color: '#c2410c', fontSize: '0.82rem' }}>
            {aiError} (프롬프트 복사를 이용해 외부 AI에 붙여넣어 바로 사용하실 수 있습니다.)
          </div>
        )}

        {aiResult && (
          <div style={{ marginBottom: '12px', padding: '14px', borderRadius: '8px', background: '#f0fdf4', border: '1px solid #bbf7d0', fontSize: '0.86rem', lineHeight: 1.65, whiteSpace: 'pre-wrap' }}>
            <div style={{ fontWeight: 700, color: '#166534', marginBottom: '6px' }}>
              AI 종합 해설 결과 ({aiResult.model})
            </div>
            {aiResult.text}
          </div>
        )}

        <textarea
          readOnly
          value={generatedPrompt}
          style={{
            width: '100%',
            minHeight: '420px',
            fontFamily: 'monospace',
            fontSize: '0.82rem',
            lineHeight: 1.55,
            padding: '12px',
            borderRadius: '8px',
            border: '1px solid #cbd5e1',
            background: '#f8fafc',
            resize: 'vertical',
          }}
        />
      </div>
    </div>
  );
};
