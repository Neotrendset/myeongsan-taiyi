import React from 'react';
import { ExternalLink, HelpCircle, X } from 'lucide-react';
import glossaryData from '../../data/glossary.json';
import {
  DESTINY_GLOSSARY_ENTRIES,
  QIMEN_100_PATTERN_ENTRIES,
  QIMEN_CORE_ENTRIES,
  YUKIM_CORE_ENTRIES,
} from '../data/sanshiGlossary';

export type GlossaryArt = '태을수' | '기문명리' | '기문 백격' | '육임신과';

export interface GlossaryEntry {
  id: string;
  art?: GlossaryArt;
  termKr: string;
  termHanja: string;
  category: string;
  shortDesc: string;
  detailDesc: string;
  classicalRef: string;
  relatedIds: string[];
}

const TAIYI_ENTRIES: GlossaryEntry[] = (glossaryData as GlossaryEntry[]).map((e) => ({
  ...e,
  art: '태을수',
}));

export const GLOSSARY_ENTRIES: GlossaryEntry[] = [
  ...TAIYI_ENTRIES,
  ...DESTINY_GLOSSARY_ENTRIES,
  ...QIMEN_CORE_ENTRIES,
  ...QIMEN_100_PATTERN_ENTRIES,
  ...YUKIM_CORE_ENTRIES,
];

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
