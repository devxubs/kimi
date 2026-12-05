import { CSSProperties, useEffect, useRef, useState } from "react";
import { BracketCorners } from "../components/Bracket";
import { Chequer } from "../components/Chequer";
import { Contours } from "../components/Contours";
import { CtaButton } from "../components/CtaButton";
import { Img } from "../components/Img";
import { Reveal, Rise } from "../components/Reveal";
import { asset } from "../config";
import { CALENDAR, CALENDAR_LINKS } from "../data/content";
import { useInView, useScrub, watchVisible } from "../lib/hooks";
import { CFG } from "../lib/spring";
import { ease, tween } from "../lib/tween";
import { px, typePx } from "../lib/units";

const U = (n: number) => `calc(var(--u) * ${n})`;
const spread = (x: number) => `calc(50% + ${px(x - 720)} * var(--cal-spread, 1))`;
const CARD_DELAY = 560, CARD_STAGGER = 90;

function Brackets({ left, right, top, bottom, delay, className, stroke = "var(--foreground)", gate = true, enabled = true }: {
  left: string; right: string; top: string; bottom: string; delay: number; className?: string; stroke?: string; gate?: boolean; enabled?: boolean;
}) {
  const tf = { tl: "rotate(270deg)", tr: "none", br: "rotate(90deg)", bl: "rotate(180deg)" };
  const size = U(10);
  const corners: [string, CSSProperties][] = [
    ["tl", { left: `calc(${left} - var(--bracket-spread, 0px))`, top: `calc(${top} - var(--bracket-spread, 0px))` }],
    ["tr", { left: `calc(${right} + var(--bracket-spread, 0px) - ${size})`, top: `calc(${top} - var(--bracket-spread, 0px))` }],
    ["bl", { left: `calc(${left} - var(--bracket-spread, 0px))`, top: `calc(${bottom} + var(--bracket-spread, 0px) - ${size} + var(--bracket-stretch, 0px))` }],
    ["br", { left: `calc(${right} + var(--bracket-spread, 0px) - ${size})`, top: `calc(${bottom} + var(--bracket-spread, 0px) - ${size} + var(--bracket-stretch, 0px))` }],
  ];
  return (
    <Rise gate={gate} enabled={enabled} delay={delay} from={{ opacity: 0 }} to={{ opacity: 1 }} config={CFG.REVEAL} className={`pd-brackets ${className ?? ""}`} style={{ color: stroke }}>
      {corners.map(([k, st]) => (
        <svg key={k} aria-hidden="true" viewBox="0 0 10.5 10.5" className="pd-corner" style={{ ...st, width: size, height: size, transform: tf[k as keyof typeof tf] }}>
          <path d="M0 0.5H10V10.5" fill="none" stroke="currentColor" />
        </svg>
      ))}
    </Rise>
  );
}

const STATS = [
  { icon: "icon-flag.svg", label: "last result", value: "P4" },
  { icon: "icon-bars.svg", label: "points gained", value: "+12" },
  { icon: "icon-trophy.svg", label: "championship", value: "P1" },
  { icon: "icon-gauge.svg", label: "points", value: "118" },
];

function LiveMarker() {
  const ring = useRef<SVGCircleElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const vis = watchVisible(svg.current!);
    return tween(3200, ease.outQuad, (v) => {
      ring.current?.setAttribute("r", String(5.5 + v * 5.5 * 3.4));
      ring.current?.setAttribute("opacity", String(0.5 * (1 - v) ** 2));
    }, { loop: true, gate: () => vis.check() });
  }, []);
  return (
    <svg ref={svg} aria-hidden="true" viewBox="-30 -30 60 60" className="pd-pulse">
      <circle ref={ring} cx="0" cy="0" r="5.5" fill="none" stroke="var(--accent)" strokeWidth="1" vectorEffect="non-scaling-stroke" opacity="0" />
    </svg>
  );
}

