import { CATS_RULE } from "../sim/cats";
import { applyEvent } from "../sim/wire";
import { ZONES } from "../sim/zones";
import type { Room } from "../sim/room";
import { DT, HALL, MOBILE, WIFI, setup } from "./net-play.testing";

/** Un chat dans la salle, et l'invité qui le vise */
const den = (weather = WIFI, guests = 1) => {
  const room: Room = { ...HALL, kits: [], cats: [[0, 0, -4, 0]] };
  const all = setup(weather, [], guests, {}, room);
  const every = [all.world, ...all.others.map((o) => o.world)];
  all.go(0.5);
  for (const w of every) {
    w.fighters.forEach((f, i) => {
      f.safe = 0;
      Object.assign(f.body, { x: i === 1 ? 0 : 5, y: 0, z: 4 - i, yaw: 0 });
    });
  }
  all.go(0.4);
  const aim = { yaw: 0, pitch: -0.18 };
  const shoot = () => {
    all.go(DT, {}, { ...aim, fire: true });
  };
  const modes = () => every.map((w) => w.cats[0]!.mode);
  return { ...all, every, shoot, modes, aim };
};

describe("les chats en ligne", () => {
  it("sautent au visage de l'invité qui les dérange, et tous le voient", () => {
    const { every, shoot, modes, go, log, aim } = den(MOBILE, 2);
    // (le troisième vise ailleurs)
    shoot();
    go(0.45, {}, aim);
    expect(modes()).toEqual(["crouch", "crouch", "crouch"]);
    expect(every.map((w) => w.cats[0]!.prey!.id)).toEqual([1, 1, 1]);
    go(1.2, {}, aim);
    expect(modes()).toEqual(["cling", "cling", "cling"]);
    go(4, {}, aim);
    expect(modes()).toEqual(["sit", "sit", "sit"]);
    const wounds = CATS_RULE.scratches.length * CATS_RULE.damage;
    for (const w of every) {
      const health = 100 - wounds * ZONES.torso.damage;
      expect(w.fighters[1]!.health).toBeCloseTo(health, 2);
    }
    const seen = (at: "host" | number, type: string) =>
      log.filter((one) => one.at === at && one.event.type === type).length;
    for (const at of ["host", 0, 1] as const) {
      expect(seen(at, "hiss")).toBe(1);
      expect(seen(at, "pounce")).toBe(1);
    }
    expect(
      log.filter(({ event }) => event.type === "hurt" && event.cat).length,
    ).toBe(9);
  });

  it("lâchent prise quand l'invité roule ou glisse", () => {
    const { shoot, modes, go, aim } = den();
    shoot();
    go(1.3, {}, aim);
    expect(modes()).toEqual(["cling", "cling"]);
    go(0.3, {}, { ...aim, moveY: 1 });
    go(0.3, {}, { ...aim, moveY: 1, crouch: true });
    expect(["home", "sit"]).toContain(modes()[0]);
    expect(["home", "sit"]).toContain(modes()[1]);
  });

  it("n'écoutent pas un message abîmé", () => {
    const { every, modes, go } = den();
    for (const bad of [
      ["hiss", 9, 0],
      ["hiss", 1, 7],
      ["bound", 0, "x"],
      ["bound", 0, 1],
      ["pounce", 1, 5],
      ["scram", 3],
    ]) {
      applyEvent(every[1]!, bad as never);
    }
    go(0.5);
    expect(modes()).toEqual(["sit", "sit"]);
  });
});
