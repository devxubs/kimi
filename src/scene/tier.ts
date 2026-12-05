export type TierName = "mobile" | "tablet" | "desktop";
export interface SceneTier {
  name: TierName;
  mobile: boolean;
  coarsePointer: boolean;
  reducedMotion: boolean;
  maxDpr: number;
  frameInterval: number;
  pointerEnabled: boolean;
  antialias: boolean;
  trailSamples: number;
  outline: boolean;
  reveal: boolean;
  freeze: boolean;
}
/** 60fps cap as the shared ticker measures it (two ms under 1000/60). */
const CAP_60 = 1000 / 60 - 2;
const isEnergySaver = (): boolean => {
  const nav = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
  return Boolean(nav.connection?.saveData) || (nav.deviceMemory ?? 8) <= 2;
};
export const getSceneTier = (): SceneTier => {
  const coarse = window.matchMedia("(hover: none) and (pointer: coarse)").matches;
  const width = window.innerWidth;
  const name: TierName = width < 768 || (coarse && width < 1024) ? "mobile" : coarse || width < 1280 ? "tablet" : "desktop";
  const mobile = name === "mobile";
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const saver = isEnergySaver();
  return {
    name, mobile, coarsePointer: coarse, reducedMotion,
    maxDpr: mobile ? 1 : name === "tablet" ? 1.25 : 1.5,
    frameInterval: name === "desktop" ? 0 : CAP_60,
    pointerEnabled: !coarse && !reducedMotion,
    antialias: name === "desktop",
    trailSamples: mobile ? 28 : name === "tablet" ? 44 : 72,
    outline: !mobile,
    reveal: !mobile,
    freeze: reducedMotion || (mobile && saver),
  };
};
