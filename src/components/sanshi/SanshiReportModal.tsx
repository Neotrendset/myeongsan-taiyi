import React from 'react';
import { Printer, X } from 'lucide-react';
import { formatGanzhi } from '../../engine/sanshi/displayFormat';
import type { SanshiIntegratedAnalysis } from '../../engine/sanshi/types';
import type { HanjaDisplay } from '../../types/taiyi';

interface SanshiReportModalProps {
  analysis: SanshiIntegratedAnalysis;
  question: string;
  hanjaMode?: HanjaDisplay;
  onClose: () => void;
}

export const SanshiReportModal: React.FC<SanshiReportModalProps> = ({
  analysis,
  question,
  hanjaMode = 'both',
  onClose,
}) => {
  const taiyiCal = analysis.taiyi.chart.calendar;

  return (
    <div
      className="sanshi-print-overlay"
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
        className="sanshi-print-sheet"
        style={{
          background: '#ffffff',
          width: '100%',
          maxWidth: '820px',
          borderRadius: '12px',
          padding: '28px',
          boxShadow: '0 20px 45px rgba(0,0,0,0.25)',
          color: '#0f172a',
          lineHeight: 1.65,
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderBottom: '2px solid #9e2a2b',
            paddingBottom: '12px',
            marginBottom: '18px',
          }}
        >
          <div>
            <div style={{ fontSize: '0.78rem', color: '#9e2a2b', fontWeight: 700 }}>
              명산컨설팅 삼식통합 분석시스템 · M-TAIS
            </div>
            <h2 style={{ margin: '2px 0 0', fontFamily: 'var(--font-serif)', fontSize: '1.3rem' }}>
              삼식(三式) 종합 감명서
            </h2>
          </div>
          <div className="no-print" style={{ display: 'flex', gap: '8px' }}>
            <button type="button" className="btn-primary" onClick={() => window.print()}>
              <Printer size={14} style={{ verticalAlign: '-2px', marginRight: '4px' }} />
              인쇄 / PDF 저장
            </button>
            <button type="button" className="btn-secondary" onClick={onClose}>
              <X size={14} style={{ verticalAlign: '-2px', marginRight: '2px' }} />
              닫기
            </button>
          </div>
        </div>

        {/* 기본 정보 */}
        <div style={{ background: '#f8fafc', padding: '12px 14px', borderRadius: '8px', marginBottom: '16px', fontSize: '0.86rem' }}>
          <div><strong>상담 분야:</strong> {analysis.weights.label} (태을 {Math.round(analysis.weights.taiyi * 100)}% · 기문 {Math.round(analysis.weights.qimen * 100)}% · 육임 {Math.round(analysis.weights.yukim * 100)}%)</div>
          <div><strong>상담 질문:</strong> {question.trim() || '종합 운세 및 의사결정 검토'}</div>
          <div><strong>기준 간지:</strong> {formatGanzhi(taiyiCal.yearPillar.hanja, hanjaMode)}年 {formatGanzhi(taiyiCal.monthPillar.hanja, hanjaMode)}月 {formatGanzhi(taiyiCal.dayPillar.hanja, hanjaMode)}日 {formatGanzhi(taiyiCal.hourPillar.hanja, hanjaMode)}時</div>
          {analysis.subjectDestinySummary && (
            <div><strong>선천 인도명법:</strong> {analysis.subjectDestinySummary}</div>
          )}
        </div>

        {/* 27조합 종합 결론 */}
        <div style={{ background: '#faf7f0', borderLeft: '4px solid #9e2a2b', padding: '14px 16px', borderRadius: '0 8px 8px 0', marginBottom: '18px' }}>
          <div style={{ fontSize: '0.82rem', color: '#9e2a2b', fontWeight: 700 }}>
            {analysis.combination.code} · 종합지수 {analysis.compositeScore}점 ({analysis.overallVerdict})
          </div>
          <div style={{ fontSize: '1.05rem', fontWeight: 800, margin: '2px 0 6px' }}>
            {analysis.combination.title}
          </div>
          <div style={{ fontSize: '0.88rem' }}>{analysis.combination.guidance}</div>
        </div>

        {/* 3층 상세 */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '18px', fontSize: '0.86rem' }}>
          {[analysis.taiyi.assessment, analysis.qimen.assessment, analysis.yukim.assessment].map((art) => (
            <div key={art.art} style={{ border: '1px solid #e2e8f0', borderRadius: '8px', padding: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, marginBottom: '4px' }}>
                <span>{art.label}</span>
                <span>{art.verdict} ({art.score ?? '-'}점)</span>
              </div>
              <div style={{ color: '#334155', marginBottom: '6px' }}>{art.summary}</div>
              <ul style={{ margin: 0, paddingLeft: '18px', color: '#475569' }}>
                {art.highlights.map((h, i) => <li key={i}>{h}</li>)}
              </ul>
            </div>
          ))}
        </div>

        {/* 위험 경보 */}
        {analysis.conflicts.vetoFlags.length > 0 && (
          <div style={{ background: '#fff7ed', border: '1px solid #fed7aa', borderRadius: '8px', padding: '12px', marginBottom: '16px', fontSize: '0.84rem' }}>
            <div style={{ fontWeight: 700, color: '#c2410c', marginBottom: '4px' }}>주의 및 점검 사항</div>
            <ul style={{ margin: 0, paddingLeft: '18px' }}>
              {analysis.conflicts.vetoFlags.map((flag, i) => <li key={i}>{flag}</li>)}
            </ul>
          </div>
        )}

        <div style={{ fontSize: '0.78rem', color: '#64748b', borderTop: '1px solid #e2e8f0', paddingTop: '10px' }}>
          * 본 감명서는 태을신수(천시)·명징투파 기문명리(지리)·육임신과(인사)의 실제 포국 결과를 구조화한 참고 지표입니다.
        </div>
      </div>
    </div>
  );
};
