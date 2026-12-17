import React from 'react';
import { getPalaceInfo, GRID_ORDER, SIXTEEN_SPIRITS } from '../engine/math';
import type { HanjaDisplay, RuleTrace, TaiyiChartResult } from '../types/taiyi';

interface TaiyiChartSvgProps {
  chart: TaiyiChartResult;
  onSelectTrace: (trace: RuleTrace) => void;
}

function formatLabel(kr: string, hanja: string, mode: HanjaDisplay): string {
  if (mode === 'kr') return kr;
  if (mode === 'hanja') return hanja;
  return `${kr}(${hanja})`;
}

export const TaiyiChartSvg: React.FC<TaiyiChartSvgProps> = ({ chart, onSelectTrace }) => {
  const { input, taiyiPalace, spirits, counts, gates } = chart;
  const orientation = input.orientation;
  const hanjaMode = input.hanjaDisplay;

  const gridPalaces = orientation === 'southTop' ? GRID_ORDER.southTop : GRID_ORDER.northTop;

  // SVG coordinate system: 680 x 680
  const size = 680;
  const cx = size / 2;
  const cy = size / 2;
  const outerR = 318;
  const midR = 232;
  const gridHalf = 148;
  const cellSize = (gridHalf * 2) / 3;

  // Group spirits placed on each of the 16 ring positions
  const spiritsByOrder: Record<number, typeof spirits> = {};
  for (const sp of spirits) {
    if (!spiritsByOrder[sp.spiritOrder]) spiritsByOrder[sp.spiritOrder] = [];
    spiritsByOrder[sp.spiritOrder].push(sp);
  }

  return (
    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <svg
        viewBox={`0 0 ${size} ${size}`}
        style={{ width: '100%', maxWidth: '620px', height: 'auto', userSelect: 'none' }}
        role="img"
        aria-label="태을신수 구궁 및 십육신 명반"
      >
        {/* Background parchment circle */}
        <circle cx={cx} cy={cy} r={outerR} fill="#fcfaf5" stroke="#8c7a5b" strokeWidth="2.5" />
        <circle cx={cx} cy={cy} r={midR} fill="#f7f2e7" stroke="#b8a88a" strokeWidth="1.5" />

        {/* 16-Spirit Outer Ring Sectors */}
        {SIXTEEN_SPIRITS.map((sp, idx) => {
          // In southTop: 午(order 9) is at top (angle 0 -> -90 deg in SVG)
          // In northTop: 子(order 1) is at top
          const baseAngleDeg = orientation === 'southTop' ? sp.angleDeg - 90 : sp.angleDeg + 90;
          const stepDeg = 22.5;
          const a1 = ((baseAngleDeg - stepDeg / 2) * Math.PI) / 180;
          const a2 = ((baseAngleDeg + stepDeg / 2) * Math.PI) / 180;
          const aMid = (baseAngleDeg * Math.PI) / 180;

          const x1 = cx + outerR * Math.cos(a1);
          const y1 = cy + outerR * Math.sin(a1);
          const x2 = cx + midR * Math.cos(a1);
          const y2 = cy + midR * Math.sin(a1);

          const textR = (outerR + midR) / 2 + 12;
          const tx = cx + textR * Math.cos(aMid);
          const ty = cy + textR * Math.sin(aMid);

          const badgeR = (outerR + midR) / 2 - 18;
          const bx = cx + badgeR * Math.cos(aMid);
          const by = cy + badgeR * Math.sin(aMid);

          const placed = spiritsByOrder[sp.order] ?? [];
          const hasMajor = placed.some((p) => p.id === 'wenchang' || p.id === 'shiji' || p.id === 'dingmu');

          // Sector wedge path for subtle highlight when major spirit is present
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

          return (
            <g
              key={sp.order}
              style={{ cursor: placed.length > 0 ? 'pointer' : 'default' }}
              onClick={() => {
                if (placed.length > 0) onSelectTrace(placed[0].ruleTrace);
              }}
            >
              <path
                d={sectorPath}
                fill={hasMajor ? 'rgba(180, 83, 9, 0.10)' : idx % 2 === 0 ? 'rgba(255,255,255,0.4)' : 'rgba(239,234,224,0.45)'}
                stroke="#c7baa2"
                strokeWidth="1"
              />
              <text
                x={tx}
                y={ty - 5}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize="11.5"
                fontWeight="700"
                fill={sp.isIntercardinal ? '#9e2a2b' : '#2d3748'}
              >
                {hanjaMode === 'kr' ? sp.positionKr : sp.position} · {hanjaMode === 'kr' ? sp.nameKr : sp.name}
              </text>
              {placed.length > 0 && (
                <text
                  x={bx}
                  y={by + 4}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize="9.5"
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

            const palaceSpirits = spirits.filter((s) => s.palace === palaceId && ['wenchang', 'shiji', 'dingmu', 'wufu'].includes(s.id));

            const generalsHere: string[] = [];
            if (counts.hostGeneral === palaceId) generalsHere.push('주장');
            if (counts.hostViceGeneral === palaceId) generalsHere.push('주참');
            if (counts.guestGeneral === palaceId) generalsHere.push('객장');
            if (counts.guestViceGeneral === palaceId) generalsHere.push('객참');

            return (
              <g
                key={palaceId}
                style={{ cursor: 'pointer' }}
                onClick={() => {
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
                  strokeWidth={isTaiyi ? '2.2' : '1.2'}
                />

                {/* Top row: Palace number + Trigram */}
                <text x={px + 7} y={py + 16} fontSize="11" fontWeight="700" fill="#64748b">
                  {palaceId}궁
                </text>
                <text x={px + cellSize - 7} y={py + 16} textAnchor="end" fontSize="11" fontWeight="700" fill="#475569">
                  {formatLabel(pInfo.trigramKr, pInfo.trigram, hanjaMode)} · {pInfo.direction}
                </text>

                {/* Taiyi Badge */}
                {isTaiyi && (
                  <g>
                    <rect
                      x={px + cellSize / 2 - 26}
                      y={py + 25}
                      width="52"
                      height="22"
                      rx="5"
                      fill="#9e2a2b"
                    />
                    <text
                      x={px + cellSize / 2}
                      y={py + 39}
                      textAnchor="middle"
                      fontSize="12"
                      fontWeight="700"
                      fill="#ffffff"
                    >
                      太乙
                    </text>
                  </g>
                )}

                {/* Center Palace Info */}
                {isCenter && (
                  <text
                    x={px + cellSize / 2}
                    y={py + cellSize / 2 + 4}
                    textAnchor="middle"
                    fontSize="12"
                    fontWeight="700"
                    fill="#786b59"
                  >
                    {chart.dun === 'yang' ? '양둔' : '음둔'} {chart.bureau}국
                  </text>
                )}

                {/* Major Spirits in Palace */}
                {!isCenter && palaceSpirits.length > 0 && (
                  <text
                    x={px + cellSize / 2}
                    y={py + (isTaiyi ? 61 : 46)}
                    textAnchor="middle"
                    fontSize="10.5"
                    fontWeight="700"
                    fill="#b45309"
                  >
                    {palaceSpirits.map((s) => s.nameKr).join(' · ')}
                  </text>
                )}

                {/* Generals */}
                {generalsHere.length > 0 && (
                  <text
                    x={px + cellSize / 2}
                    y={py + 76}
                    textAnchor="middle"
                    fontSize="9.5"
                    fontWeight="600"
                    fill="#1d4ed8"
                  >
                    {generalsHere.join(' ')}
                  </text>
                )}

                {/* Eight Gate at bottom */}
                {gate && !isCenter && (
                  <text
                    x={px + cellSize / 2}
                    y={py + cellSize - 8}
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight="600"
                    fill={gate.nature.includes('吉') ? '#15803d' : gate.nature.includes('凶') ? '#991b1b' : '#475569'}
                  >
                    {hanjaMode === 'hanja' ? gate.nameHanja : gate.nameKr}
                  </text>
                )}
              </g>
            );
          })}
        </g>

        {/* Compass Direction Indicator */}
        <text x={cx} y={14} textAnchor="middle" fontSize="11" fontWeight="700" fill="#9e2a2b">
          {orientation === 'southTop' ? '▲ 南 (남상북하)' : '▲ 北 (북상남하)'}
        </text>
        <text x={cx} y={size - 6} textAnchor="middle" fontSize="11" fontWeight="600" fill="#64748b">
          {orientation === 'southTop' ? '▼ 北' : '▼ 南'}
        </text>
      </svg>
      <p style={{ margin: '6px 0 0', fontSize: '0.76rem', color: '#64748b' }}>
        * 명반의 각 궁 또는 외곽 십육신을 클릭하면 원전 산출 근거를 즉시 확인할 수 있습니다.
      </p>
    </div>
  );
};
