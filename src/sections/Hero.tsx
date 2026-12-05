import { useCallback, useRef, useState } from "react";
import { BracketPanel } from "../components/Bracket";
import { CtaButton } from "../components/CtaButton";
import { HeroCanvas } from "../components/HeroCanvas";
import { Img } from "../components/Img";
import { MobileMenu } from "../components/MobileMenu";
import { Reveal, Rise } from "../components/Reveal";
import { Veil } from "../components/Veil";
import { asset } from "../config";
import { NAV_LINKS, SOCIALS } from "../data/content";
import { CFG } from "../lib/spring";
import type { HeroScene } from "../scene/scene";

const ui = (f: string) => asset(`hero/ui/${f}`);

export function Hero() {
  const section = useRef<HTMLElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<HeroScene | null>(null);
  const [ready, setReady] = useState(false);
  const [entered, setEntered] = useState(false);
  const [veil, setVeil] = useState(true);
  const [menu, setMenu] = useState(false);
  const onReady = useCallback(() => setReady(true), []);
  const onLift = useCallback(() => { sceneRef.current?.beginRise(); setEntered(true); }, []);
  const onGone = useCallback(() => setVeil(false), []);
  const closeMenu = useCallback(() => setMenu(false), []);
  const R = CFG.REVEAL;
  const up = { from: { opacity: 0, y: 1.25 }, to: { opacity: 1, y: 0 }, config: R } as const;

  const meta = [
    { icon: <Img src={ui("flag-italy.webp")} alt="Italy" width={18} height={12} className="ic-flag" />, label: "Italy" },
    { icon: <Img src={ui("icon-rookie.svg")} alt="" aria-hidden="true" width={16} height={16} className="ic-rookie" />, label: "rookie season_2026" },
    { icon: <Img src={ui("mercedes-logo.webp")} alt="" aria-hidden="true" width={14} height={14} className="ic-merc" />, label: "Mercedes-AMG F1 Team" },
  ];

  return (
    <section ref={section} data-hero className="hero">
      <HeroCanvas sectionRef={section} boxRef={box} sceneRef={sceneRef} onReady={onReady} />
      <div className="hero-fit" aria-hidden="true"><div ref={box} className="hero-box" /></div>
      <div className="hero-ramp" aria-hidden="true" />
      <div className="hero-ramp2" aria-hidden="true" />
      {veil && <Veil ready={ready} onLift={onLift} onGone={onGone} />}

      <div className="hero-content">
        <Rise as="header" className="masthead" enabled={entered} delay={0} {...up}>
          <a href="/" aria-label="Grido1 Racing Systems"><Img src={ui("grido1-logo.webp")} alt="" width={424} height={97} className="logo" /></a>
          <nav aria-label="Primary" className="masthead-nav">
            <ul>{NAV_LINKS.map((l) => <li key={l.href}><a href={l.href}>{l.label}</a></li>)}</ul>
          </nav>
          <a href="/garage" className="garage"><span aria-hidden="true">[ </span>Garage<span aria-hidden="true"> → ]</span></a>
          <button className="burger" onClick={() => setMenu(true)} aria-label="Open menu"><span /><span /></button>
        </Rise>

        <div className="hero-middle">
          <div className="identity">
            <Rise as="p" className="driver-id" enabled={entered} delay={180} from={{ opacity: 0 }} to={{ opacity: 1 }} config={R}>driver_012</Rise>
            <h1 className="hero-name">
              <Reveal text="kimi antonelli" stagger={110} delayIn={180} config={R} enabled={entered} />
            </h1>
            <ul className="meta">
              {meta.map((m, i) => (
                <Rise as="li" key={m.label} enabled={entered} delay={180 + 260 + i * 130} config={R}>
                  <span className="meta-ic">{m.icon}</span><span>{m.label}</span>
                </Rise>
              ))}
            </ul>
          </div>

          <Rise className="hero-panels" data-hero-panels="" enabled={entered} delay={900} {...up}>
            <BracketPanel>
              <p className="eyebrow accent">next race</p>
              <div className="nr">
                <dl className="nr-list">
                  <dt>belgian gp</dt>
                  <dd>spa-francorchamps</dd>
                  <dd><time dateTime="2026-07-27">27 jul 2026</time></dd>
                </dl>
                <Img src={ui("circuit-spa.webp")} alt="Spa-Francorchamps circuit layout" width={312} height={199} className="nr-map" data-hero-map="" />
              </div>
            </BracketPanel>
            <BracketPanel>
              <p className="eyebrow accent">Season stats</p>
              <dl className="stats" data-hero-stats="">
                {[["Races", "12"], ["Podiums", "3"], ["Points", "118"]].map(([k, v], i) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd><Reveal text={v} by="letter" stagger={26} delayIn={i * 90} config={CFG.FIGURE} enabled={entered} justify="center" /></dd>
                  </div>
                ))}
              </dl>
            </BracketPanel>
          </Rise>
        </div>

        <Rise className="hero-actions" enabled={entered} delay={1500} {...up}>
          <a href="/trailer" className="trailer">
            <Img src={ui("play-button.svg")} alt="" aria-hidden="true" width={32} height={32} />
            <span><b>watch trailer</b><em>01:26</em></span>
          </a>
          <CtaButton href="/driver/kimi-antonelli" label="view profile" variant="hero" />
          <ul className="socials">{SOCIALS.map((s) => <li key={s.label}><a href={s.href} target="_blank" rel="noreferrer">{s.label}</a></li>)}</ul>
        </Rise>
      </div>
      {menu && <MobileMenu onClose={closeMenu} />}
    </section>
  );
}
