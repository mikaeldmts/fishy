import { CONFIG } from "lib/config";
import { fetchWithRetry } from "lib/fetchWithRetry";
import { ERRORS } from "lib/errors";

export type UTM = {
  source?: string;
  medium?: string;
  campaign?: string;
  term?: string;
  content?: string;
  fbp?: string;
  fbc?: string;
};

export async function registerAccount({
  username,
  password,
}: {
  username: string;
  password: string;
}): Promise<{ token: string }> {
  const response = await fetchWithRetry(`${CONFIG.API_URL}/auth/register`, {
    method: "POST",
    headers: {
      "content-type": "application/json;charset=UTF-8",
    },
    body: JSON.stringify({ username, password }),
  });

  const data = await response.json().catch(() => ({}));

  if (response.status === 409) {
    throw new Error(ERRORS.USERNAME_TAKEN);
  }

  if (response.status === 400) {
    throw new Error(data?.errorCode ?? ERRORS.SIGN_UP_SERVER_ERROR);
  }

  if (response.status >= 400) {
    throw new Error(ERRORS.SIGN_UP_SERVER_ERROR);
  }

  return { token: data.token as string };
}

/** Kept for the existing call sites that expect a "sign up" name. */
export const signUp = registerAccount;
