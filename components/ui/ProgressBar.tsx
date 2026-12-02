import { cn } from "@/lib/utils";

export function ProgressBar({
  value,
  label,
  tone = "water",
  className,
  showValue = false,
}: {
  value: number;
  label?: string;
  tone?: "water" | "gold" | "coral" | "leaf" | "rune";
  className?: string;
  showValue?: boolean;
}) {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  const tones = {
    water: "bg-water-400",
    gold: "bg-gold-400",
    coral: "bg-coral-500",
    leaf: "bg-leaf-400",
    rune: "bg-rune-400",
  } as const;

  return (
    <div className={cn("w-full", className)}>
      {(label || showValue) && (
        <div className="mb-1 flex items-center justify-between font-display text-[10px] uppercase tracking-widest text-ink/60">
          <span>{label}</span>
          <span>{pct}%</span>
        </div>
      )}
      <div
        className="h-3 w-full overflow-hidden rounded-pixel border-2 border-ink/70 bg-white/60"
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label ?? "progresso"}
      >
        <div
          className={cn("h-full transition-[width] duration-500", tones[tone])}
          style={{
            width: `${pct}%`,
            backgroundImage:
              "repeating-linear-gradient(135deg, rgba(255,255,255,0.28) 0 6px, transparent 6px 12px)",
          }}
        />
      </div>
    </div>
  );
}
