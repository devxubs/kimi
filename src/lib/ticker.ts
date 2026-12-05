/** One rAF loop, reference counted. Subscribers run when time - last > getFramerate(). */
interface Sub { cb: (time: number) => void; fps: () => number; last: number }
const subs = new Set<Sub>();
let raf = 0;
const loop = (time: number) => {
  raf = requestAnimationFrame(loop);
  for (const s of [...subs]) {
    if (time - s.last > s.fps()) {
      s.last = time;
      s.cb(time);
    }
  }
};
export function subscribe(cb: (time: number) => void, fps: () => number = () => 0): () => void {
  const sub: Sub = { cb, fps, last: -Infinity };
  subs.add(sub);
  if (subs.size === 1) raf = requestAnimationFrame(loop);
  return () => {
    subs.delete(sub);
    if (subs.size === 0) cancelAnimationFrame(raf);
  };
}
