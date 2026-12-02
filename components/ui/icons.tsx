import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function Base({ size = 16, children, ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      width={size}
      height={size}
      fill="currentColor"
      shapeRendering="crispEdges"
      aria-hidden
      focusable="false"
      {...props}
    >
      {children}
    </svg>
  );
}

/** Concha — moeda principal do jogo. */
export function ShellIcon(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M8 1h1v2h1v1h1v1h1v2h1v3h-1v2H9v1H6v-1H4v-2H3V7h1V5h1V4h1V3h1V1z" opacity="0.35" />
      <path d="M8 2h1v2h1v1h1v2h1v2h-1v2H9v1H6v-1H4V9h1V7h1V5h1V3h1V2z" />
      <path d="M8 3v8M6.5 4.5 7 11M9.5 4.5 9 11M5 7h6" stroke="#fdf6e3" strokeWidth="0.8" opacity="0.9" fill="none" />
    </Base>
  );
}

/** Pérola / gema — moeda de conquistas. */
export function GemIcon(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M5 2h6l3 4-6 8-6-8 3-4z" opacity="0.4" transform="translate(0 1)" />
      <path d="M5 1h6l3 4-6 8-6-8 3-4z" />
      <path d="M5 1 8 13l3-12M2 5h12" stroke="#fdf6e3" strokeWidth="0.7" opacity="0.85" fill="none" />
    </Base>
  );
}

export function FishIcon(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M9 3h2v1h2v2h1v4h-1v2h-2v1H9v1H6v-1H4V9H3V7h1V5h2V4h3V3z" opacity="0.35" />
      <path d="M9 4h2v2h1v4h-1v2H9v1H6v-1H4V9H3V7h1V5h3V4h2z" />
      <rect x="10" y="6" width="1.5" height="1.5" fill="#20150e" />
    </Base>
  );
}

export function RodIcon(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M3 13h2v1H3zM4 11h2v2H4zM5 9h2v2H5zM6 7h2v2H6zM7 5h2v2H7zM8 3h2v2H8zM10 2h3v2h-3z" />
      <path d="M12 4v5h-1V4z" opacity="0.7" />
      <path d="M11 9h2v1h-2z" opacity="0.5" />
    </Base>
  );
}

export function BagIcon(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M4 6h8v7H4z" opacity="0.4" transform="translate(0 1)" />
      <path d="M5 5h6v1h2v8H3V6h2V5z" />
      <path d="M6 5V3h4v2" fill="none" stroke="#20150e" strokeWidth="1.2" />
      <rect x="7" y="8" width="2" height="2" fill="#fdf6e3" />
    </Base>
  );
}

export function CartIcon(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M2 2h2l2 8h7v2H5L3 4H2z" />
      <path d="M6 5h8l-1 4H7z" opacity="0.65" />
      <rect x="6" y="12" width="2" height="2" />
      <rect x="11" y="12" width="2" height="2" />
    </Base>
  );
}

export function WavesIcon(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M2 5h2v1h2v1H2zM10 5h2v1h2v1h-4z" opacity="0.55" />
      <path d="M4 8h2v1h2v1H4zM8 8h2v1h2v1H8z" opacity="0.8" />
      <path d="M2 11h2v1h2v1H2zM10 11h2v1h2v1h-4z" opacity="0.4" />
      <path d="M2 8h2v1H2zM12 8h2v1h-2z" />
    </Base>
  );
}

export function UserIcon(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M6 3h4v1h1v3h-1v1H6V7H5V4h1V3z" />
      <path d="M3 12h1v-1h2v-1h4v1h2v1h1v3H3z" />
    </Base>
  );
}

export function StarIcon(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M8 1 10 6l5 .5-3.5 3.2 1 5L8 12l-4.5 2.7 1-5L1 6.5 6 6z" opacity="0.4" />
      <path d="M8 2 9.6 6H14l-3.4 2.6L12 13 8 10.6 4 13l1.4-4.4L2 6h4.4z" />
    </Base>
  );
}

export function TrophyIcon(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M5 2h6v3h2v2h-2v2H9v2H7v-2H5V7H3V5h2V2z" />
      <path d="M7 11h2v2h2v2H5v-2h2z" opacity="0.7" />
    </Base>
  );
}

export function ChestIcon(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M3 5h10v9H3z" opacity="0.4" transform="translate(0 1)" />
      <path d="M3 6h10v8H3zM4 4h8v2H4z" />
      <rect x="7" y="8" width="2" height="3" fill="#fdf6e3" />
    </Base>
  );
}

/** Casinha — fornalha, cama e um teto. */
export function HomeIcon(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M8 1 1 8h2v6h4V9h2v5h4V8h2L8 1z" opacity="0.45" transform="translate(0 1)" />
      <path d="M8 2 2 8h2v6h3V9h2v5h3V8h2L8 2z" />
      <rect x="7" y="10" width="2" height="4" fill="#fdf6e3" opacity="0.8" />
    </Base>
  );
}

export function BoltIcon(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M8 1 4 9h3l-1 6 5-9H8l1-5z" />
    </Base>
  );
}

export function ClockIcon(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M5 1h6v1H5zM3 3h2v2H3zM11 3h2v2h-2zM2 6h1v4H2zM13 6h1v4h-1zM3 11h2v2H3zM11 11h2v2h-2zM5 14h6v1H5z" />
      <path d="M7 4h2v4h3v2H7z" opacity="0.65" />
    </Base>
  );
}

export function LogOutIcon(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M3 2h6v2H5v8h4v2H3z" />
      <path d="M9 7h4V5l3 3-3 3V9H9z" />
    </Base>
  );
}

export function SparkIcon(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M7 1h2v4h4v2h-4v4H7V7H3V5h4z" opacity="0.45" transform="translate(1 0)" />
      <path d="M6 2h2v3h3v2H8v3H6V7H3V5h3z" />
    </Base>
  );
}

/** Marca do jogo: peixe dentro de um selo de madeira. */
export function BrandMark({ size = 34 }: { size?: number }) {
  return (
    <span
      className="relative grid place-items-center rounded-lg border-[3px] border-ink"
      style={{
        width: size,
        height: size,
        background: "linear-gradient(180deg,#45b8cd,#1f7188 55%,#164f5e)",
        boxShadow: "inset 0 2px 0 rgba(255,255,255,.35), inset 0 -3px 0 rgba(0,0,0,.3), 0 3px 0 rgba(0,0,0,.45)",
      }}
      aria-hidden
    >
      <FishIcon size={size - 12} className="text-cream drop-shadow-[0_1px_0_rgba(0,0,0,.5)]" />
      <span className="pointer-events-none absolute inset-x-1 top-1 h-1 rounded bg-white/30" />
    </span>
  );
}
