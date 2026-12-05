import React, { useContext, useEffect, useState } from "react";
import { NPCPlaceable } from "./NPC";
import type { MachineState } from "features/game/lib/gameMachine";
import { useSelector } from "@xstate/react";
import { Context } from "features/game/GameProvider";
import { MoveableComponent } from "features/island/collectibles/MovableComponent";
import type { PlaceableLocation } from "features/game/types/collectibles";
import { PlayerNPC } from "./PlayerNPC";
import { Label } from "components/ui/Label";
import { SUNNYSIDE } from "assets/sunnyside";
import { GRID_WIDTH_PX, PIXEL_SCALE } from "features/game/lib/constants";
import {
  AFK_ACTIVITY_ICONS,
  AFK_WALK_MS,
  AFK_WORK_MS,
  type AFKState,
  type AFKTile,
} from "features/game/types/afk";
import { useNow } from "lib/utils/hooks/useNow";

const _bumpkin = (state: MachineState) => state.context.state.bumpkin;
const _isLandscaping = (state: MachineState) => state.matches("landscaping");
const _afk = (state: MachineState): AFKState | undefined =>
  state.context.state.afk;

/**
 * The animation of each job. These are the ones the animation renderer serves
 * for a Bumpkin: `axe`, `mining`, `carry` and `hammering` answer 502 there, and
 * a broken image hides the Bumpkin for the whole work phase.
 */
const AFK_WORK_ANIMATIONS = {
  harvest: "watering",
  chop: "attack",
  mine: "drilling",
} as const;

type AFKAnimation =
  | "idle-small"
  | "walking-small"
  | (typeof AFK_WORK_ANIMATIONS)[keyof typeof AFK_WORK_ANIMATIONS];

export const PlacedBumpkin: React.FC<{
  location?: PlaceableLocation;
  /** Where a cycle starts when the Bumpkin has no placed spot of its own. */
  home?: AFKTile;
}> = ({ location = "farm", home: homeProp }) => {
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

  // The routine only works the farm, so the walk happens there: in the house
  // or the interior the Bumpkin stands where it was placed.
  const afkActive = !!afk?.enabled && location === "farm";
  const task = afkActive ? afk.task : undefined;
  const now = useNow({ live: !!task, intervalMs: 1000 });

  if (!bumpkin) return null;

  // Landscaping moves the placed Bumpkin. Without a placed spot it is only the
  // preview under the cursor.
  if (isLandscaping) {
    if (!bumpkin.coordinates) {
      return (
        <NPCPlaceable
          parts={bumpkin.equipped}
          isManuallyPlaced={true}
          flipped={bumpkin.flipped}
        />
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
  }

  // With no spot on the farm and the routine off, the house draws the Bumpkin.
  // While the routine runs it comes out to work, so it is drawn here instead.
  if (!bumpkin.coordinates && !afkActive) {
    return (
      <NPCPlaceable
        parts={bumpkin.equipped}
        isManuallyPlaced={true}
        flipped={bumpkin.flipped}
      />
    );
  }

  // One tile of the island grid, so a job on the other side of the farm is a
  // long walk — exactly what the player sees when they work it themselves.
  const home = bumpkin.coordinates ?? homeProp ?? { x: 0, y: 0 };
  const walk = task
    ? {
        x: (task.coordinates.x - home.x) * GRID_WIDTH_PX,
        // y is inverted on screen (positive y in game coords = up).
        y: -(task.coordinates.y - home.y) * GRID_WIDTH_PX,
      }
    : { x: 0, y: 0 };

  // A cycle walks to the node, works it, then waits for the settlement that
  // applies the work and plans the next cycle.
  const walkEndsAt = task ? task.startedAt + AFK_WALK_MS : 0;
  const workEndsAt = walkEndsAt + AFK_WORK_MS;
  const phase = !task
    ? "idle"
    : now < walkEndsAt
      ? "walk"
      : now < workEndsAt
        ? "work"
        : "wait";

  const animation: AFKAnimation =
    phase === "walk"
      ? "walking-small"
      : phase === "work" && task?.work
        ? AFK_WORK_ANIMATIONS[task.work]
        : "idle-small";

  // Face the way it walks; standing still keeps the player's own flip.
  const flipped = walk.x < 0 ? true : walk.x > 0 ? false : bumpkin.flipped;

  const currentIcon = task?.work ? AFK_ACTIVITY_ICONS[task.work] : undefined;

  return (
    <div
      style={{
        position: "relative",
        top: "-24px",
        transform: `translate(${walk.x}px, ${walk.y}px)`,
        transitionProperty: "transform",
        transitionDuration: `${AFK_WALK_MS}ms`,
        transitionTimingFunction: "linear",
      }}
    >
      <PlayerNPC
        parts={bumpkin.equipped}
        isManuallyPlaced={true}
        flipped={flipped}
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
      {afkActive && (afkActivity || currentIcon) && (
        <div
          className="absolute pointer-events-none"
          style={{
            top: `${PIXEL_SCALE * -17}px`,
            left: `${PIXEL_SCALE * 8}px`,
            transform: "translateX(-50%)",
          }}
        >
          {afkActivity ? (
            <Label type="success">
              <span>{afkActivity.icon}</span>
              <span className="ml-1">{`+${afkActivity.experience} XP`}</span>
            </Label>
          ) : (
            <Label type="chill">{currentIcon}</Label>
          )}
        </div>
      )}
    </div>
  );
};
