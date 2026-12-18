import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, BookOpenText, Search } from 'lucide-react';
import { getGlossaryEntry, GLOSSARY_ENTRIES, type GlossaryArt } from './GlossaryShared';

interface GlossaryViewProps {
  highlightedTermId?: string | null;
  returnLabel?: string | null;
  onReturnBack?: () => void;
}

const ART_FILTERS: Array<'전체' | GlossaryArt> = ['전체', '태을수', '기문명리', '기문 백격', '육임신과'];

export const GlossaryView: React.FC<GlossaryViewProps> = ({
  highlightedTermId,
  returnLabel,
  onReturnBack,
}) => {
  const [query, setQuery] = useState('');
  const [artFilter, setArtFilter] = useState<'전체' | GlossaryArt>('전체');
  const [category, setCategory] = useState('전체');
  const [selectedId, setSelectedId] = useState<string | null>(highlightedTermId ?? null);
  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    if (highlightedTermId) {
      setSelectedId(highlightedTermId);
      setArtFilter('전체');
      setCategory('전체');
      setQuery('');
      setTimeout(() => {
        cardRefs.current[highlightedTermId]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 60);
    }
  }, [highlightedTermId]);

  const categories = useMemo(() => {
    const base = artFilter === '전체' ? GLOSSARY_ENTRIES : GLOSSARY_ENTRIES.filter((e) => e.art === artFilter);
    const set = new Set(base.map((e) => e.category));
    return ['전체', ...Array.from(set)];
  }, [artFilter]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return GLOSSARY_ENTRIES.filter((e) => {
      if (artFilter !== '전체' && e.art !== artFilter) return false;
      if (category !== '전체' && e.category !== category) return false;
      if (!q) return true;
      return (
        e.termKr.toLowerCase().includes(q) ||
        e.termHanja.toLowerCase().includes(q) ||
        e.shortDesc.toLowerCase().includes(q) ||
        e.detailDesc.toLowerCase().includes(q)
      );
    });
  }, [query, artFilter, category]);

  return (
    <div className="card">
      <div className="card-title" style={{ flexWrap: 'wrap', gap: '8px' }}>
        <span>
          <BookOpenText size={18} style={{ verticalAlign: '-3px', marginRight: '6px' }} />
          삼식(三式) 통합 용어사전 · 태을 · 기문(백격 포함) · 육임 ({filtered.length} / {GLOSSARY_ENTRIES.length}항목)
        </span>
        {onReturnBack && (
          <button type="button" className="btn-primary" style={{ padding: '6px 12px', fontSize: '0.82rem' }} onClick={onReturnBack}>
            <ArrowLeft size={14} style={{ verticalAlign: '-2px', marginRight: '4px' }} />
            {returnLabel ? `${returnLabel}으로 돌아가기` : '이전 화면으로 돌아가기'}
          </button>
        )}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '16px' }}>
        <div style={{ position: 'relative' }}>
          <Search size={15} color="#64748b" style={{ position: 'absolute', left: '11px', top: '50%', transform: 'translateY(-50%)' }} />
          <input
            type="text"
            className="form-input"
            style={{ paddingLeft: '34px' }}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="용어명(한글·한자) 또는 내용 검색... 예: 주산, 雙木成林, 천을귀인, 복음과, 개문"
          />
        </div>

        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          {ART_FILTERS.map((art) => (
            <button
              key={art}
              type="button"
              className={artFilter === art ? 'btn-primary' : 'btn-secondary'}
              style={artFilter === art ? { width: 'auto', padding: '6px 12px', fontSize: '0.8rem' } : undefined}
              onClick={() => {
                setArtFilter(art);
                setCategory('전체');
              }}
            >
              {art}
            </button>
          ))}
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

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: '12px' }}>
        {filtered.map((entry) => {
          const isHighlighted = selectedId === entry.id;
          return (
            <div
              key={entry.id}
              ref={(el) => {
                cardRefs.current[entry.id] = el;
              }}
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
