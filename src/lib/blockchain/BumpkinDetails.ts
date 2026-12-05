export type OnChainBumpkin = {
  tokenId?: bigint | number;
  id?: number;
  experience?: number;
  equipped?: Record<string, string | number | undefined>;
  [key: string]: any;
};

export async function loadBumpkins(
  _account?: string,
): Promise<OnChainBumpkin[]> {
  return [];
}
