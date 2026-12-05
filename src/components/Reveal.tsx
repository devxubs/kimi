import { CSSProperties, ReactNode, createElement, useRef } from "react";
import { Pose, useInView, useSpringStyle } from "../lib/hooks";
import { SpringConfig } from "../lib/spring";

interface UnitProps { active: boolean; delay: number; config: SpringConfig; letter: boolean; children: ReactNode }
function Unit({ active, delay, config, letter, children }: UnitProps) {
  const ref = useSpringStyle<HTMLSpanElement>({
    enabled: active, delay, config, unit: "em",
    from: { opacity: 0, y: letter ? 0.3 : 0.35 }, to: { opacity: 1, y: 0 },
  });
  return <span ref={ref} aria-hidden="true" style={{ display: "inline-block" }}>{children}</span>;
}

interface RevealProps {
  text: string;
  by?: "word" | "letter";
  stagger: number;
  delayIn?: number;
  config: SpringConfig;
  enabled?: boolean;
  columnGap?: number;
  justify?: CSSProperties["justifyContent"];
  className?: string;
  style?: CSSProperties;
  rootMargin?: string;
}

/** Word / letter split reveal. Plain string kept visually hidden for assistive tech. */
export function Reveal({ text, by = "word", stagger, delayIn = 0, config, enabled = true, columnGap = 0.3, justify = "flex-start", className, style, rootMargin = "0px" }: RevealProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const seen = useInView(ref, rootMargin);
  const active = enabled && seen;
  const words = text.split(" ").filter(Boolean);
  let i = 0;
  return (
    <>
      <span className="sr-only">{text}</span>
      <span ref={ref} aria-hidden="true" className={className} style={{ display: "flex", flexWrap: "wrap", columnGap: `${columnGap}em`, justifyContent: justify, ...style }}>
        {words.map((w, wi) =>
          by === "word" ? (
            <Unit key={wi} active={active} delay={delayIn + i++ * stagger} config={config} letter={false}>{w}</Unit>
          ) : (
            <span key={wi} style={{ display: "inline-flex", whiteSpace: "nowrap" }}>
              {[...w].map((ch, ci) => (
                <Unit key={ci} active={active} delay={delayIn + i++ * stagger} config={config} letter>{ch}</Unit>
              ))}
            </span>
          ),
        )}
      </span>
    </>
  );
}

interface RiseProps {
  as?: keyof HTMLElementTagNameMap;
  enabled?: boolean;
  gate?: boolean;
  rootMargin?: string;
  delay?: number;
  config?: SpringConfig;
  from?: Pose;
  to?: Pose;
  unit?: string;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
  [key: string]: unknown;
}
/** Block-level spring entrance. Default: rise 0.75rem and fade in. */
export function Rise({ as = "div", enabled = true, gate = false, rootMargin = "0px", delay = 0, config = { tension: 90, friction: 26 }, from = { opacity: 0, y: 0.75 }, to = { opacity: 1, y: 0 }, unit = "rem", className, style, children, ...rest }: RiseProps) {
  const ref = useRef<HTMLElement>(null);
  const seen = useInView(ref, rootMargin);
  useSpringStyle<HTMLElement>({ enabled: enabled && (!gate || seen), delay, config, from, to, unit }, ref);
  return createElement(as as string, { ref, className, style, ...rest }, children);
}
