import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { asset } from "../config";
import { Rise } from "./Reveal";
import { Img } from "./Img";
import { lenis } from "../lib/motion";
import { CFG } from "../lib/spring";
import { NAV_LINKS } from "../data/content";

/** Full-screen sheet, appended to <body> so a transformed masthead cannot trap it. */
export function MobileMenu({ onClose }: { onClose: () => void }) {
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    lenis?.stop();
    document.documentElement.style.cssText += ";position:relative;overflow:hidden;height:100%";
    close.current?.focus();
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const mq = window.matchMedia("(min-width: 1280px)");
    const wide = () => mq.matches && onClose();
    window.addEventListener("keydown", key);
    mq.addEventListener("change", wide);
    return () => {
      lenis?.start();
      const root = document.documentElement;
      root.style.position = ""; root.style.overflow = ""; root.style.height = "";
      window.removeEventListener("keydown", key);
      mq.removeEventListener("change", wide);
    };
  }, [onClose]);

  return createPortal(
    <Rise className="menu-sheet" role="dialog" aria-modal="true" aria-label="Menu" from={{ opacity: 0 }} to={{ opacity: 1 }} config={CFG.SHEET}>
      <div className="menu-top">
        <a href="/" onClick={onClose} aria-label="Grido1 Racing Systems"><Img src={asset("hero/ui/grido1-logo.webp")} alt="Grido1 Racing Systems" width={424} height={97} className="logo" /></a>
        <button ref={close} className="menu-close" onClick={onClose} aria-label="Close menu"><span /><span /></button>
      </div>
      <nav className="menu-nav" aria-label="Menu">
        {[...NAV_LINKS, { label: "Garage", href: "/garage" }].map((l, i) => (
          <Rise key={l.href} delay={120 + i * 55} config={CFG.ITEM}>
            <a href={l.href} onClick={onClose}>{l.label}</a>
          </Rise>
        ))}
      </nav>
    </Rise>,
    document.body,
  );
}
