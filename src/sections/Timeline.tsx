import { ReactNode, useRef, useState } from "react";
import { Chequer } from "../components/Chequer";
import { Img } from "../components/Img";
import { Reveal, Rise } from "../components/Reveal";
import { asset } from "../config";
import { TIMELINE, TimelineEntry } from "../data/content";
import { useInView, useScrub } from "../lib/hooks";
import { CFG } from "../lib/spring";
import { px } from "../lib/units";
import {
  COPY_LEFT, MARK_SIZE, MARK_SIZE_NARROW, PARALLAX, PLATE_CLIP, PLATE_OUTLINE, PLATE_VIEW, PLATE_WIDTH, RAIL_DASH, RAIL_GAP, RAIL_SOLID,
  ROW_HEIGHT, railHeight, restingPoint,
} from "../lib/timelineGeometry";
import { useSpringStyle } from "../lib/hooks";
import { useEffect } from "react";

/** A layer that moves its content on `top` from +travel to -travel as the row crosses the viewport. */
function ParallaxLayer({ travel, className, style, children, rowRef }: { travel: number; className?: string; style?: React.CSSProperties; children: ReactNode; rowRef: React.RefObject<HTMLElement | null> }) {
  const layer = useRef<HTMLDivElement>(null);
  useScrub(rowRef, "top_bottom", "bottom_top", (p) => {
    if (layer.current) layer.current.style.top = px(travel * (1 - 2 * p));
  });
  return <div ref={layer} className={className} style={{ position: "absolute", top: px(travel), ...style }}>{children}</div>;
}

function Row({ entry, index, hovered, setHovered }: { entry: TimelineEntry; index: number; hovered: number | null; setHovered: (i: number | null) => void }) {
  const row = useRef<HTMLDivElement>(null);
  const slot = useRef<HTMLDivElement>(null);
  const year = useRef<HTMLDivElement>(null);
  const seen = useInView(row, "0% 0% -25% 0%");
  const centre = entry.frame === "centre";
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    if (!centre || !seen) return;
    const t = setTimeout(() => setSettled(true), 2200);
    return () => clearTimeout(t);
  }, [centre, seen]);
  useSpringStyle<HTMLDivElement>({ enabled: settled, from: { opacity: 1 }, to: { opacity: 0.4 }, config: CFG.YEAR_SETTLE }, year);

  useScrub(row, "top_bottom", "top_center", (p) => { if (slot.current) slot.current.style.top = `${-10 * (1 - p)}%`; });

  const width = PLATE_WIDTH[entry.frame];
  const plateTravel = PARALLAX.plate[entry.frame];
  const plateStyle: React.CSSProperties = centre
    ? { left: "50%", transform: "translateX(-50%)", width: px(width) }
    : entry.align === "left" ? { left: "var(--gutter)", width: px(width) } : { right: "var(--gutter)", width: px(width) };

  return (
    <div ref={row} className={`tl-row ${centre ? "tl-centre" : "tl-side"} ${index % 2 ? "alt" : ""}`}
      style={{ height: px(ROW_HEIGHT[entry.frame]), opacity: hovered !== null && hovered !== index ? 0.3 : 1 }}>
      <ParallaxLayer travel={plateTravel} rowRef={row} className="tl-plate-layer" style={{ left: 0, right: 0, height: "100%" }}>
        <div className="tl-plate" style={{ position: "absolute", top: 0, bottom: 0, ...plateStyle }}
          onPointerEnter={() => window.matchMedia("(hover: hover)").matches && setHovered(index)} onPointerLeave={() => setHovered(null)}>
          <div className="tl-fill" style={{ clipPath: "url(#plate-clip)" }}>
            <div ref={slot} className="tl-slot"><Img src={asset(`timeline/${entry.year}.webp`)} alt={entry.alt} width={1420} height={1016} /></div>
          </div>
          <svg aria-hidden="true" className="tl-outline" viewBox={`0 0 ${PLATE_VIEW.width} ${PLATE_VIEW.height}`} preserveAspectRatio="none">
            <path d={PLATE_OUTLINE} fill="none" stroke="var(--timeline-outline)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
          </svg>
        </div>
        <div ref={year} className="tl-year">
          <Reveal text={entry.year} by="letter" stagger={26} config={CFG.YEAR} rootMargin="0% 0% -25% 0%" justify="center" />
        </div>
      </ParallaxLayer>
      {centre && (
        <ParallaxLayer travel={PARALLAX.copy} rowRef={row} style={{ left: px(COPY_LEFT), top: undefined, height: "100%" }} className="tl-copy-layer">
          <Rise as="p" gate rootMargin="0% 0% -25% 0%" delay={220} config={CFG.COPY_TL} className="tl-copy" style={{ width: `min(max(${px(entry.copyWidth ?? 228)}, var(--copy-min-w, 0px)), var(--copy-max-w, 100vw))` }}>
            <b>{entry.lead}</b> {entry.rest}
          </Rise>
        </ParallaxLayer>
      )}
    </div>
  );
}

