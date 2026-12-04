import Decimal from "decimal.js-light";

const UNITS: Record<string, number> = {
  wei: 0,
  kwei: 3,
  mwei: 6,
  gwei: 9,
  szabo: 12,
  finney: 15,
  ether: 18,
};

/** Local replacement for web3-utils' `toWei`. */
export function toWei(value: string, unit = "ether"): string {
  const decimals = UNITS[unit] ?? 0;
  return new Decimal(value).mul(new Decimal(10).pow(decimals)).toFixed(0);
}
