import { BEASTS, type BeastId } from "../../craft/extras";
import { type Motion, moveBeast, still } from "./beast-moves";

const calm = { fear: 0, since: Infinity } as const;
const film = (
  id: BeastId,
  seconds: number,
  mood = calm as { fear: number; since: number },
) =>
  Array.from({ length: seconds * 60 }, (_, i) => {
    const out = still();
    moveBeast(out, id, i / 60, 3, mood);
    return out;
  });
const span = (all: readonly Motion[], key: keyof Motion) => {
  const values = all.map((one) => one[key]);
  return Math.max(...values) - Math.min(...values);
};

describe("les bêtes d'une carte", () => {
  it("chacune a son mouvement, et aucune ne quitte sa place", () => {
    for (const id of BEASTS) {
      const all = film(id, 40);
      const moves = (["look", "nod", "pitch", "squat", "yaw"] as const).some(
        (key) => span(all, key) > 0.02,
      );
      expect(moves, id).toBe(true);
      expect(span(all, "hop"), id).toBeLessThan(0.02);
      expect(span(all, "away"), id).toBe(0);
    }
  });

  it("la poule picore de la tête, et tourne sur elle-même", () => {
    const all = film("poule", 40);
    expect(span(all, "nod")).toBeGreaterThan(0.8);
    expect(span(all, "yaw")).toBeGreaterThan(1.5);
  });

  it("le chat remue la queue, les oiseaux regardent autour", () => {
    expect(span(film("chat", 10), "tail")).toBeGreaterThan(0.6);
    for (const id of ["pigeon", "corbeau"] as const) {
      expect(span(film(id, 10), "look")).toBeGreaterThan(1);
    }
  });

  it("effrayées, elles font un bond puis se tassent", () => {
    for (const id of ["poule", "chat", "chien", "rat"] as const) {
      const out = still();
      moveBeast(out, id, 5, 0, { fear: 0.9, since: 0.18 });
      expect(out.hop, id).toBeGreaterThan(0.08);
      moveBeast(out, id, 6.5, 0, { fear: 1, since: 1.7 });
      expect(out.hop, id).toBeLessThan(0.02);
      expect(out.squat, id).toBeLessThan(0.85);
    }
  });

  it("un oiseau effrayé s'en va en battant des ailes, et revient se poser", () => {
    const out = still();
    moveBeast(out, "pigeon", 5, 0, { fear: 1, since: 2 });
    expect(out.away).toBe(1);
    const wings = film("pigeon", 2, { fear: 1, since: 2 });
    expect(span(wings, "wings")).toBeGreaterThan(0.8);
    moveBeast(out, "pigeon", 12, 0, { fear: 0, since: 9 });
    expect(out.away).toBe(0);
    expect(out.wings).toBeCloseTo(0);
  });

  it("deux bêtes de la même espèce ne bougent pas ensemble", () => {
    for (const id of BEASTS) {
      const [one, two] = [still(), still()];
      const apart = Array.from({ length: 60 }, (_, i) => {
        moveBeast(one, id, i / 3, 0, calm);
        moveBeast(two, id, i / 3, 1, calm);
        return Object.keys(one).reduce(
          (sum, key) =>
            sum + Math.abs(one[key as keyof Motion] - two[key as keyof Motion]),
          0,
        );
      });
      expect(Math.max(...apart), id).toBeGreaterThan(0.02);
    }
  });
});
