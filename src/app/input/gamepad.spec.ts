import { emptyActions } from "./actions";
import { GamepadSource, PadEdges, PadLike, stick } from "./gamepad";

const pad = (axes: number[] = [0, 0, 0, 0], down: number[] = []): PadLike => ({
  axes,
  buttons: Array.from({ length: 17 }, (_, i) => ({
    pressed: down.includes(i),
    value: down.includes(i) ? 1 : 0,
  })),
});

describe("stick", () => {
  it("ignore un stick qui flotte autour du centre", () => {
    expect(stick(0.1, -0.08)).toEqual([0, 0]);
  });

  it("part de zéro à la sortie de la zone morte", () => {
    expect(stick(0.16, 0)[0]).toBeLessThan(0.03);
  });

  it("donne 1 à fond, même en diagonale", () => {
    const [x, y] = stick(0.8, 0.8);
    expect(Math.hypot(x, y)).toBeCloseTo(1, 6);
  });

  it("adoucit le milieu de course avec une courbe", () => {
    expect(stick(0.5, 0, 2)[0]).toBeLessThan(stick(0.5, 0)[0]);
  });
});

describe("PadEdges", () => {
  it("signale un bouton une seule fois par appui", () => {
    const edges = new PadEdges();
    edges.update(pad());
    expect(edges.update(pad([], [0]))(0)).toBe(true);
    expect(edges.update(pad([], [0]))(0)).toBe(false);
  });

  it("ignore un bouton déjà tenu au départ", () => {
    expect(new PadEdges().update(pad([], [0]))(0)).toBe(false);
  });
});

describe("GamepadSource", () => {
  const read = (...frames: PadLike[]) => {
    let current: PadLike | null = null;
    const source = new GamepadSource(() => current);
    source.enable(true);
    let out = emptyActions();
    let active = false;
    for (const frame of [pad(), ...frames]) {
      current = frame;
      out = emptyActions();
      active = source.poll(0.1, out);
    }
    return { out, active };
  };

  it("s'accroupit tant que B est tenu", () => {
    expect(read(pad([], [1]), pad([], [1])).out.crouch).toBe(true);
    expect(read(pad([], [1]), pad()).out.crouch).toBe(false);
  });

  it("se couvre tant que la gâchette gauche est tenue", () => {
    expect(read(pad([], [6]), pad([], [6])).out.cover).toBe(true);
    expect(read(pad([], [6]), pad()).out.cover).toBe(false);
  });

  it("avance quand le stick gauche est poussé vers le haut", () => {
    expect(read(pad([0, -1, 0, 0])).out.moveY).toBeCloseTo(1, 6);
  });

  it("tourne à droite et lève les yeux avec le stick droit", () => {
    const { out } = read(pad([0, 0, 1, -1]));
    expect(out.yaw).toBeLessThan(0);
    expect(out.pitch).toBeGreaterThan(0);
  });

  it("tire avec la gâchette droite, saute avec A, recharge avec X, met en pause avec Start", () => {
    expect(read(pad([0, 0, 0, 0], [2])).out.reload).toBe(true);
    expect(read(pad([0, 0, 0, 0], [7])).out.fire).toBe(true);
    expect(read(pad([0, 0, 0, 0], [0])).out.jump).toBe(true);
    expect(read(pad([0, 0, 0, 0], [9])).out.pause).toBe(true);
  });

  it("ouvre une porte avec RB, une fois par appui", () => {
    expect(read(pad([], [5])).out.use).toBe(true);
    expect(read(pad([], [5]), pad([], [5])).out.use).toBe(false);
  });

  it("change d'arme avec Y", () => {
    expect(read(pad([], [3])).out.switchWeapon).toBe(true);
    expect(read(pad([], [3]), pad([], [3])).out.switchWeapon).toBe(false);
  });

  it("n'est active que si on s'en sert", () => {
    expect(read(pad()).active).toBe(false);
    expect(read(pad([0.9, 0, 0, 0])).active).toBe(true);
  });

  it("met en pause quand la manette utilisée se débranche", () => {
    let current: PadLike | null = pad([1, 0, 0, 0]);
    const source = new GamepadSource(() => current);
    source.enable(true);
    source.poll(0.1, emptyActions());
    current = null;
    const out = emptyActions();
    source.poll(0.1, out);
    expect(out.pause).toBe(true);
  });
});
