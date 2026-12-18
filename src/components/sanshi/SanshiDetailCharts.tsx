import React from 'react';
import { TermLink } from '../GlossaryShared';
import {
  formatChar,
  formatGanzhi,
  formatGeneralShort,
  formatPair,
  formatQimenToken,
} from '../../engine/sanshi/displayFormat';
import type { SanshiDirectionRow, SanshiTimingDayResult } from '../../engine/sanshi/directionsAndTiming';
import type { ArtVerdict, DomainComparisonRow, QimenAdapterOutput, YukimAdapterOutput } from '../../engine/sanshi/types';
import type { HanjaDisplay } from '../../types/taiyi';

const LUOSHU_GRID = [4, 9, 2, 3, 5, 7, 8, 1, 6];

function verdictColor(v: ArtVerdict | string): { bg: string; fg: string } {
  if (v === '길' || v === '유리') return { bg: '#dcfce7', fg: '#166534' };
  if (v === '흉' || v === '재검토') return { bg: '#fee2e2', fg: '#991b1b' };
  return { bg: '#fef3c7', fg: '#92400e' };
}

export const DomainComparisonMatrix: React.FC<{ rows: DomainComparisonRow[] }> = ({ rows }) => (
  <div style={{ overflowX: 'auto' }}>
    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
      <thead>
        <tr style={{ background: '#f1f5f9', borderBottom: '2px solid #cbd5e1', textAlign: 'left' }}>
          <th style={{ padding: '8px 10px' }}>분석 영역</th>
          <th style={{ padding: '8px 10px', textAlign: 'center' }}>태을(天時)</th>
          <th style={{ padding: '8px 10px', textAlign: 'center' }}>기문(地利)</th>
          <th style={{ padding: '8px 10px', textAlign: 'center' }}>육임(人事)</th>
          <th style={{ padding: '8px 10px', textAlign: 'center' }}>종합</th>
          <th style={{ padding: '8px 10px' }}>판단 근거</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => {
          const tStyle = verdictColor(row.taiyi);
          const qStyle = verdictColor(row.qimen);
          const yStyle = verdictColor(row.yukim);
          const cStyle = verdictColor(row.combined);
          return (
            <tr key={row.domain} style={{ borderBottom: '1px solid #e2e8f0' }}>
              <td style={{ padding: '8px 10px', fontWeight: 700 }}>{row.domain}</td>
              <td style={{ padding: '8px 10px', textAlign: 'center' }}>
                <span style={{ background: tStyle.bg, color: tStyle.fg, padding: '2px 8px', borderRadius: '999px', fontWeight: 700, fontSize: '0.78rem' }}>{row.taiyi}</span>
              </td>
              <td style={{ padding: '8px 10px', textAlign: 'center' }}>
                <span style={{ background: qStyle.bg, color: qStyle.fg, padding: '2px 8px', borderRadius: '999px', fontWeight: 700, fontSize: '0.78rem' }}>{row.qimen}</span>
              </td>
              <td style={{ padding: '8px 10px', textAlign: 'center' }}>
                <span style={{ background: yStyle.bg, color: yStyle.fg, padding: '2px 8px', borderRadius: '999px', fontWeight: 700, fontSize: '0.78rem' }}>{row.yukim}</span>
              </td>
              <td style={{ padding: '8px 10px', textAlign: 'center' }}>
                <span style={{ background: cStyle.bg, color: cStyle.fg, padding: '2px 8px', borderRadius: '999px', fontWeight: 700, fontSize: '0.78rem' }}>{row.combined}</span>
              </td>
              <td style={{ padding: '8px 10px', color: '#475569' }}>{row.note}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  </div>
);

function cleanStem(token: string): string {
  return token.replace('(甲)', '').trim().slice(0, 1);
}

export const QimenNinePalaceGrid: React.FC<{
  qimen: QimenAdapterOutput;
  hanjaMode?: HanjaDisplay;
  onOpenTerm?: (termId: string) => void;
}> = ({
  qimen,
  hanjaMode = 'both',
  onOpenTerm,
}) => (
  <div>
    <div style={{ fontSize: '0.82rem', color: '#475569', marginBottom: '8px' }}>
      <strong>{qimen.board.dun} {qimen.board.guksu}국</strong> · 순수 {formatGanzhi(qimen.board.leaderGanzhi, hanjaMode)} · 대상 {formatGanzhi(qimen.board.targetGanzhi, hanjaMode)} ({qimen.optionsUsed.calendarMode === 'jinjeon' ? '진전력' : '민간력'})
    </div>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '8px' }}>
      {LUOSHU_GRID.map((pId) => {
        const p = qimen.board.palaces[pId];
        const dir = qimen.directions[pId];
        const isBest = pId === qimen.bestDirection.palace;
        const isWorst = pId === qimen.worstDirection.palace;
        const pairId = `qimen_100_${cleanStem(p.heaven)}_${cleanStem(p.earth)}`;
        return (
          <div
            key={pId}
            style={{
              border: isBest ? '2px solid #16a34a' : isWorst ? '2px solid #dc2626' : '1px solid #cbd5e1',
              background: pId === 5 ? '#f8fafc' : dir?.bgHex ?? '#ffffff',
              borderRadius: '8px',
              padding: '8px',
              fontSize: '0.78rem',
              lineHeight: 1.45,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, marginBottom: '4px' }}>
              <span>{formatChar(p.trigram, hanjaMode)}{pId}궁 ({p.directionKo})</span>
              {dir && <span style={{ color: dir.colorHex }}>{dir.grade} {dir.score}</span>}
            </div>
            <div>
              {onOpenTerm ? <TermLink termId="qimen_eight_spirits" label="팔신" onOpenTerm={onOpenTerm} /> : '팔신'}: <strong>{formatQimenToken(p.spirit, hanjaMode)}</strong> ·{' '}
              {onOpenTerm ? <TermLink termId="qimen_nine_stars" label="구성" onOpenTerm={onOpenTerm} /> : '구성'}: {formatQimenToken(p.star, hanjaMode)}
            </div>
            <div>
              {onOpenTerm ? <TermLink termId="qimen_eight_gates" label="팔문" onOpenTerm={onOpenTerm} /> : '팔문'}: <strong>{formatQimenToken(p.gate, hanjaMode)}</strong>
            </div>
            <div>
              {onOpenTerm ? (
                <TermLink
                  termId={pairId}
                  label={`천반 ${formatQimenToken(p.heaven, hanjaMode)} / 지반 ${formatQimenToken(p.earth, hanjaMode)}`}
                  onOpenTerm={onOpenTerm}
                />
              ) : (
                <>천반 {formatQimenToken(p.heaven, hanjaMode)} / 지반 {formatQimenToken(p.earth, hanjaMode)}</>
              )}
            </div>
          </div>
        );
      })}
    </div>
  </div>
);

