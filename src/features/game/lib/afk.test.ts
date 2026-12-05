import { INITIAL_FARM } from "features/game/lib/constants";
import { AFK_OFFLINE_CAP_MS, AFK_TICK_MS } from "features/game/types/afk";
import {
  activityAt,
  getCyclesExperience,
  settleAFK,
  startAFK,
  stopAFK,
} from "./afk";

/** A minute 0 of the activity rotation, so every expectation is exact. */
const NOW = 6 * 60_000 * Math.floor(Date.UTC(2025, 5, 1) / (6 * 60_000));

describe("afk", () => {
  it("does not accrue while the routine is off", () => {
    const settled = settleAFK({
      state: INITIAL_FARM,
      now: NOW + AFK_TICK_MS * 10,
    });

    expect(settled.state).toBe(INITIAL_FARM);
    expect(settled.experience).toBe(0);
    expect(settled.activity).toBeNull();
  });

  it("pays one activity per whole minute", () => {
    const state = startAFK({ state: INITIAL_FARM, now: NOW });
    const settled = settleAFK({ state, now: NOW + AFK_TICK_MS * 3 });

    // harvest + chop + mine
    expect(settled.experience).toBe(11);
    expect(settled.activity?.name).toBe("mine");
    expect(settled.state.bumpkin.experience).toBe(
      INITIAL_FARM.bumpkin.experience + 11,
    );
  });

  it("keeps the partial minute for the next settlement", () => {
    const state = startAFK({ state: INITIAL_FARM, now: NOW });

    const first = settleAFK({ state, now: NOW + AFK_TICK_MS + 30_000 });
    const second = settleAFK({
      state: first.state,
      now: NOW + AFK_TICK_MS * 2,
    });

    expect(first.experience).toBe(3); // harvest
    expect(second.experience).toBe(4); // chop
  });

  it("does not pay the time before the routine was switched on", () => {
    const state = startAFK({ state: INITIAL_FARM, now: NOW });
    const settled = settleAFK({ state, now: NOW - AFK_TICK_MS * 10 });

    expect(settled.experience).toBe(0);
  });

  it("pays the time between the server's last save and the load", () => {
    const state = startAFK({ state: INITIAL_FARM, now: NOW });
    const since = NOW + AFK_TICK_MS * 10;
    const now = since + AFK_TICK_MS * 7 + 30_000;

    const settled = settleAFK({ state, now, offline: true, since });
    const startSlot = Math.floor(since / AFK_TICK_MS);

    expect(settled.experience).toBe(getCyclesExperience(startSlot, 7));
    expect(settled.activity?.name).toBe(activityAt(startSlot + 6).name);
    expect(settled.report).toEqual({
      from: since,
      to: since + AFK_TICK_MS * 7,
      experience: settled.experience,
      activities: 7,
      capped: false,
    });
  });

  it("caps a long time away and drops the rest", () => {
    const state = startAFK({ state: INITIAL_FARM, now: NOW });
    const now = NOW + AFK_OFFLINE_CAP_MS + AFK_TICK_MS * 10;

    const settled = settleAFK({ state, now, offline: true });
    const cycles = AFK_OFFLINE_CAP_MS / AFK_TICK_MS;

    expect(settled.report?.capped).toBe(true);
    expect(settled.experience).toBe(2_000); // the ceiling, not 2 520
    expect(settled.report?.activities).toBe(cycles);

    // The capped time is dropped, not banked for the next settlement.
    const again = settleAFK({ state: settled.state, now });
    expect(again.experience).toBe(0);
  });

  it("earns on a quick refresh without interrupting with a report", () => {
    const state = startAFK({ state: INITIAL_FARM, now: NOW });
    const settled = settleAFK({
      state,
      now: NOW + AFK_TICK_MS * 2,
      offline: true,
    });

    expect(settled.experience).toBe(7);
    expect(settled.report).toBeUndefined();
  });

  it("keeps an unseen report until the panel is shown", () => {
    const state = startAFK({ state: INITIAL_FARM, now: NOW });
    const settled = settleAFK({
      state,
      now: NOW + AFK_TICK_MS * 60,
      offline: true,
    });

    expect(settled.state.afk?.report?.seen).toBeUndefined();

    const next = settleAFK({
      state: settled.state,
      now: NOW + AFK_TICK_MS * 61,
    });

    expect(next.state.afk?.report).toEqual(settled.state.afk?.report);
  });

  it("stops without losing the experience already earned", () => {
    const state = startAFK({ state: INITIAL_FARM, now: NOW });
    const settled = settleAFK({ state, now: NOW + AFK_TICK_MS * 6 });

    const stopped = stopAFK({ state: settled.state });

    expect(stopped.afk?.enabled).toBe(false);
    expect(stopped.afk?.experience).toBe(settled.experience);
    expect(stopped.bumpkin.experience).toBe(settled.state.bumpkin.experience);

    const afterStop = settleAFK({
      state: stopped,
      now: NOW + AFK_TICK_MS * 60,
    });

    expect(afterStop.experience).toBe(0);
  });
});
