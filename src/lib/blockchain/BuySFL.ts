import { WEB2_UNAVAILABLE } from "./wallet";

export async function buySFL(..._args: any[]): Promise<void> {
  throw new Error(WEB2_UNAVAILABLE);
}
