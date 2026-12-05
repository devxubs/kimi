import { useEffect, useRef } from "react";
import { asset } from "../config";
import { CFG, atRest, stepSpring } from "../lib/spring";
import { subscribe } from "../lib/ticker";

const CLEAR_MS = 430;
const PAUSE_MS = 240;
const LIFT_TIMEOUT_MS = 3000;
const WAIT_TARGET = 0.7;

/** The loading veil: helmet silhouette fills from the top; a 4px meter along the foot. */
export function Veil({ ready, onLift, onGone }: { ready: boolean; onLift: () => void; onGone: () => void }) {
  const root = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const meter = useRef<HTMLDivElement>(null);
  const meterWrap = useRef<HTMLDivElement>(null);
  const name = useRef<HTMLDivElement>(null);
  const state = useRef({
    ready: false,
    progress: { x: 0, v: 0 },
    clear: { x: 0, v: 0 },
    lift: { x: 0, v: 0 },
    nameIn: { x: 0, v: 0 },
    liftStarted: false,
    liftAt: 0,
  });
  const cbs = useRef({ onLift, onGone });
  cbs.current = { onLift, onGone };

  useEffect(() => {
    const s = state.current;
    let last = -1;
    const nameTimer = setTimeout(() => { s.nameIn.v = 0.0001; }, 260);
    let nameOn = false;
    const t0 = performance.now();
    const unsub = subscribe((t) => {
      const dt = last < 0 ? 16 : t - last;
      last = t;
      if (!nameOn && performance.now() - t0 > 260) nameOn = true;
      const pTarget = s.ready ? 1 : WAIT_TARGET;
      [s.progress.x, s.progress.v] = stepSpring(s.progress.x, s.progress.v, pTarget, s.ready ? CFG.PROGRESS_READY : CFG.PROGRESS_WAIT, dt);
      [s.clear.x, s.clear.v] = stepSpring(s.clear.x, s.clear.v, s.ready ? 1 : 0, CFG.CLEAR, dt);
      [s.lift.x, s.lift.v] = stepSpring(s.lift.x, s.lift.v, s.liftStarted ? 1 : 0, CFG.VEIL, dt);
      [s.nameIn.x, s.nameIn.v] = stepSpring(s.nameIn.x, s.nameIn.v, nameOn ? 1 : 0, { tension: 110, friction: 26 }, dt);
      const p = Math.min(1, Math.max(0, s.progress.x));
      if (sheet.current) sheet.current.style.transform = `scaleY(${p})`;
      if (meter.current) meter.current.style.transform = `scaleX(${p})`;
      if (content.current) {
        content.current.style.opacity = String(Math.max(0, 1 - s.clear.x));
        content.current.style.transform = `translateY(${-0.75 * s.clear.x}rem)`;
      }
      if (meterWrap.current) meterWrap.current.style.opacity = String(Math.max(0, 1 - s.clear.x));
      if (name.current) {
        name.current.style.opacity = String(Math.min(1, Math.max(0, s.nameIn.x)));
        name.current.style.transform = `translateY(${0.6 * (1 - s.nameIn.x)}rem)`;
      }
      const veilOpacity = Math.max(0, 1 - s.lift.x);
      if (root.current) root.current.style.opacity = String(veilOpacity);
      const timedOut = s.liftStarted && performance.now() - s.liftAt > LIFT_TIMEOUT_MS;
      if (s.liftStarted && (veilOpacity <= 0.004 || (timedOut && atRest(s.lift.x, s.lift.v, 1, 0.5)) || timedOut)) {
        unsub();
        cbs.current.onGone();
      }
    });
    return () => { unsub(); clearTimeout(nameTimer); };
  }, []);

  useEffect(() => {
    if (!ready) return;
    const s = state.current;
    s.ready = true;
    const timer = setTimeout(() => {
      s.liftStarted = true;
      s.liftAt = performance.now();
      if (root.current) root.current.style.pointerEvents = "none";
      cbs.current.onLift();
    }, CLEAR_MS + PAUSE_MS);
    return () => clearTimeout(timer);
  }, [ready]);

  return (
    <div ref={root} className="veil" role="status" aria-label={ready ? "Loaded" : "Loading Grido1 Racing Systems"} style={{ pointerEvents: ready ? "none" : "auto" }}>
      <div ref={content} className="veil-content">
        <div className="veil-helmet" style={{ maskImage: `url(${asset("hero/ui/helmet-mask.png")})`, WebkitMaskImage: `url(${asset("hero/ui/helmet-mask.png")})` }}>
          <div className="veil-shell" />
          <div ref={sheet} className="veil-sheet" style={{ transform: "scaleY(0)" }} />
        </div>
        <div ref={name} className="veil-name" style={{ opacity: 0 }}>kimi antonelli</div>
      </div>
      <div ref={meterWrap} className="veil-meter">
        <div ref={meter} className="veil-meter-fill" style={{ transform: "scaleX(0)" }} />
      </div>
    </div>
  );
}
