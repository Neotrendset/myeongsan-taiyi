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
    <div style={{ fontSize: '0.82rem', color: '#475569', marginBottom: '6px' }}>
      <strong>{qimen.board.dun} {qimen.board.guksu}국</strong> · 순수 {formatGanzhi(qimen.board.leaderGanzhi, hanjaMode)} · 대상 {formatGanzhi(qimen.board.targetGanzhi, hanjaMode)} ({qimen.optionsUsed.calendarMode === 'jinjeon' ? '진전력' : '민간력'})
    </div>
    <div style={{ fontSize: '0.78rem', color: '#475569', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '6px', padding: '7px 10px', marginBottom: '10px', lineHeight: 1.5 }}>
      <strong>9궁 읽는 법:</strong> 남쪽(離9궁)이 위, 북쪽(坎1궁)이 아래인 낙서(洛書) 배치입니다. 각 궁의 <strong>팔문·구성·팔신</strong>과 <strong>천반×지반 백격(百格)</strong>, 공망·문박·입묘 상태를 종합해 방위 점수를 산출합니다. (초록 테두리: 최길방 · 빨강 테두리: 최흉방)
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
              {onOpenTerm ? <TermLink termId="qimen_eight_spirits" label="팔신" onOpenTerm={onOpenTerm} /> : '팔신'}:{' '}
              <strong>
                {onOpenTerm && p.spirit ? (
                  <TermLink termId={`qimen_spirit_${p.spirit}`} label={formatQimenToken(p.spirit, hanjaMode)} onOpenTerm={onOpenTerm} />
                ) : (
                  formatQimenToken(p.spirit, hanjaMode)
                )}
              </strong>{' '}
              · {onOpenTerm ? <TermLink termId="qimen_nine_stars" label="구성" onOpenTerm={onOpenTerm} /> : '구성'}:{' '}
              {onOpenTerm ? (
                <TermLink termId={`qimen_star_${p.star}`} label={formatQimenToken(p.star, hanjaMode)} onOpenTerm={onOpenTerm} />
              ) : (
                formatQimenToken(p.star, hanjaMode)
              )}
            </div>
            <div>
              {onOpenTerm ? <TermLink termId="qimen_eight_gates" label="팔문" onOpenTerm={onOpenTerm} /> : '팔문'}:{' '}
              <strong>
                {onOpenTerm && p.gate ? (
                  <TermLink termId={`qimen_gate_${p.gate}`} label={formatQimenToken(p.gate, hanjaMode)} onOpenTerm={onOpenTerm} />
                ) : (
                  formatQimenToken(p.gate, hanjaMode)
                )}
              </strong>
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
            {pId === 5 ? (
              <div style={{ marginTop: '4px', fontSize: '0.73rem', color: '#64748b' }}>
                중궁(中宮)은 {qimen.board.dun === '양둔' ? '곤2궁' : '간8궁'}으로 기궁(寄宮)해 함께 봅니다.
              </div>
            ) : dir && (
              <div style={{ marginTop: '5px', paddingTop: '5px', borderTop: '1px dashed rgba(148,163,184,0.45)', fontSize: '0.73rem', color: '#334155' }}>
                {dir.stemPairName && (
                  <div>
                    <strong>백격:</strong>{' '}
                    {onOpenTerm ? (
                      <TermLink termId={pairId} label={dir.stemPairName} onOpenTerm={onOpenTerm} />
                    ) : (
                      dir.stemPairName
                    )}
                    {dir.stemPairGrade ? ` (${dir.stemPairGrade})` : ''}
                    {dir.hexagramName ? ` · ${dir.hexagramName}` : ''}
                  </div>
                )}
                {dir.palaceStates.length > 0 && (
                  <div style={{ color: '#b91c1c', fontWeight: 700 }}>
                    주의 상태: {dir.palaceStates.join(' · ')}
                  </div>
                )}
                {(dir.humanAffairDesc || dir.summary) && (
                  <div style={{ color: '#475569', marginTop: '2px' }}>
                    {dir.humanAffairDesc || dir.summary}
                  </div>
                )}
              </div>
            )}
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
  const generalOfHeaven = (heavenBranch: string): { label: string; order: number | null } => {
    const e = earthUnderHeaven(heavenBranch);
    const gen = plot.palaces[e]?.general;
    return gen ? { label: formatGeneralShort(gen.name, hanjaMode), order: gen.order } : { label: '', order: null };
  };

  const renderGenLink = (label: string, order: number | null) => {
    if (onOpenTerm && order !== null && label) {
      return <TermLink termId={`yukim_gen_${order}`} label={label} onOpenTerm={onOpenTerm} />;
    }
    return label;
  };

  const dunganOfHeaven = (heavenBranch: string): string => {
    const e = earthUnderHeaven(heavenBranch);
    const d = plot.palaces[e]?.dungan;
    return d ? formatChar(d, hanjaMode) : formatPair('공', '空', hanjaMode, true);
  };

  return (
    <div>
    <div style={{ border: '1.5px solid #334155', background: '#ffffff', borderRadius: '6px', overflow: 'hidden' }}>
      {/* 상단: 삼전 (초전 | 중전 | 말전) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
        {plot.transmissions.map((t, idx) => {
          const hdr = TRANS_HEADERS[idx] ?? { kr: t.step, hanja: t.step };
          const lowerBranch = earthUnderHeaven(t.branch);
          const upperGen = formatGeneralShort(t.general.name, hanjaMode);
          const lowerGen = generalOfHeaven(lowerBranch);
          const dunganLabel = t.dungan ? formatChar(t.dungan, hanjaMode) : formatPair('공', '空', hanjaMode, true);
          const isGongmang = t.dungan === null || plot.meta.gongmangBranches.includes(t.branch);

          return (
            <div
              key={`${t.step}-${idx}`}
              style={{
                borderRight: idx < 2 ? '1px solid #334155' : 'none',
                borderBottom: '1px solid #334155',
                background: isGongmang ? '#fef2f2' : '#ffffff',
                boxShadow: isGongmang ? 'inset 0 0 0 2px #dc2626' : undefined,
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
                {onOpenTerm ? (
                  <TermLink termId={`yukim_trans_${idx}`} label={formatPair(hdr.kr, hdr.hanja, hanjaMode, true)} onOpenTerm={onOpenTerm} />
                ) : (
                  formatPair(hdr.kr, hdr.hanja, hanjaMode, true)
                )}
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
                <div style={{ color: isGongmang ? '#b91c1c' : '#6d28d9', fontWeight: 700, fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <span>{dunganLabel}</span>
                  {isGongmang && (
                    <span style={{ fontSize: '0.66rem', background: '#fee2e2', color: '#b91c1c', padding: '0 4px', borderRadius: '4px', fontWeight: 700 }}>
                      공망
                    </span>
                  )}
                </div>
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
                  <span style={{ color: '#1d4ed8', fontWeight: 700, minWidth: '28px', textAlign: 'right' }}>
                    {renderGenLink(lowerGen.label, lowerGen.order)}
                  </span>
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
          const isGongmang = l.dungan === null || plot.meta.gongmangBranches.includes(l.upper);

          return (
            <div
              key={l.id}
              style={{
                borderRight: idx < 3 ? '1px solid #334155' : 'none',
                background: isGongmang ? '#fef2f2' : '#ffffff',
                boxShadow: isGongmang ? 'inset 0 0 0 2px #dc2626' : undefined,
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
                {onOpenTerm ? (
                  <TermLink termId={`yukim_lesson_${l.id}`} label={formatPair(hdr.kr, hdr.hanja, hanjaMode, true)} onOpenTerm={onOpenTerm} />
                ) : (
                  formatPair(hdr.kr, hdr.hanja, hanjaMode, true)
                )}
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
                <div style={{ color: isGongmang ? '#b91c1c' : '#6d28d9', fontWeight: 700, fontSize: '0.92rem', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <span>{dunganLabel}</span>
                  {isGongmang && (
                    <span style={{ fontSize: '0.64rem', background: '#fee2e2', color: '#b91c1c', padding: '0 4px', borderRadius: '4px', fontWeight: 700 }}>
                      공망
                    </span>
                  )}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span style={{ color: '#1d4ed8', fontWeight: 700 }}>
                    {renderGenLink(upperGen, l.general.order)}
                  </span>
                  <span style={{ color: '#0f172a', fontWeight: 800, fontSize: '1.05rem' }}>
                    {formatChar(l.upper, hanjaMode)}
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ color: '#1d4ed8', fontWeight: 700 }}>
                    {renderGenLink(lowerGen.label, lowerGen.order)}
                  </span>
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
                  {onOpenTerm ? (
                    <TermLink
                      termId={l.isHajeoksang ? 'yukim_rel_hajeok' : l.isSanggeukha ? 'yukim_rel_sanggeuk' : 'yukim_rel_bihwa'}
                      label={l.relationLabel}
                      onOpenTerm={onOpenTerm}
                    />
                  ) : (
                    l.relationLabel
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>

    {/* 육임 삼전·사과 해단 설명 */}
    <div style={{ marginTop: '10px', background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '8px', padding: '12px', fontSize: '0.8rem', lineHeight: 1.6, color: '#1e293b' }}>
      <div style={{ fontWeight: 700, color: '#15803d', marginBottom: '6px' }}>
        육임 삼전·사과 해단 설명 · {plot.classInfo.name ?? plot.classInfo.key}
        {plot.classInfo.subType ? ` (${plot.classInfo.subType})` : ''}
      </div>
      {plot.classInfo.meaning && (
        <div style={{ marginBottom: '6px', color: '#334155' }}>
          <strong>과체 의미:</strong> {plot.classInfo.meaning}
        </div>
      )}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '8px', marginBottom: '6px' }}>
        {plot.transmissions.map((t, i) => {
          const stageRole = i === 0 ? '발단(시작)' : i === 1 ? '과정(전개)' : '결말(결과)';
          return (
            <div key={`${t.step}-${i}`} style={{ background: '#ffffff', border: '1px solid #dcfce7', borderRadius: '6px', padding: '7px 9px' }}>
              <div style={{ fontWeight: 700 }}>
                {onOpenTerm ? <TermLink termId={`yukim_trans_${i}`} label={t.step} onOpenTerm={onOpenTerm} /> : t.step} · {stageRole}: {formatChar(t.branch, hanjaMode)} (
                {onOpenTerm ? <TermLink termId={`yukim_gen_${t.general.order}`} label={t.general.name} onOpenTerm={onOpenTerm} /> : t.general.name} · {t.general.auspicious ? '길장' : '흉장'})
              </div>
              <div style={{ fontSize: '0.76rem', color: '#475569' }}>
                키워드: {t.general.keywords.join(' · ')}
                {t.dungan === null ? ' · 공망(空亡: 지연/실속 주의)' : ` · 둔간 ${formatChar(t.dungan, hanjaMode)}`}
              </div>
            </div>
          );
        })}
      </div>
      <div style={{ fontSize: '0.78rem', color: '#334155' }}>
        <div>
          <strong>사과(四課) 구조:</strong> 1·2과는 <strong>나(주체·일간)</strong>의 외면/내면({plot.interpretation.l1VsL2.primary}), 3·4과는 <strong>상대·환경(일지)</strong>의 외면/내면({plot.interpretation.l3VsL4.primary})을 나타냅니다.
        </div>
        <div>
          <strong>귀계문(1과↔말전):</strong> {plot.interpretation.l1VsMaljeon.primary} · 계절 왕쇠(1과 {plot.interpretation.lesson1Seasonal} / 말전 {plot.interpretation.maljeonSeasonal})
        </div>
        {plot.interpretation.specialOverrides.filter((s) => s.triggered).map((s) => (
          <div key={s.name} style={{ color: '#b45309', marginTop: '2px' }}>
            <strong>{s.name}:</strong> {s.reason}
          </div>
        ))}
      </div>

      {/* 정단팔문 · 5대 신살 · 육임 방위 선길 */}
      <div style={{ marginTop: '8px', paddingTop: '8px', borderTop: '1px dashed #86efac', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '8px', fontSize: '0.76rem' }}>
        <div style={{ background: '#ffffff', border: '1px solid #dcfce7', borderRadius: '6px', padding: '7px 9px' }}>
          <div style={{ fontWeight: 700, color: '#15803d', marginBottom: '4px' }}>정단팔문 · 6대 생극 지표</div>
          <div>• 직사/내면(1↔2과): {plot.interpretation.l1VsL2.primary}</div>
          <div>• 상대/내면(3↔4과): {plot.interpretation.l3VsL4.primary}</div>
          <div>• 외사(1↔3과): {plot.interpretation.l1VsL3.primary}</div>
          <div>• 발단/이역(초↔중↔말): {plot.interpretation.choVsJung.primary} / {plot.interpretation.jungVsMal.primary}</div>
        </div>
        <div style={{ background: '#ffffff', border: '1px solid #dcfce7', borderRadius: '6px', padding: '7px 9px' }}>
          <div style={{ fontWeight: 700, color: '#15803d', marginBottom: '4px' }}>5대 신살 · 육임 방위 선길 TOP 4</div>
          <div>
            • 공망: {plot.meta.gongmangBranches.join('·')} · 병부 {formatChar(plot.meta.byeongbuBranch, hanjaMode)} · 파쇄 {formatChar(plot.meta.paswaeBranch, hanjaMode)} · 월염 {formatChar(plot.meta.wolyeomBranch, hanjaMode)}
          </div>
          <div style={{ marginTop: '3px', color: '#334155' }}>
            • 선길 방위:{' '}
            {[...plot.directionalAnalysis]
              .sort((a, b) => b.totalScore - a.totalScore)
              .slice(0, 4)
              .map((d) => `${d.direction}(${formatChar(d.earth, hanjaMode)}·${d.grade}${d.totalScore})`)
              .join(' > ')}
          </div>
        </div>
      </div>
    </div>

    {/* 천지반 12궁 4×4 외곽 명반 */}
    <div style={{ marginTop: '12px' }}>
      <div style={{ fontWeight: 700, fontSize: '0.84rem', color: '#1e293b', marginBottom: '6px' }}>
        육임 천지반 12궁 (4×4 명반) · {plot.meta.isDaytime ? '주간(낮 귀인)' : '야간(밤 귀인)'}
        {yukim.birthMeta && (
          <span style={{ marginLeft: '8px', fontWeight: 600, fontSize: '0.78rem', color: '#0369a1' }}>
            · 본명 {formatChar(yukim.birthMeta.nyeonmyeong, hanjaMode)} · {yukim.birthMeta.age}세 행년 {yukim.birthMeta.haengnyeonGanzhi}
          </span>
        )}
      </div>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
          gridTemplateRows: 'repeat(4, auto)',
          gap: '4px',
          background: '#e2e8f0',
          padding: '4px',
          borderRadius: '8px',
          border: '1.5px solid #334155',
        }}
      >
        {(
          [
            { branch: '巳', col: 1, row: 1 },
            { branch: '午', col: 2, row: 1 },
            { branch: '未', col: 3, row: 1 },
            { branch: '申', col: 4, row: 1 },
            { branch: '酉', col: 4, row: 2 },
            { branch: '戌', col: 4, row: 3 },
            { branch: '亥', col: 4, row: 4 },
            { branch: '子', col: 3, row: 4 },
            { branch: '丑', col: 2, row: 4 },
            { branch: '寅', col: 1, row: 4 },
            { branch: '卯', col: 1, row: 3 },
            { branch: '辰', col: 1, row: 2 },
          ] as const
        ).map(({ branch, col, row }) => {
          const p = plot.palaces[branch];
          if (!p) return null;
          const isJeomsi = branch === plot.meta.jeomsi;
          const isBonmyeong = yukim.birthMeta?.nyeonmyeong === branch;
          const isHaengnyeon = yukim.birthMeta?.haengnyeonBranch === branch;
          const genLabel = formatGeneralShort(p.general.name, hanjaMode);
          return (
            <div
              key={branch}
              style={{
                gridColumn: col,
                gridRow: row,
                background: isJeomsi ? '#fef9c3' : p.isGongmang ? '#fef2f2' : '#ffffff',
                borderRadius: '6px',
                padding: '5px 6px',
                border: p.isGongmang ? '2px solid #dc2626' : isJeomsi ? '1.5px solid #ca8a04' : '1px solid #cbd5e1',
                boxShadow: p.isGongmang && isJeomsi ? 'inset 0 0 0 1px #ca8a04' : undefined,
                fontSize: '0.73rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '2px',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '2px', flexWrap: 'wrap' }}>
                <span style={{ color: '#6d28d9', fontWeight: 700 }}>
                  {p.dungan ? formatChar(p.dungan, hanjaMode) : '◯'}
                </span>
                <span style={{ color: '#1d4ed8', fontWeight: 700 }}>
                  {renderGenLink(genLabel, p.general.order)}
                </span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1px', lineHeight: 1.25 }}>
                <span style={{ fontWeight: 800, fontSize: '0.84rem', color: '#0f172a', wordBreak: 'keep-all' }}>
                  천 {formatChar(p.heaven, hanjaMode)}
                </span>
                <span style={{ fontWeight: 600, fontSize: '0.73rem', color: '#475569', wordBreak: 'keep-all' }}>
                  지 {formatChar(p.earth, hanjaMode)}
                </span>
              </div>
              <div style={{ display: 'flex', gap: '3px', flexWrap: 'wrap', alignItems: 'center' }}>
                {isJeomsi && <span style={{ fontSize: '0.64rem', background: '#fef08a', color: '#854d0e', padding: '0 4px', borderRadius: '4px', fontWeight: 700 }}>點時</span>}
                {isBonmyeong && <span style={{ fontSize: '0.64rem', background: '#dbeafe', color: '#1e40af', padding: '0 4px', borderRadius: '4px', fontWeight: 700 }}>本命</span>}
                {isHaengnyeon && <span style={{ fontSize: '0.64rem', background: '#dcfce7', color: '#166534', padding: '0 4px', borderRadius: '4px', fontWeight: 700 }}>行年</span>}
                {p.isGongmang && <span style={{ fontSize: '0.64rem', background: '#fee2e2', color: '#b91c1c', padding: '0 4px', borderRadius: '4px', fontWeight: 700 }}>공망</span>}
              </div>
            </div>
          );
        })}

        {/* 중앙 2×2 요약 박스 */}
        <div
          style={{
            gridColumn: '2 / 4',
            gridRow: '2 / 4',
            background: '#faf7f0',
            borderRadius: '6px',
            border: '1px solid #d6cbb5',
            padding: '10px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
            textAlign: 'center',
            gap: '4px',
            fontSize: '0.78rem',
            color: '#1e293b',
          }}
        >
          <div style={{ fontWeight: 800, fontSize: '0.9rem', color: '#9e2a2b' }}>
            {plot.classInfo.key} {plot.classInfo.hanja ? `(${plot.classInfo.hanja})` : ''}
          </div>
          <div>
            월장 <strong>{formatChar(plot.meta.woljang, hanjaMode)}</strong> · 점시 <strong>{formatChar(plot.meta.jeomsi, hanjaMode)}</strong>
          </div>
          <div style={{ fontSize: '0.74rem', color: '#475569' }}>
            순수 {plot.meta.sunsu} · 순공망 {plot.meta.gongmangBranches.join('·')}
          </div>
          <div style={{ fontSize: '0.74rem', color: '#475569' }}>
            병부 {formatChar(plot.meta.byeongbuBranch, hanjaMode)} · 파쇄 {formatChar(plot.meta.paswaeBranch, hanjaMode)} · 월염 {formatChar(plot.meta.wolyeomBranch, hanjaMode)}
          </div>
        </div>
      </div>
    </div>
  </div>
  );
};

