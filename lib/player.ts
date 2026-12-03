import { db } from "./db";
import { DEFAULT_FIGURE, normalizeFigure } from "./habbo/figure";
import {
  ACHIEVEMENTS,
  achievementByKey,
  earnedAchievements,
  EVENT_GOLDEN_FISH,
  levelFromXp,
  levelProgress,
  missionForDay,
  MISSIONS,
  type PlayerStats,
} from "./progress";
import { marketMultiplier } from "./items";

export type AfkDigest = {
  catches: number;
  coins: number;
  best: { name: string; size: number } | null;
  rare: number;
  treasure: number;
  legendary: number;
  since: string;
  at: string;
  top: { itemKey: string; name: string; size: number; value: number }[];
  collected?: boolean;
};

export type PlayerRow = {
  id: number;
  username: string;
  figure: string | null;
  coins: number | null;
  pearls: number | null;
  xp: number | null;
  rod: string | null;
  bait: string | null;
  biome: string | null;
  lake_level: number | null;
  house_level: number | null;
  likes: number | null;
  visits: number | null;
  minutes_fished: number | null;
  streak: number | null;
  fish_caught: number;
  best_fish: string | null;
  afk_fishing: boolean;
  afk_since: string | null;
  afk_digest: AfkDigest | null;
  owned: string[] | null;
  mission_day: string | null;
  mission_key: string | null;
  mission_progress: number | null;
  mission_claimed: boolean | null;
  best_sale_multiplier: string | number | null;
};

export type Player = {
  id: number;
  username: string;
  figure: string;
  coins: number;
  pearls: number;
  xp: number;
  level: number;
  levelTitle: string;
  levelProgress: number;
  xpIntoLevel: number;
  xpForNext: number;
  rod: string;
  bait: string;
  biome: string;
  lakeLevel: number;
  houseLevel: number;
  likes: number;
  visits: number;
  minutesFished: number;
  streak: number;
  fishCaught: number;
  bestFish: string | null;
  afkFishing: boolean;
  afkSince: string | null;
  afkDigest: AfkDigest | null;
  owned: string[];
  bestSaleMultiplier: number;
  mission: {
    key: string;
    title: string;
    description: string;
    target: number;
    progress: number;
    pearls: number;
    claimed: boolean;
  } | null;
  achievements: string[];
  lifespan: { species: number; treasures: number; legendaries: number; rarities: Record<string, number>; visited: number };
};

const today = () => new Date().toISOString().slice(0, 10);

export function normalizePlayer(row: PlayerRow): Player {
  const xp = Number(row.xp) || 0;
  const progress = levelProgress(xp);
  return {
    id: row.id,
    username: row.username,
    figure: normalizeFigure(row.figure ?? DEFAULT_FIGURE),
    coins: Number(row.coins) || 0,
    pearls: Number(row.pearls) || 0,
    xp,
    level: levelFromXp(xp),
    levelTitle: progress.title,
    levelProgress: progress.pct,
    xpIntoLevel: progress.into,
    xpForNext: progress.need,
    rod: row.rod ?? "bamboo",
    bait: row.bait ?? "none",
    biome: row.biome ?? "forest",
    lakeLevel: Number(row.lake_level) || 1,
    houseLevel: Number(row.house_level) || 1,
    likes: Number(row.likes) || 0,
    visits: Number(row.visits) || 0,
    minutesFished: Number(row.minutes_fished) || 0,
    streak: Number(row.streak) || 1,
    fishCaught: row.fish_caught,
    bestFish: row.best_fish,
    afkFishing: row.afk_fishing,
    afkSince: row.afk_since,
    afkDigest: row.afk_digest,
    owned: Array.isArray(row.owned) ? row.owned : [],
    bestSaleMultiplier: Number(row.best_sale_multiplier) || 0,
    mission: row.mission_key
      ? {
          key: row.mission_key,
          title: MISSIONS.find((mission) => mission.key === row.mission_key)?.title ?? "Missão do dia",
          description: MISSIONS.find((mission) => mission.key === row.mission_key)?.description ?? "",
          target: MISSIONS.find((mission) => mission.key === row.mission_key)?.target ?? 10,
          progress: Number(row.mission_progress) || 0,
          pearls: MISSIONS.find((mission) => mission.key === row.mission_key)?.pearls ?? 2,
          claimed: Boolean(row.mission_claimed),
        }
      : null,
    achievements: [],
    lifespan: { species: 0, treasures: 0, legendaries: 0, rarities: {}, visited: 0 },
  };
}

