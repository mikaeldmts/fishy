import { CONFIG } from "lib/config";
import { type BumpkinParts, tokenUriBuilder } from "lib/utils/tokenUriBuilder";

const URL = CONFIG.BUMPKIN_IMAGE_URL;

export const getBumpkinUrl = (equipped: BumpkinParts) => {
  const tokenUri = tokenUriBuilder(equipped);
  const size = 100;

  return `${URL}/${tokenUri}x${size}.png`;
};
