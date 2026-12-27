import { ARMS } from "../sim/armory";
import { ROOM } from "../sim/room";
import {
  type Rules,
  type WorldEvent,
  createWorld,
  hurt,
  restart,
} from "../sim/world";
import { Ledger } from "./ledger";
import { type Place, loadProfile, recordOf } from "./profile";

const setup = (rules: Partial<Rules> = {}, place: Place | null = "town") => {
  const world = createWorld(ROOM, {
    ...{ humans: [{ name: "Ana", cast: "rosa" }], bots: ["goro", "hana"] },
    rules,
  });
  const ledger = new Ledger(world, place);
  const { me } = world;
  const [, foe, other] = world.fighters;
  const hear = (event: WorldEvent) => ledger.hear(event);
  const kill = (who = foe!, by = me) => {
    who.alive = true;
    who.safe = 0;
    who.health = 1;
    hurt(world, who, by, "torso", "R", 90, hear);
  };
  const over = () => {
    world.match!.over = true;
    ledger.finish();
  };
  return { world, ledger, me, foe: foe!, other: other!, hear, kill, over };
};

describe("le carnet de partie", () => {
  beforeEach(() => localStorage.clear());

  it("note une partie finie : temps, victimes, arme, série et victoire", () => {
    const { ledger, me, foe, kill, over } = setup();
    ledger.step(12);
    kill();
    kill();
    kill(me, foe);
    me.alive = true;
    Object.assign(me.weapon, { def: ARMS.pan });
    kill();
    over();
    const mine = loadProfile();
    expect(mine).toMatchObject({
      ...{ games: 1, wins: 1, kills: 3, time: 12, casts: { rosa: 1 } },
    });
    expect(Object.values(mine.arms)).toEqual([2, 1]);
    expect(recordOf(mine, "solo", "town")).toEqual({
      ...{ wins: 1, kills: 3, streak: 2 },
    });
  });

  it("n'écrit la fin qu'une fois, même en partant ensuite", () => {
    const { ledger, over } = setup();
    ledger.step(5);
    over();
    ledger.step(5);
    ledger.finish();
    ledger.leave();
    expect(loadProfile()).toMatchObject({ games: 1, time: 5 });
  });

  it("d'une partie quittée, ne garde que le temps et les victimes", () => {
    const { ledger, kill } = setup();
    ledger.step(8);
    kill();
    ledger.leave();
    ledger.leave();
    expect(loadProfile()).toMatchObject({
      ...{ games: 0, wins: 0, kills: 1, time: 8, records: {}, casts: {} },
    });
  });

  it("caché puis repris, ne compte rien deux fois, ni ne perd la série", () => {
    const { ledger, kill, over } = setup();
    kill();
    ledger.leave();
    kill();
    over();
    const mine = loadProfile();
    expect(mine.kills).toBe(2);
    expect(recordOf(mine, "solo", "town")).toMatchObject({ kills: 2 });
  });

  it("recommence à zéro pour une revanche", () => {
    const { world, ledger, kill, over } = setup();
    kill();
    over();
    restart(world);
    ledger.clear();
    over();
    const mine = loadProfile();
    expect(mine).toMatchObject({ games: 2, kills: 1 });
    expect(recordOf(mine, "solo", "town")).toMatchObject({ kills: 1 });
  });

  it("prend ses succès, qu'ils arrivent avant ou après la fin", () => {
    const awards = [
      { who: 0, feat: "lynx", a: 1, b: 0 },
      { who: 1, feat: "sniper", a: 1, b: 0 },
    ] as const;
    const early = setup();
    early.ledger.honour(awards);
    expect(loadProfile().feats).toEqual({});
    early.over();
    expect(loadProfile().feats).toEqual({ lynx: 1 });
    const late = setup();
    late.over();
    late.ledger.honour(awards);
    late.ledger.honour(awards);
    expect(loadProfile().feats).toEqual({ lynx: 2 });
  });

  it("ne compte ni les siens, ni les victimes des autres, ni soi-même", () => {
    const { me, foe, other, kill, ledger } = setup({
      ...{ mode: "teams", friendly: true },
    });
    foe.camp = me.camp;
    other.camp = me.camp === 0 ? 1 : 0;
    kill(foe);
    kill(foe, other);
    kill(me, me);
    ledger.leave();
    expect(loadProfile().kills).toBe(0);
  });

  it("compte celui qu'on pousse dans le vide", () => {
    const { me, foe, hear, ledger } = setup();
    hear({ type: "plunge", who: foe, by: me });
    ledger.leave();
    expect(loadProfile()).toMatchObject({ kills: 1, arms: {} });
  });

  it("retient combien de temps on a tenu, jusqu'à son élimination", () => {
    const { world, me, over } = setup({ mode: "survival", lives: 1 });
    Object.assign(world.match!, { played: 90 });
    Object.assign(me, { deaths: 1, alive: false, since: 20 });
    over();
    expect(recordOf(loadProfile(), "survival", "town")).toMatchObject({
      ...{ held: 70, wins: 0 },
    });
  });

  it("d'une épreuve, ne fait pas un record", () => {
    setup({}, null).over();
    expect(loadProfile()).toMatchObject({ games: 1, records: {} });
  });
});
