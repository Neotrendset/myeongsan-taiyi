import React from 'react';
import type { SanshiDirectionRow, SanshiTimingDayResult } from '../../engine/sanshi/directionsAndTiming';
import type { ArtVerdict, DomainComparisonRow, QimenAdapterOutput, YukimAdapterOutput } from '../../engine/sanshi/types';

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

export const QimenNinePalaceGrid: React.FC<{ qimen: QimenAdapterOutput }> = ({ qimen }) => (
  <div>
    <div style={{ fontSize: '0.82rem', color: '#475569', marginBottom: '8px' }}>
      <strong>{qimen.board.dun} {qimen.board.guksu}국</strong> · 순수 {qimen.board.leaderGanzhi} · 대상 {qimen.board.targetGanzhi} ({qimen.optionsUsed.calendarMode === 'jinjeon' ? '진전력' : '민간력'})
    </div>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '8px' }}>
      {LUOSHU_GRID.map((pId) => {
        const p = qimen.board.palaces[pId];
        const dir = qimen.directions[pId];
        const isBest = pId === qimen.bestDirection.palace;
        const isWorst = pId === qimen.worstDirection.palace;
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
              <span>{p.trigram}{pId}궁 ({p.directionKo})</span>
              {dir && <span style={{ color: dir.colorHex }}>{dir.grade} {dir.score}</span>}
            </div>
            <div>팔신: <strong>{p.spirit ?? '-'}</strong> · 구성: {p.star}</div>
            <div>팔문: <strong>{p.gate ?? '-'}</strong></div>
            <div>천반 {p.heaven} / 지반 {p.earth}</div>
          </div>
        );
      })}
    </div>
  </div>
);

export const YukimLessonAndTransmissions: React.FC<{ yukim: YukimAdapterOutput }> = ({ yukim }) => {
  const plot = yukim.plotResult;
  if (!plot) return null;

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '12px' }}>
      <div style={{ border: '1px solid #cbd5e1', borderRadius: '8px', padding: '10px', background: '#ffffff' }}>
        <div style={{ fontWeight: 700, fontSize: '0.84rem', marginBottom: '6px' }}>삼전 (三傳) · {plot.classInfo.key}</div>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
          <thead>
            <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
              <th style={{ padding: '4px 6px', textAlign: 'left' }}>전</th>
              <th style={{ padding: '4px 6px', textAlign: 'left' }}>지지</th>
              <th style={{ padding: '4px 6px', textAlign: 'left' }}>십이천장</th>
              <th style={{ padding: '4px 6px', textAlign: 'left' }}>둔간</th>
            </tr>
          </thead>
          <tbody>
            {plot.transmissions.map((t, idx) => (
              <tr key={`${t.step}-${idx}`} style={{ borderBottom: '1px solid #f1f5f9' }}>
                <td style={{ padding: '5px 6px', fontWeight: 700 }}>{t.step}</td>
                <td style={{ padding: '5px 6px' }}>{t.branch}{t.dungan === null ? ' (공망)' : ''}</td>
                <td style={{ padding: '5px 6px' }}>{t.general.name}</td>
                <td style={{ padding: '5px 6px' }}>{t.dungan ?? '공망'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div style={{ border: '1px solid #cbd5e1', borderRadius: '8px', padding: '10px', background: '#ffffff' }}>
        <div style={{ fontWeight: 700, fontSize: '0.84rem', marginBottom: '6px' }}>사과 (四課) · 상신 / 하신</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '6px', textAlign: 'center', fontSize: '0.8rem' }}>
          {[...plot.lessons].reverse().map((l) => (
            <div key={l.id} style={{ border: '1px solid #e2e8f0', borderRadius: '6px', padding: '6px 4px', background: '#f8fafc' }}>
              <div style={{ fontSize: '0.72rem', color: '#64748b' }}>{l.id}과</div>
              <div style={{ fontSize: '0.72rem', color: '#15803d' }}>{l.general.name}</div>
              <div style={{ fontWeight: 800, fontSize: '0.95rem' }}>{l.upper}</div>
              <div style={{ borderTop: '1px dashed #cbd5e1', margin: '3px 0' }} />
              <div style={{ fontWeight: 700 }}>{l.lower}</div>
              <div style={{ fontSize: '0.7rem', color: l.isHajeoksang || l.isSanggeukha ? '#dc2626' : '#64748b' }}>{l.relationLabel}</div>
            </div>
          ))}
        </div>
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
