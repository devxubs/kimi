import { MutableRefObject, RefObject, useEffect, useRef, useState } from "react";
import { asset } from "../config";
import { watchVisible } from "../lib/hooks";
import { reportAssetError } from "../lib/errors";
import { subscribe } from "../lib/ticker";
import { DEFAULT_PARAMS, HeroScene, fitSubjectToBox } from "../scene/scene";
import { Img } from "./Img";

interface Props {
  sectionRef: RefObject<HTMLElement | null>;
  boxRef: RefObject<HTMLDivElement | null>;
  sceneRef: MutableRefObject<HeroScene | null>;
  onReady: () => void;
}

const COVERED_AFTER = 1.15;

/** Mounts the WebGL scene, wires pointer / resize / tier changes into it. Falls back to static art if WebGL fails. */
export function HeroCanvas({ sectionRef, boxRef, sceneRef, onReady }: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const container = wrap.current!;
    const cv = canvas.current!;
    const section = sectionRef.current!;
    const box = boxRef.current!;
    let scene: HeroScene;
    try {
      scene = new HeroScene(cv);
    } catch (e) {
      console.error("WebGL unavailable", e);
      setFallback(true);
      onReady();
      return;
    }
    sceneRef.current = scene;
    scene.onError = reportAssetError;
    scene.onReady = onReady;

    const applyFit = () => {
      const s = section.getBoundingClientRect();
      const fit = box.offsetParent !== null
        ? (() => { const b = box.getBoundingClientRect(); return fitSubjectToBox(DEFAULT_PARAMS, { top: b.top - s.top, height: b.height }, container.clientHeight); })()
        : null;
      scene.setParams({
        ...DEFAULT_PARAMS,
        ...fit,
        ...(window.matchMedia("(max-width: 1023px)").matches ? { bgRevealOpacity: 0 } : null),
        ...(window.matchMedia("(hover: none)").matches ? { autoSweepAmount: 0.76 } : null),
        ...(window.matchMedia("(max-width: 639px)").matches ? { sweepRadius: 0.95, sweepWarp: 0.18, autoSweepAmount: 0.55 } : null),
        ...(scene.tier.reveal ? null : { autoSweepAmount: 0 }),
      });
    };

    const onMove = (e: PointerEvent) => scene.setPointer((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
    let bound = false;
    const bindPointer = (on: boolean) => {
      if (on && !bound) window.addEventListener("pointermove", onMove);
      if (!on && bound) window.removeEventListener("pointermove", onMove);
      bound = on;
    };
    bindPointer(scene.tier.pointerEnabled);

    const coarseQuery = window.matchMedia("(hover: none) and (pointer: coarse)");
    const retune = () => { bindPointer(scene.retune().pointerEnabled); applyFit(); };
    coarseQuery.addEventListener("change", retune);

    let lastW = 0, raf = 0;
    const size = () => {
      raf = 0;
      const w = container.clientWidth, h = container.clientHeight;
      if (!w || !h) return;
      const widthChanged = w !== lastW;
      if (!widthChanged && coarseQuery.matches) return; // iOS URL bar: ignore height-only changes
      if (widthChanged) { lastW = w; bindPointer(scene.retune().pointerEnabled); }
      scene.resize(w, h);
      applyFit();
    };
    const ro = new ResizeObserver(() => { if (!raf) raf = requestAnimationFrame(size); });
    ro.observe(container);
    size();

    const vis = watchVisible(container);
    const unsub = subscribe(
      (t) => {
        if (document.visibilityState !== "visible") return;
        if (window.scrollY > window.innerHeight * COVERED_AFTER) return;
        if (!vis.check()) return;
        scene.update(t);
      },
      () => scene.tier.frameInterval,
    );

    return () => {
      unsub(); vis.dispose(); ro.disconnect(); cancelAnimationFrame(raf);
      coarseQuery.removeEventListener("change", retune);
      bindPointer(false);
      sceneRef.current = null;
      scene.dispose();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div ref={wrap} className="hero-scene">
      <canvas ref={canvas} aria-hidden="true" style={{ display: fallback ? "none" : "block" }} />
      {fallback && (
        <>
          <Img src={asset("hero/ui/backdrop-lines.svg")} alt="" aria-hidden="true" className="hero-fallback-bg" />
          <Img src={asset("hero/scene/person-diffuse.webp")} alt="" aria-hidden="true" className="hero-fallback-person" />
        </>
      )}
    </div>
  );
}
