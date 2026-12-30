import type { Block } from "../sim/room";
import { fillPoints } from "./auto";
import type { Blueprint } from "./blueprint";
import { buildRoom } from "./build-room";
import { inspect } from "./check";
import { DRESSES } from "./dresses";
import { Lattice } from "./lattice";
import { hangs } from "./lots";
import { MODULES } from "./modules";
import { objectOf } from "./objects";
import { blockedBy } from "./obstacles";
import { SHAPES } from "./shapes";
import { hasSign } from "./sheets";
import { place } from "./stamp";
import { ridersOf } from "./things";

const BARE: Blueprint = {
  ...{ version: 1, name: "essai", halls: [], spawns: [], arms: [] },
  ground: { x: 0, z: 0, w: 48, d: 48 },
};
const karaoke = MODULES.filter(({ id }) => id.startsWith("karaoke/"));
const short = (id: string) => id.slice("karaoke/".length);
const moduleOf = (id: string) =>
  karaoke.find((one) => one.id === `karaoke/${id}`)!;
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

describe("les salles de Karaoké-chō", () => {
  it("sont dix-huit, dans l'ordre de la bande", () => {
    expect(karaoke.map(({ id }) => short(id))).toEqual([
      ...["petite", "grande", "couloir", "angle", "escalier"],
      ...["jeux", "ramen", "sushis", "bar", "superette", "salons", "scene"],
      ...["capsules", "bains", "cour", "ruelle", "toit", "cave"],
    ]);
    expect(karaoke.filter(({ sunk }) => sunk).map(({ id }) => id)).toEqual([
      "karaoke/cave",
    ]);
  });

  it("ont un nom court et des enseignes qui existent", () => {
    for (const { name, stamp } of karaoke) {
      expect(name.length, name).toBeLessThanOrEqual(12);
      expect(stamp.signs?.filter(({ image }) => !hasSign(image)) ?? []).toEqual(
        [],
      );
    }
  });

  for (const { id, stamp } of karaoke.filter((one) => one.stamp.halls.length)) {
    it(`${short(id)} : ses meubles ne se touchent pas, et ce qui pend a son mur`, () => {
      const plan = put(short(id));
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

    it(`${short(id)} : on y entre à pied, on en ressort, et rien ne bloque`, () => {
      const { plan, lonely } = fillPoints(put(short(id)));
      expect(lonely).toEqual([]);
      const kinds = inspect(plan).faults.map(({ kind }) => kind);
      const bad = ["broken", "blocked", "idle", "pit", "lost", "cramped"];
      expect(kinds.filter((kind) => bad.includes(kind))).toEqual([]);
    });

    it(`${short(id)} : chaque salle fermée a sa lampe`, () => {
      const lit = (stamp.things ?? []).filter(({ piece }) =>
        /plafonnier|lanterne|lampion|boule|neon-(rose|bleu|vert)|lampadaire/.test(
          piece,
        ),
      );
      for (const { x, z, w, d, level = 0, tall = 1, dress } of stamp.halls) {
        if (DRESSES[dress]!.outside) {
          continue;
        }
        const mine = lit.filter((one) => {
          const at = (one.level ?? 0) + Math.floor((one.y ?? 0) / 3.8);
          const here = one.x > x && one.x < x + w && one.z > z && one.z < z + d;
          return here && at >= level && at < level + tall;
        });
        expect(mine.length, `${dress} ${x} ${z}`).toBeGreaterThan(0);
      }
    });
  }

  it("deux escaliers montent à la piste de danse et au balcon de la scène", () => {
    for (const id of ["jeux", "scene"]) {
      const plan = put(id);
      expect(plan.flights, id).toHaveLength(2);
      expect(plan.halls.some(({ level }) => level === 1)).toBe(true);
    }
  });

  it("quatre salons de velours sur un couloir ouvert aux deux bouts", () => {
    const plan = put("salons");
    expect(plan.halls).toHaveLength(5);
    const lattice = new Lattice(plan);
    for (const i of [10, 20]) {
      expect(lattice.edge(0, "z", i, 14).kind).toBe("swing");
    }
  });

  it("la ruelle fait six mètres, et son escalier monte au toit", () => {
    const plan = put("ruelle");
    const [lane] = plan.halls;
    expect([lane!.dress, lane!.w]).toEqual(["karaoke/lane", 6]);
    const roofs = new Lattice(plan).halls.filter(({ roof }) => roof);
    expect(roofs.map(({ level }) => level)).toEqual([1]);
  });

  it("aucun bloc n'en traverse un autre, meubles compris", () => {
    for (const { id } of karaoke.filter(({ stamp }) => stamp.halls.length)) {
      const solid = buildRoom(put(short(id))).blocks.filter(
        ({ open, hidden }) => !open && !hidden,
      );
      const bad = solid.flatMap((a, i) =>
        solid.slice(i + 1).filter((b) => over(a, b)),
      );
      expect([id, bad]).toEqual([id, []]);
    }
  });
});
