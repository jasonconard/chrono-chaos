import type { Blueprint, Gadget } from "./blueprint";
import { type Fault, inspect } from "./check";
import { repair, repairAll } from "./repair";
import { RESSORTS } from "./sample-works";
import { swept } from "./wires";

/** Seulement ce qui ne va pas avec les mécanismes */
const faultsOf = (plan: Blueprint) =>
  inspect(plan).faults.filter(({ kind }) =>
    ["broken", "blocked", "idle"].includes(kind),
  );
const mended = (plan: Blueprint, fault: Fault) => swept(repair(plan, fault));
const one = ({ gadgets = [] }: Blueprint, id: number): Gadget | undefined =>
  gadgets.find((gadget) => gadget.id === id);
/** La carte d'essai, un mécanisme changé */
const withOne = (id: number, change: Partial<Gadget>): Blueprint => ({
  ...RESSORTS,
  gadgets: RESSORTS.gadgets!.map((gadget) =>
    gadget.id === id ? { ...gadget, ...change } : gadget,
  ),
});

describe("contrôler les mécanismes", () => {
  it("n'a rien à redire à la carte d'essai", () => {
    expect(faultsOf(RESSORTS)).toEqual([]);
  });

  it("signale un déclencheur qui ne commande rien, sans le réparer", () => {
    const loose = {
      ...RESSORTS,
      wires: RESSORTS.wires!.filter(({ from }) => from !== 13),
    };
    const [fault, ...more] = faultsOf(loose);
    expect(more).toEqual([]);
    expect(fault).toMatchObject({
      ...{ kind: "idle", what: "plate", pick: { kind: "gadget", at: 12 } },
      at: { x: 17.5, z: 22.5 },
    });
    expect(repair(loose, fault!)).toBe(loose);
  });

  it("retire un mécanisme qui a perdu son mur, sa porte ou son sol", () => {
    const [hall, barn] = RESSORTS.halls;
    const shut = {
      ...RESSORTS,
      halls: [{ ...hall!, walls: { ...hall!.walls, s: "wall" } }, barn!],
    } as Blueprint;
    const [door] = faultsOf(shut);
    expect(door).toMatchObject({
      ...{ kind: "broken", what: "door", why: "doorway" },
      pick: { kind: "gadget", at: 0 },
    });
    const next = mended(shut, door!);
    expect(one(next, 1)).toBeUndefined();
    // (ses deux boutons ne commandent plus rien : c'est dit)
    expect(faultsOf(next).map(({ kind }) => kind)).toEqual(["idle", "idle"]);
    const adrift = withOne(5, { x: 20 });
    expect(faultsOf(adrift)).toMatchObject([{ kind: "broken", why: "wall" }]);
    const sunk = withOne(6, { x: 16.5, z: 7.5, level: 2 });
    expect(faultsOf(sunk)).toMatchObject([
      { kind: "broken", what: "plate", why: "floor" },
    ]);
  });

  it("cherche une arrivée tout près à un vol bouché, sinon le retire", () => {
    const low = withOne(10, { end: { x: 8, z: 9 } });
    const [fault] = faultsOf(low);
    expect(fault).toMatchObject({ kind: "blocked", why: "flight" });
    const next = mended(low, fault!);
    expect(faultsOf(next)).toEqual([]);
    expect(one(next, 10)).toMatchObject({ x: 16, z: 18 });
    const lost = withOne(11, { end: { x: 5, z: 9, level: 3, to: "s" } });
    expect(faultsOf(lost)).toMatchObject([{ kind: "blocked", why: "end" }]);
    expect(faultsOf(mended(lost, faultsOf(lost)[0]!))).toEqual([]);
    // Une plateforme prise entre des murs n'a nulle part où aller
    const boxed: Blueprint = {
      ...RESSORTS,
      halls: [
        ...RESSORTS.halls,
        { x: 18, z: 20, w: 4, d: 4, dress: "saloon", walls: { s: "door" } },
      ],
      gadgets: [
        ...RESSORTS.gadgets!.filter(({ id }) => id !== 12 && id !== 13),
        { id: 12, kind: "platform", x: 20, z: 21, end: { x: 28, z: 21 } },
      ],
      wires: RESSORTS.wires!.filter(({ from }) => from !== 13),
    };
    const [stuck] = faultsOf(boxed);
    expect(stuck).toMatchObject({ kind: "blocked", why: "ride" });
    expect(faultsOf(mended(boxed, stuck!))).toEqual([]);
  });

  it("répare tout d'un coup", () => {
    const bad = {
      ...withOne(5, { x: 20 }),
      halls: [RESSORTS.halls[0]!],
    };
    const done = repairAll(bad);
    expect(faultsOf(swept(done)).every(({ kind }) => kind === "idle")).toBe(
      true,
    );
    expect(one(done, 5)).toBeUndefined();
  });
});
