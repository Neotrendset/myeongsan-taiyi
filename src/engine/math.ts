import palaceMap from '../../data/palace_map.json';
import sixteenSpirits from '../../data/sixteen_spirits.json';
import type { ChartOrientation, PalaceInfo, SixteenSpiritInfo } from '../types/taiyi';

export const PALACES: PalaceInfo[] = palaceMap.palaces as PalaceInfo[];
export const GRID_ORDER = palaceMap.gridOrder;
export const TAIYI_PALACE_ORDER = palaceMap.taiyiOrder;
export const SIXTEEN_SPIRITS: SixteenSpiritInfo[] = sixteenSpirits as SixteenSpiritInfo[];

/**
 * 1-indexed modulo: maps any integer to [1..cycle]
 */
export function mod1(value: number, cycle: number): number {
  return (((value - 1) % cycle) + cycle) % cycle + 1;
}

export function getPalaceInfo(palaceId: number): PalaceInfo {
  return PALACES.find((p) => p.id === palaceId) ?? PALACES[4];
}

export function getSpiritByOrder(order: number): SixteenSpiritInfo {
  const idx = mod1(order, 16) - 1;
  return SIXTEEN_SPIRITS[idx];
}

export function getSpiritByPosition(pos: string): SixteenSpiritInfo {
  return SIXTEEN_SPIRITS.find((s) => s.position === pos) ?? SIXTEEN_SPIRITS[0];
}

/**
 * Opposite palace across center 5 in Taiyi 9-Palace
 * (1<->9, 2<->8, 3<->7, 4<->6)
 */
export function getOppositePalace(palace: number): number {
  if (palace === 5) return 5;
  return 10 - palace;
}

/** 실제 방위로 늘어놓은 태을 8궁: 북 → 동북 → 동 → 동남 → 남 → 서남 → 서 → 서북 */
const COMPASS_RING = [8, 3, 4, 9, 2, 7, 6, 1];

/** 기문(낙서) 궁 번호 → 같은 방위의 태을 궁 번호 */
export const QIMEN_TO_TAIYI_PALACE: Record<number, number> = Object.fromEntries(
  Object.values(palaceMap.qimenComparison).map((p) => [p.qimen, p.taiyi])
);

/**
 * 명반 바깥 고리에서 16신이 놓일 SVG 각도(0=오른쪽, 90=아래).
 * angleDeg는 午 0 · 卯 90 · 子 180 · 酉 270이며, 안쪽 구궁(GRID_ORDER)과 동서가 같도록 놓는다.
 */
export function ringAngleDeg(angleDeg: number, orientation: ChartOrientation): number {
  return orientation === 'southTop' ? -90 - angleDeg : 90 - angleDeg;
}

/**
 * Adjacent palaces on the compass ring (ignoring 5).
 * 궁 번호 순서(순행 순서)가 아니라 실제 방위로 이웃을 정한다.
 */
export function isAdjacentPalace(p1: number, p2: number): boolean {
  if (p1 === 5 || p2 === 5 || p1 === p2) return false;
  const ring = COMPASS_RING;
  const i1 = ring.indexOf(p1);
  const i2 = ring.indexOf(p2);
  if (i1 === -1 || i2 === -1) return false;
  const diff = Math.abs(i1 - i2);
  return diff === 1 || diff === 7;
}
