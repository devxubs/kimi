/** One design pixel of the 1440 frame as a share of the section's own width. */
export const px = (value: number) => `${((value / 1440) * 100).toFixed(4)}cqw`;
export const typePx = (value: number) => `max(${px(value)}, var(--type-min, 0px))`;

/** Resolve a CSS custom property to a computed colour string. */
export const readColor = (token: string): string => {
  const probe = document.createElement("span");
  probe.style.cssText = `position:absolute;visibility:hidden;color:var(${token})`;
  document.body.appendChild(probe);
  const c = getComputedStyle(probe).color;
  probe.remove();
  return c;
};
export type Rgb = readonly [number, number, number];
export const readRgb = (token: string): Rgb => {
  const m = readColor(token).match(/[\d.]+/g) ?? ["0", "0", "0"];
  return [Number(m[0]), Number(m[1]), Number(m[2])];
};
export const mixRgb = (a: Rgb, b: Rgb, t: number): Rgb => [
  Math.round(a[0] + (b[0] - a[0]) * t),
  Math.round(a[1] + (b[1] - a[1]) * t),
  Math.round(a[2] + (b[2] - a[2]) * t),
];
