export interface SpringConfig { tension: number; friction: number }
export const CFG = {
  REVEAL: { tension: 90, friction: 26 },
  ROW: { tension: 170, friction: 24 },
  ITEM: { tension: 170, friction: 24 },
  SHEET: { tension: 190, friction: 26 },
  FIGURE: { tension: 200, friction: 24 },
  TYPE: { tension: 210, friction: 24 },
  YEAR: { tension: 190, friction: 24 },
  COPY_TL: { tension: 110, friction: 26 },
  COPY: { tension: 150, friction: 24 },
  NAME: { tension: 190, friction: 24 },
  VEIL: { tension: 70, friction: 24 },
  CLEAR: { tension: 140, friction: 26 },
  LABEL: { tension: 110, friction: 26 },
  PROGRESS_WAIT: { tension: 10, friction: 30 },
  PROGRESS_READY: { tension: 170, friction: 26 },
  YEAR_SETTLE: { tension: 32, friction: 26 },
  TRIGGER: { tension: 140, friction: 30 },
} satisfies Record<string, SpringConfig>;

/** react-spring's damped spring, mass 1, stepped at 1ms substeps (frame capped at 64ms). */
export function stepSpring(x: number, v: number, target: number, cfg: SpringConfig, dtMs: number): [number, number] {
  const n = Math.max(1, Math.round(Math.min(64, dtMs)));
  for (let i = 0; i < n; i += 1) {
    const a = -cfg.tension * (x - target) - cfg.friction * v;
    v += a * 0.001;
    x += v * 0.001;
  }
  return [x, v];
}
export const atRest = (x: number, v: number, target: number, precision = 0.001) =>
  Math.abs(v) < 0.01 && Math.abs(target - x) < precision;
