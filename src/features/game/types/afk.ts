/**
 * AFK routine ("modo AFK").
 *
 * With the routine on, the player's Bumpkin keeps working the farm while the
 * player is idle — or away entirely. It does the same work a player would:
 * it walks to a ready crop, a grown tree or a recovered rock, harvests, chops
 * or mines it, and earns experience. The state only stores when the routine
 * started, the last cycle already paid out and the job of the next cycle, so a
 * farm loaded after hours offline settles every missed cycle once, on load
 * (see `lib/afk.ts`).
 */

export type AFKActivityName =
  | "harvest"
  | "chop"
  | "mine"
  | "fish"
  | "cook"
  | "tend";

export type AFKActivity = {
  name: AFKActivityName;
  /** Experience granted by one completed cycle of the activity. */
  experience: number;
};

/** Real work the routine does on the farm, exactly as the player would. */
export type AFKWork = "harvest" | "chop" | "mine";

/** A spot on the farm, in tile coordinates (the game's x/y grid). */
export type AFKTile = {
  x: number;
  y: number;
};

/** Emoji shown next to an activity, ingame and in the panel. */
export const AFK_ACTIVITY_ICONS: Record<AFKActivityName, string> = {
  harvest: "🥕",
  chop: "🪓",
  mine: "⛏️",
  fish: "🎣",
  cook: "🍳",
  tend: "🌱",
};

/** The routine cycles through these, one per `AFK_TICK_MS`. */
export const AFK_ACTIVITIES: readonly AFKActivity[] = [
  { name: "harvest", experience: 3 },
  { name: "chop", experience: 4 },
  { name: "mine", experience: 4 },
  { name: "fish", experience: 3 },
  { name: "cook", experience: 5 },
  { name: "tend", experience: 2 },
];

const activity = (name: AFKActivityName): AFKActivity => {
  const found = AFK_ACTIVITIES.find((entry) => entry.name === name);

  if (!found) throw new Error(`Missing AFK activity ${name}`);

  return found;
};

/**
 * The rotation entry (its experience) of a piece of real work, so doing the
 * job pays exactly what the routine always paid for it.
 */
export const AFK_WORK_ACTIVITY: Record<AFKWork, AFKActivity> = {
  harvest: activity("harvest"),
  chop: activity("chop"),
  mine: activity("mine"),
};

/**
 * Time per activity. A minute is deliberately slower than playing the farm,
 * so the routine is a convenience rather than the best way to level up.
 */
export const AFK_TICK_MS = 60_000;

/** While away, the routine only accrues for this long. */
export const AFK_OFFLINE_CAP_MS = 12 * 60 * 60 * 1000;

/** A shorter reload pays out but doesn't interrupt the player with a report. */
export const AFK_REPORT_MIN_MS = 5 * 60 * 1000;

/**
 * Ceiling for a single settlement. The offline cap alone would pay 2 520 XP
 * (12h × 3.5 XP/min), so the ceiling trims a full night to a round number.
 */
export const AFK_MAX_EXPERIENCE = 2_000;

/**
 * The first stretch of a cycle: the Bumpkin walks from where it worked to the
 * node of this cycle. A cycle is a minute long, so the walk is a few seconds,
 * not a slow slide across the farm.
 */
export const AFK_WALK_MS = 15_000;

/**
 * The stretch of a cycle the Bumpkin spends working the node, right after the
 * walk. The work itself is applied when the cycle ends, so the tool swing is
 * seen before the harvest, chop or mine lands.
 */
export const AFK_WORK_MS = 25_000;

/**
 * Where a Bumpkin with nothing ready strolls, cycled one per cycle. Idle work
 * keeps the farm's Bumpkin moving around its home instead of standing still.
 */
export const AFK_STROLL: readonly AFKTile[] = [
  { x: 2, y: 0 },
  { x: 2, y: -2 },
  { x: 0, y: -2 },
  { x: -2, y: -2 },
  { x: -2, y: 0 },
  { x: -2, y: 2 },
  { x: 0, y: 2 },
  { x: 2, y: 2 },
];

/** The last completed activity, for the floating feedback above the Bumpkin. */
export type AFKLastActivity = AFKActivity & { at: number };

/** The work the routine completed while the player was away. */
export type AFKReport = {
  /** First and last cycle of the settlement (epoch ms). */
  from: number;
  to: number;
  experience: number;
  activities: number;
  /** True when the time away was cut to `AFK_OFFLINE_CAP_MS`. */
  capped: boolean;
  /**
   * Works done (a cycle with nothing ready still earns, but no work). Missing
   * on reports saved before the routine did real work.
   */
  worked?: number;
  /** Set once the welcome back panel has shown it. */
  seen?: boolean;
};

/**
 * The job of the current cycle: the Bumpkin walks from where it was to
 * `coordinates` and works there. `work` is absent when nothing on the farm is
 * ready, and the Bumpkin strolls around its home instead.
 *
 * Within the cycle, `startedAt` → `startedAt + AFK_WALK_MS` is the walk and
 * the next `AFK_WORK_MS` is the work; the rest waits for `endsAt`, when the
 * work is applied and the next cycle is planned.
 */
export type AFKTask = {
  work?: AFKWork;
  /** The plot, tree or rock worked, so the reducer hits the same node. */
  index?: string;
  /** Where the Bumpkin walks to, in tile coordinates. */
  coordinates: AFKTile;
  /** When the walk started (the previous cycle's end). */
  startedAt: number;
  /** When the cycle ends: the work pays out here and the next walk starts. */
  endsAt: number;
};

export type AFKState = {
  enabled: boolean;
  /** When the routine was last switched on. */
  startedAt: number;
  /** The last cycle that was paid out; everything after it is pending. */
  lastTick: number;
  /** Experience this run has earned, for the panel. */
  experience: number;
  lastActivity?: AFKLastActivity;
  report?: AFKReport;
  /** The job of the current cycle, for the HUD walk. */
  task?: AFKTask;
};
