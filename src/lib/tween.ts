import { subscribe } from "./ticker";
export type Ease = (t: number) => number;
export const ease = {
  linear: ((t) => t) as Ease,
  inOutSine: ((t) => -(Math.cos(Math.PI * t) - 1) / 2) as Ease,
  outCubic: ((t) => 1 - (1 - t) ** 3) as Ease,
  outQuad: ((t) => 1 - (1 - t) * (1 - t)) as Ease,
};
/** A plain tween on the shared ticker. `gate` can pause a looping tween off screen. */
export function tween(ms: number, easing: Ease, onUpdate: (v: number) => void, opts: { loop?: boolean; onDone?: () => void; gate?: () => boolean } = {}) {
  let start = -1;
  const unsub = subscribe((t) => {
    if (opts.gate && !opts.gate()) { start = -1; return; }
    if (start < 0) start = t;
    let u = (t - start) / ms;
    if (u >= 1) {
      if (opts.loop) { start = t; u = 0; } else u = 1;
    }
    onUpdate(easing(u));
    if (u >= 1 && !opts.loop) { unsub(); opts.onDone?.(); }
  });
  return unsub;
}
