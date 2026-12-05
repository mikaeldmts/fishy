import { settleAFK } from "features/game/lib/afk";
import type { GameState } from "features/game/types/game";

export type AFKTickAction = {
  type: "afk.ticked";
};

type Options = {
  state: Readonly<GameState>;
  action: AFKTickAction;
  farmId?: number;
  createdAt?: number;
};

/**
 * Sent by the HUD while the routine is on. It only pays out cycles that are
 * actually due, so sending it more often than `AFK_TICK_MS` is harmless.
 */
export function settleAFKTick({
  state,
  farmId = 0,
  createdAt = Date.now(),
}: Options): GameState {
  return settleAFK({ state, now: createdAt, farmId }).state;
}
