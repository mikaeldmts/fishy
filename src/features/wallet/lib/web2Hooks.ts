/**
 * Web2 build: no wallet provider exists, so these are local stand-ins for the
 * wagmi hooks the UI used to import. They always report "not connected", which
 * makes the chain-only screens fall back to their "connect a wallet" state
 * instead of crashing.
 */
import type { ReactNode } from "react";

type Address = `0x${string}` | undefined;

export const useConnection = (): {
  address: Address;
  isConnected: boolean;
  chainId: number | undefined;
  chain: { id: number; name: string } | undefined;
  connector: any;
} => ({
  address: undefined,
  isConnected: false,
  chainId: undefined,
  chain: undefined,
  connector: undefined,
});

export const useConnections = (): any[] => [];

export const useConnectors = (): any[] => [];

export const useDisconnect = (): { mutate: (...args: any[]) => void } => ({
  mutate: () => {},
});

export const useSwitchChain = (): {
  mutate: (args: { chainId: number }) => void;
  isPending: boolean;
  error: null;
} => ({ mutate: () => {}, isPending: false, error: null });

export const useSignMessage = (): {
  mutate: (...args: any[]) => void;
  isPending: boolean;
  error: null;
} => ({ mutate: () => {}, isPending: false, error: null });

export const useWaitForTransactionReceipt = (
  _args?: any,
): {
  isSuccess: boolean;
  isError: boolean;
  isLoading: boolean;
} => ({ isSuccess: false, isError: false, isLoading: false });

export const useAccount = useConnection;

export type WalletChildren = ReactNode;
