import { LAP_CENTRELINE, mapToArtboard } from "./mapVector";

export type CircuitPoint = readonly [number, number];
export interface CircuitMarker { x: number; y: number; d: number }

export const CIRCUIT_STEP = 3;
export const CIRCUIT_VIEW = { width: 1440, height: 800 } as const;

/** Parse the centreline polyline (map space) into artboard space. */
const polyline: CircuitPoint[] = (LAP_CENTRELINE.match(/[ML]\s*[\d.]+\s+[\d.]+/g) ?? []).map((seg) => {
  const [x, y] = seg.slice(1).trim().split(/\s+/).map(Number);
  return mapToArtboard(x, y) as CircuitPoint;
});

/**
 * The lap, resampled at a fixed 3-unit step in the 1440x800 authoring space,
 * ordered clockwise from the chequered flag, and closed (last point = first).
 */
export const CIRCUIT_PATH: readonly CircuitPoint[] = (() => {
  const out: [number, number][] = [[polyline[0][0], polyline[0][1]]];
  let carry = 0; // distance already travelled toward the next sample
  for (let i = 1; i < polyline.length; i += 1) {
    const [ax, ay] = polyline[i - 1];
    const [bx, by] = polyline[i];
    const len = Math.hypot(bx - ax, by - ay);
    if (len === 0) continue;
    let at = CIRCUIT_STEP - carry;
    while (at <= len) {
      const r = at / len;
      out.push([ax + (bx - ax) * r, ay + (by - ay) * r]);
      at += CIRCUIT_STEP;
    }
    carry = len - (at - CIRCUIT_STEP);
  }
  // Close the lap: the last point is the first point.
  out.push([polyline[0][0], polyline[0][1]]);
  return out;
})();

/** Cyan turn markers: distance along the path at which the fill arrives. */
export const CIRCUIT_MARKERS: readonly CircuitMarker[] = [
  { x: 328.9, y: 510.6, d: 278.4 },
  { x: 758.4, y: 193.2, d: 811.7 },
  { x: 1046.6, y: 338.9, d: 1323.7 },
  { x: 973.7, y: 503.3, d: 1867.7 },
];

/** Bounding box of the lap padded 46, used to fit the stage below 1024px. */
export const TRACK_BOX = (() => {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const [x, y] of CIRCUIT_PATH) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const pad = 46;
  return { x: minX - pad, y: minY - pad, width: maxX - minX + pad * 2, height: maxY - minY + pad * 2 };
})();
