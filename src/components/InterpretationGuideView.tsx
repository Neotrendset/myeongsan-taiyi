import React, { useMemo, useState } from 'react';
import { AlertTriangle, BookOpen, Compass, ExternalLink, Search, Sparkles } from 'lucide-react';
import {
  GUIDE_ART_TABS,
  INTERPRETATION_GUIDE_SECTIONS,
  type GuideArtId,
} from '../data/interpretationGuide';
import { TermLink } from './GlossaryShared';

interface InterpretationGuideViewProps {
  onNavigate?: (view: 'destiny' | 'sanshi' | 'glossary') => void;
  onOpenTerm: (termId: string) => void;
}

export const InterpretationGuideView: React.FC<InterpretationGuideViewProps> = ({ onNavigate, onOpenTerm }) => {
  const [selectedArt, setSelectedArt] = useState<'all' | GuideArtId>('all');
  const [query, setQuery] = useState('');

  const filteredSections = useMemo(() => {
    const q = query.trim().toLowerCase();
    return INTERPRETATION_GUIDE_SECTIONS.filter((sec) => {
      if (selectedArt !== 'all' && sec.art !== selectedArt) return false;
      if (!q) return true;
      const haystack = [
        sec.chapter,
        sec.title,
        sec.summary,
        ...(sec.highlights ?? []),
        ...(sec.bullets ?? []),
        sec.caution ?? '',
        ...(sec.tables ?? []).flatMap((t) => [t.caption ?? '', ...t.headers, ...t.rows.flat()]),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [selectedArt, query]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div className="card">
        <div className="card-title">
          <span>
            <BookOpen size={17} style={{ verticalAlign: '-3px', marginRight: '6px' }} />
            삼식(三式) 명반 해석법 연구 가이드
          </span>
          <span className="badge badge-neutral">태을인도명법 · 기문명리 · 대육임 종신과</span>
        </div>

        <p style={{ margin: '0 0 12px', fontSize: '0.86rem', color: '#475569', lineHeight: 1.6 }}>
          『흠정고금도서집성』 태을인도명법(제697~702권), 『기문둔갑통종』·『홍연진결』 기문명리, 『어정육임직지』·『육임은하도』·『필법부』 대육임 종신과의 원전 해석 체계를 체계적으로 정리했습니다.
        </p>

        {/* Sub-navigation & Search */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            <button
              type="button"
              className={selectedArt === 'all' ? 'btn-primary' : 'btn-secondary'}
              style={{ padding: '6px 12px', fontSize: '0.82rem' }}
              onClick={() => setSelectedArt('all')}
            >
              전체 보기 ({INTERPRETATION_GUIDE_SECTIONS.length})
            </button>
            {GUIDE_ART_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={selectedArt === tab.id ? 'btn-primary' : 'btn-secondary'}
                style={{ padding: '6px 12px', fontSize: '0.82rem' }}
                onClick={() => setSelectedArt(tab.id)}
                title={tab.subtitle}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div style={{ position: 'relative', minWidth: '220px', flex: '0 1 280px' }}>
            <Search size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
            <input
              type="text"
              className="form-input"
              style={{ paddingLeft: '30px', fontSize: '0.82rem' }}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="해석법 키워드 검색 (예: 오복, 홍국, 삼전, 대유한)"
            />
          </div>
        </div>

        {/* Quick Jump Links */}
        {onNavigate && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', paddingTop: '10px', borderTop: '1px solid #e2e8f0' }}>
            <button type="button" className="btn-secondary" style={{ fontSize: '0.78rem', padding: '4px 10px' }} onClick={() => onNavigate('destiny')}>
              <Sparkles size={13} style={{ verticalAlign: '-2px', marginRight: '4px' }} />
              태을인도명법 명반 계산기 <ExternalLink size={11} style={{ marginLeft: '4px' }} />
            </button>
            <button type="button" className="btn-secondary" style={{ fontSize: '0.78rem', padding: '4px 10px' }} onClick={() => onNavigate('sanshi')}>
              <Compass size={13} style={{ verticalAlign: '-2px', marginRight: '4px' }} />
              삼식 통합 분석으로 이동 <ExternalLink size={11} style={{ marginLeft: '4px' }} />
            </button>
            <button type="button" className="btn-secondary" style={{ fontSize: '0.78rem', padding: '4px 10px' }} onClick={() => onNavigate('glossary')}>
              <BookOpen size={13} style={{ verticalAlign: '-2px', marginRight: '4px' }} />
              용어사전 열기 <ExternalLink size={11} style={{ marginLeft: '4px' }} />
            </button>
          </div>
        )}
      </div>

      {filteredSections.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '32px', color: '#64748b' }}>
          검색어 <strong>"{query}"</strong>에 해당하는 해석법 내용이 없습니다.
        </div>
      ) : (
        filteredSections.map((sec) => (
          <section key={sec.id} className="card">
            <div className="card-title">
              <span>{sec.title}</span>
              <span className="badge badge-neutral">{sec.chapter}</span>
            </div>

            <p style={{ margin: '0 0 12px', fontSize: '0.86rem', lineHeight: 1.65, color: '#1e293b' }}>
              {sec.summary}
            </p>

            {sec.highlights && sec.highlights.length > 0 && (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                  gap: '8px',
                  marginBottom: '12px',
                }}
              >
                {sec.highlights.map((h, i) => (
                  <div
                    key={i}
                    style={{
                      padding: '8px 10px',
                      background: '#f8fafc',
                      borderRadius: '8px',
                      border: '1px solid #cbd5e1',
                      fontSize: '0.81rem',
                      lineHeight: 1.5,
                      color: '#0f172a',
                    }}
                  >
                    {h}
                  </div>
                ))}
              </div>
            )}

            {sec.tables &&
              sec.tables.map((tbl, tIdx) => (
                <div key={tIdx} style={{ marginBottom: '12px', overflowX: 'auto' }}>
                  {tbl.caption && (
                    <div style={{ fontWeight: 700, fontSize: '0.82rem', color: '#334155', marginBottom: '6px' }}>
                      {tbl.caption}
                    </div>
                  )}
                  <table className="data-table" style={{ fontSize: '0.8rem' }}>
                    <thead>
                      <tr>
                        {tbl.headers.map((head, hIdx) => (
                          <th key={hIdx}>{head}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {tbl.rows.map((row, rIdx) => (
                        <tr key={rIdx}>
                          {row.map((cell, cIdx) => (
                            <td key={cIdx} style={cIdx === 0 ? { fontWeight: 600, whiteSpace: 'nowrap' } : undefined}>
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ))}

            {sec.bullets && sec.bullets.length > 0 && (
              <ul style={{ margin: '0 0 8px', paddingLeft: '18px', fontSize: '0.83rem', lineHeight: 1.65, color: '#334155' }}>
                {sec.bullets.map((b, bIdx) => (
                  <li key={bIdx} style={{ marginBottom: '4px' }}>
                    {b}
                  </li>
                ))}
              </ul>
            )}

            {sec.caution && (
              <div
                style={{
                  marginTop: '8px',
                  padding: '8px 10px',
                  background: '#fffbeb',
                  border: '1px solid #fde68a',
                  borderRadius: '8px',
                  fontSize: '0.8rem',
                  color: '#92400e',
                  display: 'flex',
                  gap: '6px',
                  alignItems: 'flex-start',
                }}
              >
                <AlertTriangle size={15} style={{ flexShrink: 0, marginTop: '2px' }} />
                <span>{sec.caution}</span>
              </div>
            )}

            {sec.relatedTerms && sec.relatedTerms.length > 0 && (
              <div
                style={{
                  marginTop: '10px',
                  paddingTop: '8px',
                  borderTop: '1px dashed #cbd5e1',
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  gap: '8px',
                  fontSize: '0.78rem',
                  color: '#475569',
                }}
              >
                <strong style={{ color: '#334155' }}>용어사전 연결:</strong>
                {sec.relatedTerms.map((term) => (
                  <TermLink key={term.id} termId={term.id} label={term.label} onOpenTerm={onOpenTerm} />
                ))}
              </div>
            )}
          </section>
        ))
      )}
    </div>
  );
};