function Rail() {
  const ref = useRef<HTMLDivElement>(null);
  const progress = useRef<SVGRectElement>(null);
  const marker = useRef<SVGRectElement>(null);
  const track = useRef<SVGLineElement>(null);
  const total = railHeight();
  const rest = restingPoint() * total;
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 1023px)");
    const f = () => setNarrow(mq.matches);
    f(); mq.addEventListener("change", f);
    return () => mq.removeEventListener("change", f);
  }, []);
  const size = narrow ? MARK_SIZE_NARROW : MARK_SIZE;
  useScrub(ref, "top_center", "bottom_bottom", (p) => {
    const run = p * rest;
    progress.current?.setAttribute("height", String(run));
    marker.current?.setAttribute("transform", `translate(8 ${run}) rotate(${(run / rest) * 1800})`);
  });
  return (
    <div ref={ref} className="tl-rail" aria-hidden="true">
      <svg viewBox={`0 0 16 ${total}`} preserveAspectRatio="xMidYMin meet" style={{ overflow: "visible", width: "100%", height: "100%" }}>
        <line x1="8" y1="0" x2="8" y2={RAIL_SOLID} stroke="var(--timeline-rail)" strokeWidth="1" />
        <line ref={track} x1="8" y1={RAIL_SOLID + RAIL_GAP} x2="8" y2={rest} stroke="var(--timeline-rail)" strokeWidth="1" strokeDasharray={`${RAIL_DASH} ${RAIL_DASH}`} />
        <rect ref={progress} x="7.5" y="0" width="1" height="0" fill="var(--foreground-on-dark)" />
        <rect ref={marker} x={-size / 2} y={-size / 2} width={size} height={size} fill="var(--foreground-on-dark)" transform="translate(8 0)" />
      </svg>
    </div>
  );
}

export function Timeline() {
  const [hovered, setHovered] = useState<number | null>(null);
  const R = CFG.REVEAL;
  return (
    <section className="timeline">
      <svg width="0" height="0" aria-hidden="true" style={{ position: "absolute" }}>
        <defs><clipPath id="plate-clip" clipPathUnits="objectBoundingBox"><path d={PLATE_CLIP} /></clipPath></defs>
      </svg>
      <Chequer carry="light" className="timeline-chequer" />
      <div className="tl-wrap">
        <h2 className="tl-h2">
          {["from karts", "to f1"].map((line, i, a) => (
            <span key={line} className="h2-line">
              <Reveal text={line} stagger={110} delayIn={i * 130} config={R} justify="flex-end" />
              {i === a.length - 1 && <Rise as="span" gate delay={130 + 110} from={{ opacity: 0 }} to={{ opacity: 1 }} config={R} className="stop">.</Rise>}
            </span>
          ))}
        </h2>
        <Rail />
        <div className="tl-rows">
          {TIMELINE.map((e, i) => <Row key={e.year} entry={e} index={i} hovered={hovered} setHovered={setHovered} />)}
        </div>
      </div>
    </section>
  );
}
