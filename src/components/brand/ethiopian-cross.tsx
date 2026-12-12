import { cn } from "@/lib/utils";

/**
 * A processional cross in the Ethiopian Orthodox tradition: lattice arms,
 * trefoil terminals, a central diamond and an outer ring of grace.
 * Pure SVG (no request), inherits `currentColor`.
 */
export function EthiopianCross({
  className,
  strokeWidth = 2.2,
  animated = false,
  title,
  style,
}: {
  style?: React.CSSProperties;
  className?: string;
  strokeWidth?: number;
  animated?: boolean;
  title?: string;
}) {
  const arm = (
    <g>
      <path d="M54 46 V24 H66 V46" />
      <path d="M60 27 L64 33 L60 39 L56 33 Z" />
      <path d="M60 4 L70 14 L60 24 L50 14 Z" />
      <circle cx="60" cy="14" r="3.2" />
      <circle cx="45" cy="14" r="3" />
      <circle cx="75" cy="14" r="3" />
      <circle cx="60" cy="1.5" r="1.5" />
      <path d="M48 46 Q60 40 72 46" />
    </g>
  );
  return (
    <svg
      viewBox="-4 -4 128 128"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn(animated && "cross-draw", className)}
      style={style}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
    >
      {title ? <title>{title}</title> : null}
      <circle cx="60" cy="60" r="31" strokeDasharray="2 5" strokeWidth={strokeWidth * 0.7} />
      {arm}
      <g transform="rotate(90 60 60)">{arm}</g>
      <g transform="rotate(180 60 60)">{arm}</g>
      <g transform="rotate(270 60 60)">{arm}</g>
      <rect x="49" y="49" width="22" height="22" transform="rotate(45 60 60)" />
      <circle cx="60" cy="60" r="6" />
      {[45, 135, 225, 315].map((a) => (
        <g key={a} transform={`rotate(${a} 60 60)`}>
          <path d="M60 22 L63 27 L60 32 L57 27 Z" />
        </g>
      ))}
    </svg>
  );
}
