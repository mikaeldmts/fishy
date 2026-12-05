/**
 * AFK routine ("modo AFK").
 *
 * With the routine on, the player's Bumpkin keeps working the farm while the
 * player is idle — or away entirely — and earns experience. The state only
 * stores when the routine started and the last cycle already paid out, so a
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
  /** Set once the welcome back panel has shown it. */
  seen?: boolean;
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
};
