import { CONFIG } from "lib/config";
import { ERRORS } from "lib/errors";
import type { GameState } from "../types/game";
import type { PastAction } from "../lib/gameMachine";

type Request = {
  actions: PastAction[];
  farmId: number;
  sessionId: string;
  token: string;
  fingerprint: string;
  deviceTrackerId: string;
  transactionId: string;
  state: GameState;
};

const API_URL = CONFIG.API_URL;

export async function autosaveRequest(request: Request) {
  return fetch(`${API_URL}/game/save`, {
    method: "POST",
    headers: {
      "content-type": "application/json;charset=UTF-8",
      authorization: `Bearer ${request.token}`,
    },
    body: JSON.stringify({
      state: request.state,
      sessionId: request.sessionId,
    }),
  });
}

const NOTHING_TO_SAVE = {
  verified: true,
  farm: undefined,
  changeset: undefined,
  announcements: undefined,
};

export async function autosave(request: Request) {
  if (!API_URL) return NOTHING_TO_SAVE;

  if (request.actions.length === 0) {
    return NOTHING_TO_SAVE;
  }

  const response = await autosaveRequest(request);

  if (response.status === 401) {
    throw new Error(ERRORS.SESSION_EXPIRED);
  }

  if (response.status === 403) {
    throw new Error(ERRORS.AUTOSAVE_CLIENT_ERROR);
  }

  if (response.status === 429) {
    throw new Error(ERRORS.TOO_MANY_REQUESTS);
  }

  if (response.status >= 400) {
    throw new Error(ERRORS.AUTOSAVE_SERVER_ERROR);
  }

  return NOTHING_TO_SAVE;
}
