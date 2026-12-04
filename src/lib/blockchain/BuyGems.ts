import { WEB2_UNAVAILABLE } from "./wallet";

export async function buyGemsMATIC(..._args: any[]): Promise<void> {
  throw new Error(WEB2_UNAVAILABLE);
}
