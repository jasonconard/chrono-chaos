import { emptyActions } from "../input/actions";
import { type Held, VrPads } from "./pads";

const pad = (axes: number[] = [], pressed: number[] = []) => ({
  axes: [0, 0, ...(axes.length ? axes : [0, 0])],
  buttons: Array.from({ length: 13 }, (_, i) => ({
    ...{ pressed: pressed.includes(i), value: pressed.includes(i) ? 1 : 0 },
  })),
});

const make = (smooth = false, armed = false) => {
  const held: { -readonly [K in keyof Held]: Held[K] } = {
    left: pad(),
    right: pad(),
  };
  const pads = new VrPads(() => held, smooth, armed);
  pads.enable(true);
  const read = (dt = 0.02) => {
    const out = emptyActions();
    pads.poll(dt, out);
    return out;
  };
  read();
  return { held, pads, read };
};

describe("les manettes du casque", () => {
  it("avance au stick gauche, moins vite qu'en jeu, sans toucher au regard", () => {
    const { held, read } = make();
    held.left = pad([0, -1]);
    const { moveY, yaw, pitch } = read();
    expect(moveY).toBeCloseTo(3 / 6.5);
    expect([yaw, pitch]).toEqual([0, 0]);
  });

  it("le stick gauche enfoncé rend la vitesse du jeu, puis la reprend", () => {
    const { held, read } = make();
    held.left = pad([0, -1], [3]);
    expect(read().moveY).toBeCloseTo(1);
    expect(read().moveY).toBeCloseTo(1);
    held.left = pad([0, -1]);
    read();
    held.left = pad([0, -1], [3]);
    expect(read().moveY).toBeCloseTo(3 / 6.5);
  });

  it("donne la rotation une seule fois", () => {
    const { held, pads, read } = make();
    held.right = pad([1, 0]);
    read();
    expect(pads.turned()).toBeLessThan(0);
    expect(pads.turned()).toBe(0);
  });

  it("A saute, la gâchette droite ouvre, une fois par appui", () => {
    const { held, read } = make();
    held.right = pad([], [0, 4]);
    expect(read()).toMatchObject({ jump: true, use: true, fire: false });
    expect(read()).toMatchObject({ jump: false, use: false });
  });

  it("n'ouvre que ce qui s'ouvre", () => {
    const { held, pads, read } = make();
    pads.mayUse = () => false;
    held.right = pad([], [0]);
    expect(read().use).toBe(false);
  });

  it("B accroupit tant qu'il est tenu, sans glissade ni verrou", () => {
    const { held, read } = make();
    held.left = pad([0, -1], [3]);
    read();
    held.right = pad([], [5]);
    const first = read();
    expect(first.crouch).toBe(false);
    expect(first.moveY).toBeCloseTo(3 / 6.5);
    let down = 0;
    for (let t = 0; t < 0.16; t += 0.02) {
      down += +read().crouch;
    }
    expect(down).toBeGreaterThan(0);
    // (relâché aussitôt : un appui trop bref resterait accroupi)
    held.right = pad();
    let after = 0;
    while (read().crouch) {
      after += 0.02;
    }
    expect(down * 0.02 + after).toBeGreaterThan(0.2);
    expect(read().crouch).toBe(false);
  });

  it("X appelle du monde ; Y ne sort que s'il est tenu", () => {
    const { held, pads, read } = make();
    held.left = pad([], [4]);
    read();
    expect(pads.called()).toBe(true);
    expect(pads.called()).toBe(false);
    held.left = pad([], [5]);
    read(0.1);
    expect(pads.leaving).toBe(false);
    read(0.5);
    read(0.5);
    expect(pads.leaving).toBe(true);
  });

  it("une manette éteinte ne bloque rien", () => {
    const { held, read } = make();
    held.right = null;
    held.left = null;
    expect(read()).toEqual(emptyActions());
  });

  it("armé, la gâchette tire tant qu'on la tient, B recharge et X accroupit", () => {
    const { held, read } = make(false, true);
    held.right = pad([], [0, 3, 5]);
    expect(read()).toMatchObject({ fire: true, reload: true, use: false });
    held.right = pad([], [0, 5]);
    read();
    held.right = pad([], [0, 3, 5]);
    expect(read().switchWeapon).toBe(true);
    expect(read()).toMatchObject({ fire: true, reload: false });
    held.right = pad();
    held.left = pad([], [4]);
    expect(read(0.2)).toMatchObject({ fire: false, crouch: true });
    held.left = pad([], [0]);
    expect(read().use).toBe(true);
  });

  it("sans arme, la gâchette ne tire jamais", () => {
    const { held, read } = make();
    held.right = pad([], [0]);
    expect(read()).toMatchObject({ fire: false, use: true });
  });
});
