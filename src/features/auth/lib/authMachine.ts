import { createMachine, type Interpreter, type State, assign } from "xstate";
import { CONFIG } from "lib/config";
import { ERRORS, type ErrorCode } from "lib/errors";

import { login, decodeToken } from "../actions/login";
import { randomID } from "lib/utils/random";
import type { loadSession } from "features/game/actions/loadSession";
import { getToken, removeJWT, saveJWT } from "../actions/social";
import { registerAccount } from "../actions/signup";
import { removeMinigameJWTs } from "features/world/ui/community/actions/portal";

export const ART_MODE = !CONFIG.API_URL;

const deleteFarmUrl = () =>
  window.history.pushState({}, "", window.location.pathname);

interface Authentication {
  token?: Token;
  rawToken?: string;
}

type Token = {
  username?: string;
  farmId?: number;
  exp: number;
};

export interface Context {
  user: Authentication;
  errorCode?: ErrorCode;
  transactionId?: string;
  visitingFarmId?: number;
  showPWAInstallPrompt?: boolean;
}

type StartEvent = {
  type: "START_GAME";
  farmId?: number;
  address?: string;
  createdAt?: number;
  blacklistStatus?: string;
};

type ConnectedEvent = {
  type: "CONNECTED";
  username: string;
  password: string;
};

export type CreateFarmEvent = {
  type: "CREATE_FARM";
};

export type BlockchainEvent =
  | StartEvent
  | ConnectedEvent
  | CreateFarmEvent
  | { type: "LOAD_FARM" }
  | { type: "PWA_INSTALL_PROMPT_SHOWN" }
  | { type: "REFRESH" }
  | { type: "LOGOUT" }
  | { type: "CONTINUE" }
  | { type: "SIGNUP" }
  | { type: "BACK" }
  | { type: "CONNECT_TO_DISCORD" }
  | { type: "CONFIRM" }
  | { type: "SKIP" }
  | { type: "VERIFIED" }
  | { type: "CLAIM"; id: number }
  | { type: "SIGN_IN" }
  | { type: "RETURN" };

export type BlockchainState = {
  value:
    | "idle"
    | "welcome"
    | "signIn"
    | "signUp"
    | "authorising"
    | "registering"
    | "visiting"
    | "unauthorised"
    | "authorised"
    | "connected";
  context: Context;
};

export type MachineInterpreter = Interpreter<
  Context,
  any,
  BlockchainEvent,
  BlockchainState
>;

export type AuthMachineState = State<Context, BlockchainEvent, BlockchainState>;

type AuthService = {
  loadFarm: { data: Awaited<ReturnType<typeof loadSession>> };
  login: { data: { token: string } };
  register: { data: { token: string } };
};

const getUrlErrorCode = (): ErrorCode | undefined => {
  const errorParam = new URLSearchParams(window.location.search).get("error");
  if (!errorParam) return undefined;
  return Object.prototype.hasOwnProperty.call(ERRORS, errorParam)
    ? (errorParam as ErrorCode)
    : undefined;
};

const clearUrlErrorParam = () => {
  const url = new URL(window.location.href);
  url.searchParams.delete("error");
  window.history.pushState({}, "", url.toString());
};

