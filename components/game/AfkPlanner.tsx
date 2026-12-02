"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { BoltIcon, ClockIcon, FishIcon, ShellIcon, SparkIcon } from "@/components/ui/icons";
import {
  AFK_TASKS,
  DEFAULT_AFK_PLAN,
  moveAfkTask,
  toggleAfkTask,
  type AfkPlan,
  type AfkTaskId,
} from "@/lib/afkPlan";
import { cn, formatNumber } from "@/lib/utils";

export interface AfkReportView {
  at: string;
  minutos: number;
  ciclos: number;
  pescou: number;
  coletou: number;
  peixes: number;
  assou: number;
  comeu: number;
  vendidos: number;
  conchas: number;
  xp: number;
  hunger: number;
  health: number;
  resumo: string[];
}

export interface AfkPlannerProps {
  initialPlan: AfkPlan;
  initialReport?: AfkReportView | null;
  hunger: number;
  crus: number;
  assados: number;
  sessoes: number;
  compact?: boolean;
  onChanged?: () => void;
}

export function AfkPlanner({
  initialPlan,
  initialReport,
  hunger,
  crus,
  assados,
  sessoes,
  compact,
  onChanged,
}: AfkPlannerProps) {
  const router = useRouter();
  const [plan, setPlan] = useState<AfkPlan>(initialPlan ?? DEFAULT_AFK_PLAN);
  const [report, setReport] = useState<AfkReportView | null>(initialReport ?? null);
  const [openReport, setOpenReport] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const autoRan = useRef(false);

  const post = async (body: unknown) => {
    const response = await fetch("/api/afk", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    return response.json();
  };

  const aplicar = async (run: "now" | "auto" | null = null) => {
    setBusy(run === "now" ? "run" : "save");
    try {
      const data = await post({ plan, run: Boolean(run), force: run === "now" });
      if (!data.ok) {
        setToast(data.error ?? "Não foi possível salvar o plano.");
        return;
      }
      setPlan(data.plan ?? plan);
      if (data.run?.report) {
        setReport(data.run.report);
        if (run === "now") setOpenReport(true);
      }
      if (data.run?.skipped && run === "now") setToast(data.run.motivo ?? "Nada para rodar agora.");
      else if (run === "now") setToast("Ciclo AFK rodado agora.");
      else setToast("Plano AFK salvo.");
      onChanged?.();
      router.refresh();
    } catch {
      setToast("Falha de conexão.");
    } finally {
      setBusy(null);
    }
  };

  useEffect(() => {
    if (autoRan.current) return;
    autoRan.current = true;
    if (!initialPlan?.ativo) return;
    (async () => {
      try {
        const data = await post({ run: true });
        if (data.ok && data.run?.report) {
          setReport(data.run.report);
          onChanged?.();
          router.refresh();
        }
      } catch {
        // o plano roda de novo na próxima visita
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const sugestoes: { task: AfkTaskId; texto: string }[] = [];
  if (crus >= 2 && !plan.tasks.includes("assar")) {
    sugestoes.push({ task: "assar", texto: `${crus} peixes crus na mochila — asse para não perder` });
  }
  if (hunger < 45 && !plan.tasks.includes("comer")) {
    sugestoes.push({ task: "comer", texto: `Sua fome está em ${hunger} — deixe o avatar comer sozinho` });
  }
  if (assados === 0 && crus >= 2 && !plan.tasks.includes("assar")) {
    sugestoes.push({ task: "assar", texto: "Sem assados: a fornalha garante comida para a próxima volta" });
  }
  if (crus > plan.manterPeixes && !plan.tasks.includes("vender")) {
    sugestoes.push({ task: "vender", texto: `Você tem ${crus} peixes e quer guardar só ${plan.manterPeixes}` });
  }
  if (sessoes === 0 && !plan.tasks.includes("pescar")) {
    sugestoes.push({ task: "pescar", texto: "Nenhuma vara na água — o tempo offline está passando sem render" });
  }

  const ordem = (task: AfkTaskId) => plan.tasks.indexOf(task);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-display text-[10px] uppercase tracking-[0.12em]",
              plan.ativo
                ? "border-leaf-500/40 bg-leaf-400/15 text-leaf-300"
                : "border-white/15 bg-white/[0.05] text-ink/50",
            )}
          >
            <span className={cn("h-1.5 w-1.5 rounded-full", plan.ativo ? "bg-leaf-400" : "bg-ink/30")} />
            {plan.ativo ? "ativo" : "desligado"}
          </span>
          <span className="text-[11px] text-ink/50">
            {plan.tasks.length} tarefa{plan.tasks.length === 1 ? "" : "s"} · até 12h por ciclo
          </span>
        </div>
        <Button
          size="sm"
          variant={plan.ativo ? "ghost" : "water"}
          onClick={() => {
            const next = { ...plan, ativo: !plan.ativo };
            setPlan(next);
            void (async () => {
              const data = await post({ plan: next });
              if (data.ok) {
                setPlan(data.plan ?? next);
                setToast(next.ativo ? "Plano AFK ativado." : "Plano AFK desligado.");
                router.refresh();
              }
            })();
          }}
        >
          {plan.ativo ? "Desligar" : "Ativar plano"}
        </Button>
      </div>

      <ol className="space-y-1.5">
        {plan.tasks.map((task, index) => {
          const meta = AFK_TASKS.find((item) => item.id === task);
          if (!meta) return null;
          return (
            <li
              key={task}
              className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-1.5"
            >
              <span className="grid h-5 w-5 shrink-0 place-items-center rounded-md border border-white/10 bg-black/30 font-display text-[10px] text-gold-300">
                {index + 1}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-display text-[12px] text-ink">{meta.label}</p>
                {!compact && <p className="text-[10px] leading-snug text-ink/45">{meta.descricao}</p>}
              </div>
              <div className="flex shrink-0 gap-0.5">
                <button
                  type="button"
                  aria-label={`Subir ${meta.label}`}
                  disabled={index === 0}
                  onClick={() => setPlan(moveAfkTask(plan, task, -1))}
                  className="quick-slot disabled:opacity-30"
                >
                  ↑
                </button>
                <button
                  type="button"
                  aria-label={`Descer ${meta.label}`}
                  disabled={index === plan.tasks.length - 1}
                  onClick={() => setPlan(moveAfkTask(plan, task, 1))}
                  className="quick-slot disabled:opacity-30"
                >
                  ↓
                </button>
                <button
                  type="button"
                  aria-label={`Remover ${meta.label}`}
                  onClick={() => setPlan(toggleAfkTask(plan, task))}
                  className="quick-slot text-coral-300"
                >
                  ×
                </button>
              </div>
            </li>
          );
        })}
      </ol>

      {plan.tasks.length < AFK_TASKS.length && (
        <div className="flex flex-wrap gap-1.5">
          {AFK_TASKS.filter((task) => !plan.tasks.includes(task.id)).map((task) => (
            <button
              key={task.id}
              type="button"
              onClick={() => setPlan(toggleAfkTask(plan, task.id))}
              className="pixel-btn pixel-btn-ghost pixel-btn-sm"
            >
              + {task.label}
            </button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-3 gap-1.5">
        <label className="block">
          <span className="eyebrow mb-1 block text-[9px] text-ink/40">guardar peixes</span>
          <input
            type="number"
            min={0}
            max={999}
            value={plan.manterPeixes}
            onChange={(event) => setPlan({ ...plan, manterPeixes: Number(event.target.value) })}
            className="pixel-input h-8 px-2 text-xs"
          />
        </label>
        <label className="block">
          <span className="eyebrow mb-1 block text-[9px] text-ink/40">comer abaixo de</span>
          <input
            type="number"
            min={10}
            max={90}
            value={plan.comerAbaixo}
            onChange={(event) => setPlan({ ...plan, comerAbaixo: Number(event.target.value) })}
            className="pixel-input h-8 px-2 text-xs"
          />
        </label>
        <label className="block">
          <span className="eyebrow mb-1 block text-[9px] text-ink/40">assar por ciclo</span>
          <input
            type="number"
            min={1}
            max={12}
            value={plan.assarLote}
            onChange={(event) => setPlan({ ...plan, assarLote: Number(event.target.value) })}
            className="pixel-input h-8 px-2 text-xs"
          />
        </label>
      </div>

      {sugestoes.length > 0 && (
        <div className="rail-card rail-card-gold">
          <p className="flex items-center gap-1.5 font-display text-[11px] uppercase tracking-[0.12em] text-gold-300">
            <SparkIcon size={12} /> Sugestões
          </p>
          <ul className="mt-1 space-y-1">
            {sugestoes.slice(0, 3).map((sugestao, index) => (
              <li key={`${sugestao.task}-${index}`} className="flex items-center justify-between gap-2 text-[11px] text-ink/65">
                <span>{sugestao.texto}</span>
                <button
                  type="button"
                  className="shrink-0 rounded-full border border-gold-500/40 px-2 py-0.5 text-[10px] text-gold-200"
                  onClick={() => setPlan(toggleAfkTask(plan, sugestao.task))}
                >
                  adicionar
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex flex-wrap gap-1.5">
        <Button size="sm" variant="gold" onClick={() => aplicar(null)} loading={busy === "save"} icon={<BoltIcon size={12} />}>
          Salvar plano
        </Button>
        <Button size="sm" variant="water" onClick={() => aplicar("now")} loading={busy === "run"} icon={<ClockIcon size={12} />}>
          Rodar um ciclo agora
        </Button>
        {report && (
          <Button size="sm" variant="ghost" onClick={() => setOpenReport(true)}>
            Ver último diário
          </Button>
        )}
      </div>

      {toast && (
        <p role="status" className="rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-[11px] text-ink/70">
          {toast}
        </p>
      )}

      {report && !compact && (
        <div className="rounded-xl border border-white/10 bg-black/20 p-2.5">
          <p className="flex items-center gap-1.5 font-display text-[11px] uppercase tracking-[0.12em] text-ink/45">
            <ClockIcon size={11} /> último ciclo · {new Date(report.at).toLocaleString("pt-BR")}
          </p>
          <p className="mt-1 text-[11px] leading-relaxed text-ink/65">{report.resumo[0]}</p>
        </div>
      )}

      <Modal
        open={openReport}
        onClose={() => setOpenReport(false)}
        title="Diário AFK"
        eyebrow="O que o avatar fez enquanto você estava fora"
        size="lg"
      >
        {report && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[
                { label: "Redes", value: report.coletou, Icon: FishIcon },
                { label: "Peixes", value: report.peixes, Icon: FishIcon },
                { label: "Assados", value: report.assou, Icon: BoltIcon },
                { label: "Conchas", value: formatNumber(report.conchas), Icon: ShellIcon },
              ].map(({ label, value, Icon }) => (
                <div key={label} className="stat">
                  <Icon size={14} className="mx-auto mb-1 text-ink/40" />
                  <p className="stat-value">{value}</p>
                  <p className="stat-label">{label}</p>
                </div>
              ))}
            </div>
            <ul className="space-y-1.5">
              {report.resumo.map((linha, index) => (
                <li key={index} className="flex items-start gap-2 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-xs text-ink/70">
                  <SparkIcon size={11} className="mt-0.5 shrink-0 text-gold-300" />
                  {linha}
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap gap-2">
              <Badge tone="gold">Fome {report.hunger}</Badge>
              <Badge tone="rune">Vida {report.health}</Badge>
              <Badge tone="neutral">{report.ciclos} ciclo(s) · {report.minutos} min</Badge>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
