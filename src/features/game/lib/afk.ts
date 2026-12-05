import { produce } from "immer";
import { Decimal } from "decimal.js-light";

import {
  AFK_ACTIVITIES,
  AFK_MAX_EXPERIENCE,
  AFK_OFFLINE_CAP_MS,
  AFK_REPORT_MIN_MS,
  AFK_STROLL,
  AFK_TICK_MS,
  AFK_WORK_ACTIVITY,
  type AFKActivity,
  type AFKReport,
  type AFKTask,
  type AFKTile,
  type AFKWork,
} from "../types/afk";
import { CROPS, type CropName } from "../types/crops";
import { SEEDS, type SeedName } from "../types/seeds";
import type { GameState, Tree } from "../types/game";
import { canChop, chop, getTreeReadyAt } from "../events/landExpansion/chop";
import {
  getCropReadyAt,
  harvest,
  isReadyToHarvest,
} from "../events/landExpansion/harvest";
import { mineStone } from "../events/landExpansion/stoneMine";
import { plant } from "../events/landExpansion/plant";
import { canMine, getMineReadyAt } from "./resourceNodes";

/** The activity of the cycle at `slot` (a whole `AFK_TICK_MS` since epoch). */
export const activityAt = (slot: number): AFKActivity => {
  const index =
    ((slot % AFK_ACTIVITIES.length) + AFK_ACTIVITIES.length) %
    AFK_ACTIVITIES.length;

  return AFK_ACTIVITIES[index];
};

/** Experience granted by `cycles` consecutive cycles starting at `startSlot`. */
export const getCyclesExperience = (
  startSlot: number,
  cycles: number,
): number => {
  let experience = 0;

  for (let i = 0; i < cycles; i++) {
    experience += activityAt(startSlot + i).experience;
  }

  return experience;
};

/**
 * The whole cycles due between `lastTick` and `now`. Time past the offline
 * cap is dropped instead of banked, so a week away cannot queue a week of
 * work for the next settlement.
 */
export const getDueCycles = ({
  lastTick,
  now,
}: {
  lastTick: number;
  now: number;
}) => {
  const elapsed = Math.max(0, now - lastTick);
  const capped = elapsed > AFK_OFFLINE_CAP_MS;
  const cappedElapsed = Math.min(elapsed, AFK_OFFLINE_CAP_MS);

  return {
    cycles: Math.floor(cappedElapsed / AFK_TICK_MS),
    capped,
  };
};

/** A job the routine can start right now, with the node it works. */
export type AFKWorkTarget = {
  work: AFKWork;
  index: string;
  coordinates: AFKTile;
};

/**
 * The routine only chops plain trees. Forged and special trees (Ancient,
 * Sacred, a Money Tree and any other named tree) are left standing: they are
 * rare, and an automatic cycle must not spend one behind the player's back.
 */
export const isAFKChoppableTree = (tree: Tree): boolean =>
  !tree.name || tree.name === "Tree";

/** The building a Bumpkin without a spot on the farm comes out of. */
const AFK_HOME_BUILDING = "Town Center";

/**
 * Where a cycle starts, in tile coordinates. A placed Bumpkin starts from its
 * own spot; one that was never placed comes out of the house. The starting
 * farm has no placed Bumpkin, so without this the routine would have nothing
 * to move and the player would never see it working the farm.
 */
export const getAFKHome = ({
  bumpkin,
  buildings,
}: Pick<GameState, "bumpkin" | "buildings">): AFKTile => {
  if (bumpkin.coordinates) {
    return { x: bumpkin.coordinates.x, y: bumpkin.coordinates.y };
  }

  const home = buildings[AFK_HOME_BUILDING]?.[0]?.coordinates;

  if (home) {
    // The tile in front of the door, at the bottom row of the building.
    return { x: home.x, y: home.y - 1 };
  }

  return { x: 0, y: 0 };
};

/**
 * The first job a player would do on the farm right now: harvest a ready
 * crop, chop a grown tree or mine a recovered rock, in that order (the free
 * work first). Only work the farm can pay for: a chop needs an axe and a mine
 * needs a pickaxe, exactly like the player's own. Forged and special trees
 * are never chopped by the routine.
 */
export const findAFKWork = ({
  state,
  now,
}: {
  state: GameState;
  now: number;
}): AFKWorkTarget | null => {
  for (const [index, plot] of Object.entries(state.crops)) {
    const crop = plot.crop;

    if (!crop || plot.x === undefined || plot.y === undefined) continue;

    if (
      !isReadyToHarvest(now, crop, CROPS[crop.name], state, plot.fertiliser)
    ) {
      continue;
    }

    return { work: "harvest", index, coordinates: { x: plot.x, y: plot.y } };
  }

  if ((state.inventory.Axe ?? new Decimal(0)).gte(1)) {
    for (const [index, tree] of Object.entries(state.trees)) {
      if (tree.x === undefined || tree.y === undefined) continue;
      if (!isAFKChoppableTree(tree)) continue;
      if (!canChop(tree, state, now)) continue;

      return { work: "chop", index, coordinates: { x: tree.x, y: tree.y } };
    }
  }

  if ((state.inventory.Pickaxe ?? new Decimal(0)).gte(1)) {
    for (const [index, rock] of Object.entries(state.stones)) {
      if (rock.x === undefined || rock.y === undefined) continue;
      if (!canMine(rock, rock.name ?? "Stone Rock", state, now)) continue;

      return { work: "mine", index, coordinates: { x: rock.x, y: rock.y } };
    }
  }

  return null;
};

