import { ReactNode, RefObject, useEffect, useRef } from "react";
import { AssetBanner } from "./components/Img";
import { Footer } from "./sections/Footer";
import { Hero } from "./sections/Hero";
import { Paddock } from "./sections/Paddock";
import { Season } from "./sections/Season";
import { Timeline } from "./sections/Timeline";

const RECEDE_SCALE = 0.9;
const RECEDE_SHADE = 0.55;

interface PinnedLayer { inner: HTMLElement; shade: HTMLElement; next: HTMLElement }

function Pinned({ z, layerRef, innerRef, shadeRef, children }: { z: number; layerRef?: RefObject<HTMLDivElement | null>; innerRef: RefObject<HTMLDivElement | null>; shadeRef: RefObject<HTMLDivElement | null>; children: ReactNode }) {
  return (
    <div ref={layerRef} className="stack-layer" style={{ zIndex: z }}>
      <div ref={innerRef} className="stack-inner">{children}</div>
      <div ref={shadeRef} className="stack-shade" />
    </div>
  );
}

export default function App() {
  const hi = useRef<HTMLDivElement>(null), hs = useRef<HTMLDivElement>(null);
  const si = useRef<HTMLDivElement>(null), ss = useRef<HTMLDivElement>(null);
  const seasonEl = useRef<HTMLDivElement>(null), timelineEl = useRef<HTMLDivElement>(null);

  // The recede: the covered layer scales to 0.9 and darkens to 55% as the next one takes the viewport.
  useEffect(() => {
    const pinned: PinnedLayer[] = [
      { inner: hi.current!, shade: hs.current!, next: seasonEl.current! },
      { inner: si.current!, shade: ss.current!, next: timelineEl.current! },
    ];
    const phone = window.matchMedia("(max-width: 639px)");
    let raf = 0;
    const apply = () => {
      raf = 0;
      const view = window.innerHeight || 1;
      const shrink = phone.matches ? 0 : 1 - RECEDE_SCALE;
      for (const { inner, shade, next } of pinned) {
        const p = Math.min(1, Math.max(0, 1 - next.getBoundingClientRect().top / view));
        inner.style.transform = p > 0 && shrink > 0 ? `scale(${1 - shrink * p})` : "";
        inner.style.willChange = p > 0 && shrink > 0 ? "transform" : "";
        shade.style.opacity = `${RECEDE_SHADE * p}`;
        inner.style.visibility = p >= 1 ? "hidden" : "visible";
      }
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(apply); };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    apply();
    return () => { window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); cancelAnimationFrame(raf); };
  }, []);

  return (
    <>
      <main>
        <div className="stack">
          <Pinned z={0} innerRef={hi} shadeRef={hs}><Hero /></Pinned>
          <Pinned z={10} layerRef={seasonEl} innerRef={si} shadeRef={ss}><Season /></Pinned>
          <div ref={timelineEl} className="stack-last"><Timeline /></div>
        </div>
        <Paddock />
        <Footer />
      </main>
      <AssetBanner />
    </>
  );
}
