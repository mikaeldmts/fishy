import { WEB2_UNAVAILABLE } from "./wallet";

export async function depositSFL(..._args: any[]): Promise<void> {
  throw new Error(WEB2_UNAVAILABLE);
}
