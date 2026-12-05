import React, { useContext, useEffect, useState } from "react";
import { useSelector } from "@xstate/react";

import { ButtonPanel } from "components/ui/Panel";
import { Context } from "features/game/GameProvider";
import { formatAFKDuration } from "features/game/lib/afk";
import type { MachineState } from "features/game/lib/gameMachine";
import { AFK_ACTIVITY_ICONS, type AFKState } from "features/game/types/afk";
import { useAppTranslation } from "lib/i18n/useAppTranslations";

const _afk = (state: MachineState): AFKState | undefined =>
  state.context.state.afk;

/** How often the HUD nudges the routine. It only pays whole cycles. */
const POLL_MS = 15_000;

/**
 * Shows the AFK routine while it runs and keeps it ticking: the poll is only a
 * nudge, the settlement pays every whole cycle that is due since the last one,
 * so a slow or throttled tab never changes what the player earns.
 */
export const AFKWidget: React.FC = () => {
  const { gameService } = useContext(Context);
  const { t } = useAppTranslation();
  const afk = useSelector(gameService, _afk);

  const enabled = !!afk?.enabled;
  const startedAt = afk?.startedAt;
  const lastActivity = afk?.lastActivity;

  const [sessionMs, setSessionMs] = useState(0);
  const [flash, setFlash] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled || !startedAt) {
      const reset = window.setTimeout(() => {
        setSessionMs(0);
        setFlash(null);
      }, 0);

      return () => window.clearTimeout(reset);
    }

    const refresh = () => setSessionMs(Date.now() - startedAt);

    // Deferred, so the first read happens after the effect body.
    const first = window.setTimeout(refresh, 0);
    const clock = window.setInterval(refresh, 30_000);
    const poll = window.setInterval(() => {
      gameService.send({ type: "afk.ticked" });
    }, POLL_MS);

    return () => {
      window.clearTimeout(first);
      window.clearInterval(clock);
      window.clearInterval(poll);
    };
  }, [enabled, startedAt, gameService]);

  // Flash the experience of each completed cycle.
  useEffect(() => {
    if (!lastActivity) return;

    const show = window.setTimeout(
      () => setFlash(`+${lastActivity.experience} XP`),
      0,
    );
    const hide = window.setTimeout(() => setFlash(null), 4_000);

    return () => {
      window.clearTimeout(show);
      window.clearTimeout(hide);
    };
  }, [lastActivity]);

  if (!enabled || !afk) return null;

  const icon = lastActivity ? AFK_ACTIVITY_ICONS[lastActivity.name] : "🌾";

  return (
    <ButtonPanel className="flex items-center space-x-2 px-2 py-1">
      <span className="relative flex items-center justify-center">
        <span className="absolute -top-1 -right-1 flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75 animate-ping" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-green-500" />
        </span>
        <span className="text-base leading-none">{icon}</span>
      </span>

      <div className="flex flex-col">
        <span className="text-xs">{t("afk.badge")}</span>
        <span className="text-[10px] leading-tight">
          {formatAFKDuration(sessionMs)}
          {" · "}
          {afk.experience}
          {" XP"}
        </span>
      </div>

      <div className="flex flex-col items-end">
        <span className="text-[10px] text-green-600 h-3">{flash ?? ""}</span>
        <span
          className="text-[10px] underline cursor-pointer"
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
