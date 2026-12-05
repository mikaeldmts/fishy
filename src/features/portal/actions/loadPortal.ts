import { makeGame } from "features/game/lib/transforms";
import type { GameState } from "features/game/types/game";
import { CONFIG } from "lib/config";
import { fetchWithRetry } from "lib/fetchWithRetry";
import { ERRORS } from "lib/errors";
import type { Font } from "lib/utils/fonts";

type Request = {
  portalId: string;
  token: string;
};

export const getJwt = () => {
  const code = new URLSearchParams(window.location.search).get("jwt");
  return code ?? "";
};

// Portals always talk to this deployment's own API; no other host is used.
export const getUrl = () => CONFIG.API_URL;

export const getLanguage = () => {
  const language = new URLSearchParams(window.location.search).get("language");
  return language || "en";
};

export const getFont = (): Font => {
  const font = new URLSearchParams(window.location.search).get("font");
  return (font as Font) || "Default";
};

export async function loadPortal(request: Request) {
  // Uses same autosave event driven endpoint
  const response = await fetchWithRetry(
    `${getUrl()}/portal/${request.portalId}/player`,
    {
      method: "GET",
      headers: {
        "content-type": "application/json;charset=UTF-8",
        Authorization: `Bearer ${request.token}`,
      },
    },
  );

  if (response.status >= 400) {
    throw new Error(ERRORS.PORTAL_LOAD_ERROR);
  }

  const data: { farm: GameState } = await response.json();

  const game = makeGame(data.farm);

  return { game };
}
