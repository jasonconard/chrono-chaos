import type { Extra } from "./extras-at";
import { Nerves, REACH, TEMPERS, brushes } from "./startle";

const at = (x: number, z: number, y = 0) => ({ x, y, z });
const person = (x: number, z: number): Extra => ({
  ...{ kind: "person", id: "lucienne", x, y: 0, z, turn: 0, scale: 1 },
});
const beast = (id: "chat" | "corbeau", x: number, z: number): Extra => ({
  ...{ kind: "beast", id, x, y: 0, z, turn: 0, scale: 1 },
});
/** Le temps passe, image par image */
function wait(nerves: Nerves, seconds: number, each?: () => void): void {
  for (let i = 0; i < Math.round(seconds * 60); i++) {
    nerves.step(1 / 60);
    each?.();
  }
}

describe("un tir tout près", () => {
  it("compte sur tout son trajet, et pas au-delà", () => {
    const [from, to] = [at(0, 0, 1), at(20, 0, 1)];
    expect(brushes(from, to, at(10, 2.9, 1), 3)).toBe(true);
    expect(brushes(from, to, at(10, 3.1, 1), 3)).toBe(false);
    // Derrière le tireur, ou après l'impact
    expect(brushes(from, to, at(-3.1, 0, 1), 3)).toBe(false);
    expect(brushes(from, to, at(23.1, 0, 1), 3)).toBe(false);
    expect(brushes(from, to, at(22.9, 0, 1), 3)).toBe(true);
    // Trop haut
    expect(brushes(from, to, at(10, 0, 4.2), 3)).toBe(false);
    // Une flèche : on ne sait que son impact
    expect(brushes(null, to, at(10, 0, 1), 3)).toBe(false);
    expect(brushes(null, to, at(18, 0, 1), 3)).toBe(true);
  });

  it("n'effraie que ceux qu'il frôle ; une explosion va plus loin", () => {
    expect(REACH).toEqual({ shot: 3, blast: 8 });
    const nerves = new Nerves([person(0, 0), beast("chat", 6, 0)]);
    nerves.shot(at(-9, 2, 1), at(1, 2, 1));
    wait(nerves, 0.4);
    expect([nerves.isScared(0), nerves.isScared(1)]).toEqual([true, false]);
    const other = new Nerves([person(0, 0), person(7, 0), person(9, 0)]);
    other.blast(at(0, 0));
    wait(other, 0.4);
    expect([0, 1, 2].map((i) => other.isScared(i))).toEqual([
      ...[true, true, false],
    ]);
  });
});

describe("la peur", () => {
  it("vient, dure deux secondes et demie, puis passe", () => {
    const nerves = new Nerves([person(0, 0)]);
    expect([nerves.isScared(0), nerves.fear(0)]).toEqual([false, 0]);
    nerves.shot(null, at(0, 1));
    wait(nerves, 0.5);
    expect([nerves.isScared(0), nerves.fear(0)]).toEqual([true, 1]);
    wait(nerves, 1.7);
    expect(nerves.isScared(0)).toBe(true);
    wait(nerves, 0.7);
    expect(nerves.isScared(0)).toBe(false);
    wait(nerves, 1);
    expect(nerves.fear(0)).toBe(0);
  });

  it("une rafale la prolonge sans la relancer", () => {
    const nerves = new Nerves([beast("chat", 0, 0)]);
    let begun = 0;
    let last = nerves.since(0);
    const count = () => {
      const now = nerves.since(0);
      begun += now < last ? 1 : 0;
      last = now;
    };
    for (let shot = 0; shot < 40; shot++) {
      nerves.shot(at(-5, 1), at(5, 1));
      wait(nerves, 0.1, count);
    }
    // (quatre secondes de tir : un seul bond)
    expect(begun).toBe(1);
    expect(nerves.fear(0)).toBe(1);
    wait(nerves, 2.3, count);
    expect(nerves.isScared(0)).toBe(true);
    wait(nerves, 0.5, count);
    expect(nerves.isScared(0)).toBe(false);
  });

  it("monte et retombe sans saut, même effrayé pendant qu'il se calme", () => {
    const nerves = new Nerves([beast("corbeau", 0, 0)]);
    let last = 0;
    let jump = 0;
    const watch = () => {
      jump = Math.max(jump, Math.abs(nerves.fear(0) - last));
      last = nerves.fear(0);
    };
    nerves.shot(null, at(0, 1));
    const { hold, fall } = TEMPERS.bird;
    wait(nerves, hold + fall / 2, watch);
    expect(last).toBeGreaterThan(0.1);
    expect(last).toBeLessThan(0.9);
    nerves.shot(null, at(0, 1));
    wait(nerves, 1, watch);
    expect(last).toBeGreaterThan(0.6);
    expect(jump).toBeLessThan(0.03);
  });

  it("personne ne réagit tout à fait en même temps", () => {
    const nerves = new Nerves([0, 1, 2, 3].map((x) => person(x / 2, 0)));
    nerves.shot(null, at(0, 0, 1));
    const when = [0, 0, 0, 0];
    wait(nerves, 0.5, () =>
      when.forEach((_, i) => (when[i]! += nerves.isScared(i) ? 0 : 1)),
    );
    expect(new Set(when).size).toBeGreaterThan(2);
    expect(Math.max(...when)).toBeLessThan(20);
  });

  it("s'oublie quand la partie recommence", () => {
    const nerves = new Nerves([person(0, 0)]);
    nerves.shot(null, at(0, 1));
    wait(nerves, 1);
    nerves.calm();
    expect([nerves.isScared(0), nerves.fear(0)]).toEqual([false, 0]);
    wait(nerves, 1);
    expect(nerves.fear(0)).toBe(0);
  });
});
