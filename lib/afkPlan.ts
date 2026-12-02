/** Metadados e normalização do plano AFK (seguro para importar no client). */

export type AfkTaskId = "pescar" | "coletar" | "assar" | "comer" | "vender";

export const AFK_TASKS: { id: AfkTaskId; label: string; descricao: string }[] = [
  {
    id: "pescar",
    label: "Deixar a vara na água",
    descricao: "Se não houver rede ativa, arremessa com a vara equipada.",
  },
  {
    id: "coletar",
    label: "Recolher as redes",
    descricao: "Recolhe sessões com peixe pronto e guarda tudo na mochila.",
  },
  {
    id: "assar",
    label: "Assar peixes",
    descricao: "Usa a fornalha: 2 peixes crus viram 1 assado.",
  },
  {
    id: "comer",
    label: "Comer para manter a vida",
    descricao: "Come um assado quando a fome fica abaixo do limite.",
  },
  {
    id: "vender",
    label: "Vender o excedente",
    descricao: "Vende peixes crus acima da quantidade que você quer guardar.",
  },
];

export interface AfkPlan {
  ativo: boolean;
  tasks: AfkTaskId[];
  manterPeixes: number;
  comerAbaixo: number;
  assarLote: number;
}

export const DEFAULT_AFK_PLAN: AfkPlan = {
  ativo: false,
  tasks: ["pescar", "coletar", "assar", "comer", "vender"],
  manterPeixes: 12,
  comerAbaixo: 45,
  assarLote: 6,
};

const TASK_IDS = new Set<string>(AFK_TASKS.map((task) => task.id));

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function parseAfkPlan(value: unknown): AfkPlan {
  if (!value || typeof value !== "object") return DEFAULT_AFK_PLAN;
  const raw = value as Record<string, unknown>;
  const tasks = Array.isArray(raw.tasks)
    ? raw.tasks.filter((task): task is AfkTaskId => typeof task === "string" && TASK_IDS.has(task))
    : DEFAULT_AFK_PLAN.tasks;

  return {
    ativo: raw.ativo === true,
    tasks: tasks.length ? [...new Set(tasks)] : DEFAULT_AFK_PLAN.tasks,
    manterPeixes: clamp(Number(raw.manterPeixes) || 0, 0, 999),
    comerAbaixo: clamp(Number(raw.comerAbaixo) || DEFAULT_AFK_PLAN.comerAbaixo, 10, 90),
    assarLote: clamp(Number(raw.assarLote) || DEFAULT_AFK_PLAN.assarLote, 1, 12),
  };
}

/** Ativa/desativa uma tarefa preservando a ordem escolhida. */
export function toggleAfkTask(plan: AfkPlan, task: AfkTaskId): AfkPlan {
  const has = plan.tasks.includes(task);
  const tasks = has
    ? plan.tasks.filter((item) => item !== task)
    : AFK_TASKS.map((item) => item.id).filter((id) => plan.tasks.includes(id) || id === task);
  return { ...plan, tasks };
}

export function moveAfkTask(plan: AfkPlan, task: AfkTaskId, direction: -1 | 1): AfkPlan {
  const index = plan.tasks.indexOf(task);
  if (index < 0) return plan;
  const target = index + direction;
  if (target < 0 || target >= plan.tasks.length) return plan;
  const tasks = [...plan.tasks];
  [tasks[index], tasks[target]] = [tasks[target], tasks[index]];
  return { ...plan, tasks };
}
