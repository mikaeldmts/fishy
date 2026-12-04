import { WEB2_UNAVAILABLE } from "./wallet";

export interface DepositArgs {
  account: `0x${string}`;
  depositAddress: `0x${string}`;
  amount: bigint;
  chainId: number;
}

export async function depositFlower(..._args: any[]): Promise<void> {
  throw new Error(WEB2_UNAVAILABLE);
}

export async function getFlowerBalance(..._args: any[]): Promise<bigint> {
  return 0n;
}
