import { RefObject, useEffect, useLayoutEffect, useRef, useState } from "react";
import { subscribe } from "./ticker";
import { SpringConfig, atRest, stepSpring } from "./spring";

/** "Loop in view" rule: compute only while visible, plus ten frames after leaving. */
export function watchVisible(el: Element) {
  let inView = false;
  let grace = 0;
  const io = new IntersectionObserver(([e]) => {
    inView = e.isIntersecting;
    if (inView) grace = 10;
  });
  io.observe(el);
  return {
    check() {
      if (inView) { grace = 10; return true; }
      if (grace > 0) { grace -= 1; return true; }
      return false;
    },
    dispose() { io.disconnect(); },
  };
}

/** useInView with `once` latching (also serves the "forward" mode). */
export function useInView(ref: RefObject<Element | null>, rootMargin = "0px", once = true) {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) { setSeen(true); if (once) io.disconnect(); }
        else if (!once) setSeen(false);
      },
      { rootMargin },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref, rootMargin, once]);
  return seen;
}

const POS = (bb: DOMRect, vh: number) => ({
  top_top: bb.top, center_top: bb.top + bb.height / 2, bottom_top: bb.bottom,
  top_bottom: bb.top - vh, center_bottom: bb.top + bb.height / 2 - vh, bottom_bottom: bb.bottom - vh,
  top_center: bb.top - vh / 2, center_center: bb.top + bb.height / 2 - vh / 2, bottom_center: bb.bottom - vh / 2,
});
export type ScrollPos = keyof ReturnType<typeof POS>;

/** Scrub trigger: progress 0..1 from the element's rect, read inside the ticker (10ms). */
export function useScrub(ref: RefObject<Element | null>, start: ScrollPos, end: ScrollPos, onProgress: (p: number) => void) {
  const cb = useRef(onProgress);
  cb.current = onProgress;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const vis = watchVisible(el);
    const run = () => {
      if (!vis.check()) return;
      const poses = POS(el.getBoundingClientRect(), window.innerHeight);
      const a = poses[start], b = poses[end];
      const length = Math.abs(a - b) || 1;
      cb.current(Math.min(Math.max(0, 1 - (a + length) / length), 1));
    };
    const unsub = subscribe(run, () => 10);
    run();
    return () => { unsub(); vis.dispose(); };
  }, [ref, start, end]);
}

export interface Pose { opacity?: number; y?: number; scaleX?: number }
interface SpringStyleOpts {
  enabled: boolean;
  from: Pose;
  to: Pose;
  unit?: string;
  config: SpringConfig;
  delay?: number;
}

/** Drives opacity / translateY / scaleX of one element with a damped spring, imperatively. */
export function useSpringStyle<T extends Element>(o: SpringStyleOpts, external?: RefObject<T | null>) {
  const own = useRef<T>(null);
  const ref = external ?? own;
  const optsRef = useRef(o);
  optsRef.current = o;
  const st = useRef({
    cur: { ...o.from } as Record<string, number>,
    vel: {} as Record<string, number>,
    tgt: { ...o.from } as Record<string, number>,
    unsub: null as null | (() => void),
    timer: 0 as unknown as ReturnType<typeof setTimeout>,
  });

  const apply = () => {
    const el = ref.current as unknown as HTMLElement | null;
    if (!el) return;
    const c = st.current.cur;
    const unit = optsRef.current.unit ?? "em";
    if (c.opacity !== undefined) el.style.opacity = String(c.opacity);
    const tf: string[] = [];
    if (c.y !== undefined) tf.push(`translateY(${c.y}${unit})`);
    if (c.scaleX !== undefined) tf.push(`scaleX(${c.scaleX})`);
    if (tf.length) el.style.transform = tf.join(" ");
  };

  useLayoutEffect(() => { apply(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const s = st.current;
    clearTimeout(s.timer);
    const go = () => {
      s.tgt = { ...(optsRef.current.enabled ? optsRef.current.to : optsRef.current.from) } as Record<string, number>;
      if (s.unsub) return;
      let last = -1;
      s.unsub = subscribe((t) => {
        const dt = last < 0 ? 16 : t - last;
        last = t;
        let rest = true;
        for (const k of Object.keys(s.tgt)) {
          const x = s.cur[k] ?? 0;
          const [nx, nv] = stepSpring(x, s.vel[k] ?? 0, s.tgt[k], optsRef.current.config, dt);
          if (atRest(nx, nv, s.tgt[k])) { s.cur[k] = s.tgt[k]; s.vel[k] = 0; }
          else { s.cur[k] = nx; s.vel[k] = nv; rest = false; }
        }
        apply();
        if (rest) { s.unsub?.(); s.unsub = null; }
      });
    };
    if (o.enabled) s.timer = setTimeout(go, o.delay ?? 0);
    else go();
    return () => clearTimeout(s.timer);
  }, [o.enabled]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => () => { st.current.unsub?.(); st.current.unsub = null; }, []);
  return ref;
}
