import palaceMap from '../../data/palace_map.json';
import sixteenSpirits from '../../data/sixteen_spirits.json';
import type { PalaceInfo, SixteenSpiritInfo } from '../types/taiyi';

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

/**
 * Adjacent palaces in the 8 outer ring (ignoring 5)
 */
export function isAdjacentPalace(p1: number, p2: number): boolean {
  if (p1 === 5 || p2 === 5 || p1 === p2) return false;
  const ring = TAIYI_PALACE_ORDER.yang;
  const i1 = ring.indexOf(p1);
  const i2 = ring.indexOf(p2);
  if (i1 === -1 || i2 === -1) return false;
  const diff = Math.abs(i1 - i2);
  return diff === 1 || diff === 7;
}
