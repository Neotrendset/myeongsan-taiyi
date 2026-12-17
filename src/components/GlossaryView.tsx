import React, { useMemo, useState } from 'react';
import { BookOpenText, ExternalLink, HelpCircle, Search, X } from 'lucide-react';
import glossaryData from '../../data/glossary.json';

export interface GlossaryEntry {
  id: string;
  termKr: string;
  termHanja: string;
  category: string;
  shortDesc: string;
  detailDesc: string;
  classicalRef: string;
  relatedIds: string[];
}

export const GLOSSARY_ENTRIES = glossaryData as GlossaryEntry[];

export function getGlossaryEntry(id: string): GlossaryEntry | undefined {
  return GLOSSARY_ENTRIES.find((e) => e.id === id);
}

const PATTERN_TO_GLOSSARY: Record<string, string> = {
  yan: 'pattern_yan',
  po: 'pattern_po',
  ge_oppose: 'pattern_ge',
  dui: 'pattern_ge',
  ji_strike: 'pattern_ji',
  qiu: 'pattern_qiu',
  guan: 'pattern_guan',
  siguoguo: 'pattern_siguoguo',
  siguodu: 'pattern_siguoguo',
  gu: 'pattern_jufa',
  jufa: 'pattern_jufa',
};

export function findGlossaryIdForPattern(patternId: string): string {
  return PATTERN_TO_GLOSSARY[patternId] ?? 'taiyi';
}

interface TermLinkProps {
  termId: string;
  label?: string;
  onOpenTerm: (termId: string) => void;
}

export const TermLink: React.FC<TermLinkProps> = ({ termId, label, onOpenTerm }) => {
  const entry = getGlossaryEntry(termId);
  const text = label ?? entry?.termKr ?? termId;

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onOpenTerm(termId);
      }}
      title={entry ? `${entry.termKr}(${entry.termHanja}): ${entry.shortDesc}` : '용어사전 보기'}
      style={{
        background: 'none',
        border: 'none',
        borderBottom: '1px dotted #9e2a2b',
        padding: '0 2px',
        margin: 0,
        font: 'inherit',
        color: 'inherit',
        cursor: 'pointer',
        display: 'inline-flex',
        alignItems: 'center',
        gap: '2px',
      }}
    >
      <span>{text}</span>
      <HelpCircle size={11} color="#9e2a2b" style={{ opacity: 0.75, flexShrink: 0 }} />
    </button>
  );
};

interface GlossaryDrawerProps {
  termId: string | null;
  onClose: () => void;
  onSelectTerm: (termId: string) => void;
  onGoToGlossaryTab: (termId: string) => void;
}