export const authMachine = createMachine(
  {
    id: "authMachine",
    initial: ART_MODE ? "connected" : "idle",
    schema: {
      services: {} as AuthService,
      context: {} as Context,
      events: {} as BlockchainEvent,
    },
    preserveActionOrder: true,
    context: { user: {} },
    states: {
      idle: {
        id: "idle",
        always: [
          {
            target: "unauthorised",
            cond: () => !!getUrlErrorCode(),
            actions: ["assignUrlErrorCode", "clearUrlError"],
          },
          {
            target: "authorised",
            cond: () => !!getToken(),
            actions: [
              "assignWeb2Token",
              "saveToken",
              "setShowPWAInstallPrompt",
            ],
          },
          {
            target: "welcome",
          },
        ],
      },
      welcome: {
        on: {
          SIGN_IN: {
            target: "signIn",
          },
          SIGNUP: {
            target: "signUp",
          },
        },
      },
      signIn: {
        id: "signIn",
        on: {
          CONNECTED: {
            target: "authorising",
            actions: "clearErrorMessage",
          },
          BACK: {
            target: "welcome",
          },
        },
      },
      signUp: {
        id: "signUp",
        on: {
          CONNECTED: {
            target: "registering",
            actions: "clearErrorMessage",
          },
          BACK: {
            target: "welcome",
          },
        },
      },
      authorising: {
        entry: "setTransactionId",
        invoke: {
          src: "login",
          onDone: {
            target: "authorised",
            actions: ["assignToken", "saveToken"],
          },
          onError: {
            target: "#signIn",
            actions: "assignErrorMessage",
          },
        },
      },
      registering: {
        entry: "setTransactionId",
        invoke: {
          src: "register",
          onDone: {
            target: "authorised",
            actions: ["assignToken", "saveToken"],
          },
          onError: {
            target: "#signUp",
            actions: "assignErrorMessage",
          },
        },
      },
      authorised: {
        always: [{ target: "connected" }],
      },
      connected: {
        entry: "clearTransactionId",
        on: {
          RETURN: {
            target: "#idle",
            actions: ["refreshFarm", "deleteFarmIdUrl"],
          },
          REFRESH: {
            target: "#idle",
          },
          LOGOUT: {
            target: "#idle",
            actions: ["clearSession", "refreshFarm"],
          },
          PWA_INSTALL_PROMPT_SHOWN: {
            actions: "unsetShowPWAInstallPrompt",
          },
        },
      },
      unauthorised: {
        id: "unauthorised",
        on: {
          RETURN: {
            target: "idle",
          },
        },
      },
      visiting: {
        entry: (context) => {
          window.location.href = `${window.location.pathname}#/visit/${context.visitingFarmId}`;
        },
        on: {
          RETURN: {
            target: "idle",
            actions: ["refreshFarm", "deleteFarmIdUrl"],
          },
        },
      },
    },
    on: {
      REFRESH: {
        target: "idle",
        actions: "refreshFarm",
      },
    },
  },
  {
    services: {
      login: async (_context, event): Promise<{ token: string }> => {
        const { username, password } = event as ConnectedEvent;
        return login({ username, password });
      },
      register: async (_context, event): Promise<{ token: string }> => {
        const { username, password } = event as ConnectedEvent;
        return registerAccount({ username, password });
      },
    },
    actions: {
      assignToken: assign<Context, any>({
        user: (context, event) => ({
          ...context.user,
          token: decodeToken(event.data.token),
          rawToken: event.data.token,
        }),
      }),
      saveToken: (context: Context, event: any) => {
        const hasParamsJWT = new URLSearchParams(window.location.search).get(
          "token",
        );
        if (hasParamsJWT) {
          window.history.pushState({}, "", window.location.pathname);
        }

        saveJWT(event.data?.token ?? (context.user.rawToken as string));
      },
      assignWeb2Token: assign<Context, any>({
        user: () => ({
          token: decodeToken(getToken() as string),
          rawToken: getToken() as string,
        }),
      }),
      clearErrorMessage: assign<Context, any>({
        errorCode: () => undefined,
      }),
      assignErrorMessage: assign<Context, any>({
        errorCode: (_context, event) => event.data?.message ?? event.data,
      }),
      assignUrlErrorCode: assign<Context, any>({
        errorCode: () => getUrlErrorCode(),
      }),
      clearUrlError: clearUrlErrorParam,
      refreshFarm: assign<Context, any>({
        visitingFarmId: undefined,
      }),
      clearSession: () => {
        removeJWT();
        removeMinigameJWTs();
      },
      deleteFarmIdUrl: deleteFarmUrl,
      setTransactionId: assign<Context, any>({
        transactionId: () => randomID(),
      }),
      clearTransactionId: assign<Context, any>({
        transactionId: () => undefined,
      }),
      setShowPWAInstallPrompt: assign<Context, any>({
        showPWAInstallPrompt: () =>
          new URLSearchParams(window.location.search).get("pwaInstall") ===
          "true",
      }),
      unsetShowPWAInstallPrompt: assign<Context, any>({
        showPWAInstallPrompt: () => false,
      }),
    },
  },
);