export async function getPlayerById(userId: number): Promise<Player | null> {
  const result = (await db()`
    select
      id, username, figure, coins, pearls, xp, rod, bait, biome, lake_level, house_level,
      likes, visits, minutes_fished, streak, fish_caught, best_fish, afk_fishing, afk_since,
      afk_digest, owned, mission_day, mission_key, mission_progress, mission_claimed,
      best_sale_multiplier
    from users where id = ${userId} limit 1
  `) as PlayerRow[];

  const row = result[0];
  if (!row) return null;
  const player = normalizePlayer(row);
  const lifetime = await lifetimeStats(userId);
  player.lifespan = lifetime;
  player.achievements = (
    (await db()`select key from achievements where user_id = ${userId}`) as { key: string }[]
  ).map((entry) => entry.key);
  return player;
}

export async function lifetimeStats(
  userId: number,
): Promise<{ species: number; treasures: number; legendaries: number; rarities: Record<string, number>; visited: number }> {
  const rows = (await db()`
    select
      count(distinct item_key) as species,
      count(*) filter (where rarity = 'treasure') as treasures,
      count(*) filter (where rarity = 'legendary') as legendaries,
      count(*) filter (where rarity = 'rare') as rares
    from fish_inventory where user_id = ${userId}
  `) as Array<{ species: string | number; treasures: string | number; legendaries: string | number; rares: string | number }>;
  const visited = (await db()`
    select count(distinct host_id) as total from lake_visits where visitor_id = ${userId}
  `.catch(() => [])) as Array<{ total: string | number }>;
  const row = rows[0];
  return {
    species: Number(row?.species) || 0,
    treasures: Number(row?.treasures) || 0,
    legendaries: Number(row?.legendaries) || 0,
    rarities: { rare: Number(row?.rares) || 0 },
    visited: Number(visited[0]?.total) || 0,
  };
}

export function statsOf(player: Player): PlayerStats {
  return {
    fishCaught: player.fishCaught,
    rareCaught: player.lifespan.rarities.rare ?? 0,
    treasures: player.lifespan.treasures,
    legendaries: player.lifespan.legendaries,
    species: player.lifespan.species,
    streak: player.streak,
    visited: player.lifespan.visited,
    likes: player.likes,
    level: player.level,
    pearls: player.pearls,
    bestMultiplier: player.bestSaleMultiplier,
    minutesFished: player.minutesFished,
  };
}

/** Grava as conquistas recém-cumpridas e devolve as que pagaram Pérolas agora. */
export async function grantAchievements(userId: number, player: Player) {
  const existing = new Set(
    ((await db()`select key from achievements where user_id = ${userId}`) as { key: string }[]).map(
      (entry) => entry.key,
    ),
  );
  const earned = earnedAchievements(statsOf(player)).filter((key) => !existing.has(key));
  if (earned.length === 0) return [];

  const awards = earned
    .map((key) => achievementByKey(key))
    .filter((award): award is NonNullable<typeof award> => Boolean(award));

  for (const award of awards) {
    await db()`
      insert into achievements (user_id, key) values (${userId}, ${award.key})
      on conflict (user_id, key) do nothing
    `;
  }
  const pearls = awards.reduce((sum, award) => sum + award.pearls, 0);
  if (pearls > 0) {
    await db()`update users set pearls = pearls + ${pearls} where id = ${userId}`;
  }
  return awards.map((award) => ({ key: award.key, name: award.name, pearls: award.pearls, emoji: award.emoji }));
}

export type AchievementView = {
  key: string;
  name: string;
  description: string;
  emoji: string;
  pearls: number;
  unlocked: boolean;
  progress: number;
  target: number;
};

/** Conquistas com progresso, para a tela de perfil. */
export async function achievementBoard(userId: number, player: Player): Promise<AchievementView[]> {
  const unlocked = new Set(
    ((await db()`select key from achievements where user_id = ${userId}`) as { key: string }[]).map(
      (entry) => entry.key,
    ),
  );
  const stats = statsOf(player);
  return ACHIEVEMENTS.map((achievement) => ({
    key: achievement.key,
    name: achievement.name,
    description: achievement.description,
    emoji: achievement.emoji,
    pearls: achievement.pearls,
    unlocked: unlocked.has(achievement.key),
    progress: Math.min(achievement.target(stats), achievement.metric(stats)),
    target: achievement.target(stats),
  }));
}

