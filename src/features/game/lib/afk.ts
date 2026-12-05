import { produce } from "immer";

import {
  AFK_ACTIVITIES,
  AFK_MAX_EXPERIENCE,
  AFK_OFFLINE_CAP_MS,
  AFK_REPORT_MIN_MS,
  AFK_TICK_MS,
  type AFKActivity,
  type AFKReport,
} from "../types/afk";
import type { GameState } from "../types/game";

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
    };
  });

/** Switches the routine off. Whatever was already paid out stays earned. */
export const stopAFK = ({ state }: { state: GameState }): GameState =>
  produce(state, (draft) => {
    if (!draft.afk) return;

    draft.afk.enabled = false;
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
 * Pays out every cycle the routine completed since the last settlement.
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
}: {
  state: GameState;
  now?: number;
  /** True when the farm just loaded after being away. */
  offline?: boolean;
  /** Earliest time the settlement may pay from (the server's last save). */
  since?: number;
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
  const experience = Math.min(
    AFK_MAX_EXPERIENCE,
    getCyclesExperience(startSlot, cycles),
  );

  if (experience <= 0) {
    return { state, activity: null, experience: 0 };
  }

  const activity = activityAt(startSlot + cycles - 1);
  const to = lastTick + cycles * AFK_TICK_MS;

  // Only real time away is worth a report: a quick refresh (or relaunching
  // the app) still earns, it just doesn't interrupt the player to say so.
  const elapsed = Math.max(0, now - lastTick);
  const report =
    offline && elapsed >= AFK_REPORT_MIN_MS
      ? {
          from: lastTick,
          to,
          experience,
          activities: cycles,
          capped,
        }
      : undefined;

  const nextState = produce(state, (draft) => {
    draft.bumpkin.experience += experience;
    draft.afk = {
      enabled: true,
      startedAt: afk.startedAt,
      // Capped time is dropped, not banked: the next cycle starts from `now`.
      lastTick: capped ? now : to,
      experience: (afk.experience ?? 0) + experience,
      lastActivity: { ...activity, at: now },
      // Keep a report the panel hasn't shown yet.
      report: report ?? draft.afk?.report,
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
