import { acknowledgeAFKReport as acknowledge } from "features/game/lib/afk";
import type { GameState } from "features/game/types/game";

export type AcknowledgeAFKReportAction = {
  type: "afk.reportSeen";
};

type Options = {
  state: Readonly<GameState>;
  action: AcknowledgeAFKReportAction;
  createdAt?: number;
};

export function acknowledgeAFKReport({ state }: Options): GameState {
  return acknowledge({ state });
}
