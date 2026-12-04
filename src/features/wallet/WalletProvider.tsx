import React from "react";

/**
 * Web2 build: there is no wallet provider to configure, so the provider is a
 * passthrough. `config` is kept as an empty object for the few legacy call
 * sites that pass it to on-chain helpers (those paths never run here).
 */
export const config: any = {};

export const sequenceConnector: any = undefined;
export const walletConnectConnector: any = undefined;
export const metaMaskConnector: any = undefined;
export const coinbaseConnector: any = undefined;
export const farcasterConnector: any = undefined;
export const fallbackConnector: any = undefined;
export const waypointConnector: any = undefined;
export const roninStashConnector = (): any => undefined;

export const WalletProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => <>{children}</>;
