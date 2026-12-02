import type { ButtonHTMLAttributes } from "react";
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
}

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  className,
  children,
  disabled,
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(
        "pixel-btn",
        variants[variant],
        size === "sm" && "pixel-btn-sm",
        size === "lg" && "px-6 py-3 text-base",
        className,
      )}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? <span className="animate-pulse">...</span> : children}
    </button>
  );
}
