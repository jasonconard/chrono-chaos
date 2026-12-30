import { KARAOKE } from "../sim/karaoke";
import { createWorld } from "../sim/world";
import { Chimes } from "./chimes";

function setup() {
  const { fighters } = createWorld(KARAOKE, { bots: ["rosa"] });
  const [me, foe] = fighters;
  const [street, shop] = [
    { x: -4, y: 0, z: 4 },
    { x: -4, y: 0, z: 7 },
  ];
  for (const one of fighters) {
    Object.assign(one.body, street);
    one.since = 5;
  }
  let rung = 0;
  const chimes = new Chimes(() => rung++);
  const walk = (one: typeof me, to: typeof street) => {
    Object.assign(one!.body, to);
    chimes.update(2, fighters);
  };
  chimes.update(1, fighters);
  return {
    ...{ me: me!, foe: foe!, street, shop, walk },
    ...{ rung: () => rung, step: () => chimes.update(2, fighters) },
  };
}

describe("la porte de la supérette", () => {
  it("joue son air pour celui qui entre, puis pour celui qui sort", () => {
    const { foe, street, shop, walk, rung, step } = setup();
    walk(foe, shop);
    expect(rung()).toBe(1);
    step();
    expect(rung()).toBe(1);
    walk(foe, street);
    expect(rung()).toBe(2);
  });

  it("se tait pour un vaincu, et pour quelqu'un à l'étage", () => {
    const { foe, me, shop, walk, rung, step } = setup();
    walk(me, { ...shop, y: 3.4 });
    expect(rung()).toBe(0);
    walk(foe, shop);
    foe.alive = false;
    step();
    expect(rung()).toBe(1);
  });
});
