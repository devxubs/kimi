import { CIRCUIT_MARKERS, CIRCUIT_PATH, CIRCUIT_STEP } from "../data/circuit";
import { FLAG_CUT, mapToArtboard } from "../data/mapVector";
import { Rgb, mixRgb } from "./units";

export const LAP_MS = 6000;
export const COOL_MS = 800;
const LINE_WIDTH = 5.9;
const GLOW_WIDTH = 15;
const HEAD_UNITS = 210;
const MARKER_POP_UNITS = 90;
const CORNER_BRAKE = 9;
const CUT_CENTRE = mapToArtboard(FLAG_CUT.x, FLAG_CUT.y);
const CUT_SCALE = 1438.43 / 2560;
const CUT_ALONG = FLAG_CUT.along * CUT_SCALE;
const CUT_ACROSS = FLAG_CUT.across * CUT_SCALE;

const CUMULATIVE = CIRCUIT_PATH.reduce<number[]>((acc, point, index) => {
  if (index === 0) return [0];
  const prev = CIRCUIT_PATH[index - 1];
  acc.push(acc[index - 1] + Math.hypot(point[0] - prev[0], point[1] - prev[1]));
  return acc;
}, []);
/** Total length from the path itself — a rounded constant would reopen the seam. */
export const TOTAL = CUMULATIVE[CUMULATIVE.length - 1];

/** Pacing lives in the path's curvature: the lap brakes through corners and runs away on straights. */
const TIME_AT = (() => {
  const count = CIRCUIT_PATH.length;
  const turn = new Array<number>(count).fill(0);
  for (let i = 1; i < count - 1; i += 1) {
    const [ax, ay] = CIRCUIT_PATH[i - 1], [bx, by] = CIRCUIT_PATH[i], [cx, cy] = CIRCUIT_PATH[i + 1];
    const ux = bx - ax, uy = by - ay, vx = cx - bx, vy = cy - by;
    const lengths = (Math.hypot(ux, uy) || 1) * (Math.hypot(vx, vy) || 1);
    turn[i] = Math.acos(Math.min(1, Math.max(-1, (ux * vx + uy * vy) / lengths)));
  }
  const window = 6;
  const smoothed = turn.map((_, i) => {
    let sum = 0, n = 0;
    for (let j = Math.max(0, i - window); j <= Math.min(count - 1, i + window); j += 1) { sum += turn[j]; n += 1; }
    return sum / n;
  });
  const accumulated = [0];
  for (let i = 1; i < count; i += 1) {
    const span = CUMULATIVE[i] - CUMULATIVE[i - 1];
    const speed = 1 / (1 + CORNER_BRAKE * smoothed[i]);
    accumulated.push(accumulated[i - 1] + span / speed);
  }
  const total = accumulated[count - 1] || 1;
  return accumulated.map((v) => v / total);
})();

export const distanceAtTime = (time: number) => {
  if (time <= 0) return 0;
  if (time >= 1) return TOTAL;
  let low = 0, high = TIME_AT.length - 1;
  while (low < high - 1) { const mid = (low + high) >> 1; if (TIME_AT[mid] <= time) low = mid; else high = mid; }
  const span = TIME_AT[high] - TIME_AT[low] || 1;
  return CUMULATIVE[low] + (CUMULATIVE[high] - CUMULATIVE[low]) * ((time - TIME_AT[low]) / span);
};

export interface TracePalette { accent: Rgb; white: Rgb; bright: Rgb }
const rgba = ([r, g, b]: Rgb, a: number) => `rgb(${r} ${g} ${b} / ${a})`;

const trailUpTo = (distance: number) => {
  const out: (readonly [number, number])[] = [];
  for (let i = 0; i < CIRCUIT_PATH.length; i += 1) {
    if (CUMULATIVE[i] <= distance) { out.push(CIRCUIT_PATH[i]); continue; }
    const a = CIRCUIT_PATH[i - 1], b = CIRCUIT_PATH[i];
    const ratio = (distance - CUMULATIVE[i - 1]) / (CUMULATIVE[i] - CUMULATIVE[i - 1]);
    out.push([a[0] + (b[0] - a[0]) * ratio, a[1] + (b[1] - a[1]) * ratio]);
    break;
  }
  return out;
};

const strokePts = (ctx: CanvasRenderingContext2D, pts: readonly (readonly [number, number])[], scale: number, from = 0) => {
  ctx.beginPath();
  ctx.moveTo(pts[from][0] * scale, pts[from][1] * scale);
  for (let i = from + 1; i < pts.length; i += 1) ctx.lineTo(pts[i][0] * scale, pts[i][1] * scale);
  ctx.stroke();
};

