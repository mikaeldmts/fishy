import { Decimal } from "decimal.js-light";
import { INITIAL_FARM } from "features/game/lib/constants";
import {
  AFK_OFFLINE_CAP_MS,
  AFK_STROLL,
  AFK_TICK_MS,
} from "features/game/types/afk";
import type { CropPlot } from "features/game/types/game";
import {
  activityAt,
  getAFKHome,
  getCyclesExperience,
  settleAFK,
  startAFK,
  stopAFK,
} from "./afk";

/** A Sunflower planted an hour ago: ready to harvest at `NOW`. */
const crop = (plantedAt: number): CropPlot => ({
  createdAt: plantedAt,
  x: 0,
  y: 0,
  crop: { id: "c", name: "Sunflower", plantedAt },
});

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
      // No axes, crops or pickaxes in the starting farm: nothing to work.
      worked: 0,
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

  it("harvests a ready crop instead of only pretending to", () => {
    const state = startAFK({
      state: { ...INITIAL_FARM, crops: { 1: crop(NOW - 60 * 60_000) } },
      now: NOW,
    });

    const settled = settleAFK({ state, now: NOW + AFK_TICK_MS, farmId: 1 });

    // The yield is the player's own: harvesting pays the crop and its XP.
    expect(settled.state.inventory.Sunflower?.gte(1)).toBe(true);
    expect(settled.activity?.name).toBe("harvest");
    expect(settled.experience).toBe(3);
    expect(settled.state.crops[1]?.crop).toBeUndefined();
  });

  it("replants the crop it harvested when the seed is in the inventory", () => {
    const state = startAFK({
      state: {
        ...INITIAL_FARM,
        crops: { 1: crop(NOW - 60 * 60_000) },
        inventory: {
          ...INITIAL_FARM.inventory,
          "Sunflower Seed": new Decimal(1),
        },
      },
      now: NOW,
    });

    const settled = settleAFK({ state, now: NOW + AFK_TICK_MS, farmId: 1 });

    expect(settled.state.crops[1]?.crop?.name).toBe("Sunflower");
    expect(settled.state.inventory["Sunflower Seed"]?.toNumber()).toBe(0);
  });

  it("chops a grown tree with the player's own axe", () => {
    const state = startAFK({
      state: {
        ...INITIAL_FARM,
        inventory: { ...INITIAL_FARM.inventory, Axe: new Decimal(2) },
      },
      now: NOW,
    });

    const settled = settleAFK({ state, now: NOW + AFK_TICK_MS, farmId: 1 });

    expect(settled.state.inventory.Wood?.gte(1)).toBe(true);
    expect(settled.state.inventory.Axe?.toNumber()).toBe(1);
    expect(settled.activity?.name).toBe("chop");
    expect(settled.experience).toBe(4);
    expect(settled.report?.worked).toBeUndefined();
  });

  it("mines a recovered rock with the player's own pickaxe", () => {
    const state = startAFK({
      state: {
        ...INITIAL_FARM,
        inventory: { ...INITIAL_FARM.inventory, Pickaxe: new Decimal(1) },
      },
      now: NOW,
    });

    const settled = settleAFK({ state, now: NOW + AFK_TICK_MS, farmId: 1 });

    expect(settled.state.inventory.Stone?.gte(1)).toBe(true);
    expect(settled.state.inventory.Pickaxe?.toNumber()).toBe(0);
    expect(settled.activity?.name).toBe("mine");
    expect(settled.experience).toBe(4);
  });

  it("does not chop without an axe", () => {
    const state = startAFK({ state: INITIAL_FARM, now: NOW });
    const settled = settleAFK({ state, now: NOW + AFK_TICK_MS, farmId: 1 });

    // The grown trees stay standing and the cycle only practices.
    expect(settled.state.trees[1]?.wood.choppedAt).toBe(0);
    expect(settled.activity?.name).toBe("harvest");
  });

  it("never chops a special tree, even when it is ready", () => {
    const state = startAFK({
      state: {
        ...INITIAL_FARM,
        // One Ancient Tree standing and ready: the routine must leave it be.
        trees: { 1: { ...INITIAL_FARM.trees[1], name: "Ancient Tree" } },
        inventory: { ...INITIAL_FARM.inventory, Axe: new Decimal(2) },
      },
      now: NOW,
    });

    const settled = settleAFK({ state, now: NOW + AFK_TICK_MS, farmId: 1 });

    // The tree stands, the axe is untouched and the Bumpkin only practices.
    expect(settled.state.trees[1]?.wood.choppedAt).toBe(0);
    expect(settled.state.inventory.Axe?.toNumber()).toBe(2);
    expect(settled.activity?.name).not.toBe("chop");
    // It is not the job of the next cycle either, so the Bumpkin strolls.
    expect(settled.state.afk?.task?.work).toBeUndefined();
  });

  it("works a tree again only once it grows back", () => {
    const state = startAFK({
      state: {
        ...INITIAL_FARM,
        // One tree only, so the cycles in between have nothing to work.
        trees: { 1: INITIAL_FARM.trees[1] },
        inventory: { ...INITIAL_FARM.inventory, Axe: new Decimal(3) },
      },
      now: NOW,
    });

    // A basic tree takes two hours to grow back: 130 minutes chop it twice
    // (at minute 1 and at minute 122), and the minutes between practice.
    const settled = settleAFK({
      state,
      now: NOW + AFK_TICK_MS * 130,
      farmId: 1,
    });

    expect(settled.state.inventory.Axe?.toNumber()).toBe(1);
    expect(settled.state.trees[1]?.wood.choppedAt).toBe(
      NOW + AFK_TICK_MS * 122,
    );
  });

  it("walks to the job of the next cycle", () => {
    const state = startAFK({
      state: {
        ...INITIAL_FARM,
        inventory: { ...INITIAL_FARM.inventory, Axe: new Decimal(3) },
      },
      now: NOW,
    });

    const settled = settleAFK({ state, now: NOW + AFK_TICK_MS, farmId: 1 });

    // Tree 1 is chopped first; the Bumpkin then walks to tree 2 (at 5, 0).
    expect(settled.state.afk?.task).toMatchObject({
      work: "chop",
      index: "2",
      coordinates: { x: 5, y: 0 },
      startedAt: NOW + AFK_TICK_MS,
      endsAt: NOW + AFK_TICK_MS * 2,
    });
  });

  it("strolls around its home when nothing is ready", () => {
    const state = startAFK({ state: INITIAL_FARM, now: NOW });
    const slot = Math.floor(NOW / AFK_TICK_MS);
    const spot = AFK_STROLL[slot % AFK_STROLL.length];
    const home = getAFKHome(INITIAL_FARM);

    expect(state.afk?.task?.work).toBeUndefined();
    expect(state.afk?.task?.coordinates).toEqual({
      x: home.x + spot.x,
      y: home.y + spot.y,
    });
    expect(state.afk?.task?.endsAt).toBe(NOW + AFK_TICK_MS);
  });

  it("uses the Bumpkin's own spot when it is placed on the farm", () => {
    const state = {
      ...INITIAL_FARM,
      bumpkin: { ...INITIAL_FARM.bumpkin, coordinates: { x: 4, y: 2 } },
    };

    expect(getAFKHome(state)).toEqual({ x: 4, y: 2 });
  });

  it("comes out of the house when the Bumpkin was never placed", () => {
    // The starting farm has no placed Bumpkin: the routine still has to be
    // visible, so it starts at the door of the Town Center (-1, 1).
    expect(INITIAL_FARM.bumpkin.coordinates).toBeUndefined();
    expect(getAFKHome(INITIAL_FARM)).toEqual({ x: -1, y: 0 });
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
