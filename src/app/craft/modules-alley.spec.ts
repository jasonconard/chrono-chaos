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
const alley = MODULES.filter(({ id }) => id.startsWith("alley/"));
const short = (id: string) => id.slice("alley/".length);
const moduleOf = (id: string) => alley.find((one) => one.id === `alley/${id}`)!;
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

describe("les salles de Bourbon Alley", () => {
  it("sont quinze, dans l'ordre de la bande", () => {
    expect(alley.map(({ id }) => short(id))).toEqual([
      ...["petite", "grande", "couloir", "angle", "escalier"],
      ...["appartement", "bar", "banque", "hotel", "garage", "cinema"],
      ...["cour", "ruelle", "toit", "cave"],
    ]);
    expect(alley.filter(({ sunk }) => sunk).map(({ id }) => id)).toEqual([
      "alley/cave",
    ]);
  });

  it("ont un nom court et des enseignes qui existent", () => {
    for (const { name, stamp } of alley) {
      expect(name.length, name).toBeLessThanOrEqual(12);
      expect(stamp.signs?.filter(({ image }) => !hasSign(image)) ?? []).toEqual(
        [],
      );
    }
  });

  for (const { id, stamp } of alley.filter((one) => one.stamp.halls.length)) {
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
        /suspension|lustre|applique|reverbere/.test(piece),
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

  it("le bar est derrière un mur de caisses, et il a sa sortie des artistes", () => {
    const plan = put("bar");
    const { works } = buildRoom(plan);
    expect(works!.movers.map(({ kind }) => kind)).toEqual(["secret"]);
    expect(works!.movers[0]!.style).toBe("alley");
    const [shop, bar] = plan.halls;
    expect([shop!.dress, bar!.dress]).toEqual([
      "alley/store",
      "alley/speakeasy",
    ]);
    const pieces = plan.things!.map(({ piece }) => piece);
    for (const one of ["comptoir-bar", "scene", "table-nappe"]) {
      expect(pieces).toContain(`alley/${one}`);
    }
    // (deux façons d'entrer : la boutique, et la porte de derrière)
    const lattice = new Lattice(plan);
    expect(lattice.edge(0, "z", bar!.x + bar!.w, bar!.z + 7).kind).toBe("door");
  });

  it("la banque a deux étages, ses guichets et deux entrées dans son coffre", () => {
    const plan = put("banque");
    const lattice = new Lattice(plan);
    expect(plan.halls[0]!.tall).toBe(2);
    expect(plan.flights).toHaveLength(1);
    expect(lattice.edge(0, "x", 14, 14).kind).toBe("bars");
    expect(lattice.edge(1, "x", 14, 14).kind).toBe("rail");
    // (la porte ronde est ouverte, à côté du passage)
    const pieces = plan.things!.map(({ piece }) => piece);
    expect(pieces).toContain("alley/porte-coffre");
    expect(pieces).toContain("alley/etagere-lingots");
    const vault = plan.halls.length - 1;
    const doors = [11, 12, 13, 14, 15, 16, 17, 18, 19]
      .map((j) => lattice.edge(0, "z", plan.halls[vault]!.x, j).kind)
      .filter((kind) => kind !== "wall");
    expect(new Set(doors).size).toBeGreaterThan(0);
    expect(doors).toHaveLength(4);
  });

  it("l'hôtel a trois chambres sur son couloir", () => {
    const plan = put("hotel");
    const up = plan.halls.filter(({ level }) => level === 1);
    expect(up).toHaveLength(4);
    const beds = plan.things!.filter(({ piece }) => piece === "alley/lit");
    expect(beds).toHaveLength(3);
  });

  it("le garage a sa mezzanine et le cinéma son balcon", () => {
    for (const id of ["garage", "cinema"]) {
      const plan = put(id);
      expect(plan.halls[0]!.tall, id).toBe(2);
      expect(plan.halls.filter(({ level }) => level === 1)).toHaveLength(1);
      expect(plan.flights!.length, id).toBeGreaterThan(0);
    }
    // (une salle en longueur)
    const [long] = put("cinema").halls;
    expect(long!.d).toBeGreaterThan(long!.w);
  });

  it("la ruelle fait six mètres, et son escalier monte au toit", () => {
    const plan = put("ruelle");
    const [lane] = plan.halls;
    expect([lane!.dress, lane!.w]).toEqual(["alley/lane", 6]);
    const roofs = new Lattice(plan).halls.filter(({ roof }) => roof);
    expect(roofs.map(({ level }) => level)).toEqual([1]);
  });

  it("le toit a un repli à chaque bout", () => {
    const plan = put("toit");
    const pieces = plan.things!.map(({ piece }) => piece);
    for (const one of ["verriere", "mitrons", "chateau-eau"]) {
      expect(pieces).toContain(`alley/${one}`);
    }
    const lattice = new Lattice(plan);
    const open = (i: number) =>
      Array.from({ length: 9 }, (_, k) => lattice.edge(0, "z", i, 10 + k).kind);
    for (const i of [10, 24]) {
      expect(open(i).filter((kind) => kind === "none")).toHaveLength(2);
      expect(open(i)).toContain("parapet");
    }
  });

  it("aucun bloc n'en traverse un autre, meubles compris", () => {
    for (const { id } of alley.filter(({ stamp }) => stamp.halls.length)) {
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