export const GlossaryDrawer: React.FC<GlossaryDrawerProps> = ({
  termId,
  onClose,
  onSelectTerm,
  onGoToGlossaryTab,
}) => {
  if (!termId) return null;
  const entry = getGlossaryEntry(termId);
  if (!entry) return null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(15, 23, 42, 0.45)',
        zIndex: 1000,
        display: 'flex',
        justifyContent: 'flex-end',
        alignItems: 'stretch',
      }}
      onClick={onClose}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '420px',
          background: '#ffffff',
          height: '100%',
          padding: '20px',
          overflowY: 'auto',
          boxShadow: '-4px 0 24px rgba(0,0,0,0.18)',
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #dfd8ca', paddingBottom: '10px' }}>
          <span className="badge badge-warn">{entry.category}</span>
          <button type="button" className="btn-secondary" onClick={onClose} aria-label="닫기">
            <X size={15} /> 닫기
          </button>
        </div>

        <div>
          <h3 style={{ margin: '0 0 4px', fontFamily: 'var(--font-serif)', fontSize: '1.25rem', color: '#1b2128' }}>
            {entry.termKr}
          </h3>
          <div style={{ fontFamily: 'var(--font-serif)', fontSize: '0.95rem', color: '#9e2a2b', fontWeight: 600 }}>
            {entry.termHanja}
          </div>
        </div>

        <div style={{ background: '#faf7f0', padding: '12px', borderRadius: '8px', borderLeft: '3px solid #b45309', fontSize: '0.88rem', fontWeight: 600, lineHeight: 1.5 }}>
          {entry.shortDesc}
        </div>

        <p style={{ margin: 0, fontSize: '0.87rem', lineHeight: 1.65, color: '#334155' }}>
          {entry.detailDesc}
        </p>

        <div style={{ fontSize: '0.78rem', color: '#64748b', background: '#f8fafc', padding: '8px 10px', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
          <strong>원전 출처:</strong> {entry.classicalRef}
        </div>

        {entry.relatedIds.length > 0 && (
          <div>
            <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#64748b', marginBottom: '6px' }}>연관 용어</div>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {entry.relatedIds.map((rid) => {
                const rel = getGlossaryEntry(rid);
                if (!rel) return null;
                return (
                  <button
                    key={rid}
                    type="button"
                    className="btn-secondary"
                    onClick={() => onSelectTerm(rid)}
                  >
                    {rel.termKr}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div style={{ marginTop: 'auto', paddingTop: '12px', borderTop: '1px solid #dfd8ca' }}>
          <button
            type="button"
            className="btn-primary"
            onClick={() => onGoToGlossaryTab(entry.id)}
          >
            <ExternalLink size={15} /> 전체 용어사전에서 보기
          </button>
        </div>
      </div>
    </div>
  );
};

interface GlossaryViewProps {
  highlightedTermId?: string | null;
}

export const GlossaryView: React.FC<GlossaryViewProps> = ({ highlightedTermId }) => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('전체');
  const [selectedId, setSelectedId] = useState<string | null>(highlightedTermId ?? null);

  const categories = useMemo(() => {
    const set = new Set(GLOSSARY_ENTRIES.map((e) => e.category));
    return ['전체', ...Array.from(set)];
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return GLOSSARY_ENTRIES.filter((e) => {
      if (category !== '전체' && e.category !== category) return false;
      if (!q) return true;
      return (
        e.termKr.toLowerCase().includes(q) ||
        e.termHanja.toLowerCase().includes(q) ||
        e.shortDesc.toLowerCase().includes(q) ||
        e.detailDesc.toLowerCase().includes(q)
      );
    });
  }, [query, category]);

  return (
    <div className="card">
      <div className="card-title">
        <span>
          <BookOpenText size={18} style={{ verticalAlign: '-3px', marginRight: '6px' }} />
          태을수(太乙數) 원전 용어사전 ({filtered.length} / {GLOSSARY_ENTRIES.length}항목)
        </span>
      </div>

      {/* Search & Filter */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '16px' }}>
        <div style={{ position: 'relative' }}>
          <Search size={15} color="#64748b" style={{ position: 'absolute', left: '11px', top: '50%', transform: 'translateY(-50%)' }} />
          <input
            type="text"
            className="form-input"
            style={{ paddingLeft: '34px' }}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="용어명(한글·한자) 또는 내용 검색... 예: 주산, 천목, 엄, 오자원"
          />
        </div>

        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              className={category === cat ? 'btn-primary' : 'btn-secondary'}
              style={category === cat ? { width: 'auto', padding: '6px 12px', fontSize: '0.8rem' } : undefined}
              onClick={() => setCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Cards Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: '12px' }}>
        {filtered.map((entry) => {
          const isHighlighted = selectedId === entry.id;
          return (
            <div
              key={entry.id}
              onClick={() => setSelectedId(entry.id)}
              style={{
                padding: '14px',
                borderRadius: '10px',
                border: isHighlighted ? '2px solid #9e2a2b' : '1px solid #dfd8ca',
                background: isHighlighted ? '#fffaf9' : '#fcfaf5',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
                cursor: 'pointer',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                <div>
                  <strong style={{ fontFamily: 'var(--font-serif)', fontSize: '1rem' }}>{entry.termKr}</strong>
                  <div style={{ fontSize: '0.8rem', color: '#9e2a2b', fontWeight: 600 }}>{entry.termHanja}</div>
                </div>
                <span className="badge badge-neutral">{entry.category}</span>
              </div>

              <div style={{ fontSize: '0.83rem', fontWeight: 600, color: '#1e293b', lineHeight: 1.45 }}>
                {entry.shortDesc}
              </div>

              <p style={{ margin: 0, fontSize: '0.8rem', color: '#475569', lineHeight: 1.55 }}>
                {entry.detailDesc}
              </p>

              <div style={{ fontSize: '0.74rem', color: '#64748b', marginTop: 'auto', paddingTop: '6px', borderTop: '1px dashed #dfd8ca' }}>
                출처: {entry.classicalRef}
              </div>

              {entry.relatedIds.length > 0 && (
                <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                  {entry.relatedIds.map((rid) => {
                    const rel = getGlossaryEntry(rid);
                    if (!rel) return null;
                    return (
                      <button
                        key={rid}
                        type="button"
                        className="btn-secondary"
                        style={{ padding: '2px 7px', fontSize: '0.72rem' }}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedId(rid);
                          setCategory('전체');
                          setQuery('');
                        }}
                      >
                        #{rel.termKr}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