// ------------------------------------------------------------------ missão diária

export async function ensureMission(userId: number) {
  const day = today();
  const rows = (await db()`
    select mission_day, mission_key, mission_progress, mission_claimed
    from users where id = ${userId} limit 1
  `) as Array<{ mission_day: string | null; mission_key: string | null; mission_progress: number | null; mission_claimed: boolean | null }>;

  const row = rows[0];
  if (!row) return null;
  const storedDay = row.mission_day ? String(row.mission_day).slice(0, 10) : null;
  if (storedDay === day && row.mission_key) {
    return {
      key: row.mission_key,
      progress: Number(row.mission_progress) || 0,
      claimed: Boolean(row.mission_claimed),
    };
  }

  const mission = missionForDay(day);
  await db()`
    update users
    set mission_day = ${day}::date, mission_key = ${mission.key}, mission_progress = 0, mission_claimed = false
    where id = ${userId}
  `;
  return { key: mission.key, progress: 0, claimed: false };
}

/** Avança a missão diária quando a métrica bate. */
export async function touchMission(userId: number, metric: "catches" | "sales" | "rare" | "afk", amount: number) {
  const mission = await ensureMission(userId);
  if (!mission) return;
  const definition = MISSIONS.find((entry) => entry.key === mission.key);
  if (!definition || definition.metric !== metric) return;
  await db()`
    update users
    set mission_progress = least(${definition.target}, mission_progress + ${Math.max(0, Math.round(amount))})
    where id = ${userId}
  `;
}

export async function claimMission(userId: number) {
  const player = await getPlayerById(userId);
  if (!player?.mission) return { ok: false, error: "Sem missão ativa." };
  if (player.mission.claimed) return { ok: false, error: "Recompensa já coletada." };
  if (player.mission.progress < player.mission.target) return { ok: false, error: "Missão ainda em andamento." };

  await db()`
    update users set mission_claimed = true, pearls = pearls + ${player.mission.pearls}
    where id = ${userId}
  `;
  return { ok: true, pearls: player.mission.pearls };
}

// ------------------------------------------------------------------ mercado

export type MarketEntry = {
  itemKey: string;
  multiplier: number;
  sales24h: number;
  trend: "up" | "down" | "flat";
};

export async function marketPrices(): Promise<Record<string, MarketEntry>> {
  const rows = (await db()`
    select
      item_key,
      count(*) filter (where sold_at > now() - interval '24 hours') as sales24,
      max(sold_at) as last_sale
    from market_sales
    group by item_key
  `) as Array<{ item_key: string; sales24: string | number; last_sale: string | null }>;

  const map: Record<string, MarketEntry> = {};
  for (const row of rows) {
    const sales24h = Number(row.sales24) || 0;
    const hoursSinceSale = row.last_sale
      ? Math.max(0, (Date.now() - new Date(row.last_sale).getTime()) / 3_600_000)
      : 24 * 7;
    const multiplier = marketMultiplier(sales24h, hoursSinceSale);
    map[row.item_key] = {
      itemKey: row.item_key,
      multiplier: Number(multiplier.toFixed(2)),
      sales24h,
      trend: multiplier > 1.05 ? "up" : multiplier < 0.95 ? "down" : "flat",
    };
  }
  return map;
}

export function multiplierFor(market: Record<string, MarketEntry>, itemKey: string): number {
  // item nunca vendido não tem histórico de escassez: preço base (1x)
  return market[itemKey]?.multiplier ?? 1;
}

// ------------------------------------------------------------------ lagos fantasmas (AFK)

export type Ghost = {
  id: number;
  name: string;
  figure: string;
  biome: string;
  lakeLevel: number;
  since: string | null;
  streak: number;
  level: number;
  afk: boolean;
  spot: number;
};

/**
 * Jogadores com AFK ligado, mesmo offline. É isto que mantém o avatar no lago
 * depois que a pessoa fecha a aba.
 */
