import { useEffect, useRef } from "react";
import { TRACK_BOX } from "../data/circuit";
import {
  CORNER_MARKS, CORNER_MARK_SIZE, FLAG_CUT, FLAG_DIAMONDS, GRID_AXES_X, GRID_AXIS_Y, GRID_DASH, GRID_STROKE, HUB, LAP_CENTRELINE,
  LAP_LENGTH, LAP_MASK_WIDTH, RINGS, TURNS, TURN_POINTS,
} from "../data/mapVector";
import { Halftone } from "../lib/halftone";
import { watchVisible } from "../lib/hooks";
import { subscribe } from "../lib/ticker";
import { COOL_MS, LAP_MS, TOTAL, distanceAtTime, renderTrace } from "../lib/trace";
import { ease, tween } from "../lib/tween";
import { mixRgb, readRgb } from "../lib/units";

const MAP_VIEW_W = 2560, MAP_VIEW_H = 1440;
const OVERRUN = 4000;
const TRACK_WIDTH = 10;

/** The 1440x800 stage: map SVG + halftone + the lap trace canvas, cover-fitted to the section. */
export function MapStage({ sectionRef }: { sectionRef: React.RefObject<HTMLElement | null> }) {
  const frame = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const dots = useRef<HTMLCanvasElement>(null);
  const trace = useRef<HTMLCanvasElement>(null);
  const lapPath = useRef<SVGPathElement>(null);
  const gridRefs = useRef<SVGLineElement[]>([]);
  const ping = useRef<SVGCircleElement>(null);

  // Fit: cover from 1024, fit the track box to the width below.
  useEffect(() => {
    const f = frame.current!, s = stage.current!;
    const fit = () => {
      const w = f.clientWidth, h = f.clientHeight;
      if (!w || !h) return;
      if (w >= 1024) {
        const sc = Math.max(w / 1440, h / 800);
        s.style.transform = `translate(${(w - 1440 * sc) / 2}px, ${(h - 800 * sc) / 2}px) scale(${sc})`;
      } else {
        const sc = w / TRACK_BOX.width;
        const cx = TRACK_BOX.x + TRACK_BOX.width / 2, cy = TRACK_BOX.y + TRACK_BOX.height / 2;
        s.style.transform = `translate(${w / 2 - cx * sc}px, ${h / 2 - cy * sc}px) scale(${sc})`;
      }
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(f);
    return () => ro.disconnect();
  }, []);

  // Ambient loops: crawling grid, hub ping.
  useEffect(() => {
    const f = frame.current!;
    const vis = watchVisible(f);
    const gate = () => vis.check();
    const stop1 = tween(7000, ease.linear, (v) => gridRefs.current.forEach((l) => l && l.setAttribute("stroke-dashoffset", String(v * 20.5))), { loop: true, gate });
    const stop2 = tween(4200, ease.outQuad, (v) => {
      const c = ping.current;
      if (!c) return;
      c.setAttribute("r", String(HUB.r + v * 86));
      c.setAttribute("opacity", String(0.4 * (1 - v) ** 2));
    }, { loop: true, gate });
    return () => { stop1(); stop2(); vis.dispose(); };
  }, []);

  // Halftone + lap + reticle.
  useEffect(() => {
    const f = frame.current!, dotCv = dots.current!, traceCv = trace.current!;
    const section = sectionRef.current!;
    const accent = readRgb("--accent"), white = readRgb("--foreground-on-dark");
    const bright = mixRgb(accent, white, 0.55);
    const coarse = window.matchMedia("(hover: none) and (pointer: coarse)").matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ratio = () => Math.min(window.devicePixelRatio || 1, coarse ? 1 : 2);

    const halftone = new Halftone(dotCv, { dot: readRgb("--map-dot"), accent, bright, white });
    const bake = () => halftone.bake(ratio());
    bake();
    const ro = new ResizeObserver(bake);
    ro.observe(dotCv);

    const tctx = traceCv.getContext("2d")!;
    const tr = ratio();
    traceCv.width = 1440 * tr;
    traceCv.height = 800 * tr;
    tctx.setTransform(tr, 0, 0, tr, 0, 0);
    const palette = { accent, white, bright };
    let armed = false;
    const draw = (lap: number, heat: number) => {
      renderTrace(tctx, lap, heat, palette);
      const reveal = 1 - distanceAtTime(lap) / TOTAL;
      lapPath.current?.setAttribute("stroke-dashoffset", String(60 + reveal * LAP_LENGTH));
    };
    draw(0, 1);

    let started = false;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting || started) return;
      started = true;
      io.disconnect();
      let heat = 1;
      tween(LAP_MS, ease.inOutSine, (v) => draw(v, heat), {
        onDone: () => {
          tween(COOL_MS, ease.outCubic, (v) => { heat = 1 - v; draw(1, heat); }, { onDone: () => { armed = true; } });
        },
      });
    }, { threshold: 0.35 });
    io.observe(f);

    // Cursor reticle (mouse only, armed after the lap has cooled).
    let inside = false;
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const r = dotCv.getBoundingClientRect();
      const s = section.getBoundingClientRect();
      inside = e.clientX >= s.left && e.clientX <= s.right && e.clientY >= s.top && e.clientY <= s.bottom;
      halftone.setPointer(((e.clientX - r.left) / r.width) * MAP_VIEW_W, ((e.clientY - r.top) / r.height) * MAP_VIEW_H, armed && inside);
    };
    const off = () => { inside = false; halftone.setPointer(0, 0, false); };
    if (!coarse && !reduced) {
      window.addEventListener("pointermove", move);
      document.addEventListener("pointerleave", off);
      window.addEventListener("blur", off);
    }
    const vis = watchVisible(f);
    const unsub = subscribe(() => { if (vis.check()) halftone.frame(); }, () => 0);
    return () => {
      io.disconnect(); ro.disconnect(); unsub(); vis.dispose();
      window.removeEventListener("pointermove", move);
      document.removeEventListener("pointerleave", off);
      window.removeEventListener("blur", off);
    };
  }, [sectionRef]);

  const setGrid = (i: number) => (el: SVGLineElement | null) => { if (el) gridRefs.current[i] = el; };
  const MW = { x: -OVERRUN, y: -OVERRUN, width: MAP_VIEW_W + OVERRUN * 2, height: MAP_VIEW_H + OVERRUN * 2 };

  return (
    <div ref={frame} className="map-frame" aria-hidden="true">
      <div ref={stage} className="map-stage">
        <div className="map-art">
          <canvas ref={dots} className="map-dots" />
          <svg viewBox={`0 0 ${MAP_VIEW_W} ${MAP_VIEW_H}`} className="map-svg" style={{ overflow: "visible" }}>
            <defs>
              <mask id="flag-cut" maskUnits="userSpaceOnUse" {...MW}>
                <rect {...MW} fill="#fff" />
                <rect x={-FLAG_CUT.along / 2} y={-FLAG_CUT.across / 2} width={FLAG_CUT.along} height={FLAG_CUT.across} fill="#000"
                  transform={`translate(${FLAG_CUT.x} ${FLAG_CUT.y}) rotate(${FLAG_CUT.angle})`} />
              </mask>
              <mask id="lap-mask" maskUnits="userSpaceOnUse" {...MW}>
                <path ref={lapPath} d={LAP_CENTRELINE} fill="none" stroke="#fff" strokeWidth={LAP_MASK_WIDTH} strokeLinecap="round" strokeLinejoin="round"
                  strokeDasharray={LAP_LENGTH + 60} strokeDashoffset={60 + LAP_LENGTH} />
              </mask>
            </defs>
            <g id="grid">
              {GRID_AXES_X.map((x, i) => (
                <line key={x} ref={setGrid(i)} x1={x} x2={x} y1={-OVERRUN} y2={MAP_VIEW_H + OVERRUN} stroke="var(--map-grid)" strokeWidth={GRID_STROKE} strokeDasharray={GRID_DASH} />
              ))}
              <line ref={setGrid(3)} x1={-OVERRUN} x2={MAP_VIEW_W + OVERRUN} y1={GRID_AXIS_Y} y2={GRID_AXIS_Y} stroke="var(--map-grid)" strokeWidth={GRID_STROKE} strokeDasharray={GRID_DASH} />
              {RINGS.map((r) => (
                <circle key={r.r} cx={HUB.x} cy={HUB.y} r={r.r} fill="none" strokeWidth={r.width} stroke={r.ghost ? "var(--map-grid-ghost)" : "var(--map-grid)"} />
              ))}
              <circle ref={ping} cx={HUB.x} cy={HUB.y} r={HUB.r} fill="none" stroke="var(--accent)" strokeWidth={GRID_STROKE} opacity={0} />
              {CORNER_MARKS.map(([x, y]) => <rect key={`${x}-${y}`} x={x} y={y} width={CORNER_MARK_SIZE} height={CORNER_MARK_SIZE} fill="var(--map-mark)" />)}
              <circle cx={HUB.x} cy={HUB.y} r={HUB.r} fill="var(--map-mark)" />
            </g>
            <g mask="url(#flag-cut)">
              <path d={LAP_CENTRELINE} fill="none" stroke="var(--foreground-on-dark)" strokeWidth={TRACK_WIDTH} strokeLinecap="round" strokeLinejoin="round" />
              <g mask="url(#lap-mask)">
                <path d={LAP_CENTRELINE} fill="none" stroke="var(--accent)" strokeWidth={TRACK_WIDTH} strokeLinecap="round" strokeLinejoin="round" />
              </g>
            </g>
            <g id="markers">
              {TURNS.map((t) => <polygon key={t.x} points={TURN_POINTS} fill="var(--accent)" transform={`translate(${t.x} ${t.y}) rotate(${t.angle})`} />)}
              <path d={FLAG_DIAMONDS} fill="var(--map-mark)" />
            </g>
          </svg>
        </div>
        <canvas ref={trace} className="map-trace" />
      </div>
    </div>
  );
}
