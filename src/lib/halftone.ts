import { DOTS, DOT_LATTICE, DOT_RADIUS } from "../data/mapDots";
import { MAP_VIEW } from "../data/mapVector";
import { Rgb, mixRgb } from "./units";

const MIN_LEVEL = 0.02;
const POINTER_HEAT = 0.95;
const RETICLE_OPEN = 420;
const RETICLE_SETTLE = 900;
const SPREAD_OPEN = 0.38;
const SPREAD_SHUT = 0.09;
const RETICLE_ARM = 0.82;
const RETICLE_CORE = 54;
const POINTER_TRAIL = 0.07;
const POINTER_RISE = 0.14;
const POINTER_FALL = 0.3;
const CHEQUER_FILL = 1;
const CHEQUER_SEED = 0.7;
/** The shipped parameters (light source "none": the cursor reticle is the only light). */
const PARAMS = { threshold: 0.34, fade: 0.9 };

const approach = (from: number, to: number, dt: number, tau: number) => to + (from - to) * Math.exp(-dt / tau);
const css = ([r, g, b]: Rgb) => `rgb(${r} ${g} ${b})`;
const falloff = (t: number) => { if (t >= 1) return 0; const u = 1 - t; return u * u; };

export interface HalftonePalette { dot: Rgb; accent: Rgb; bright: Rgb; white: Rgb }

/** Lattice index, built once: dot id by (column,row). */
const INDEX = (() => {
  const { columns, rows, count } = DOTS;
  let minI = Infinity, maxI = -Infinity, minJ = Infinity, maxJ = -Infinity;
  for (let i = 0; i < count; i += 1) {
    if (columns[i] < minI) minI = columns[i];
    if (columns[i] > maxI) maxI = columns[i];
    if (rows[i] < minJ) minJ = rows[i];
    if (rows[i] > maxJ) maxJ = rows[i];
  }
  const w = maxI - minI + 1;
  const h = maxJ - minJ + 1;
  const cell = new Int32Array(w * h).fill(-1);
  for (let i = 0; i < count; i += 1) cell[(rows[i] - minJ) * w + (columns[i] - minI)] = i;
  return { cell, w, h, minI, minJ };
})();

export class Halftone {
  private level = new Float32Array(DOTS.count);
  private inList = new Uint8Array(DOTS.count);
  private active = new Int32Array(DOTS.count);
  private activeCount = 0;
  private spread = 0;
  private pointer = { x: 0, y: 0, heat: 0 };
  private target = { x: 0, y: 0, on: false };
  private baked = document.createElement("canvas");
  private dirty = true;
  private last = 0;

  constructor(private canvas: HTMLCanvasElement, private palette: HalftonePalette) {}

  setPointer(x: number, y: number, on: boolean) { this.target.x = x; this.target.y = y; this.target.on = on; }

