import React, { useContext, useEffect, useState } from "react";
import { NPCPlaceable } from "./NPC";
import type { MachineState } from "features/game/lib/gameMachine";
import { useSelector } from "@xstate/react";
import { Context } from "features/game/GameProvider";
import { MoveableComponent } from "features/island/collectibles/MovableComponent";
import type { PlaceableLocation } from "features/game/types/collectibles";
import { PlayerNPC } from "./PlayerNPC";
import { SUNNYSIDE } from "assets/sunnyside";
import { GRID_WIDTH_PX, PIXEL_SCALE } from "features/game/lib/constants";
import {
  AFK_ACTIVITY_ICONS,
  AFK_TICK_MS,
  AFK_WORK_MS,
  type AFKState,
} from "features/game/types/afk";
import { useNow } from "lib/utils/hooks/useNow";

const _bumpkin = (state: MachineState) => state.context.state.bumpkin;
const _isLandscaping = (state: MachineState) => state.matches("landscaping");
const _afk = (state: MachineState): AFKState | undefined =>
  state.context.state.afk;

/** The sprite animation of each job, while the routine works the node. */
const AFK_WORK_ANIMATIONS = {
  harvest: "carry",
  chop: "axe",
  mine: "mining",
} as const;

export const PlacedBumpkin: React.FC<{
  location?: PlaceableLocation;
}> = ({ location = "farm" }) => {
  const { gameService, showAnimations } = useContext(Context);
  const bumpkin = useSelector(gameService, _bumpkin);
  const isLandscaping = useSelector(gameService, _isLandscaping);
  const afk = useSelector(gameService, _afk);
  const [showHeart, setShowHeart] = useState(false);
  const [afkActivity, setAfkActivity] = useState<{
    icon: string;
    experience: number;
  } | null>(null);

  // Collecting food shows a heart over the Bumpkin. By the house it's drawn
  // by the house itself; once the Bumpkin is placed it follows it here.
  useEffect(() => {
    let timeout: NodeJS.Timeout | undefined;

    const listener = (event: { type: string }) => {
      if (event.type !== "recipes.collected") return;

      setShowHeart(true);
      clearTimeout(timeout);
      timeout = setTimeout(() => setShowHeart(false), 3000);
    };

    gameService.onEvent(listener);

    return () => {
      gameService.off(listener);
      clearTimeout(timeout);
    };
  }, [gameService]);

  // While the AFK routine runs, show what the Bumpkin is doing above it for a
  // moment after every completed cycle.
  const lastActivity = afk?.lastActivity;

  useEffect(() => {
    if (!afk?.enabled || !lastActivity) return;

    setAfkActivity({
      icon: AFK_ACTIVITY_ICONS[lastActivity.name],
      experience: lastActivity.experience,
    });

    const timeout = setTimeout(() => setAfkActivity(null), 4000);

    return () => clearTimeout(timeout);
    // Only a new cycle should replace the bubble.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lastActivity?.at, afk?.enabled]);

  // The job of the current cycle: the Bumpkin walks there and works it. The
  // routine works the farm, so the walk only happens there — in the house or
  // the interior it stands where it was placed. The walk itself is a CSS
  // transition, so the HUD only needs a second to switch to the work
  // animation.
  const task = afk?.enabled && location === "farm" ? afk.task : undefined;
  const now = useNow({ live: !!task, intervalMs: 1000 });

  if (!bumpkin) return null;

  const working = !!task && now >= task.endsAt - AFK_WORK_MS;
  const animation =
    task && working && task.work
      ? AFK_WORK_ANIMATIONS[task.work]
      : task
        ? "walking-small"
        : "idle-small";

  if (!bumpkin.coordinates) {
    return (
      <NPCPlaceable
        parts={bumpkin.equipped}
        isManuallyPlaced={true}
        flipped={bumpkin.flipped}
      />
    );
  }

  // One tile of the island grid, so a job on the other side of the farm is
  // a long walk — exactly what the player sees when they work it themselves.
  const home = bumpkin.coordinates;
  const walk = task
    ? {
        x: (task.coordinates.x - home.x) * GRID_WIDTH_PX,
        // y is inverted on screen (positive y in game coords = up).
        y: -(task.coordinates.y - home.y) * GRID_WIDTH_PX,
      }
    : { x: 0, y: 0 };

  if (!isLandscaping) {
    return (
      <>
        <div
          style={{
            position: "relative",
            top: "-24px",
            transform: `translate(${walk.x}px, ${walk.y}px)`,
            transitionProperty: "transform",
            transitionDuration: `${AFK_TICK_MS - AFK_WORK_MS}ms`,
            transitionTimingFunction: "linear",
          }}
        >
          <PlayerNPC
            parts={bumpkin.equipped}
            isManuallyPlaced={true}
            flipped={bumpkin.flipped}
            animation={animation}
          />
          <img
            src={SUNNYSIDE.icons.heart}
            className={
              "absolute transition-opacity pointer-events-none" +
              (showAnimations ? " animate-float" : "")
            }
            style={{
              width: `${PIXEL_SCALE * 10}px`,
              top: `${PIXEL_SCALE * -8}px`,
              left: `${PIXEL_SCALE * 3}px`,
              opacity: showHeart ? 1 : 0,
            }}
          />
          {afk?.enabled && (
            <div
              className="absolute flex flex-col items-center pointer-events-none"
              style={{
                top: `${PIXEL_SCALE * -16}px`,
                left: `${PIXEL_SCALE * -2}px`,
              }}
            >
              <div className="flex items-center space-x-1 bg-[#c28569] px-1 py-0.5 rounded">
                <span className="text-[10px] leading-none">
                  {afkActivity?.icon ?? "🌾"}
                </span>
                {afkActivity && (
                  <span className="text-[8px] leading-none text-white">
                    {"+"}
                    {afkActivity.experience}
                    {" XP"}
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      </>
    );
  }

  return (
    <MoveableComponent
      name="Bumpkin"
      id="main"
      index={0}
      x={bumpkin.coordinates.x}
      y={bumpkin.coordinates.y}
      location={location}
    >
      <NPCPlaceable
        parts={bumpkin.equipped}
        isManuallyPlaced={true}
        flipped={bumpkin.flipped}
      />
    </MoveableComponent>
  );
};
