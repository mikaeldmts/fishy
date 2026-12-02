import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const rarityStyles: Record<string, string> = {
  COMUM: "border-stone-500/60 bg-stone-500/10 text-stone-600",
  RARO: "border-water-500/70 bg-water-200/50 text-water-700",
  EPICO: "border-rune-500/70 bg-rune-300/40 text-rune-600",
  LENDARIO: "border-gold-500/80 bg-gold-300/50 text-gold-600",
  MITICO: "border-coral-500/80 bg-coral-400/30 text-coral-600",
};

const toneStyles = {
  neutral: "border-ink/30 bg-white/70 text-ink/70",
  water: "border-water-500/70 bg-water-200/50 text-water-700",
  gold: "border-gold-500/80 bg-gold-300/50 text-gold-600",
  coral: "border-coral-500/80 bg-coral-400/30 text-coral-600",
  leaf: "border-leaf-500/70 bg-leaf-300/40 text-leaf-600",
  rune: "border-rune-500/70 bg-rune-300/40 text-rune-600",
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
        "inline-flex items-center gap-1 rounded-pixel border-2 px-2 py-0.5 font-display text-[10px] uppercase tracking-widest",
        rarity ? rarityStyles[rarity] ?? toneStyles.neutral : toneStyles[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