const drawTrail = (ctx: CanvasRenderingContext2D, pts: readonly (readonly [number, number])[], scale: number, minWidth: number, glow: boolean, heat: number, palette: TracePalette) => {
  if (pts.length < 2) return;
  const width = Math.max(minWidth, LINE_WIDTH * scale);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  if (glow) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.strokeStyle = rgba(palette.accent, 0.05); ctx.lineWidth = GLOW_WIDTH * scale; strokePts(ctx, pts, scale);
    ctx.strokeStyle = rgba(palette.accent, 0.1); ctx.lineWidth = GLOW_WIDTH * 0.45 * scale; strokePts(ctx, pts, scale);
    ctx.restore();
  }
  const head = Math.max(2, Math.round(HEAD_UNITS / CIRCUIT_STEP));
  const from = Math.max(0, pts.length - head);
  const tip = pts[pts.length - 1];
  const hot = ctx.createLinearGradient(pts[from][0] * scale, pts[from][1] * scale, tip[0] * scale, tip[1] * scale);
  hot.addColorStop(0, rgba(palette.accent, 0));
  hot.addColorStop(0.45, rgba(palette.accent, 0.9));
  hot.addColorStop(1, rgba(mixRgb(palette.accent, palette.bright, heat), 1));
  ctx.strokeStyle = hot; ctx.lineWidth = width; strokePts(ctx, pts, scale, from);
  const coreFrom = Math.max(0, pts.length - Math.round(head * 0.42));
  if (pts.length - coreFrom > 1) {
    const core = ctx.createLinearGradient(pts[coreFrom][0] * scale, pts[coreFrom][1] * scale, tip[0] * scale, tip[1] * scale);
    core.addColorStop(0, rgba(palette.bright, 0));
    core.addColorStop(1, rgba(palette.white, 0.95 * heat));
    ctx.strokeStyle = core; ctx.lineWidth = Math.max(minWidth * 0.6, width * 0.38); strokePts(ctx, pts, scale, coreFrom);
  }
};

/** Render the lap at `progress` (0..1 of the lap's time) with the head at `heat`. Returns the distance reached. */
export const renderTrace = (ctx: CanvasRenderingContext2D, progress: number, heat: number, palette: TracePalette) => {
  const distance = distanceAtTime(progress);
  const pts = trailUpTo(distance);
  ctx.clearRect(0, 0, 1440, 800);
  if (pts.length > 1) {
    drawTrail(ctx, pts, 1, 0.6, true, heat, palette);
    const [tx, ty] = pts[pts.length - 1];
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const spark = ctx.createRadialGradient(tx, ty, 0, tx, ty, LINE_WIDTH * 2.6);
    spark.addColorStop(0, rgba(palette.white, 0.85 * heat));
    spark.addColorStop(0.35, rgba(palette.bright, 0.4 * heat));
    spark.addColorStop(1, rgba(palette.accent, 0));
    ctx.fillStyle = spark;
    ctx.beginPath(); ctx.arc(tx, ty, LINE_WIDTH * 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  // Punch the finish out so the glow stops at the flag like the ribbon.
  ctx.save();
  ctx.translate(CUT_CENTRE[0], CUT_CENTRE[1]);
  ctx.rotate((FLAG_CUT.angle * Math.PI) / 180);
  ctx.clearRect(-CUT_ALONG / 2, -CUT_ACROSS / 2, CUT_ALONG, CUT_ACROSS);
  ctx.restore();
  for (const marker of CIRCUIT_MARKERS) {
    if (distance < marker.d) continue;
    const age = Math.min(1, (distance - marker.d) / MARKER_POP_UNITS);
    const radius = 12 + (1 - age) * 14;
    const glow = ctx.createRadialGradient(marker.x, marker.y, 0, marker.x, marker.y, radius);
    glow.addColorStop(0, rgba(palette.bright, 0.5 + 0.45 * (1 - age)));
    glow.addColorStop(0.45, rgba(palette.accent, 0.32));
    glow.addColorStop(1, rgba(palette.accent, 0));
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(marker.x, marker.y, radius, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    if (age < 1) {
      ctx.strokeStyle = rgba(palette.bright, (1 - age) * 0.6);
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(marker.x, marker.y, 9 + age * 20, 0, Math.PI * 2); ctx.stroke();
    }
  }
  return distance;
};