const PALACE_COMPASS_ANGLE: Record<number, number> = {
  1: 0,    // 북
  8: 45,   // 북동
  3: 90,   // 동
  4: 135,  // 남동
  9: 180,  // 남
  2: 225,  // 남서
  7: 270,  // 서
  6: 315,  // 북서
};

function wedgePath(cx: number, cy: number, rInner: number, rOuter: number, centerDeg: number): string {
  const startRad = ((centerDeg - 22.5 - 90) * Math.PI) / 180;
  const endRad = ((centerDeg + 22.5 - 90) * Math.PI) / 180;
  const x1 = cx + rOuter * Math.cos(startRad);
  const y1 = cy + rOuter * Math.sin(startRad);
  const x2 = cx + rOuter * Math.cos(endRad);
  const y2 = cy + rOuter * Math.sin(endRad);
  const x3 = cx + rInner * Math.cos(endRad);
  const y3 = cy + rInner * Math.sin(endRad);
  const x4 = cx + rInner * Math.cos(startRad);
  const y4 = cy + rInner * Math.sin(startRad);
  return `M ${x1} ${y1} A ${rOuter} ${rOuter} 0 0 1 ${x2} ${y2} L ${x3} ${y3} A ${rInner} ${rInner} 0 0 0 ${x4} ${y4} Z`;
}

