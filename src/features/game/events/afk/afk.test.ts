import { INITIAL_FARM } from "features/game/lib/constants";
import { settleAFK } from "features/game/lib/afk";
import { AFK_TICK_MS } from "features/game/types/afk";
import { settleAFKTick } from "./settleAFKTick";
import { toggleAFK } from "./toggleAFK";
import { acknowledgeAFKReport } from "./acknowledgeAFKReport";

const NOW = 6 * 60_000 * Math.floor(Date.UTC(2025, 5, 1) / (6 * 60_000));

describe("afk.toggled", () => {
  it("switches the routine on from the toggle time", () => {
    const state = toggleAFK({
      state: INITIAL_FARM,
      action: { type: "afk.toggled", enabled: true },
      createdAt: NOW,
    });

    expect(state.afk).toMatchObject({
      enabled: true,
      startedAt: NOW,
      lastTick: NOW,
      experience: 0,
      // The walk of the first cycle starts right away.
      task: { startedAt: NOW, endsAt: NOW + AFK_TICK_MS },
    });
  });

  it("switches the routine off", () => {
    const on = toggleAFK({
      state: INITIAL_FARM,
      action: { type: "afk.toggled", enabled: true },
      createdAt: NOW,
    });

    const off = toggleAFK({
      state: on,
      action: { type: "afk.toggled", enabled: false },
      createdAt: NOW + AFK_TICK_MS,
    });

    expect(off.afk?.enabled).toBe(false);
  });
});

describe("afk.ticked", () => {
  it("does nothing while the routine is off", () => {
    const state = settleAFKTick({
      state: INITIAL_FARM,
      action: { type: "afk.ticked" },
      createdAt: NOW,
    });

    expect(state).toBe(INITIAL_FARM);
  });

  it("pays the completed cycles and records the last activity", () => {
    const on = toggleAFK({
      state: INITIAL_FARM,
      action: { type: "afk.toggled", enabled: true },
      createdAt: NOW,
    });

    const ticked = settleAFKTick({
      state: on,
      action: { type: "afk.ticked" },
      createdAt: NOW + AFK_TICK_MS * 2,
    });

    expect(ticked.bumpkin.experience).toBe(INITIAL_FARM.bumpkin.experience + 7);
    expect(ticked.afk?.lastActivity).toEqual({
      name: "chop",
      experience: 4,
      at: NOW + AFK_TICK_MS * 2,
    });
  });
});

describe("afk.reportSeen", () => {
  it("marks the report as seen", () => {
    const on = toggleAFK({
      state: INITIAL_FARM,
      action: { type: "afk.toggled", enabled: true },
      createdAt: NOW,
    });

    // The report is only built when the farm loads after being away.
    const away = settleAFK({
      state: on,
      now: NOW + AFK_TICK_MS * 60,
      offline: true,
    }).state;

    expect(away.afk?.report?.seen).toBeUndefined();

    const seen = acknowledgeAFKReport({
      state: away,
      action: { type: "afk.reportSeen" },
    });

    expect(seen.afk?.report?.seen).toBe(true);
  });
});
