import type { Blueprint, Gadget } from "../blueprint";
import { inspect } from "../check";
import { type Shape, invent } from "../invent";
import { isLeaf } from "../gadget-kinds";
import { Lattice } from "../lattice";
import { isSwitch } from "../works";

const machines = ({ gadgets = [] }: Blueprint): readonly Gadget[] =>
  gadgets.filter(({ kind }) => !isSwitch(kind));
const plans = new Map<string, Blueprint>();
const map = (shape: Shape, seed: number): Blueprint => {
  const key = `${shape} ${seed}`;
  const plan =
    plans.get(key) ?? invent({ shape, soil: "town", extent: 40 }, seed);
  plans.set(key, plan);
  return plan;
};
const all = (): Blueprint[] =>
  (["street", "arena", "building", "duel"] as const).flatMap((shape) =>
    [1, 2, 3].map((seed) => map(shape, seed)),
  );

describe("les mécanismes d'une carte au hasard", () => {
  it("il y en a un ou deux, qui marchent tous", () => {
    for (const plan of all()) {
      const lit = (plan.wires ?? []).some((wire) => "lamps" in wire) ? 1 : 0;
      const count = machines(plan).length + lit;
      expect(count).toBeGreaterThanOrEqual(1);
      expect(count).toBeLessThanOrEqual(2);
      expect(inspect(plan).faults).toEqual([]);
    }
  }, 60_000);

  it("on en voit de toutes sortes d'une carte à l'autre", () => {
    const kinds = new Set(
      all().flatMap((plan) => machines(plan).map((one) => one.kind)),
    );
    expect(kinds.size).toBeGreaterThanOrEqual(3);
  }, 60_000);

  it("chacun sert : un raccourci va loin, un tremplin ou un élévateur monte", () => {
    for (const plan of all()) {
      for (const { kind, x, z, level = 0, end } of machines(plan)) {
        if (kind === "portal") {
          expect(Math.hypot(end!.x - x, end!.z - z)).toBeGreaterThan(12);
        } else if (kind === "spring" || kind === "platform") {
          expect(end!.level ?? 0).toBeGreaterThan(level);
        }
      }
    }
  }, 60_000);

  it("une porte commandée a un bouton de chaque côté, et n'enferme personne", () => {
    let seen = 0;
    for (const plan of all()) {
      for (const door of machines(plan).filter(({ kind }) => isLeaf(kind))) {
        const from = (plan.wires ?? []).flatMap((wire) =>
          "to" in wire && wire.to === door.id ? [wire.from] : [],
        );
        const buttons = plan.gadgets!.filter(({ id }) => from.includes(id));
        expect(buttons.map(({ kind }) => kind)).toEqual(
          door.kind === "secret" ? [] : ["button", "button"],
        );
        if (buttons.length > 0) {
          seen++;
          // (dos à dos, à portée de la porte)
          const lattice = new Lattice(plan);
          const homes = buttons.map(({ x, z, level = 0 }) =>
            lattice.homeAt(level, Math.floor(x), Math.floor(z)),
          );
          expect(homes[0]).not.toBe(homes[1]);
          buttons.forEach((one) =>
            expect(Math.hypot(one.x - door.x, one.z - door.z)).toBeLessThan(4),
          );
        }
      }
    }
    expect(seen).toBeGreaterThan(0);
  }, 60_000);

  it("aucun déclencheur ne reste sans fil", () => {
    for (const { gadgets = [], wires = [] } of all()) {
      for (const { id, kind } of gadgets) {
        expect(!isSwitch(kind) || wires.some(({ from }) => from === id)).toBe(
          true,
        );
      }
    }
  }, 60_000);
});
