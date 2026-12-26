import type { Block } from "../sim/room";
import { fillPoints } from "./auto";
import type { Blueprint } from "./blueprint";
import { buildRoom } from "./build-room";
import { inspect } from "./check";
import { Lattice } from "./lattice";
import { hangs } from "./lots";
import { MODULES } from "./modules";
import { objectOf } from "./objects";
import { blockedBy } from "./obstacles";
import { SHAPES } from "./shapes";
import { place } from "./stamp";
import { ridersOf } from "./things";

const BARE: Blueprint = {
  ...{ version: 1, name: "essai", halls: [], spawns: [], arms: [] },
  ground: { x: 0, z: 0, w: 48, d: 48 },
};
const villa = MODULES.filter(({ id }) => id.startsWith("manor/"));
const moduleOf = (id: string) => villa.find((one) => one.id === `manor/${id}`)!;
/** Cette salle, posée au milieu d'un terrain nu, ou d'une carte */
function put(id: string, x = 10, z = 10, plan = BARE): Blueprint {
  const { stamp, sunk } = moduleOf(id);
  const outcome = place(plan, stamp, { x, z, level: sunk ? -1 : 0 });
  if ("refused" in outcome) {
    throw new Error(`${id} : ${outcome.refused}`);
  }
  return outcome.plan;
}
const over = (a: Block, b: Block) =>
  [0, 1, 2].every(
    (k) => a.min[k]! < b.max[k]! - 1e-6 && b.min[k]! < a.max[k]! - 1e-6,
  );

