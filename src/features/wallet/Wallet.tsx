import React, { type PropsWithChildren } from "react";
import { Label } from "components/ui/Label";
import { SUNNYSIDE } from "assets/sunnyside";
import baseIcon from "assets/icons/chains/base.png";
import type { NetworkName } from "features/game/events/landExpansion/updateNetwork";

export type NetworkOption = {
  value: NetworkName;
  icon: string;
  chainId: number;
};

export const BASE_MAINNET_NETWORK: NetworkOption = {
  value: "Base",
  icon: baseIcon,
  chainId: 8453,
};

export const BASE_TESTNET_NETWORK: NetworkOption = {
  value: "Base Sepolia",
  icon: baseIcon,
  chainId: 84532,
};

export const POLYGON_MAINNET_NETWORK: NetworkOption | any = {
  value: "Polygon",
  icon: SUNNYSIDE.icons.polygonIcon,
  chainId: 137,
};

export const POLYGON_TESTNET_NETWORK: NetworkOption | any = {
  value: "Polygon Amoy",
  icon: SUNNYSIDE.icons.polygonIcon,
  chainId: 80002,
};

export const RONIN_MAINNET_NETWORK: NetworkOption | any = {
  value: "Ronin",
  icon: SUNNYSIDE.icons.roninIcon,
  chainId: 2020,
};

export const RONIN_TESTNET_NETWORK: NetworkOption | any = {
  value: "Ronin Saigon",
  icon: SUNNYSIDE.icons.roninIcon,
  chainId: 2021,
};

export const networkOptions: NetworkOption[] = [
  BASE_MAINNET_NETWORK,
  POLYGON_MAINNET_NETWORK,
  RONIN_MAINNET_NETWORK,
];

export type WalletAction =
  | "specialEvent"
  | "login"
  | "depositItems"
  | "depositFlower"
  | "depositSFL"
  | "donate"
  | "dailyReward"
  | "withdrawItems"
  | "withdrawFlower"
  | "dequip"
  | "marketplace"
  | "transfer"
  | "sync"
  | "purchase"
  | "raffle"
  | "auction"
  | "linkWallet"
  | "blockchainSettings"
  | "linkGoogle";

interface Props {
  action: WalletAction;
  id?: number;
  linkedAddress?: string;
  farmAddress?: string;
  wallet?: string;
  enforceChainId?: number;
  reputation?: any;
}

interface SelectChainDropdownProps {
  availableChains?: number[];
  switchChain?: (args: { chainId: number }) => void;
  isPending?: boolean;
  chainIcon?: string;
  chainName?: string;
  networkOptions?: NetworkOption[];
}

export const SelectChainDropdown: React.FC<SelectChainDropdownProps> = ({
  chainIcon,
  chainName,
}) => (
  <Label type="formula" icon={chainIcon}>
    {chainName ?? ""}
  </Label>
);

/**
 * Web2 build: there is no on-chain gate. Anything that needs a wallet is
 * unreachable through the UI, so this simply renders its children.
 */
export const GameWallet: React.FC<PropsWithChildren<Props>> = ({ children }) => (
  <>{children}</>
);

export const Wallet: React.FC<PropsWithChildren<Props>> = ({ children }) => (
  <>{children}</>
);
