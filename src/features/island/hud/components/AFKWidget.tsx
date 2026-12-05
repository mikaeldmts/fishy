import React, { useContext, useEffect, useState } from "react";
import { useSelector } from "@xstate/react";

import { SUNNYSIDE } from "assets/sunnyside";
import { ButtonPanel } from "components/ui/Panel";
import { Context } from "features/game/GameProvider";
import { PIXEL_SCALE } from "features/game/lib/constants";
import { activityAt, formatAFKDuration } from "features/game/lib/afk";
import type { MachineState } from "features/game/lib/gameMachine";
import {
  AFK_ACTIVITY_ICONS,
  AFK_TICK_MS,
  type AFKState,
} from "features/game/types/afk";
import { useAppTranslation } from "lib/i18n/useAppTranslations";
import { formatNumber } from "lib/utils/formatNumber";
import { useNow } from "lib/utils/hooks/useNow";
import { secondsToString } from "lib/utils/time";

const _afk = (state: MachineState): AFKState | undefined =>
  state.context.state.afk;

/**
 * The AFK routine in the HUD: one tap switches it on while it is off, and
 * while it runs it shows the session, the activity in progress and the
 * countdown to the next one. A due cycle is settled as soon as its minute
 * ends, so the countdown never parks on zero waiting for the next poll.
 */
export const AFKWidget: React.FC = () => {
  const { gameService } = useContext(Context);
  const { t } = useAppTranslation();
  const afk = useSelector(gameService, _afk);

  const enabled = !!afk?.enabled;

  // Only the running routine needs a clock, and only the elapsed time is read:
  // everything shown is derived from state the machine owns.
  const now = useNow({ live: enabled, intervalMs: 1000 });

  const [flash, setFlash] = useState<string | null>(null);

  const startedAt = afk?.startedAt;
  const lastActivity = afk?.lastActivity;
  const lastTick = afk?.lastTick;
  const nextTickAt =
    lastTick !== undefined ? lastTick + AFK_TICK_MS : undefined;
  const due = enabled && nextTickAt !== undefined && now >= nextTickAt;

  // A whole cycle is paid the second it is due, so the countdown and the gain
  // arrive together instead of up to a poll later. The event is retried while
  // the cycle stays due: one sent while the machine is between states (a menu
  // open, an autosave running) is dropped, and without the retry the routine
  // would stall until something else moved it. Settling a paid cycle is a
  // no-op, so a retry costs nothing.
  useEffect(() => {
    if (!due) return;

    gameService.send({ type: "afk.ticked" });
  }, [due, gameService, nextTickAt, now]);

  // Flash the experience of each completed cycle.
  useEffect(() => {
    if (!lastActivity) return;

    const show = window.setTimeout(
      () =>
        setFlash(
          `+${formatNumber(lastActivity.experience, { decimalPlaces: 0 })} XP`,
        ),
      0,
    );
    const hide = window.setTimeout(() => setFlash(null), 4_000);

    return () => {
      window.clearTimeout(show);
      window.clearTimeout(hide);
    };
  }, [lastActivity]);

  if (!enabled || !afk) {
    return (
      <ButtonPanel
        onClick={() => gameService.send({ type: "afk.toggled", enabled: true })}
        className="flex items-center space-x-2 px-2 py-1"
      >
        <img
          src={SUNNYSIDE.icons.sleeping}
          style={{ width: `${PIXEL_SCALE * 9}px` }}
          alt=""
        />
        <div className="flex flex-col items-start">
          <span className="text-xs">{t("afk.title")}</span>
          <span className="text-xxs leading-tight">{t("afk.hud.enable")}</span>
        </div>
      </ButtonPanel>
    );
  }

  // While a cycle has a job, the Bumpkin is on its way to (or working) it,
  // so the widget names that job; a cycle with nothing ready practices.
  const upcoming = activityAt(Math.floor((lastTick ?? now) / AFK_TICK_MS));
  const job = afk?.task?.work;
  const icon = job
    ? AFK_ACTIVITY_ICONS[job]
    : lastActivity
      ? AFK_ACTIVITY_ICONS[lastActivity.name]
      : AFK_ACTIVITY_ICONS[upcoming.name];
  const secondsLeft = nextTickAt
    ? Math.max(0, Math.ceil((nextTickAt - now) / 1000))
    : 0;

  return (
    <ButtonPanel className="flex items-center space-x-2 px-2 py-1">
      <span className="relative flex items-center justify-center">
        <span className="absolute -top-1 -right-1 flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75 animate-ping" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-green-500" />
        </span>
        <span className="text-base leading-none">{icon}</span>
      </span>

      <div className="flex flex-col items-start">
        <span className="text-xs">{t("afk.badge")}</span>
        <span className="text-xxs leading-tight">
          {startedAt
            ? formatAFKDuration(now - startedAt)
            : formatAFKDuration(0)}
          {" · "}
          {formatNumber(afk.experience, { decimalPlaces: 0 })}
          {" XP"}
        </span>
        <span className="text-xxs leading-tight">
          {t("afk.hud.next", {
            activity: t(`afk.activities.${job ?? upcoming.name}`),
            time: secondsToString(secondsLeft, {
              length: "short",
              isShortFormat: true,
            }),
          })}
        </span>
      </div>

      <div className="flex flex-col items-end">
        <span className="text-xxs text-green-600 h-3">{flash ?? ""}</span>
        <span
          className="text-xxs underline cursor-pointer"
          onClick={() =>
            gameService.send({ type: "afk.toggled", enabled: false })
          }
        >
          {t("afk.stop")}
        </span>
      </div>
    </ButtonPanel>
  );
};
