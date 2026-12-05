import React, { useContext, useState } from "react";
import { useSelector } from "@xstate/react";

import { Button } from "components/ui/Button";
import { Modal } from "components/ui/Modal";
import { CloseButtonPanel } from "features/game/components/CloseablePanel";
import { Context } from "features/game/GameProvider";
import { formatAFKDuration } from "features/game/lib/afk";
import type { MachineState } from "features/game/lib/gameMachine";
import {
  AFK_ACTIVITIES,
  AFK_ACTIVITY_ICONS,
  AFK_OFFLINE_CAP_MS,
  type AFKReport,
} from "features/game/types/afk";
import { useAppTranslation } from "lib/i18n/useAppTranslations";

const _report = (state: MachineState): AFKReport | undefined =>
  state.context.state.afk?.report;

/**
 * The welcome back panel: it shows what the Bumpkin did while the player was
 * away. The report lives in the game state, so it survives a reload and is
 * cleared by the event, only once.
 */
export const AFKReportModal: React.FC = () => {
  const { gameService } = useContext(Context);
  const { t } = useAppTranslation();
  const report = useSelector(gameService, _report);

  // The panel must always close on the tap, even when the machine is in a
  // state that does not apply game events (the farm keeps rendering the HUD
  // through saving, notifying and refreshing). The event still marks the
  // report as seen in the farm, so it does not come back on the next load.
  const [dismissed, setDismissed] = useState(false);

  const dismiss = () => {
    setDismissed(true);
    gameService.send({ type: "afk.reportSeen" });
  };

  if (!report || report.seen || dismissed) return null;

  const duration = formatAFKDuration(report.to - report.from);

  return (
    <Modal show onHide={dismiss}>
      <CloseButtonPanel onClose={dismiss} title={t("afk.report.title")}>
        <div className="flex flex-col items-start gap-2 p-1">
          <p className="text-sm">{t("afk.report.body", { duration })}</p>

          <div className="flex items-center space-x-2">
            {AFK_ACTIVITIES.map((activity) => (
              <span key={activity.name} className="text-lg">
                {AFK_ACTIVITY_ICONS[activity.name]}
              </span>
            ))}
          </div>

          <span className="text-sm font-bold text-green-600">
            {"+"}
            {report.experience}
            {" XP"}
          </span>

          <p className="text-xs">
            {t("afk.report.activities", { count: report.activities })}
          </p>

          {report.capped && (
            <p className="text-xs italic">
              {t("afk.report.capped", {
                hours: AFK_OFFLINE_CAP_MS / 3_600_000,
              })}
            </p>
          )}

          <Button onClick={dismiss} className="w-full">
            {t("afk.report.cta")}
          </Button>
        </div>
      </CloseButtonPanel>
    </Modal>
  );
};
