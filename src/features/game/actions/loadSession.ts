import { CONFIG } from "lib/config";
import { ERRORS } from "lib/errors";
import { fetchWithRetry } from "lib/fetchWithRetry";
import { makeGame } from "../lib/transforms";
import { settleAFK } from "../lib/afk";
import type { GameState, Purchase } from "../types/game";
import type { Announcements } from "../types/announcements";
import type { Moderation } from "../lib/gameMachine";
import type { LanguageCode } from "lib/i18n/dictionaries/language";

type Request = {
  token: string;
  transactionId?: string;
  wallet?: string;
  language?: LanguageCode;
};

type Response = {
  farmId: string;
  farmAddress?: string;
  game: GameState;
  deviceTrackerId: string;
  announcements: Announcements;
  verified: boolean;
  moderation: Moderation;
  sessionId: string;
  analyticsId: string;
  linkedWallet?: string;
  wallet?: string;
  nftId?: number;
  purchases: Purchase[];
  discordId?: string;
  socialDetails?: SocialDetails;
  oauthNonce: string;
  prices: {
    sfl: {
      usd: number;
      timestamp: number;
    };
  };
  accountTradedAt?: string;
  totalHelpedToday: number;
  banReason?: string;
  banMessage?: string;
};

export type SocialDetails = {
  provider: string;
  sub: string;
  email: string;
  disabled?: boolean;
};

const API_URL = CONFIG.API_URL;

let loadSessionErrors = 0;

export async function loadSession(request: Request): Promise<Response> {
  if (loadSessionErrors) {
    await new Promise((res) => setTimeout(res, loadSessionErrors * 5000));
  }

  const response = await fetchWithRetry(`${API_URL}/game/load`, {
    method: "GET",
    headers: {
      accept: "application/json",
      authorization: `Bearer ${request.token}`,
    },
  });

  if (response.status === 401) {
    throw new Error(ERRORS.SESSION_EXPIRED);
  }

  if (response.status === 403) {
    throw new Error(ERRORS.SESSION_CLIENT_ERROR);
  }

  if (response.status === 429) {
    throw new Error(ERRORS.TOO_MANY_REQUESTS);
  }

  if (response.status >= 400) {
    loadSessionErrors += 1;
    throw new Error(ERRORS.SESSION_SERVER_ERROR);
  }

  loadSessionErrors = 0;

  const { farmId, farm, lastSyncedAt } = (await response.json()) as {
    farmId: number;
    farm: any;
    lastSyncedAt?: string | null;
  };

  saveSession(farmId);

  const game = makeGame({
    previousInventory: {},
    previousWardrobe: {},
    stock: {},
    ...farm,
  });

  // The AFK routine keeps working while the farm is closed: settle the time
  // between the server's last save and now, once, on load. A farm that never
  // saved has no server timestamp to settle from, so the local clock applies.
  const lastSynced = Date.parse(lastSyncedAt ?? "");

  const settled = settleAFK({
    state: game,
    offline: true,
    since: Number.isNaN(lastSynced) ? undefined : lastSynced,
    farmId: Number(farmId),
  });

  return {
    farmId: String(farmId),
    game: settled.state,
    deviceTrackerId: "",
    announcements: {} as Announcements,
    verified: false,
    moderation: { muted: [], kicked: [] } as unknown as Moderation,
    sessionId: String(farmId),
    analyticsId: "",
    purchases: [],
    oauthNonce: "",
    prices: {
      sfl: {
        usd: 0,
        timestamp: 0,
      },
    },
    totalHelpedToday: 0,
  };
}

const host = window.location.host.replace(/^www\./, "");
const LOCAL_STORAGE_KEY = `sb_wiz.xtc.t.${host}-${window.location.pathname}`;

type FarmSessions = Record<number, { account: string }>;

export function getSessionId(): string {
  const item = localStorage.getItem(LOCAL_STORAGE_KEY);

  let id = "";
  if (item) {
    const sessions = JSON.parse(item) as FarmSessions;
    id = Object.values(sessions).join(":");
  }

  return id;
}

export function saveSession(farmId: number) {
  let sessions: FarmSessions = {};

  const item = localStorage.getItem(LOCAL_STORAGE_KEY);

  if (item) {
    sessions = JSON.parse(item) as FarmSessions;
  }

  const farmSession = {
    farmId,
    loggedInAt: Date.now(),
    account: "",
  };

  const cacheKey = Buffer.from(JSON.stringify(farmSession)).toString("base64");

  const newSessions = {
    ...sessions,
    [farmId]: cacheKey,
  };

  return localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(newSessions));
}
