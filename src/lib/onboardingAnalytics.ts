import { app } from "./firebase";
import {
  type Analytics,
  type AnalyticsCallOptions,
  type CustomEventName,
  type EventNameString,
  getAnalytics,
  logEvent,
  setUserId,
} from "firebase/analytics";

export type OnboardingGameAnalyticEvent =
  | EventNameString
  | "connect_wallet"
  | "connect_to_metamask"
  | "connect_to_phantom"
  | "connect_to_okx"
  | "connect_to_crypto_com"
  | "connect_to_sequence"
  | "connect_to_walletconnect"
  | "connect_to_bitget"
  | "create_account"
  | "mint_farm"
  | "offer_seen"
  | "not_enough_matic"
  | "offer_accepted"
  | "tutorial_begin"
  | "tutorial_complete"
  | "earn_virtual_currency"
  | "spend_virtual_currency"
  | "level_up"
  | "unlock_achievement"
  // Custom events
  | "chore_complete"
  | "play_as_guest"
  | "wallet_connected"
  | "wallet_funded"
  | "select_poko"
  | "select_matic"
  | "pwa_installed";

/**
 * Events used to track new users onboarding
 * For in-game events, refer to gameAnalytics.ts
 */
class OnboardingAnalytics {
  private analytics: Analytics | null;

  public constructor() {
    // Firebase analytics is optional. Without FIREBASE_* configured (local
    // dev, a self-hosted build, tests) `getAnalytics` throws, and this module
    // is imported by the game reducers, so the whole game would fail to load
    // instead of only losing its telemetry. Events are dropped instead.
    try {
      this.analytics = getAnalytics(app);
    } catch {
      this.analytics = null;
    }
  }

  public initialise({ id }: { id?: number }) {
    if (id && this.analytics) {
      setUserId(this.analytics, id.toString());
    }
  }

  /*
    Stick to standard Firebase events - this ensures reports work seamlessly
    Recommended game events: https://support.google.com/analytics/answer/9267735
  */
  public logEvent(
    eventName: OnboardingGameAnalyticEvent,
    eventParams?: {
      [key: string]: any;
    },
    options?: AnalyticsCallOptions,
  ): void {
    if (!this.analytics) return;

    logEvent(
      this.analytics,
      eventName as CustomEventName<OnboardingGameAnalyticEvent>,
      eventParams,
      options,
    );
  }
}

export const onboardingAnalytics = new OnboardingAnalytics();