export const SanshiCompassSvg: React.FC<{ rows: SanshiDirectionRow[] }> = ({ rows }) => {
  const cx = 140;
  const cy = 140;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' }}>
      <svg width={280} height={280} viewBox="0 0 280 280" role="img" aria-label="삼식 통합 8방위 나침반">
        {rows.map((r) => {
          const deg = PALACE_COMPASS_ANGLE[r.palace] ?? 0;
          const fill =
            r.consensus === '공통 길방'
              ? '#dcfce7'
              : r.consensus === '주의·회피'
                ? '#fee2e2'
                : '#fef3c7';
          const stroke =
            r.consensus === '공통 길방'
              ? '#16a34a'
              : r.consensus === '주의·회피'
                ? '#dc2626'
                : '#d97706';
          const labelRad = ((deg - 90) * Math.PI) / 180;
          const lx = cx + 88 * Math.cos(labelRad);
          const ly = cy + 88 * Math.sin(labelRad);
          return (
            <g key={r.palace}>
              <path d={wedgePath(cx, cy, 42, 128, deg)} fill={fill} stroke={stroke} strokeWidth={1.2} />
              <text x={lx} y={ly - 5} textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">
                {r.directionKo}
              </text>
              <text x={lx} y={ly + 9} textAnchor="middle" fontSize="10" fontWeight="700" fill={stroke}>
                {r.combinedScore}점
              </text>
              {r.taiyiMarkers.length > 0 && (
                <text x={lx} y={ly + 20} textAnchor="middle" fontSize="8.5" fill="#9e2a2b">
                  {r.taiyiMarkers[0]}
                </text>
              )}
            </g>
          );
        })}
        <circle cx={cx} cy={cy} r={40} fill="#ffffff" stroke="#94a3b8" strokeWidth={1.2} />
        <text x={cx} y={cy - 4} textAnchor="middle" fontSize="11" fontWeight="800" fill="#0f172a">
          삼식 방위
        </text>
        <text x={cx} y={cy + 11} textAnchor="middle" fontSize="9.5" fill="#64748b">
          N(북) ↑
        </text>
      </svg>
      <div style={{ display: 'flex', gap: '12px', fontSize: '0.75rem', color: '#475569' }}>
        <span><strong style={{ color: '#16a34a' }}>●</strong> 공통 길방</span>
        <span><strong style={{ color: '#d97706' }}>●</strong> 조건부 길방</span>
        <span><strong style={{ color: '#dc2626' }}>●</strong> 주의·회피</span>
      </div>
    </div>
  );
};

