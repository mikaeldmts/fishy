import { WEB2_UNAVAILABLE } from "./wallet";

export type DepositArgs = Record<string, any>;

export async function depositToFarm(..._args: any[]): Promise<void> {
  throw new Error(WEB2_UNAVAILABLE);
}
