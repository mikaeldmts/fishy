/**
 * Web2 build: there is no connected crypto wallet. Authentication is done with
 * a username and password against `/api/auth`, so everything that used to talk
 * to a wallet provider is now unavailable.
 *
 * The class keeps an index signature so the many legacy call sites that probe
 * `wallet.<something>()` still type-check; each of them is never reached in
 * this build.
 */
export const WEB2_UNAVAILABLE =
  "Esta funcionalidade não está disponível na versão Web2.";

export class Wallet {
  [key: string]: any;

  public getConnection(): `0x${string}` | undefined {
    return undefined;
  }

  public async getMaticBalance(): Promise<number> {
    throw new Error(WEB2_UNAVAILABLE);
  }

  public async isPolygon(): Promise<boolean> {
    return false;
  }

  public async donate(..._args: any[]): Promise<void> {
    throw new Error(WEB2_UNAVAILABLE);
  }

  public async addTokenToMetamask(): Promise<void> {
    throw new Error(WEB2_UNAVAILABLE);
  }

  public async getSFLForMatic(): Promise<any> {
    throw new Error(WEB2_UNAVAILABLE);
  }

  public async getMaticForSFL(): Promise<any> {
    throw new Error(WEB2_UNAVAILABLE);
  }

  public async switchNetwork(): Promise<void> {
    throw new Error(WEB2_UNAVAILABLE);
  }
}

export const wallet = new Wallet();

export function generateSignatureMessage({
  address,
  nonce,
}: {
  address: string;
  nonce: number;
}) {
  return `${address}-${nonce}`;
}
