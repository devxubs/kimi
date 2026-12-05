import { useEffect, useRef } from "react";
import { watchVisible } from "../lib/hooks";
import { subscribe } from "../lib/ticker";
import { readColor } from "../lib/units";

const LINE_SCALE = 3.8, LINE_COUNT = 2.5, WAVE_AMOUNT = 0.37, WAVE_SPEED = 1.66, LINE_OPACITY = 0.85;
const CELLS = 96;

const field = (x: number, y: number, t: number) => {
  let f = Math.sin(x * 1.0 + t * 0.6) * 0.5;
  f += Math.sin(y * 0.85 - t * 0.45) * 0.45;
  f += Math.sin((x + y) * 0.65 + t * 0.35) * 0.35;
  f += Math.sin((x - y) * 0.95 - t * 0.55) * 0.25;
  return f * 0.5 + 0.5;
};

/** The hero's backdrop field on a 2D canvas, drawn by marching squares. */
export function Contours({ token, className }: { token: string; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const vis = watchVisible(canvas);
    const colour = readColor(token);
    const start = performance.now();
    let width = 0, height = 0;
    const size = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(canvas);

    const draw = () => {
      if (!vis.check() || !width || !height) return;
      const t = ((performance.now() - start) / 1000) * WAVE_SPEED;
      ctx.clearRect(0, 0, width, height);
      const cols = width >= height ? CELLS : Math.max(8, Math.round((CELLS * width) / height));
      const rows = Math.max(8, Math.round((cols * height) / width));
      const stepX = width / cols, stepY = height / rows, aspect = width / height;
      const values = new Float32Array((cols + 1) * (rows + 1));
      for (let j = 0; j <= rows; j += 1) {
        for (let i = 0; i <= cols; i += 1) {
          const nx = ((i / cols) * 2 - 1) * aspect * LINE_SCALE;
          const ny = ((j / rows) * 2 - 1) * LINE_SCALE;
          const qx = nx + Math.sin(ny * 0.8 + t * 0.7) * WAVE_AMOUNT;
          const qy = ny + Math.cos(nx * 0.7 - t * 0.6) * WAVE_AMOUNT;
          values[j * (cols + 1) + i] = field(qx, qy, t) * LINE_COUNT;
        }
      }
      ctx.strokeStyle = colour;
      ctx.lineWidth = 1;
      ctx.globalAlpha = LINE_OPACITY;
      ctx.beginPath();
      const seg = (p: number[], q: number[]) => { ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); };
      for (let level = 0.5; level < LINE_COUNT; level += 1) {
        for (let j = 0; j < rows; j += 1) {
          for (let i = 0; i < cols; i += 1) {
            const a = values[j * (cols + 1) + i], b = values[j * (cols + 1) + i + 1];
            const c = values[(j + 1) * (cols + 1) + i + 1], d = values[(j + 1) * (cols + 1) + i];
            const index = (a > level ? 8 : 0) | (b > level ? 4 : 0) | (c > level ? 2 : 0) | (d > level ? 1 : 0);
            if (index === 0 || index === 15) continue;
            const x0 = i * stepX, y0 = j * stepY;
            const top = [x0 + stepX * ((level - a) / (b - a)), y0];
            const right = [x0 + stepX, y0 + stepY * ((level - b) / (c - b))];
            const bottom = [x0 + stepX * ((level - d) / (c - d)), y0 + stepY];
            const left = [x0, y0 + stepY * ((level - a) / (d - a))];
            switch (index) {
              case 1: case 14: seg(left, bottom); break;
              case 2: case 13: seg(bottom, right); break;
              case 3: case 12: seg(left, right); break;
              case 4: case 11: seg(top, right); break;
              case 6: case 9: seg(top, bottom); break;
              case 7: case 8: seg(left, top); break;
              case 5: seg(left, top); seg(bottom, right); break;
              case 10: seg(left, bottom); seg(top, right); break;
            }
          }
        }
      }
      ctx.stroke();
      ctx.globalAlpha = 1;
    };
    const unsub = subscribe(draw, () => 24);
    return () => { unsub(); ro.disconnect(); vis.dispose(); };
  }, [token]);
  return <canvas ref={ref} aria-hidden="true" className={className} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }} />;
}
