import Lenis from "lenis";
import { subscribe } from "./ticker";

export let lenis: Lenis | null = null;

/** Runs once, before React mounts, so Lenis is the first subscriber on the ticker. */
export function initMotion() {
  history.scrollRestoration = "manual";
  window.scrollTo(0, 0);
  const root = document.documentElement;
  const fit = () => {
    root.style.fontSize = window.innerWidth > 1920 ? `${(16 * window.innerWidth) / 1920}px` : "";
  };
  fit();
  window.addEventListener("resize", fit);
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    lenis = new Lenis({ smoothWheel: true });
    subscribe((time) => lenis?.raf(time), () => 0);
  }
}
