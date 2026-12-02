import { cn } from "@/lib/utils";

const tones = {
  water: "#a78bfa",
  gold: "#ffd166",
  coral: "#ff8fbd",
  leaf: "#6ee7b7",
  rune: "#c4b5fd",
} as const;

export function ProgressBar({
  value,
  label,
  tone = "water",
  className,
  showValue = false,
  height,
}: {
  value: number;
  label?: string;
  tone?: keyof typeof tones;
  className?: string;
  showValue?: boolean;
  height?: number;
}) {
  const pct = Math.max(0, Math.min(100, Math.round(value)));

  return (
    <div className={cn("w-full", className)}>
      {(label || showValue) && (
        <div className="mb-1 flex items-center justify-between font-display text-[10px] uppercase tracking-[0.14em] text-ink/55">
          <span>{label}</span>
          <span>{pct}%</span>
        </div>
      )}
      <div
        className="meter"
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label ?? "progresso"}
        style={height ? { height } : undefined}
      >
        <div className="meter-fill" style={{ width: `${pct}%`, ["--meter" as string]: tones[tone] }} />
      </div>
    </div>
  );
}