/**
 * The job of the next cycle, for the HUD to walk the Bumpkin to. With
 * nothing ready it strolls around its home instead, so the farm's Bumpkin is
 * never frozen between cycles.
 */
export const planAFKTask = ({
  state,
  now,
}: {
  state: GameState;
  now: number;
}): AFKTask => {
  const work = findAFKWork({ state, now });

  if (work) {
    return { ...work, startedAt: now, endsAt: now + AFK_TICK_MS };
  }

  const home = getAFKHome(state);
  const slot = Math.floor(now / AFK_TICK_MS);
  const spot = AFK_STROLL[slot % AFK_STROLL.length];

  return {
    coordinates: { x: home.x + spot.x, y: home.y + spot.y },
    startedAt: now,
    endsAt: now + AFK_TICK_MS,
  };
};

/**
 * When the first node of the farm can be worked again, so a settlement with
 * nothing to do can skip the cycles that would find nothing (a 12 hour
 * settlement is otherwise 720 scans of every plot, tree and rock).
 */
export const nextAFKReadyAt = ({
  state,
  now,
}: {
  state: GameState;
  now: number;
}): number | undefined => {
  const times: number[] = [];

  for (const plot of Object.values(state.crops)) {
    const crop = plot.crop;

    if (!crop || plot.x === undefined || plot.y === undefined) continue;

    times.push(getCropReadyAt(crop, CROPS[crop.name], state, plot.fertiliser));
  }

  if ((state.inventory.Axe ?? new Decimal(0)).gte(1)) {
    for (const tree of Object.values(state.trees)) {
      if (tree.x === undefined || tree.y === undefined) continue;
      if (!isAFKChoppableTree(tree)) continue;

      times.push(getTreeReadyAt(tree, state));
    }
  }

  if ((state.inventory.Pickaxe ?? new Decimal(0)).gte(1)) {
    for (const rock of Object.values(state.stones)) {
      if (rock.x === undefined || rock.y === undefined) continue;

      times.push(getMineReadyAt(rock, rock.name ?? "Stone Rock", state));
    }
  }

  const ahead = times.filter((time) => time >= now);

  return ahead.length ? Math.min(...ahead) : undefined;
};

/** The seed that plants `crop`, so a harvested plot can be replanted. */
const seedFor = (crop: CropName): SeedName | undefined => {
  const name = (Object.keys(SEEDS) as SeedName[]).find(
    (seed) => SEEDS[seed].yield === crop,
  );

  return name;
};

/**
 * Does the job on the farm with the player's own reducers, so the routine
 * pays exactly the yield (and spends exactly the tools) a player would get.
 */
const performAFKWork = ({
  state,
  work,
  now,
  farmId,
}: {
  state: GameState;
  work: AFKWorkTarget;
  now: number;
  farmId: number;
}): GameState => {
  if (work.work === "chop") {
    return chop({
      state,
      action: { type: "timber.chopped", index: work.index, item: "Wood" },
      farmId,
      createdAt: now,
    });
  }

  if (work.work === "mine") {
    return mineStone({
      state,
      action: { type: "stoneRock.mined", index: work.index },
      farmId,
      createdAt: now,
    });
  }

  const crop = state.crops[work.index]?.crop?.name;
  const harvested = harvest({
    state,
    action: { type: "crop.harvested", index: work.index },
    farmId,
    createdAt: now,
  });

  // A player replants what they just harvested, so the farm keeps producing
  // while they are away. Without a seed in the inventory the plot stays open.
  const seed = crop ? seedFor(crop) : undefined;
  const seeds = seed ? harvested.inventory[seed] : undefined;

  if (!seed || !seeds || seeds.lt(1)) return harvested;

  try {
    return plant({
      state: harvested,
      action: {
        type: "seed.planted",
        item: seed,
        index: work.index,
        // A stable id of its own: `plant` would otherwise fall back to
        // `crypto.randomUUID`, which the tests (and older devices) lack.
        cropId: `afk${Math.floor(now / 1000).toString(36)}${work.index}`,
      },
      createdAt: now,
    });
  } catch {
    // The seed is out of season: the harvest still happened.
    return harvested;
  }
};

/** Switches the routine on, starting the pending time from `now`. */
export const startAFK = ({
  state,
  now = Date.now(),
}: {
  state: GameState;
  now?: number;
}): GameState =>
  produce(state, (draft) => {
    draft.afk = {
      enabled: true,
      startedAt: now,
      // A restart never pays out the time before it: the next cycle starts here.
      lastTick: now,
      experience: 0,
      task: planAFKTask({ state, now }),
    };
  });

