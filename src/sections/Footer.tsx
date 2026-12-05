import { useRef } from "react";
import { Contours } from "../components/Contours";
import { CtaButton } from "../components/CtaButton";
import { Img } from "../components/Img";
import { Reveal, Rise } from "../components/Reveal";
import { asset } from "../config";
import { NAV_LINKS, SOCIALS } from "../data/content";
import { useScrub } from "../lib/hooks";
import { CFG } from "../lib/spring";
import { px } from "../lib/units";

const FOOT_BOTTOM = "max(2.2222cqw, var(--foot-bottom-min, 0px))";

export function Footer() {
  const section = useRef<HTMLElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  // The window ends at "bottom bottom": the figure rides back into place as the page bottoms out.
  useScrub(section, "top_bottom", "bottom_bottom", (p) => { if (layer.current) layer.current.style.top = px(60 * (1 - p)); });
  const R = CFG.REVEAL;

  return (
    <section ref={section} className="footer">
      <div className="ft-panel"><Contours token="--footer-contour" /></div>

      <div className="ft-figure">
        <div ref={layer} className="ft-figure-layer" style={{ top: px(60) }}>
          <Img src={asset("footer/body.webp")} alt="" aria-hidden="true" className="ft-body" width={1536} height={1024} />
          <Img src={asset("footer/helmet.webp")} alt="Kimi Antonelli's helmet" className="ft-helmet" width={1536} height={1024} />
        </div>
      </div>

      <Rise gate delay={120} from={{ opacity: 0 }} to={{ opacity: 1 }} config={R} className="ft-logo" role="img" aria-label="GRID01 Racing Systems"
        style={{ maskImage: `url(${asset("footer/logo-mask.png")})`, WebkitMaskImage: `url(${asset("footer/logo-mask.png")})` }} />

      <h2 className="ft-h2">
        {["keep pushing", "forward"].map((line, i, a) => (
          <span key={line} className="h2-line">
            <Reveal text={line} stagger={110} delayIn={i * 130} config={R} justify="flex-end" />
            {i === a.length - 1 && <Rise as="span" gate delay={130 + 110} from={{ opacity: 0 }} to={{ opacity: 1 }} config={R} className="stop">.</Rise>}
          </span>
        ))}
      </h2>

      <nav className="ft-nav" aria-label="Footer">
        {NAV_LINKS.map((l, i) => (
          <a key={l.href} href={l.href}>
            <Reveal text={l.label} by="letter" stagger={22} delayIn={260 + i * 80} config={CFG.ROW} columnGap={0.2} />
          </a>
        ))}
      </nav>

      <Rise gate delay={640} className="ft-copy" style={{ bottom: FOOT_BOTTOM }}>© 2026 GRID01 Racing Systems. All rights reserved.</Rise>
      <Rise gate delay={720} className="ft-cta" style={{ bottom: FOOT_BOTTOM }}><CtaButton href="/legal" label="legal documents" variant="footer" /></Rise>
      <Rise gate delay={800} className="ft-social" style={{ bottom: FOOT_BOTTOM }}>
        {SOCIALS.map((s) => <a key={s.label} href={s.href} target="_blank" rel="noreferrer">{s.label}</a>)}
      </Rise>
    </section>
  );
}
