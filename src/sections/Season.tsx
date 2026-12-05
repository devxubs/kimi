import { useRef } from "react";
import { Chequer } from "../components/Chequer";
import { MapStage } from "../components/MapStage";
import { Reveal, Rise } from "../components/Reveal";
import { CFG } from "../lib/spring";
import { useEffect } from "react";
import { watchVisible } from "../lib/hooks";
import { ease, tween } from "../lib/tween";

function Globe() {
  const svg = useRef<SVGSVGElement>(null);
  const meridian = useRef<SVGEllipseElement>(null);
  useEffect(() => {
    const vis = watchVisible(svg.current!);
    return tween(10000, ease.linear, (v) => {
      meridian.current?.setAttribute("rx", String(Math.max(0.5, Math.abs(Math.cos(v * Math.PI * 2)) * 18)));
    }, { loop: true, gate: () => vis.check() });
  }, []);
  return (
    <svg ref={svg} aria-hidden="true" viewBox="0 0 37 23" className="globe" fill="none" stroke="var(--accent)" strokeWidth="1">
      <ellipse cx="18.5" cy="11.5" rx="18" ry="11" />
      <line x1="0.5" y1="11.5" x2="36.5" y2="11.5" />
      <ellipse ref={meridian} cx="18.5" cy="11.5" rx="18" ry="11" />
    </svg>
  );
}

const STATS: [string, string][] = [["P1", "in the championship"], ["6", "wins"], ["9", "podiums."]];

export function Season() {
  const section = useRef<HTMLElement>(null);
  const R = CFG.REVEAL;
  return (
    <section ref={section} data-season className="season">
      <MapStage sectionRef={section} />
      <Chequer carry="light" className="season-chequer" />
      <div className="season-copy">
        <div className="season-left">
          <h2 className="season-h2">
            {["the season", "so far"].map((line, i, a) => (
              <span key={line} className="h2-line">
                <Reveal text={line} stagger={110} delayIn={i * 130} config={R} />
                {i === a.length - 1 && <Rise as="span" gate delay={130 + 110} from={{ opacity: 0 }} to={{ opacity: 1 }} config={R} className="stop">.</Rise>}
              </span>
            ))}
          </h2>
          <Rise gate className="season-rule" delay={2 * 130} from={{ opacity: 0, scaleX: 0 }} to={{ opacity: 1, scaleX: 1 }} config={R} />
          <p className="season-intro">
            <Reveal text="Every race is a step forward. Here's how the season is shaping up." stagger={34} delayIn={2 * 130 + 90} config={CFG.COPY} columnGap={0.22} />
          </p>
        </div>

        <Rise gate className="plate" delay={260} config={R}>
          <svg aria-hidden="true" className="plate-frame" viewBox="0 0 277 78" preserveAspectRatio="none">
            <path d="M0.5 0.5H276.5V69L268 77.5H0.5Z" fill="var(--surface-black)" stroke="var(--accent)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
            <line x1="83" y1="0" x2="83" y2="78" stroke="var(--accent)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
          </svg>
          <div className="plate-badge">
            <Globe />
            <div className="plate-f1">
              <Reveal text="F1" by="letter" stagger={22} delayIn={430} config={CFG.TYPE} columnGap={0.3} />
              <Reveal text="/ 2026" by="letter" stagger={22} delayIn={490} config={CFG.TYPE} columnGap={0.3} className="accent" />
            </div>
          </div>
          <dl className="plate-stats">
            {STATS.map(([k, v], i) => (
              <div key={k} className="plate-row">
                <dt className="accent"><Reveal text={k} by="letter" stagger={22} delayIn={430 + i * 110} config={CFG.TYPE} /></dt>
                <dd><Reveal text={v} by="letter" stagger={22} delayIn={430 + i * 110 + 70} config={CFG.TYPE} /></dd>
              </div>
            ))}
          </dl>
        </Rise>
      </div>
    </section>
  );
}
