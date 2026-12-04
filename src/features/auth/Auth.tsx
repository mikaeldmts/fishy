import React, { useContext } from "react";
import { useActor } from "@xstate/react";
import { Modal } from "components/ui/Modal";

import * as AuthProvider from "features/auth/lib/Provider";

import { ErrorMessage } from "./ErrorMessage";
import { Panel } from "components/ui/Panel";
import { Loading } from "./components";

import type { ErrorCode } from "lib/errors";
import { PIXEL_SCALE, TEST_FARM } from "features/game/lib/constants";
import { Welcome } from "./components/Welcome";
import classNames from "classnames";
import { SignIn, SignUp } from "./components/SignIn";
import { Label } from "components/ui/Label";
import { SUNNYSIDE } from "assets/sunnyside";
import { CONFIG } from "lib/config";
import { useAppTranslation } from "lib/i18n/useAppTranslations";
import { hasFeatureAccess } from "lib/flags";
import { LoginSettings } from "./components/LoginSettings";
import { NPC_WEARABLES } from "lib/npcs";
import { SystemMessageWidget } from "features/announcements/SystemMessageWidget";
import { Game3WinnerWidget } from "features/announcements/Game3WinnerWidget";

import plankLogo from "assets/brand/plank_logo.png";

type Props = {
  showOfflineModal: boolean;
};

export const Auth: React.FC<Props> = ({ showOfflineModal }) => {
  const { authService } = useContext(AuthProvider.Context);
  const [authState] = useActor(authService);
  const { t } = useAppTranslation();

  return (
    <>
      <Modal
        show={!authState.matches("connected") && !authState.matches("visiting")}
        backdrop={false}
      >
        <div
          className={classNames(
            "relative flex items-center justify-center mb-4 w-full -mt-12 max-w-xl transition-opacity duration-500 opacity-100",
          )}
        >
          <div className="w-full relative">
            <img
              src={SUNNYSIDE.fx.sparkle}
              className="absolute animate-pulse"
              style={{
                width: `${PIXEL_SCALE * 8}px`,
                top: `${PIXEL_SCALE * 6}px`,
                right: `${PIXEL_SCALE * 6}px`,
              }}
            />
            <>
              <img id="logo" src={plankLogo} className="w-full" />

              <div className="flex justify-center -mt-4">
                <Label type="default" className="font-secondary text-sm">
                  {CONFIG.RELEASE_VERSION?.split("-")[0]}
                </Label>

                {hasFeatureAccess(TEST_FARM, "EASTER") && (
                  <Label
                    secondaryIcon={SUNNYSIDE.icons.stopwatch}
                    type="vibrant"
                    className="ml-2"
                  >
                    {t("event.Easter")}
                  </Label>
                )}
              </div>
            </>
          </div>
        </div>
        {showOfflineModal ? (
          <Panel>
            <div className="text-sm p-1 mb-1">{t("welcome.offline")}</div>
          </Panel>
        ) : (
          <Panel
            bumpkinParts={
              authState.matches("unauthorised")
                ? NPC_WEARABLES["worried pete"]
                : undefined
            }
            className="pb-1 relative"
          >
            {authState.matches("welcome") && <Welcome />}
            {(authState.matches("idle") || authState.matches("signIn")) && (
              <SignIn />
            )}
            {authState.matches("signUp") && <SignUp />}
            {(authState.matches("authorising") ||
              authState.matches("registering")) && <Loading />}
            {authState.matches("unauthorised") && (
              <ErrorMessage
                errorCode={authState.context.errorCode as ErrorCode}
              />
            )}
          </Panel>
        )}
        <SystemMessageWidget />
        <Game3WinnerWidget />
      </Modal>
      {!authState.matches("connected") && !authState.matches("visiting") && (
        <LoginSettings />
      )}
    </>
  );
};