export async function lakeGhosts(excludeId?: number): Promise<Ghost[]> {
  const rows = (excludeId
    ? await db()`
        select id, username, figure, biome, lake_level, afk_since, streak, xp
        from users
        where afk_fishing = true and id <> ${excludeId}
        order by afk_since desc nulls last
        limit 40
      `
    : await db()`
        select id, username, figure, biome, lake_level, afk_since, streak, xp
        from users
        where afk_fishing = true
        order by afk_since desc nulls last
        limit 40
      `) as Array<Record<string, unknown>>;

  return rows.map((row) => ({
    id: Number(row.id),
    name: String(row.username),
    figure: normalizeFigure((row.figure as string) ?? DEFAULT_FIGURE),
    biome: (row.biome as string) ?? "forest",
    lakeLevel: Number(row.lake_level) || 1,
    since: (row.afk_since as string) ?? null,
    streak: Number(row.streak) || 1,
    level: levelFromXp(Number(row.xp) || 0),
    afk: true,
    spot: Number(row.id) % 6,
  }));
}

// ------------------------------------------------------------------ evento coletivo

export type CollectiveEvent = {
  active: boolean;
  players: number;
  golden: boolean;
  boss: boolean;
  endsAt: string;
  startsAt: string;
  capacity: number;
  contributors: { name: string; fish: number }[];
  totalFish: number;
};

export async function collectiveEvent(): Promise<CollectiveEvent> {
  const rows = (await db()`
    select id, starts_at, ends_at, golden_until, contributions
    from lake_events order by ends_at desc limit 1
  `) as Array<{
    id: number;
    starts_at: string;
    ends_at: string;
    golden_until: string | null;
    contributions: Record<string, number> | null;
  }>;

  let event = rows[0];
  if (!event || new Date(event.ends_at).getTime() < Date.now()) {
    const created = (await db()`
      insert into lake_events default values
      returning id, starts_at, ends_at, golden_until, contributions
    `) as typeof rows;
    event = created[0];
  }

  const participants = (await db()`
    select count(*) as total from users where afk_fishing = true
  `) as Array<{ total: string | number }>;
  const players = Number(participants[0]?.total) || 0;

  const contributions = event.contributions ?? {};
  const entries = Object.entries(contributions)
    .map(([name, fish]) => ({ name, fish: Number(fish) || 0 }))
    .sort((a, b) => b.fish - a.fish);
  const contributors = entries.slice(0, 8);

  const golden = Boolean(event.golden_until && new Date(event.golden_until).getTime() > Date.now());
  return {
    active: true,
    // quem contribuiu é quem está de fato participando do evento
    players: entries.length > 0 ? entries.length : players,
    golden,
    boss: entries.length >= 8,
    startsAt: event.starts_at,
    endsAt: event.ends_at,
    capacity: 50,
    contributors,
    totalFish: entries.reduce((sum, entry) => sum + entry.fish, 0),
  };
}

/** Cardume Dourado ativo? (recompensas x2 no sorteio) */
export async function goldenActive(): Promise<boolean> {
  const rows = (await db()`
    select golden_until from lake_events order by ends_at desc limit 1
  `) as Array<{ golden_until: string | null }>;
  const until = rows[0]?.golden_until;
  return Boolean(until && new Date(until).getTime() > Date.now());
}

/**
 * Soma as capturas do jogador no caldeirão do Lago Coletivo.
 * Ao passar de EVENT_GOLDEN_FISH o lago inteiro ganha o Cardume Dourado
 * (recompensas x2 por 2 horas), uma vez por evento.
 */
export async function contributeToEvent(username: string, amount = 1): Promise<void> {
  const name = username.trim().slice(0, 24);
  if (!name || amount <= 0) return;

  // Só o evento em andamento recebe peixes; se todos expiraram, collectiveEvent
  // cria o próximo e a contribuição é reaplicada para não se perder.
  const add = () =>
    db()`
      update lake_events as e
      set
        contributions = jsonb_set(
          e.contributions,
          array[${name}]::text[],
          to_jsonb(coalesce((e.contributions ->> ${name})::int, 0) + ${amount}),
          true
        ),
        golden_until = case
          when e.golden_until is not null and e.golden_until > now() then e.golden_until
          when coalesce((select sum(g.v::int) from jsonb_each_text(e.contributions) as g(k, v)), 0) + ${amount}
               >= ${EVENT_GOLDEN_FISH}
            then now() + interval '2 hours'
          else e.golden_until
        end
      where e.id = (
        select id from lake_events where ends_at > now() order by ends_at desc limit 1
      )
      returning e.id
    `;

  try {
    const rows = (await add()) as Array<{ id: number }>;
    if (rows.length === 0) {
      await collectiveEvent();
      await add();
    }
  } catch (error) {
    console.error("contributeToEvent failed", error instanceof Error ? error.message : error);
  }
}