export const SanshiDirectionTable: React.FC<{ rows: SanshiDirectionRow[] }> = ({ rows }) => (
  <div style={{ overflowX: 'auto' }}>
    <table style={{ width: '100%', minWidth: '480px', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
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
                <span style={{ background: badgeStyle.bg, color: badgeStyle.fg, padding: '2px 8px', borderRadius: '999px', fontSize: '0.75rem', fontWeight: 700, whiteSpace: 'nowrap', display: 'inline-block' }}>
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

export const SanshiTimingScannerTable: React.FC<{ days: SanshiTimingDayResult[] }> = ({ days }) => {
  const topDates = new Set(
    [...days]
      .sort((a, b) => b.compositeScore - a.compositeScore)
      .slice(0, 3)
      .map((d) => d.dateStr)
  );

  return (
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
          {days.map((d) => {
            const isTop = topDates.has(d.dateStr);
            return (
              <tr key={d.dateStr} style={{ borderBottom: '1px solid #e2e8f0', background: isTop ? '#f0fdf4' : undefined }}>
                <td style={{ padding: '7px 8px', fontWeight: 700 }}>
                  {d.dateStr}{' '}
                  {isTop && (
                    <span style={{ background: '#dcfce7', color: '#166534', fontSize: '0.7rem', padding: '1px 6px', borderRadius: '999px', marginLeft: '4px' }}>
                      추천 길일
                    </span>
                  )}
                </td>
                <td style={{ padding: '7px 8px', textAlign: 'center' }}>{d.dayGanzhi}</td>
                <td style={{ padding: '7px 8px', textAlign: 'center' }}>{d.taiyiVerdict} · {d.qimenVerdict} · {d.yukimVerdict}</td>
                <td style={{ padding: '7px 8px' }}>{d.combinationCode} ({d.overallVerdict})</td>
                <td style={{ padding: '7px 8px', textAlign: 'center', fontWeight: 800, color: d.compositeScore >= 65 ? '#15803d' : d.compositeScore < 45 ? '#dc2626' : '#0f172a' }}>
                  {d.compositeScore}점
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
