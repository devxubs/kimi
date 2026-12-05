import { useCallback, useEffect, useRef } from "react";
import { useScrub } from "../lib/hooks";
import { readColor } from "../lib/units";

const SOLID_UNTIL = 0.16;
const LIFT = 2;
const ACCENT_SHARE = 0.06;
const noise = (x: number, y: number) => {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** The seam: a chequered flag coming apart, scrubbed from the band's top crossing the fold to the ceiling. */
export function Chequer({ carry, className }: { carry: "light" | "dark"; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const progress = useRef(0);

  const render = useCallback(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height) return;
    if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
    }
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    const flagCell = parseFloat(getComputedStyle(canvas).getPropertyValue("--flag-cell"));
    const cell = Number.isFinite(flagCell) && flagCell > 0 ? flagCell : 24;
    const surface = readColor(carry === "light" ? "--background" : "--surface-black");
    const accent = readColor("--accent");
    const columns = Math.ceil(width / cell), rows = Math.ceil(height / cell);
    const lift = progress.current * LIFT;
    for (let y = 0; y < rows; y += 1) {
      const depth = y / Math.max(1, rows - 1) + lift;
      if (depth > 1) break;
      const solid = depth <= SOLID_UNTIL;
      const fade = clamp01(1 - (depth - SOLID_UNTIL) / (1 - SOLID_UNTIL));
      if (!solid && fade <= 0) break;
      for (let x = 0; x < columns; x += 1) {
        if (!solid) {
          if ((x + y) % 2 !== 0) continue;
          if (noise(x, y) > fade) continue;
        }
        ctx.fillStyle = !solid && noise(x + 101, y + 57) < ACCENT_SHARE ? accent : surface;
        ctx.fillRect(x * cell, y * cell, cell, cell);
      }
    }
  }, [carry]);

  useScrub(ref, "top_bottom", "top_top", (p) => {
    if (p !== progress.current) { progress.current = p; render(); }
  });
  useEffect(() => {
    render();
    const ro = new ResizeObserver(render);
    if (ref.current) ro.observe(ref.current);
    return () => ro.disconnect();
  }, [render]);

  return <canvas ref={ref} aria-hidden="true" className={`chequer ${className ?? ""}`} />;
}
