import jwt_decode from "jwt-decode";
import { CONFIG } from "lib/config";
import { fetchWithRetry } from "lib/fetchWithRetry";
import { ERRORS } from "lib/errors";

const API_URL = CONFIG.API_URL;

export type Token = {
  /** User id (JWT subject). */
  sub?: string;
  username?: string;
  farmId?: number;
  exp: number;
  iat?: number;
  userAccess: {
    withdraw: boolean;
    createFarm: boolean;
    sync: boolean;
    mintCollectible: boolean;
    admin?: boolean;
    landExpansion?: boolean;
    verified?: boolean;
  };
};

export function decodeToken(token: string): Token {
  let decoded = jwt_decode(token) as any;

  decoded = {
    ...decoded,
    // Kept for tokens that nest their claims under `properties`.
    ...decoded.properties,
  };

  return decoded;
}

/**
 * Reduce 4 hours as a buffer for a user session.
 */
const TOKEN_BUFFER_MS = 1000 * 60 * 60 * 4;

const host = window.location.host.replace(/^www\./, "");
const LOCAL_STORAGE_KEY = `sb_wiz.zpc.v.${host}-${window.location.pathname}`;

type Session = {
  token: string;
};

/** Username -> Session */
type Sessions = Record<string, Session>;

function getSession(username: string): Session | null {
  const item = localStorage.getItem(LOCAL_STORAGE_KEY);

  if (!item) {
    return null;
  }

  const sessions = JSON.parse(item) as Sessions;

  return sessions[username] ?? null;
}

function saveSessionToken(username: string, token: string) {
  const item = localStorage.getItem(LOCAL_STORAGE_KEY);
  const sessions = item ? (JSON.parse(item) as Sessions) : {};

  localStorage.setItem(
    LOCAL_STORAGE_KEY,
    JSON.stringify({ ...sessions, [username]: { token } }),
  );
}

export function hasValidSession(): boolean {
  const token = localStorage.getItem("sfl.token");

  if (token) {
    try {
      const decoded = decodeToken(token);
      const isFresh = decoded.exp * 1000 > Date.now() + TOKEN_BUFFER_MS;
      return isFresh;
    } catch {
      return false;
    }
  }

  return false;
}

export async function loginRequest(request: {
  username: string;
  password: string;
}) {
  const response = await fetchWithRetry(`${API_URL}/auth/login`, {
    method: "POST",
    headers: {
      "content-type": "application/json;charset=UTF-8",
    },
    body: JSON.stringify({
      username: request.username,
      password: request.password,
    }),
  });

  const data = await response.json().catch(() => ({}));

  if (response.status === 401) {
    throw new Error(ERRORS.INVALID_CREDENTIALS);
  }

  if (response.status >= 400) {
    throw new Error(data?.errorCode ?? ERRORS.LOGIN_SERVER_ERROR);
  }

  saveSessionToken(request.username, data.token);

  return { token: data.token as string };
}

export async function login({
  username,
  password,
}: {
  username: string;
  password: string;
}): Promise<{ token: string }> {
  return loginRequest({ username, password });
}

export { getSession };