describe("les salles de la villa", () => {
  it("sont quinze, dans l'ordre de la bande", () => {
    expect(villa.map(({ id }) => id.slice("manor/".length))).toEqual([
      ...["petite", "grande", "couloir", "angle", "escalier"],
      ...["hall", "bibliotheque", "fusil", "serre", "cour", "cimetiere"],
      ...["cave", "laboratoire", "crypte", "galerie"],
    ]);
    expect(villa.filter(({ sunk }) => sunk).map(({ id }) => id)).toEqual(
      ["cave", "laboratoire", "crypte", "galerie"].map((id) => `manor/${id}`),
    );
  });

  for (const { id, stamp } of villa.filter((one) => one.stamp.halls.length)) {
    const short = id.slice("manor/".length);
    it(`${short} : ses meubles ne se touchent pas, et ce qui pend a son mur`, () => {
      const plan = put(short);
      const lattice = new Lattice(plan);
      const { things = [] } = plan;
      expect(things).toHaveLength(stamp.things!.length);
      things.forEach((thing, k) => {
        const name = `${thing.piece} ${thing.x - 10} ${thing.z - 10}`;
        const { hold } = objectOf(thing.piece)!;
        expect(hold !== "wall" || hangs(lattice, thing), name).toBe(true);
        if (SHAPES[thing.piece]) {
          const under = things.findIndex((_, i) =>
            ridersOf(plan, i).includes(k),
          );
          const mine = new Set([k, under, ...ridersOf(plan, k)]);
          expect(blockedBy(lattice, thing, mine), name).toBeNull();
        }
      });
    });

    it(`${short} : on y entre à pied, on en ressort, et rien ne bloque`, () => {
      const { plan, lonely } = fillPoints(put(short));
      expect(lonely).toEqual([]);
      const kinds = inspect(plan).faults.map(({ kind }) => kind);
      const bad = ["broken", "blocked", "idle", "pit", "lost", "cramped"];
      expect(kinds.filter((kind) => bad.includes(kind))).toEqual([]);
    });
  }

  it("le grand hall : deux étages, un escalier, sa galerie et le lustre qui tombe", () => {
    const plan = put("hall");
    const lattice = new Lattice(plan);
    expect(plan.halls[0]!.tall).toBe(2);
    expect(plan.flights).toHaveLength(1);
    // (la galerie fait un angle, et sa balustrade avec elle)
    expect(lattice.edge(1, "x", 15, 13).kind).toBe("rail");
    expect(lattice.edge(1, "z", 19, 17).kind).toBe("rail");
    // (on arrive en haut de l'escalier)
    expect(lattice.edge(1, "x", 10, 13).kind).toBe("none");
    expect(lattice.cell(1, 15, 16)?.floor).toBe(false);
    expect(buildRoom(plan).chandelier).toMatchObject({ floor: 0 });
  });

  it("la bibliothèque cache un cabinet derrière ses livres", () => {
    const { works } = buildRoom(put("bibliotheque"));
    expect(works!.movers.map(({ kind }) => kind)).toEqual(["secret"]);
    expect(works!.movers[0]!.style).toBe("manor");
  });

  it("la salle du fusil descend sur qui prend l'arme ; deux grilles, une poulie", () => {
    const { trap, pickups } = buildRoom(put("fusil"));
    expect(trap!.pickup).toBe(0);
    expect(pickups).toHaveLength(1);
    expect(trap!.gates).toHaveLength(2);
    // (la poulie est au mur, à l'intérieur)
    const { min, max, pulley } = trap!;
    expect(pulley.x).toBeGreaterThanOrEqual(min[0]);
    expect(pulley.x).toBeLessThanOrEqual(max[0]);
  });

  it("posés deux fois, le piège et le lustre ne sont là qu'une fois", () => {
    const twice = put("fusil", 24, 10, put("fusil"));
    expect(twice.gadgets).toHaveLength(1);
    expect(twice.arms).toHaveLength(2);
    const halls = put("hall", 24, 10, put("hall"));
    expect(halls.gadgets?.filter(({ kind }) => kind === "lustre").length).toBe(
      1,
    );
  });

  it("deux porches du château gardent chacun leurs fils", () => {
    const { stamp } = MODULES.find(({ id }) => id === "castle/porche")!;
    const [one, two] = [4, 24].reduce<Blueprint[]>((all, x) => {
      const done = place(all.at(-1) ?? BARE, stamp, { x, z: 10, level: 0 });
      return "plan" in done ? [...all, done.plan] : all;
    }, []);
    const ids = two!.gadgets!.map(({ id }) => id);
    expect(new Set(ids).size).toBe(2 * one!.gadgets!.length);
    expect(two!.wires).toHaveLength(2 * one!.wires!.length);
    expect(buildRoom(two!).works!.movers.map(({ by }) => by?.length)).toEqual([
      3, 3,
    ]);
  });

  it("la serre a des baies de tous les côtés", () => {
    const plan = put("serre");
    const lattice = new Lattice(plan);
    const { w, d } = plan.halls[0]!;
    const side = (axis: "x" | "z", line: number, from: number, long: number) =>
      Array.from({ length: long }, (_, k) =>
        axis === "x"
          ? lattice.edge(0, "x", from + k, line).kind
          : lattice.edge(0, "z", line, from + k).kind,
      );
    for (const kinds of [
      ...[side("x", 10, 10, w), side("x", 10 + d, 10, w)],
      ...[side("z", 10, 10, d), side("z", 10 + w, 10, d)],
    ]) {
      expect(kinds.filter((one) => one === "curtain").length).toBeGreaterThan(
        3,
      );
    }
    expect(buildRoom(plan).panes!.length).toBeGreaterThanOrEqual(16);
  });

  it("la galerie fait vingt mètres, et elle a sa niche", () => {
    const { halls } = put("galerie");
    expect(Math.max(...halls.map(({ w }) => w))).toBe(20);
    expect(halls.length).toBeGreaterThan(1);
    const lattice = new Lattice(put("galerie"));
    const [, niche] = halls;
    // (on entre dans la niche sans porte)
    expect(lattice.edge(-1, "x", niche!.x + 1, niche!.z + niche!.d).kind).toBe(
      "none",
    );
  });

  it("aucun bloc n'en traverse un autre, meubles compris", () => {
    for (const { id } of villa.filter(({ stamp }) => stamp.halls.length)) {
      const solid = buildRoom(put(id.slice("manor/".length))).blocks.filter(
        ({ open, hidden }) => !open && !hidden,
      );
      const bad = solid.flatMap((a, i) =>
        solid.slice(i + 1).filter((b) => over(a, b)),
      );
      expect([id, bad]).toEqual([id, []]);
    }
  });
});
