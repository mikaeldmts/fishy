import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const toneStyles = {
  neutral: "border-white/15 bg-white/[0.06] text-ink/70",
  water: "border-water-400/40 bg-water-500/15 text-water-200",
  gold: "border-gold-400/40 bg-gold-400/12 text-gold-300",
  coral: "border-coral-400/40 bg-coral-400/12 text-coral-300",
  leaf: "border-leaf-400/40 bg-leaf-400/12 text-leaf-300",
  rune: "border-rune-400/40 bg-rune-400/15 text-rune-300",
  dark: "border-white/20 bg-white/10 text-ink",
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