const TRANS_HEADERS: Array<{ kr: string; hanja: string }> = [
  { kr: '초전', hanja: '初傳' },
  { kr: '중전', hanja: '中傳' },
  { kr: '말전', hanja: '末傳' },
];

const LESSON_HEADERS: Array<{ kr: string; hanja: string }> = [
  { kr: '일과', hanja: '一課' },
  { kr: '이과', hanja: '二課' },
  { kr: '삼과', hanja: '三課' },
  { kr: '사과', hanja: '四課' },
];

export const YukimLessonAndTransmissions: React.FC<{
  yukim: YukimAdapterOutput;
  hanjaMode?: HanjaDisplay;
  onOpenTerm?: (termId: string) => void;
}> = ({ yukim, hanjaMode = 'both', onOpenTerm }) => {
  const plot = yukim.plotResult;
  if (!plot) return null;

  // 천반 지지 H 아래의 지반 지지 E 찾기
  const earthUnderHeaven = (heavenBranch: string): string => {
    const found = Object.values(plot.palaces).find((p) => p.heaven === heavenBranch);
    return found?.earth ?? heavenBranch;
  };

  // 천반 지지 H에 배정된 천장 찾기
  const generalOfHeaven = (heavenBranch: string): string => {
    const e = earthUnderHeaven(heavenBranch);
    const gen = plot.palaces[e]?.general;
    return gen ? formatGeneralShort(gen.name, hanjaMode) : '';
  };

  const dunganOfHeaven = (heavenBranch: string): string => {
    const e = earthUnderHeaven(heavenBranch);
    const d = plot.palaces[e]?.dungan;
    return d ? formatChar(d, hanjaMode) : formatPair('공', '空', hanjaMode, true);
  };

  return (
    <div style={{ border: '1.5px solid #334155', background: '#ffffff', borderRadius: '6px', overflow: 'hidden' }}>
      {/* 상단: 삼전 (초전 | 중전 | 말전) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
        {plot.transmissions.map((t, idx) => {
          const hdr = TRANS_HEADERS[idx] ?? { kr: t.step, hanja: t.step };
          const lowerBranch = earthUnderHeaven(t.branch);
          const upperGen = formatGeneralShort(t.general.name, hanjaMode);
          const lowerGen = generalOfHeaven(lowerBranch);
          const dunganLabel = t.dungan ? formatChar(t.dungan, hanjaMode) : formatPair('공', '空', hanjaMode, true);

          return (
            <div
              key={`${t.step}-${idx}`}
              style={{
                borderRight: idx < 2 ? '1px solid #334155' : 'none',
                borderBottom: '1px solid #334155',
              }}
            >
              <div
                style={{
                  background: '#fde8e8',
                  color: '#b91c1c',
                  fontWeight: 800,
                  fontSize: '0.92rem',
                  textAlign: 'center',
                  padding: '6px 4px',
                  borderBottom: '1.5px solid #ef4444',
                }}
              >
                {formatPair(hdr.kr, hdr.hanja, hanjaMode, true)}
              </div>
              <div
                style={{
                  padding: '10px 8px 12px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '6px',
                  fontSize: '1rem',
                }}
              >
                <div style={{ color: '#6d28d9', fontWeight: 700, fontSize: '0.95rem' }}>{dunganLabel}</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <span style={{ color: '#1d4ed8', fontWeight: 700, minWidth: '28px', textAlign: 'right' }}>
                    {onOpenTerm ? (
                      <TermLink termId={`yukim_gen_${t.general.order}`} label={upperGen} onOpenTerm={onOpenTerm} />
                    ) : (
                      upperGen
                    )}
                  </span>
                  <span style={{ color: '#0f172a', fontWeight: 800, fontSize: '1.08rem', minWidth: '28px', textAlign: 'center' }}>
                    {formatChar(t.branch, hanjaMode)}
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <span style={{ color: '#1d4ed8', fontWeight: 700, minWidth: '28px', textAlign: 'right' }}>{lowerGen}</span>
                  <span style={{ color: '#334155', fontWeight: 700, fontSize: '1.02rem', minWidth: '28px', textAlign: 'center' }}>
                    {formatChar(lowerBranch, hanjaMode)}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* 하단: 사과 (일과 | 이과 | 삼과 | 사과) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}>
        {plot.lessons.map((l, idx) => {
          const hdr = LESSON_HEADERS[idx] ?? { kr: `${l.id}과`, hanja: `${l.id}課` };
          const upperGen = formatGeneralShort(l.general.name, hanjaMode);
          const lowerBranch = l.id === 1 ? earthUnderHeaven(l.upper) : l.lower;
          const lowerGen = generalOfHeaven(lowerBranch);
          const dunganLabel = l.dungan ? formatChar(l.dungan, hanjaMode) : dunganOfHeaven(l.upper);

          return (
            <div
              key={l.id}
              style={{
                borderRight: idx < 3 ? '1px solid #334155' : 'none',
              }}
            >
              <div
                style={{
                  background: '#fde8e8',
                  color: '#b91c1c',
                  fontWeight: 800,
                  fontSize: '0.9rem',
                  textAlign: 'center',
                  padding: '6px 4px',
                  borderBottom: '1.5px solid #3b82f6',
                }}
              >
                {formatPair(hdr.kr, hdr.hanja, hanjaMode, true)}
              </div>
              <div
                style={{
                  padding: '10px 6px 12px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '6px',
                  fontSize: '0.98rem',
                }}
              >
                <div style={{ color: '#6d28d9', fontWeight: 700, fontSize: '0.92rem' }}>{dunganLabel}</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span style={{ color: '#1d4ed8', fontWeight: 700 }}>{upperGen}</span>
                  <span style={{ color: '#0f172a', fontWeight: 800, fontSize: '1.05rem' }}>
                    {formatChar(l.upper, hanjaMode)}
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ color: '#1d4ed8', fontWeight: 700 }}>{lowerGen}</span>
                  {l.id === 1 && (
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        width: '26px',
                        height: '26px',
                        borderRadius: '999px',
                        border: '2px solid #ef4444',
                        color: '#dc2626',
                        fontWeight: 800,
                        fontSize: '0.92rem',
                      }}
                    >
                      {formatChar(plot.meta.dayStem, hanjaMode)}
                    </span>
                  )}
                  <span style={{ color: '#0f172a', fontWeight: 700, fontSize: '1.02rem' }}>
                    {formatChar(lowerBranch, hanjaMode)}
                  </span>
                </div>
                <div style={{ fontSize: '0.72rem', color: l.isHajeoksang || l.isSanggeukha ? '#dc2626' : '#64748b' }}>
                  {l.relationLabel}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const SanshiDirectionTable: React.FC<{ rows: SanshiDirectionRow[] }> = ({ rows }) => (
  <div style={{ overflowX: 'auto' }}>
    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
      <thead>
        <tr style={{ background: '#f1f5f9', borderBottom: '2px solid #cbd5e1', textAlign: 'left' }}>
          <th style={{ padding: '7px 8px' }}>방위 (궁)</th>
          <th style={{ padding: '7px 8px', textAlign: 'center' }}>기문 점수</th>
          <th style={{ padding: '7px 8px', textAlign: 'center' }}>육임 방위</th>
          <th style={{ padding: '7px 8px' }}>태을 배치</th>
          <th style={{ padding: '7px 8px', textAlign: 'center' }}>통합</th>
          <th style={{ padding: '7px 8px', textAlign: 'center' }}>판정</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => {
          const badgeStyle =
            r.consensus === '공통 길방'
              ? { bg: '#dcfce7', fg: '#166534' }
              : r.consensus === '주의·회피'
                ? { bg: '#fee2e2', fg: '#991b1b' }
                : { bg: '#fef3c7', fg: '#92400e' };
          return (
            <tr key={r.palace} style={{ borderBottom: '1px solid #e2e8f0' }}>
              <td style={{ padding: '7px 8px', fontWeight: 700 }}>{r.directionKo} ({r.trigram}{r.palace}궁)</td>
              <td style={{ padding: '7px 8px', textAlign: 'center' }}>{r.qimenGrade} ({r.qimenScore})</td>
              <td style={{ padding: '7px 8px', textAlign: 'center' }}>{r.yukimBranches}: {r.yukimLabel} ({r.yukimAvgScore})</td>
              <td style={{ padding: '7px 8px', color: '#475569' }}>{r.taiyiMarkers.join(', ') || '-'}</td>
              <td style={{ padding: '7px 8px', textAlign: 'center', fontWeight: 800 }}>{r.combinedScore}</td>
              <td style={{ padding: '7px 8px', textAlign: 'center' }}>
                <span style={{ background: badgeStyle.bg, color: badgeStyle.fg, padding: '2px 8px', borderRadius: '999px', fontSize: '0.75rem', fontWeight: 700 }}>
                  {r.consensus}
                </span>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  </div>
);

export const SanshiTimingScannerTable: React.FC<{ days: SanshiTimingDayResult[] }> = ({ days }) => (
  <div style={{ overflowX: 'auto' }}>
    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
      <thead>
        <tr style={{ background: '#f1f5f9', borderBottom: '2px solid #cbd5e1', textAlign: 'left' }}>
          <th style={{ padding: '7px 8px' }}>일자</th>
          <th style={{ padding: '7px 8px', textAlign: 'center' }}>일진</th>
          <th style={{ padding: '7px 8px', textAlign: 'center' }}>태을·기문·육임</th>
          <th style={{ padding: '7px 8px' }}>조합 판정</th>
          <th style={{ padding: '7px 8px', textAlign: 'center' }}>통합점수</th>
        </tr>
      </thead>
      <tbody>
        {days.map((d) => (
          <tr key={d.dateStr} style={{ borderBottom: '1px solid #e2e8f0' }}>
            <td style={{ padding: '7px 8px', fontWeight: 700 }}>{d.dateStr}</td>
            <td style={{ padding: '7px 8px', textAlign: 'center' }}>{d.dayGanzhi}</td>
            <td style={{ padding: '7px 8px', textAlign: 'center' }}>{d.taiyiVerdict} · {d.qimenVerdict} · {d.yukimVerdict}</td>
            <td style={{ padding: '7px 8px' }}>{d.combinationCode} ({d.overallVerdict})</td>
            <td style={{ padding: '7px 8px', textAlign: 'center', fontWeight: 800, color: d.compositeScore >= 65 ? '#15803d' : d.compositeScore < 45 ? '#dc2626' : '#0f172a' }}>
              {d.compositeScore}점
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);
