import { CSSProperties, ReactNode } from "react";

const CORNER = "M0 0.5H10V10.5";
/** Four 10px corner strokes — one path drawn four times. */
export function BracketCorners({ transforms }: { transforms?: Record<string, string> }) {
  const tf = transforms ?? { tr: "", tl: "scaleX(-1)", bl: "scale(-1)", br: "scaleY(-1)" };
  const pos: Record<string, CSSProperties> = { tr: { top: 0, right: 0 }, tl: { top: 0, left: 0 }, bl: { bottom: 0, left: 0 }, br: { bottom: 0, right: 0 } };
  return (
    <>
      {Object.keys(pos).map((k) => (
        <svg key={k} aria-hidden="true" viewBox="0 0 10.5 10.5" className="bracket-corner" style={{ ...pos[k], transform: tf[k] }}>
          <path d={CORNER} fill="none" stroke="currentColor" />
        </svg>
      ))}
    </>
  );
}

export function BracketPanel({ children, className, style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <div className={`bracket-panel ${className ?? ""}`} style={style}>
      <BracketCorners />
      {children}
    </div>
  );
}
