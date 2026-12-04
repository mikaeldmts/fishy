import { WEB2_UNAVAILABLE } from "./wallet";

export type FarmAccount = {
  farmId: number;
  address: string;
  createdAt: number;
  blacklistStatus: "OK" | "VERIFY" | "PENDING" | "REJECTED" | "BANNED";
  verificationUrl?: string;
};

export async function getFarms(_account: string): Promise<FarmAccount[]> {
  return [];
}

export async function transfer(..._args: any[]): Promise<void> {
  throw new Error(WEB2_UNAVAILABLE);
}