function Link({ x, w, i, on }: { x: number; w: number; i: number; on: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const right = i < 2; // the two left of the live round crawl right, the others crawl left
  useEffect(() => {
    const vis = watchVisible(ref.current!);
    const dir = right ? 1 : -1;
    return tween(5200, ease.linear, (v) => { if (ref.current) ref.current.style.backgroundPositionX = `calc(${px(11.45)} * ${v * dir})`; }, { loop: true, gate: () => vis.check() });
  }, [right]);
  return (
    <Rise enabled={on} delay={CARD_DELAY + i * CARD_STAGGER} from={{ opacity: 1, scaleX: 0 }} to={{ opacity: 1, scaleX: 1 }} config={CFG.REVEAL}
      className="pd-link" style={{ left: spread(x + w / 2), marginLeft: `calc(${px(w / 2)} * var(--cal-spread,1) * -1)`, width: `calc(${px(w)} * var(--cal-spread,1))`, top: `calc(${px(131.5)} + var(--cal-mark-drop, 0px))`, transformOrigin: "left" }}>
      <div ref={ref} className="pd-dash" />
    </Rise>
  );
}

function Calendar() {
  const strip = useRef<HTMLDivElement>(null);
  const on = useInView(strip, "0% 0% -20% 0%");
  const [liveHover, setLiveHover] = useState(false);
  return (
    <div ref={strip} className="pd-band" style={{ "--bracket-spread": liveHover ? px(5) : "0px" } as CSSProperties}>
      {CALENDAR_LINKS.map((l, i) => <Link key={l.x} x={l.x} w={l.w} i={i} on={on} />)}
      {CALENDAR.map((c, i) => {
        const live = c.marker === "live";
        const delay = CARD_DELAY + i * CARD_STAGGER;
        return (
          <div key={c.name}>
            <Rise enabled={on} delay={delay} from={{ opacity: 0, y: 0.5 }} to={{ opacity: 1, y: 0 }} config={CFG.REVEAL}
              className={`pd-card ${live ? "live" : ""}`}
              style={{ left: `calc(${spread(c.x + c.w / 2)} - ${px(c.w / 2)})`, top: `calc(${px(43)} + var(--cal-card-drop, 0px))`, width: `var(--cal-card-w, ${px(c.w)})`, gap: typePx(12) }}
              onPointerEnter={() => live && setLiveHover(true)} onPointerLeave={() => live && setLiveHover(false)}>
              <span className="pd-round" style={{ fontSize: typePx(12), letterSpacing: px(-0.24) }}>{c.round}</span>
              <Rise as="span" enabled={on} delay={delay + 110} from={{ opacity: 0, y: 0.3 }} to={{ opacity: 1, y: 0 }} unit="em" config={CFG.NAME} className="pd-name" style={{ fontSize: `max(${typePx(18)}, var(--copy-min-size, 0px))` }}>{c.name}</Rise>
              <span className="pd-date" style={{ fontSize: typePx(14), letterSpacing: px(-0.28) }}>{c.date}</span>
            </Rise>
            <Rise enabled={on} delay={delay + 60} from={{ opacity: 0 }} to={{ opacity: 1 }} config={CFG.REVEAL} className="pd-marker"
              style={{ left: spread(c.x + c.w / 2), top: `calc(${px(126)} + var(--cal-mark-drop, 0px))` }}>
              {c.marker === "p6" || c.marker === "p4" ? <span style={{ fontSize: typePx(12) }}>{c.marker}</span>
                : live ? (<><svg aria-hidden="true" viewBox="0 0 11 11" width="11" height="11"><circle cx="5.5" cy="5.5" r="5.5" fill="var(--accent)" /></svg><LiveMarker /></>)
                : <svg aria-hidden="true" viewBox="0 0 11 11" width="11" height="11"><circle cx="5.5" cy="5.5" r="5" fill="none" stroke="#fff" /></svg>}
            </Rise>
          </div>
        );
      })}
      <Brackets left={spread(669)} right={spread(781)} top={px(32)} bottom={px(113)} delay={CARD_DELAY + 5 * CARD_STAGGER} stroke="var(--accent)" gate={false} enabled={on} className="pd-live-bracket" />
    </div>
  );
}

export function Paddock() {
  const section = useRef<HTMLElement>(null);
  const portrait = useRef<HTMLDivElement>(null);
  const R = CFG.REVEAL;
  useScrub(section, "top_bottom", "bottom_top", (p) => { if (portrait.current) portrait.current.style.top = px(-48 * p); });
  const col = { left: "calc(100% - 2.2222cqw - 12 * var(--u) - 193 * var(--u))" };
  const frameRight = "calc(100% - 2.2222cqw)";
  const frameLeft = `calc(${frameRight} - ${U(193)} - ${U(25)})`;

  return (
    <section ref={section} className="paddock">
      <Contours token="--paddock-contour" />
      <div className="pd-band-bg" />
      <div ref={portrait} className="pd-portrait">
        <Img src={asset("paddock/portrait.webp")} alt="Kimi Antonelli in the paddock" width={1350} height={1165} />
      </div>
      <div className="pd-melt" />
      <Chequer carry="dark" className="paddock-chequer" />

      <h2 className="pd-h2">
        {["from the", "paddock"].map((line, i, a) => (
          <span key={line} className="h2-line">
            <Reveal text={line} stagger={110} delayIn={i * 130} config={R} />
            {i === a.length - 1 && <Rise as="span" gate delay={130 + 110} from={{ opacity: 0 }} to={{ opacity: 1 }} config={R} className="stop">.</Rise>}
          </span>
        ))}
      </h2>

      <div className="pd-intro">
        <p>
          <Reveal text="A composed drive through a difficult weekend secured another podium — and kept Kimi at the top of the championship." stagger={30} delayIn={2 * 130 + 90} config={CFG.COPY} columnGap={0.22} />
        </p>
        <Rise gate delay={2 * 130 + 260}><CtaButton href="/stories/hungarian-gp" label="read story" variant="paddock" /></Rise>
      </div>

      <div className="pd-panels">
        <Brackets left={frameLeft} right={frameRight} top={U(32)} bottom={U(105)} delay={320} />
        <Rise gate delay={410} className="pd-meet" style={{ left: col.left, top: U(43), width: U(193), gap: U(6), fontSize: U(14) }}>
          <b>hungarian gp</b><span>silverstone</span><span>july 12, 2026</span>
        </Rise>
        <Brackets left={frameLeft} right={frameRight} top={U(137)} bottom={U(535)} delay={460} />
        <div className="pd-stats" style={{ left: col.left, top: U(147), width: U(193) }}>
          {STATS.map((s, i) => (
            <div key={s.label}>
              {i > 0 && <Rise gate as="div" delay={460 + i * 90} from={{ opacity: 1, scaleX: 0 }} to={{ opacity: 1, scaleX: 1 }} config={R} className="pd-rule" style={{ margin: `${U(24)} 0 ${U(23)}` }} />}
              <Rise gate delay={460 + i * 90 + 40} className="pd-stat" style={{ height: U(58), gap: U(24) }}>
                <Img src={asset(`paddock/${s.icon}`)} alt="" aria-hidden="true" style={{ width: U(31), height: U(31) }} />
                <div>
                  <span className="pd-stat-label" style={{ fontSize: U(12), letterSpacing: U(-0.48) }}>{s.label}</span>
                  <span className="pd-stat-fig" style={{ fontSize: U(38), letterSpacing: U(-3.04) }}>
                    <Reveal text={s.value} by="letter" stagger={24} delayIn={460 + i * 90 + 40 + 120} config={CFG.FIGURE} />
                  </span>
                </div>
              </Rise>
            </div>
          ))}
        </div>
      </div>
      <Calendar />
    </section>
  );
}
