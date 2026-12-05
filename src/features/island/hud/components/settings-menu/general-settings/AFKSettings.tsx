import React, { useContext } from "react";
import { useSelector } from "@xstate/react";

import Switch from "components/ui/Switch";
import { Context } from "features/game/GameProvider";
import type { MachineState } from "features/game/lib/gameMachine";
import {
  AFK_ACTIVITIES,
  AFK_ACTIVITY_ICONS,
  AFK_MAX_EXPERIENCE,
  AFK_OFFLINE_CAP_MS,
  type AFKState,
} from "features/game/types/afk";
import { useAppTranslation } from "lib/i18n/useAppTranslations";

const _afk = (state: MachineState): AFKState | undefined =>
  state.context.state.afk;

const ROTATION_EXPERIENCE = AFK_ACTIVITIES.reduce(
  (total, activity) => total + activity.experience,
  0,
);

/** The settings panel: explains the routine and switches it. */
export const AFKSettings: React.FC = () => {
  const { gameService } = useContext(Context);
  const { t } = useAppTranslation();
  const afk = useSelector(gameService, _afk);

  const enabled = !!afk?.enabled;

  // A clock read in render would make the panel unstable, so the panel shows
  // when the run started instead of a live counter (the HUD has that one).
  const startedAt = afk?.startedAt;
  const startedAtLabel = startedAt
    ? new Date(startedAt).toLocaleTimeString(undefined, {
        hour: "2-digit",
        minute: "2-digit",
      })
    : undefined;

  return (
    <div className="flex flex-col gap-2 p-2">
      <p className="text-sm">{t("afk.description")}</p>
      <p className="text-xs">{t("afk.costs")}</p>

      <Switch
        checked={enabled}
        onChange={() =>
          gameService.send({ type: "afk.toggled", enabled: !enabled })
        }
        label={t("afk.toggle")}
      />

      {enabled && afk && (
        <div className="flex flex-col gap-1">
          <span className="text-xs">
            {t("afk.session", { experience: afk.experience })}
          </span>
          {startedAtLabel && (
            <span className="text-xs">
              {t("afk.since", { time: startedAtLabel })}
            </span>
          )}
          {afk.lastActivity && (
            <span className="text-xs">
              {AFK_ACTIVITY_ICONS[afk.lastActivity.name]}{" "}
              {t(`afk.activities.${afk.lastActivity.name}`)}
            </span>
          )}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {AFK_ACTIVITIES.map((activity) => (
          <span key={activity.name} className="text-xs">
            {AFK_ACTIVITY_ICONS[activity.name]}{" "}
            {t(`afk.activities.${activity.name}`)}
            {" · +"}
            {activity.experience}
            {" XP"}
          </span>
        ))}
      </div>

      <p className="text-xs">
        {t("afk.rate", {
          experience: ROTATION_EXPERIENCE,
          minutes: AFK_ACTIVITIES.length,
        })}
      </p>
      <p className="text-xs">
        {t("afk.cap", { hours: AFK_OFFLINE_CAP_MS / 3_600_000 })}
      </p>
      <p className="text-xs">
        {t("afk.maxExperience", { experience: AFK_MAX_EXPERIENCE })}
      </p>
    </div>
  );
};
