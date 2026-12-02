import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const toneStyles = {
  neutral: "border-ink/40 bg-[#fdf8ec] text-ink/65",
  water: "border-water-600/55 bg-water-100/80 text-water-700",
  gold: "border-gold-500/80 bg-gold-300/70 text-gold-600",
  coral: "border-coral-500/70 bg-coral-400/35 text-coral-600",
  leaf: "border-leaf-500/70 bg-leaf-300/50 text-leaf-600",
  rune: "border-rune-500/70 bg-rune-300/50 text-rune-600",
  dark: "border-ink bg-ink text-cream",
} as const;

export function Badge({
  children,
  rarity,
  tone = "neutral",
  className,
}: {
  children: ReactNode;
  rarity?: string;
  tone?: keyof typeof toneStyles;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "badge",
        rarity ? `rarity-${rarity}` : toneStyles[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
