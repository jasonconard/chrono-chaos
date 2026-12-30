import { type Fighter, createFighter } from "../sim/fighter";
import { createStunt } from "../sim/stunt";
import { WEAVE } from "../sim/widow";
import { WidowShow } from "./widow-show";

const widow = (): Fighter => {
  const spot = { x: 0, y: 0, z: 0, yaw: 0 };
  const who = createFighter(1, "v", "filandre", spot, null);
  who.stunt = createStunt("web", 0);
  return who;
};

describe("ce qu'on entend de Veuve Filandre", () => {
  it("sa chute, une fois, quand elle se retrouve pendue", () => {
    const who = widow();
    const heard: string[] = [];
    const show = new WidowShow({
      hang: () => heard.push("hang"),
      tap: () => heard.push("tap"),
      tapped: () => false,
    });
    Object.assign(who.stunt!, { trick: "drop", since: 0.1 });
    show.update(0.016, [who]);
    expect(heard).toEqual([]);
    who.stunt!.since = WEAVE.drop.swing + 0.01;
    show.update(0.016, [who]);
    show.update(0.016, [who]);
    expect(heard).toEqual(["hang"]);
  });

  it("ses ongles, sans se bousculer", () => {
    const who = widow();
    let count = 0;
    const show = new WidowShow({
      ...{ hang: () => undefined, tap: () => void count++ },
      tapped: () => true,
    });
    for (let i = 0; i < 60; i++) {
      show.update(1 / 60, [who]);
    }
    expect(count).toBeGreaterThan(3);
    expect(count).toBeLessThan(6);
  });
});