  /** Bake the resting field once per size change. */
  bake(ratio: number) {
    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;
    if (!width || !height) return;
    const w = Math.round(width * ratio);
    const h = Math.round(height * ratio);
    if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; }
    this.baked.width = w;
    this.baked.height = h;
    const ctx = this.baked.getContext("2d");
    if (!ctx) return;
    const scale = w / MAP_VIEW.width;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, MAP_VIEW.width, MAP_VIEW.height);
    const { points, count } = DOTS;
    ctx.fillStyle = css(this.palette.dot);
    ctx.beginPath();
    for (let i = 0; i < count; i += 1) {
      const x = points[i * 2], y = points[i * 2 + 1];
      ctx.moveTo(x + DOT_RADIUS, y);
      ctx.arc(x, y, DOT_RADIUS, 0, Math.PI * 2);
    }
    ctx.fill();
    this.dirty = true;
    this.draw();
  }

  private add(i: number, value: number) {
    if (value <= MIN_LEVEL) return;
    if (value > this.level[i]) this.level[i] = value;
    if (!this.inList[i]) { this.inList[i] = 1; this.active[this.activeCount] = i; this.activeCount += 1; }
  }

  private addPoint(sx: number, sy: number, heat: number, reach: number) {
    if (heat <= 0.01) return;
    const { cell, w, h, minI, minJ } = INDEX;
    const { points } = DOTS;
    const i0 = Math.floor((sx - reach - DOT_LATTICE.originX) / DOT_LATTICE.pitchX);
    const i1 = Math.ceil((sx + reach - DOT_LATTICE.originX) / DOT_LATTICE.pitchX);
    const j0 = Math.floor((sy - reach - DOT_LATTICE.originY) / DOT_LATTICE.pitchY);
    const j1 = Math.ceil((sy + reach - DOT_LATTICE.originY) / DOT_LATTICE.pitchY);
    for (let j = Math.max(minJ, j0); j <= Math.min(minJ + h - 1, j1); j += 1) {
      const row = (j - minJ) * w;
      for (let i = Math.max(minI, i0); i <= Math.min(minI + w - 1, i1); i += 1) {
        const idx = cell[row + (i - minI)];
        if (idx < 0) continue;
        const d = Math.hypot(points[idx * 2] - sx, points[idx * 2 + 1] - sy);
        this.add(idx, falloff(d / reach) * heat);
      }
    }
  }

  /** The reticle: the cursor's own lattice row and column, plus a bloom where they cross. */
  private addReticle() {
    const { x: sx, y: sy, heat } = this.pointer;
    if (heat <= 0.01) return;
    const { cell, w, h, minI, minJ } = INDEX;
    const { points } = DOTS;
    const ci = Math.round((sx - DOT_LATTICE.originX) / DOT_LATTICE.pitchX);
    const cj = Math.round((sy - DOT_LATTICE.originY) / DOT_LATTICE.pitchY);
    const arm = RETICLE_ARM * heat;
    const reach = RETICLE_OPEN * this.spread;
    if (reach > 1 && cj >= minJ && cj < minJ + h) {
      const row = (cj - minJ) * w;
      const span = Math.ceil(reach / DOT_LATTICE.pitchX);
      for (let i = Math.max(minI, ci - span); i <= Math.min(minI + w - 1, ci + span); i += 1) {
        const idx = cell[row + (i - minI)];
        if (idx < 0) continue;
        this.add(idx, (1 - Math.abs(points[idx * 2] - sx) / reach) * arm);
      }
    }
    if (reach > 1 && ci >= minI && ci < minI + w) {
      const span = Math.ceil(reach / DOT_LATTICE.pitchY);
      for (let j = Math.max(minJ, cj - span); j <= Math.min(minJ + h - 1, cj + span); j += 1) {
        const idx = cell[(j - minJ) * w + (ci - minI)];
        if (idx < 0) continue;
        this.add(idx, (1 - Math.abs(points[idx * 2 + 1] - sy) / reach) * arm);
      }
    }
    this.addPoint(sx, sy, heat, RETICLE_CORE);
  }

  private draw() {
    const canvas = this.canvas;
    if (!canvas.width) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const scale = canvas.width / MAP_VIEW.width;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, MAP_VIEW.width, MAP_VIEW.height);
    ctx.drawImage(this.baked, 0, 0, MAP_VIEW.width, MAP_VIEW.height);

    const { level, active, activeCount: count } = this;
    const { points, columns, rows } = DOTS;
    const { accent, bright, white } = this.palette;
    const box = DOT_RADIUS * 2 + 1;
    const span = 1 - PARAMS.threshold || 1;
    let drew = 0;
    // Pass 1: lift every lit dot out of the baked field.
    for (let k = 0; k < count; k += 1) {
      const idx = active[k];
      if (level[idx] < PARAMS.threshold) continue;
      ctx.clearRect(points[idx * 2] - DOT_RADIUS - 0.5, points[idx * 2 + 1] - DOT_RADIUS - 0.5, box, box);
      drew += 1;
    }
    if (!drew) return;
    // Pass 2: the chequer; lattice parity decides filled vs cleared.
    for (let k = 0; k < count; k += 1) {
      const idx = active[k];
      const value = level[idx];
      if (value < PARAMS.threshold) continue;
      if ((columns[idx] + rows[idx]) & 1) continue;
      const t = Math.min(1, (value - PARAMS.threshold) / span);
      const side = DOT_LATTICE.pitchX * (CHEQUER_SEED + (CHEQUER_FILL - CHEQUER_SEED) * t);
      ctx.fillStyle = css(value > 0.8 ? white : value > 0.5 ? bright : mixRgb(accent, bright, value));
      ctx.fillRect(points[idx * 2] - side / 2, points[idx * 2 + 1] - side / 2, side, side);
    }
  }

  /** One frame of the clock. */
  frame() {
    const now = performance.now();
    const dt = this.last ? Math.min(0.1, (now - this.last) / 1000) : 0;
    this.last = now;
    const pointer = this.pointer;
    const target = this.target;
    const wanted = target.on ? POINTER_HEAT : 0;
    if (pointer.heat <= 0.001 && wanted > 0) {
      pointer.x = target.x;
      pointer.y = target.y;
    } else if (dt > 0) {
      const px = pointer.x, py = pointer.y;
      pointer.x = approach(px, target.x, dt, POINTER_TRAIL);
      pointer.y = approach(py, target.y, dt, POINTER_TRAIL);
      const speed = Math.hypot(pointer.x - px, pointer.y - py) / dt;
      const wantedSpread = Math.max(0, 1 - speed / RETICLE_SETTLE);
      this.spread = approach(this.spread, wantedSpread, dt, wantedSpread > this.spread ? SPREAD_OPEN : SPREAD_SHUT);
    }
    pointer.heat = approach(pointer.heat, wanted, dt, wanted > pointer.heat ? POINTER_RISE : POINTER_FALL);
    if (pointer.heat < 0.005) { pointer.heat = 0; this.spread = 0; }

    const decay = Math.exp(-dt / Math.max(0.05, PARAMS.fade / 3));
    let write = 0;
    for (let k = 0; k < this.activeCount; k += 1) {
      const idx = this.active[k];
      const value = this.level[idx] * decay;
      if (value > MIN_LEVEL) { this.level[idx] = value; this.active[write] = idx; write += 1; }
      else { this.level[idx] = 0; this.inList[idx] = 0; }
    }
    const before = this.activeCount;
    this.activeCount = write;
    this.addReticle();
    if (this.activeCount === 0 && before === 0 && !this.dirty) return;
    this.dirty = false;
    this.draw();
  }
}
