import { db } from "./db";

/**
 * Conquistas. Desbloquear rende Pérolas (moeda que NUNCA é vendida por dinheiro).
 * Toda avaliação roda no backend.
 */

export interface AchievementDef {
  id: string;
  nome: string;
  descricao: string;
  condicao: string;
  recompensaPerolas: number;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: "pescarias-100",
    nome: "Cem Redes",
    descricao: "Complete 100 pescarias (100 tentativas coletadas).",
    condicao: "100 tentativas coletadas",
    recompensaPerolas: 5,
  },
  {
    id: "tesouro-1",
    nome: "Caçador de Relíquias",
    descricao: "Encontre seu primeiro tesouro estilo Minecraft.",
    condicao: "1 item do tipo TESOURO",
    recompensaPerolas: 4,
  },
  {
    id: "streak-7",
    nome: "Sete Sóis",
    descricao: "Pesque por 7 dias seguidos.",
    condicao: "streakDays >= 7",
    recompensaPerolas: 10,
  },
  {
    id: "venda-10x",
    nome: "Olho para Negócio",
    descricao: "Venda um peixe por 10x o preço base de um peixe comum.",
    condicao: "venda >= 10x preço base comum",
    recompensaPerolas: 6,
  },
  {
    id: "visitas-10",
    nome: "Bom Vizinho",
    descricao: "Visite 10 lagos de outros jogadores.",
    condicao: "10 visitas realizadas",
    recompensaPerolas: 5,
  },
  {
    id: "coletivo-1",
    nome: "Festa no Lago",
    descricao: "Participe de um lago coletivo.",
    condicao: "1 participação em lago coletivo",
    recompensaPerolas: 4,
  },
  {
    id: "mitico-1",
    nome: "Lenda das Águas",
    descricao: "Pesque um item mítico.",
    condicao: "1 item MITICO",
    recompensaPerolas: 15,
  },
  {
    id: "nivel-10",
    nome: "Pescador Experiente",
    descricao: "Alcance o nível 10.",
    condicao: "level >= 10",
    recompensaPerolas: 8,
  },
];

export interface UnlockedAchievement {
  id: string;
  nome: string;
  descricao: string;
  perolas: number;
}

/** Desbloqueia uma conquista (idempotente) e paga as Pérolas. */
export async function unlockAchievement(userId: string, achievementId: string): Promise<UnlockedAchievement | null> {
  const def = ACHIEVEMENTS.find((a) => a.id === achievementId);
  if (!def) return null;

  const already = await db.userAchievement.findUnique({
    where: { userId_achievementId: { userId, achievementId } },
  });
  if (already) return null;

  await db.$transaction([
    db.userAchievement.create({ data: { userId, achievementId } }),
    db.user.update({
      where: { id: userId },
      data: { perolas: { increment: def.recompensaPerolas } },
    }),
  ]);

  return { id: def.id, nome: def.nome, descricao: def.descricao, perolas: def.recompensaPerolas };
}

type Stats = {
  tentativas: number;
  tesouros: number;
  miticos: number;
  streak: number;
  visitas: number;
  coletivos: number;
  level: number;
  jaTem: Set<string>;
};

async function loadStats(userId: string): Promise<Stats> {
  const [user, attempts, tesouros, miticos, visitas, coletivos, unlocked] = await Promise.all([
    db.user.findUnique({ where: { id: userId }, select: { streakDays: true, level: true } }),
    db.fishingSession.aggregate({ where: { userId, isActive: false }, _sum: { attempts: true } }),
    db.catchLog.count({ where: { userId, item: { tipo: "TESOURO" } } }),
    db.catchLog.count({ where: { userId, raridade: "MITICO" } }),
    db.visit.count({ where: { visitorId: userId } }),
    db.collectiveMember.count({ where: { userId } }),
    db.userAchievement.findMany({ where: { userId }, select: { achievementId: true } }),
  ]);

  return {
    tentativas: attempts._sum.attempts ?? 0,
    tesouros,
    miticos,
    streak: user?.streakDays ?? 0,
    visitas,
    coletivos,
    level: user?.level ?? 1,
    jaTem: new Set(unlocked.map((u) => u.achievementId)),
  };
}

/** Verifica todas as conquistas e desbloqueia as que o jogador já cumpriu. */
export async function evaluateAchievements(userId: string): Promise<UnlockedAchievement[]> {
  const stats = await loadStats(userId);
  const checks: Record<string, boolean> = {
    "pescarias-100": stats.tentativas >= 100,
    "tesouro-1": stats.tesouros >= 1,
    "streak-7": stats.streak >= 7,
    "visitas-10": stats.visitas >= 10,
    "coletivo-1": stats.coletivos >= 1,
    "mitico-1": stats.miticos >= 1,
    "nivel-10": stats.level >= 10,
  };

  const novos: UnlockedAchievement[] = [];
  for (const def of ACHIEVEMENTS) {
    if (def.id === "venda-10x") continue; // desbloqueada em /api/shop/sell
    if (stats.jaTem.has(def.id)) continue;
    if (!checks[def.id]) continue;
    const unlocked = await unlockAchievement(userId, def.id);
    if (unlocked) novos.push(unlocked);
  }
  return novos;
}
