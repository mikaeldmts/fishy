import { cn } from "@/lib/utils";

export function StatCard({
  label,
  value,
  hint,
  tone = "light",
}: {
  label: string;
  value: string | number;
  hint?: string;
  tone?: "light" | "gold" | "water" | "coral" | "rune" | "leaf";
}) {
  const tones = {
    light: "border-white/10 bg-white/[0.03]",
    gold: "border-gold-500/50 bg-gold-300/25",
    water: "border-water-500/50 bg-water-200/40",
    coral: "border-coral-500/50 bg-coral-400/20",
    rune: "border-rune-500/50 bg-rune-300/25",
    leaf: "border-leaf-500/50 bg-leaf-300/25",
  } as const;

  return (
    <div className={cn("rounded-pixel border-[3px] px-3 py-2.5 shadow-pixel-sm", tones[tone])}>
      <p className="font-display text-[10px] uppercase tracking-widest text-ink/55">{label}</p>
      <p className="mt-1 font-display text-2xl leading-none">{value}</p>
      {hint && <p className="mt-1 text-[11px] leading-tight text-ink/55">{hint}</p>}
    </div>
  );
}
