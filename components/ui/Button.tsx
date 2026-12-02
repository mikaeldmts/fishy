import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "gold" | "water" | "wood" | "ghost" | "danger" | "rune";

const variants: Record<Variant, string> = {
  primary: "pixel-btn-primary",
  gold: "pixel-btn-gold",
  water: "pixel-btn-water",
  wood: "pixel-btn-wood",
  ghost: "pixel-btn-ghost",
  danger: "pixel-btn-danger",
  rune: "pixel-btn-rune",
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: "sm" | "md" | "lg";
  loading?: boolean;
  icon?: ReactNode;
}

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  className,
  children,
  disabled,
  icon,
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(
        "pixel-btn",
        variants[variant],
        size === "sm" && "pixel-btn-sm",
        size === "lg" && "pixel-btn-lg",
        className,
      )}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? (
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2 w-2 animate-pulse rounded-sm bg-current" />
          <span className="inline-block h-2 w-2 animate-pulse rounded-sm bg-current [animation-delay:120ms]" />
          <span className="inline-block h-2 w-2 animate-pulse rounded-sm bg-current [animation-delay:240ms]" />
        </span>
      ) : (
        <>
          {icon}
          {children}
        </>
      )}
    </button>
  );
}
