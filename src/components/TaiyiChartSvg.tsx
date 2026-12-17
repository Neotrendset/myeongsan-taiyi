import React from 'react';
import { getPalaceInfo, GRID_ORDER, SIXTEEN_SPIRITS } from '../engine/math';
import type { HanjaDisplay, RuleTrace, TaiyiChartResult } from '../types/taiyi';

export interface LocationInspection {
  title: string;
  items: Array<{ label: string; role: string; grade?: string; trace?: RuleTrace }>;
}

interface TaiyiChartSvgProps {
  chart: TaiyiChartResult;
  onSelectTrace: (trace: RuleTrace) => void;
  onInspectLocation?: (inspection: LocationInspection) => void;
}

function formatLabel(kr: string, hanja: string, mode: HanjaDisplay): string {
  if (mode === 'kr') return kr;
  if (mode === 'hanja') return hanja;
  return `${kr}(${hanja})`;
}

const GENERAL_HANJA: Record<string, string> = {
  주장: '主將',
  주참: '主參',
  객장: '客將',
  객참: '客參',
};

export const TaiyiChartSvg: React.FC<TaiyiChartSvgProps> = ({ chart, onSelectTrace, onInspectLocation }) => {
  const { input, taiyiPalace, spirits, counts, gates } = chart;
  const orientation = input.orientation;
  const hanjaMode = input.hanjaDisplay;

  const gridPalaces = orientation === 'southTop' ? GRID_ORDER.southTop : GRID_ORDER.northTop;

  // 740x740 viewBox with ~2x larger typography for high legibility on desktop and mobile
  const size = 740;
  const cx = size / 2;
  const cy = size / 2;
  const outerR = 336;
  const midR = 230;
  const gridHalf = 160;
  const cellSize = (gridHalf * 2) / 3;

  const spiritsByOrder: Record<number, typeof spirits> = {};
  for (const sp of spirits) {
    if (!spiritsByOrder[sp.spiritOrder]) spiritsByOrder[sp.spiritOrder] = [];
    spiritsByOrder[sp.spiritOrder].push(sp);
  }

  return (
    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <svg
        viewBox={`0 0 ${size} ${size}`}
        style={{ width: '100%', maxWidth: '700px', height: 'auto', userSelect: 'none' }}
        role="img"
        aria-label="태을신수 구궁 및 십육신 명반"
      >
        <circle cx={cx} cy={cy} r={outerR} fill="#fcfaf5" stroke="#8c7a5b" strokeWidth="2.5" />
        <circle cx={cx} cy={cy} r={midR} fill="#f7f2e7" stroke="#b8a88a" strokeWidth="1.5" />

        {/* 16-Spirit Outer Ring Sectors */}
        {SIXTEEN_SPIRITS.map((sp, idx) => {
          const baseAngleDeg = orientation === 'southTop' ? sp.angleDeg - 90 : sp.angleDeg + 90;
          const stepDeg = 22.5;
          const a1 = ((baseAngleDeg - stepDeg / 2) * Math.PI) / 180;
          const a2 = ((baseAngleDeg + stepDeg / 2) * Math.PI) / 180;
          const aMid = (baseAngleDeg * Math.PI) / 180;

          const x1 = cx + outerR * Math.cos(a1);
          const y1 = cy + outerR * Math.sin(a1);
          const x2 = cx + midR * Math.cos(a1);
          const y2 = cy + midR * Math.sin(a1);

          const textR = (outerR + midR) / 2 + 17;
          const tx = cx + textR * Math.cos(aMid);
          const ty = cy + textR * Math.sin(aMid);

          const badgeR = (outerR + midR) / 2 - 26;
          const bx = cx + badgeR * Math.cos(aMid);
          const by = cy + badgeR * Math.sin(aMid);

          const placed = spiritsByOrder[sp.order] ?? [];
          const hasMajor = placed.some((p) => p.id === 'wenchang' || p.id === 'shiji' || p.id === 'dingmu');

          const x1b = cx + outerR * Math.cos(a2);
          const y1b = cy + outerR * Math.sin(a2);
          const x2b = cx + midR * Math.cos(a2);
          const y2b = cy + midR * Math.sin(a2);

          const sectorPath = [
            `M ${x2} ${y2}`,
            `L ${x1} ${y1}`,
            `A ${outerR} ${outerR} 0 0 1 ${x1b} ${y1b}`,
            `L ${x2b} ${y2b}`,
            `A ${midR} ${midR} 0 0 0 ${x2} ${y2}`,
            'Z',
          ].join(' ');

          const posLabel =
            hanjaMode === 'kr'
              ? sp.positionKr
              : hanjaMode === 'hanja'
                ? sp.position
                : `${sp.positionKr}(${sp.position})`;
          const spiritNameLabel =
            hanjaMode === 'kr' ? sp.nameKr : hanjaMode === 'hanja' ? sp.name : sp.nameKr;

          return (
            <g
              key={sp.order}
              style={{ cursor: placed.length > 0 ? 'pointer' : 'default' }}
              onClick={() => {
                if (placed.length > 0) {
                  onSelectTrace(placed[0].ruleTrace);
                  onInspectLocation?.({
                    title: `${sp.positionKr}(${sp.position}) · ${sp.nameKr}(${sp.name}) 방위 전체 신장 (${placed.length}개)`,
                    items: placed.map((p) => ({
                      label: `${p.nameKr}(${p.hanja})`,
                      role: p.role,
                      grade: p.ruleTrace.grade,
                      trace: p.ruleTrace,
                    })),
                  });
                }
              }}
            >
              <path
                d={sectorPath}
                fill={hasMajor ? 'rgba(180, 83, 9, 0.12)' : idx % 2 === 0 ? 'rgba(255,255,255,0.45)' : 'rgba(239,234,224,0.5)'}
                stroke="#c7baa2"
                strokeWidth="1"
              />
              <text
                x={tx}
                y={ty - 10}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize="17.5"
                fontWeight="700"
                fill={sp.isIntercardinal ? '#9e2a2b' : '#1e293b'}
              >
                {posLabel}
              </text>
              <text
                x={tx}
                y={ty + 11}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize="16"
                fontWeight="700"
                fill="#475569"
              >
                {spiritNameLabel}
              </text>
              {placed.length > 0 && (
                <text
                  x={bx}
                  y={by + 2}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize="13.5"
                  fontWeight="700"
                  fill="#1d4ed8"
                >
                  {placed
                    .slice(0, 2)
                    .map((p) => (hanjaMode === 'hanja' ? p.hanja.slice(0, 2) : p.nameKr))
                    .join('·')}
                  {placed.length > 2 ? `+${placed.length - 2}` : ''}
                </text>
              )}
            </g>
          );
        })}

        {/* Inner 9-Palace Grid */}
        <g transform={`translate(${cx - gridHalf}, ${cy - gridHalf})`}>
          {gridPalaces.map((palaceId, idx) => {
            const row = Math.floor(idx / 3);
            const col = idx % 3;
            const px = col * cellSize;
            const py = row * cellSize;
            const pInfo = getPalaceInfo(palaceId);
            const isTaiyi = palaceId === taiyiPalace;
            const isCenter = palaceId === 5;
            const gate = gates.palaceGates[palaceId];

            const palaceSpirits = spirits.filter(
              (s) => s.palace === palaceId && ['wenchang', 'shiji', 'dingmu', 'wufu'].includes(s.id)
            );

            const generalsHere: string[] = [];
            if (counts.hostGeneral === palaceId) generalsHere.push(hanjaMode === 'hanja' ? GENERAL_HANJA['주장'] : '주장');
            if (counts.hostViceGeneral === palaceId) generalsHere.push(hanjaMode === 'hanja' ? GENERAL_HANJA['주참'] : '주참');
            if (counts.guestGeneral === palaceId) generalsHere.push(hanjaMode === 'hanja' ? GENERAL_HANJA['객장'] : '객장');
            if (counts.guestViceGeneral === palaceId) generalsHere.push(hanjaMode === 'hanja' ? GENERAL_HANJA['객참'] : '객참');

            const taiyiBadgeLabel = hanjaMode === 'kr' ? '태을' : '太乙';
            const centerDunLabel =
              hanjaMode === 'hanja'
                ? `${chart.dun === 'yang' ? '陽遁' : '陰遁'} ${chart.bureau}局`
                : `${chart.dun === 'yang' ? '양둔' : '음둔'} ${chart.bureau}국`;

            return (
              <g
                key={palaceId}
                style={{ cursor: 'pointer' }}
                onClick={() => {
                  const allSpiritsInPalace = spirits.filter((s) => s.palace === palaceId);
                  const items: LocationInspection['items'] = [];
                  if (isTaiyi) {
                    const tTrace = chart.traces.find((t) => t.id === 'trace-taiyi-palace');
                    items.push({ label: '태을(太乙)', role: `${chart.governingOrder} 중심 별`, grade: tTrace?.grade, trace: tTrace });
                  }
                  for (const s of allSpiritsInPalace) {
                    items.push({ label: `${s.nameKr}(${s.hanja})`, role: s.role, grade: s.ruleTrace.grade, trace: s.ruleTrace });
                  }
                  if (counts.hostGeneral === palaceId) items.push({ label: '주장(主將)', role: `주산(${counts.hostCount}) 대장` });
                  if (counts.hostViceGeneral === palaceId) items.push({ label: '주참장(主參將)', role: '주산 보조 참장' });
                  if (counts.guestGeneral === palaceId) items.push({ label: '객장(客將)', role: `객산(${counts.guestCount}) 대장` });
                  if (counts.guestViceGeneral === palaceId) items.push({ label: '객참장(客參將)', role: '객산 보조 참장' });
                  if (gate && !isCenter) items.push({ label: `${gate.nameKr}(${gate.nameHanja})`, role: `팔문 · ${gate.nature}`, grade: gates.trace.grade, trace: gates.trace });

                  onInspectLocation?.({
                    title: `${palaceId}궁(${pInfo.trigramKr}·${pInfo.direction}) 전체 배치 상세`,
                    items,
                  });

                  if (isTaiyi) {
                    const tTrace = chart.traces.find((t) => t.id === 'trace-taiyi-palace');
                    if (tTrace) onSelectTrace(tTrace);
                  } else if (palaceSpirits.length > 0) {
                    onSelectTrace(palaceSpirits[0].ruleTrace);
                  } else {
                    onSelectTrace(gates.trace);
                  }
                }}
              >
                <rect
                  x={px}
                  y={py}
                  width={cellSize}
                  height={cellSize}
                  fill={isTaiyi ? '#fff1f0' : isCenter ? '#f3efe6' : '#ffffff'}
                  stroke="#6b5e4c"
                  strokeWidth={isTaiyi ? '2.6' : '1.4'}
                />

                {/* Top row: Palace number + Trigram */}
                <text x={px + 6} y={py + 20} fontSize="16" fontWeight="700" fill="#475569">
                  {hanjaMode === 'hanja' ? `${palaceId}宮` : `${palaceId}궁`}
                </text>
                <text x={px + cellSize - 6} y={py + 20} textAnchor="end" fontSize="14.5" fontWeight="700" fill="#475569">
                  {formatLabel(pInfo.trigramKr, pInfo.trigram, hanjaMode)}
                </text>

                {/* Taiyi Badge */}
                {isTaiyi && (
                  <g>
                    <rect
                      x={px + cellSize / 2 - 30}
                      y={py + 28}
                      width="60"
                      height="25"
                      rx="6"
                      fill="#9e2a2b"
                    />
                    <text
                      x={px + cellSize / 2}
                      y={py + 46}
                      textAnchor="middle"
                      fontSize="17.5"
                      fontWeight="700"
                      fill="#ffffff"
                    >
                      {taiyiBadgeLabel}
                    </text>
                  </g>
                )}

                {/* Center Palace Info */}
                {isCenter && (
                  <g>
                    <text
                      x={px + cellSize / 2}
                      y={py + cellSize / 2 - 3}
                      textAnchor="middle"
                      fontSize="17.5"
                      fontWeight="700"
                      fill="#1e293b"
                    >
                      {centerDunLabel}
                    </text>
                    <text
                      x={px + cellSize / 2}
                      y={py + cellSize / 2 + 20}
                      textAnchor="middle"
                      fontSize="13"
                      fontWeight="700"
                      fill="#9e2a2b"
                    >
                      {chart.governingOrder}
                    </text>
                  </g>
                )}

                {/* Major Spirits in Palace */}
                {!isCenter && palaceSpirits.length > 0 && (
                  <text
                    x={px + cellSize / 2}
                    y={py + (isTaiyi ? 71 : 54)}
                    textAnchor="middle"
                    fontSize="15"
                    fontWeight="700"
                    fill="#b45309"
                  >
                    {palaceSpirits
                      .slice(0, 2)
                      .map((s) => (hanjaMode === 'hanja' ? s.hanja.slice(0, 2) : s.nameKr))
                      .join('·')}
                  </text>
                )}

                {/* Generals */}
                {generalsHere.length > 0 && (
                  <text
                    x={px + cellSize / 2}
                    y={py + (isTaiyi || palaceSpirits.length > 0 ? 83 : 66)}
                    textAnchor="middle"
                    fontSize="13.5"
                    fontWeight="700"
                    fill="#1d4ed8"
                  >
                    {generalsHere.slice(0, 2).join(' ')}
                  </text>
                )}

                {/* Eight Gate at bottom */}
                {gate && !isCenter && (
                  <text
                    x={px + cellSize / 2}
                    y={py + cellSize - 8}
                    textAnchor="middle"
                    fontSize="17"
                    fontWeight="700"
                    fill={gate.nature.includes('吉') ? '#15803d' : gate.nature.includes('凶') ? '#991b1b' : '#334155'}
                  >
                    {hanjaMode === 'hanja'
                      ? gate.nameHanja
                      : hanjaMode === 'both'
                        ? `${gate.nameKr}(${gate.nameHanja.charAt(0)})`
                        : gate.nameKr}
                  </text>
                )}
              </g>
            );
          })}
        </g>

        {/* Compass Direction Indicator */}
        <text x={cx} y={18} textAnchor="middle" fontSize="15" fontWeight="700" fill="#9e2a2b">
          {orientation === 'southTop' ? '▲ 南 (남상북하)' : '▲ 北 (북상남하)'}
        </text>
        <text x={cx} y={size - 8} textAnchor="middle" fontSize="14.5" fontWeight="700" fill="#64748b">
          {orientation === 'southTop' ? '▼ 北' : '▼ 南'}
        </text>
      </svg>
      <p style={{ margin: '6px 0 0', fontSize: '0.84rem', color: '#64748b', textAlign: 'center' }}>
        * 명반의 각 궁 또는 외곽 십육신을 클릭하면 원전 산출 근거를 즉시 확인할 수 있습니다.
      </p>
    </div>
  );
};
