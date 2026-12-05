import { WEB2_UNAVAILABLE } from "./wallet";

export const MAX_MINT_AMOUNT = 10;

export type WithdrawItemsParams = Record<string, any>;
export type WithdrawWearablesParams = Record<string, any>;
export type WithdrawBudsParams = Record<string, any>;
export type WithdrawPetsParams = Record<string, any>;
export type WithdrawFlowerParams = Record<string, any>;

export async function withdrawItemsTransaction(
  ..._args: any[]
): Promise<string> {
  throw new Error(WEB2_UNAVAILABLE);
}

export async function withdrawWearablesTransaction(
  ..._args: any[]
): Promise<string> {
  throw new Error(WEB2_UNAVAILABLE);
}

export async function withdrawBudsTransaction(
  ..._args: any[]
): Promise<string> {
  throw new Error(WEB2_UNAVAILABLE);
}

export async function withdrawPetsTransaction(
  ..._args: any[]
): Promise<string> {
  throw new Error(WEB2_UNAVAILABLE);
}

export async function withdrawFlowerTransaction(
  ..._args: any[]
): Promise<string> {
  throw new Error(WEB2_UNAVAILABLE);
}
