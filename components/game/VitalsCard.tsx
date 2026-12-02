"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { BoltIcon, FishIcon } from "@/components/ui/icons";
import { healthLabel, hungerLabel } from "@/lib/vitals";
import { cn } from "@/lib/utils";

export interface VitalsCardProps {
  hunger: number;
  health: number;
  assados: number;
  crus: number;
  compact?: boolean;
  onChanged?: () => void;
}

function Meter({
  label,
  value,
  tone,
  hint,
}: {
  label: string;
  value: number;
  tone: "hunger" | "health";
  hint: string;
}) {
  const color = tone === "hunger" ? "#fbbf24" : "#fb7185";
  const low = value < 25;
  return (
    <div>
      <div className="mb-1 flex items-center justify-between gap-2">
        <span className="eyebrow text-ink/45">{label}</span>
        <span className={cn("font-display text-[11px]", low ? "text-coral-400" : "text-ink/60")}>
          {value}/100 · {hint}
        </span>
      </div>
      <div className="meter h-2.5">
        <div
          className={cn("meter-fill", low && "animate-pulse")}
          style={{ width: `${Math.max(2, value)}%`, ["--meter" as string]: color }}
        />
      </div>
    </div>
  );
}

export function VitalsCard({ hunger, health, assados, crus, compact, onChanged }: VitalsCardProps) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const comer = async () => {
    setBusy(true);
    try {
      const response = await fetch("/api/house/food", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "eat" }),
      });
      const data = await response.json();
      setToast(data.ok ? data.mensagem : data.error ?? "Não deu para comer agora.");
      if (data.ok) {
        onChanged?.();
        router.refresh();
      }
    } catch {
      setToast("Falha de conexão.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={cn("space-y-2.5", compact && "space-y-2")}>
      <Meter label="Fome" value={hunger} tone="hunger" hint={hungerLabel(hunger)} />
      <Meter label="Vida" value={health} tone="health" hint={healthLabel(health)} />

      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge tone={assados > 0 ? "gold" : "neutral"}>
            <FishIcon size={11} /> {assados} assado{assados === 1 ? "" : "s"}
          </Badge>
          <Badge tone="neutral">
            <FishIcon size={11} /> {crus} cru{crus === 1 ? "" : "s"}
          </Badge>
        </div>
        <Button
          size="sm"
          variant={assados > 0 ? "gold" : "wood"}
          onClick={comer}
          loading={busy}
          icon={<BoltIcon size={12} />}
        >
          {assados > 0 ? "Comer assado" : crus > 0 ? "Comer cru" : "Sem comida"}
        </Button>
      </div>

      {hunger < 25 && (
        <p className="rounded-lg border border-gold-500/30 bg-gold-400/10 px-2.5 py-1.5 text-[11px] leading-relaxed text-gold-200">
          Fome baixa reduz suas recompensas. Asse um peixe na fornalha da casinha.
        </p>
      )}
      {toast && (
        <p role="status" className="rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-[11px] text-ink/70">
          {toast}
        </p>
      )}
    </div>
  );
}