/** Switches the routine off. Whatever was already paid out stays earned. */
export const stopAFK = ({ state }: { state: GameState }): GameState =>
  produce(state, (draft) => {
    if (!draft.afk) return;

    draft.afk.enabled = false;
    // Without a job the Bumpkin walks back to its spot on the farm.
    draft.afk.task = undefined;
  });

export type AFKSettlement = {
  state: GameState;
  /** The last completed cycle, or null when nothing was due. */
  activity: AFKActivity | null;
  /** Experience granted by this settlement. */
  experience: number;
  /** Set only when settling time away, for the welcome back panel. */
  report?: AFKReport;
};

/**
 * Pays out every cycle the routine completed since the last settlement, and
 * does the work of each one on the farm: it walks to a ready crop, tree or
 * rock and harvests, chops or mines it with the player's own reducers. A
 * cycle with nothing to do keeps the practice experience the routine always
 * paid, so a farm with every node growing still levels the Bumpkin up.
 *
 * `since` lets the farm load settle from the server's last save: the client
 * clock alone would pay out time an older local backup already paid, while
 * the server timestamp is the same on every device.
 */
export function settleAFK({
  state,
  now = Date.now(),
  offline = false,
  since,
  farmId = 0,
}: {
  state: GameState;
  now?: number;
  /** True when the farm just loaded after being away. */
  offline?: boolean;
  /** Earliest time the settlement may pay from (the server's last save). */
  since?: number;
  /** The farm's id, for the reducers' PRNG (rewards and drops). */
  farmId?: number;
}): AFKSettlement {
  const afk = state.afk;

  if (!afk?.enabled) {
    return { state, activity: null, experience: 0 };
  }

  const lastTick = Math.max(afk.lastTick ?? afk.startedAt, since ?? 0);
  const { cycles, capped } = getDueCycles({ lastTick, now });

  if (cycles === 0) {
    return { state, activity: null, experience: 0 };
  }

  const startSlot = Math.floor(lastTick / AFK_TICK_MS);

  let game = state;
  let activity: AFKActivity | null = null;
  let total = 0;
  let worked = 0;
  let i = 0;

  while (i < cycles) {
    // The cycle ends here: the work is done at its end, so a tree chopped
    // this cycle has a recovery time that starts now, not an hour ago.
    const at = lastTick + (i + 1) * AFK_TICK_MS;
    const work = findAFKWork({ state: game, now: at });

    if (work) {
      try {
        game = performAFKWork({ state: game, work, now: at, farmId });
        activity = AFK_WORK_ACTIVITY[work.work];
        total += activity.experience;
        worked += 1;
        i += 1;

        continue;
      } catch {
        // The tool was spent by an earlier cycle, or the node was taken:
        // practice the turn instead of failing the whole settlement.
      }
    }

    // Nothing to work: practice these cycles until the first node can be
    // worked again, instead of scanning every node of the farm 720 times.
    const readyAt = nextAFKReadyAt({ state: game, now: at });
    const skip =
      readyAt === undefined
        ? cycles - i
        : Math.min(
            cycles - i,
            Math.max(1, Math.ceil((readyAt - at) / AFK_TICK_MS)),
          );

    for (let turn = 0; turn < skip; turn++) {
      activity = activityAt(startSlot + i + turn);
      total += activity.experience;
    }

    i += skip;
  }

  const experience = Math.min(AFK_MAX_EXPERIENCE, total);
  const to = lastTick + cycles * AFK_TICK_MS;
  const elapsed = Math.max(0, now - lastTick);

  // Only real time away is worth a report: a quick refresh (or relaunching
  // the app) still earns, it just doesn't interrupt the player to say so.
  const report =
    offline && elapsed >= AFK_REPORT_MIN_MS
      ? {
          from: lastTick,
          to,
          experience,
          activities: cycles,
          capped,
          worked,
        }
      : undefined;

  // Capped time is dropped, not banked: the next cycle starts from `now`.
  const nextTick = capped ? now : to;
  const task = planAFKTask({ state: game, now: nextTick });

  const nextState = produce(game, (draft) => {
    draft.bumpkin.experience += experience;
    draft.afk = {
      enabled: true,
      startedAt: afk.startedAt,
      lastTick: nextTick,
      experience: (afk.experience ?? 0) + experience,
      lastActivity: activity ? { ...activity, at: now } : afk.lastActivity,
      // Keep a report the panel hasn't shown yet.
      report: report ?? afk.report,
      task,
    };
  });

  return {
    state: nextState,
    activity,
    experience,
    report: nextState.afk?.report,
  };
}

/** Marks the welcome back panel as shown, so it only appears once. */
export const acknowledgeAFKReport = ({
  state,
}: {
  state: GameState;
}): GameState =>
  produce(state, (draft) => {
    if (!draft.afk?.report) return;

    draft.afk.report.seen = true;
  });

/** "3h", "45min" or "2h 15min" — long enough to read, short enough to fit. */
export const formatAFKDuration = (milliseconds: number): string => {
  const totalMinutes = Math.max(0, Math.floor(milliseconds / 60_000));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours === 0) return `${minutes}min`;
  if (minutes === 0) return `${hours}h`;

  return `${hours}h ${minutes}min`;
};
