import { CSSProperties } from "react";

const BODY = "M220 42L212.932 50H0V0H220V42Z";
const ARROW = "M0 5.35355H13M8 10.3536L13 5.35355L8 0.353553";

export type CtaVariant = "hero" | "paddock" | "footer";
const SPEC = {
  hero: { box: "0 0 220 50", path: BODY },
  paddock: { box: "0 0 217 50", path: "M0.5 0.5H216.5V42L209 49.5H0.5Z" },
  footer: { box: "0 0 275 50", path: "M0.5 0.5H274.5V41.165L266.165 49.5H0.5Z" },
} as const;

export function CtaButton({ href, label, variant, className, style }: { href: string; label: string; variant: CtaVariant; className?: string; style?: CSSProperties }) {
  const s = SPEC[variant];
  return (
    <a href={href} className={`cta cta-${variant} ${className ?? ""}`} style={style}>
      <svg aria-hidden="true" className="cta-frame" viewBox={s.box} preserveAspectRatio="none">
        {variant === "hero" && <path d={s.path} fill="#0E0F14" />}
        {variant === "paddock" && <path d={s.path} fill="var(--surface-black)" stroke="var(--accent)" strokeWidth="1" vectorEffect="non-scaling-stroke" />}
        <path className="cta-flood" d={s.path} fill="var(--accent)" />
        {variant === "hero" && (
          <>
            <path d={s.path} fill="none" stroke="var(--accent)" strokeOpacity="0.25" />
            <path d="M205 49.5H213L219.5 42V36M212 0.5H219.5V7M8 0.5H0.5V7M7.5 49.5H0.5V42.5" fill="none" stroke="var(--accent)" />
          </>
        )}
        {variant === "footer" && <path d={s.path} fill="none" stroke="var(--accent)" strokeWidth="1" vectorEffect="non-scaling-stroke" />}
      </svg>
      <span className="cta-label">
        <span>{label}</span>
        <svg aria-hidden="true" className="cta-arrow" viewBox="0 0 13.7071 10.7071">
          <path d={ARROW} fill="none" stroke="currentColor" />
        </svg>
      </span>
    </a>
  );
}
