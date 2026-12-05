import { startAFK, stopAFK } from "features/game/lib/afk";
import type { GameState } from "features/game/types/game";

export type ToggleAFKAction = {
  type: "afk.toggled";
  enabled: boolean;
};

type Options = {
  state: Readonly<GameState>;
  action: ToggleAFKAction;
  createdAt?: number;
};

export function toggleAFK({
  state,
  action,
  createdAt = Date.now(),
}: Options): GameState {
  if (action.enabled) {
    return startAFK({ state, now: createdAt });
  }

  return stopAFK({ state });
}
