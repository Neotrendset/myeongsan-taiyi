import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, Sparkles, X } from 'lucide-react';
import { buildSanshiAiPrompt, type AiPromptAudience } from '../../engine/sanshi/aiPrompt';
import type { SanshiIntegratedAnalysis } from '../../engine/sanshi/types';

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

  const generatedPrompt = useMemo(
    () => buildSanshiAiPrompt(analysis, question, audience),
    [analysis, question, audience]
  );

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
    a.download = `sanshi-ai-prompt-${new Date().toISOString().slice(0, 10)}.${ext}`;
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
            <button type="button" className="btn-primary" onClick={handleCopy}>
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
