// @ts-expect-error (les types de Node ne sont pas installés)
import { readFileSync } from "node:fs";
import { CASTS, UNDEAD } from "../sim/cast";
import { moveBody, type Body } from "../sim/collide";
import { navIn } from "../sim/nav-in";
import { castRay } from "../sim/ray";
import type { Blueprint, Thing } from "./blueprint";
import { buildRoom, shiftOf } from "./build-room";
import {
  BEASTS,
  EXTRAS,
  MOST_BEASTS,
  MOST_PEOPLE,
  PEOPLE,
  extraIn,
  isExtra,
  thinned,
} from "./extras";
import { extrasOf } from "./extras-at";
import { readKit } from "./kit";
import { Lattice } from "./lattice";
import { modelOf } from "./model";
import { objectOf } from "./objects";
import { placePieces } from "./place-pieces";
import { readBlueprint } from "./read";
import { SAMPLES } from "./samples";
import { MOST_THINGS, settleOwn, settleThing } from "./settle-thing";
import { thingAt } from "./things";

/** Une cour, sans rien */
const YARD: Blueprint = {
  ...{ version: 1, name: "Cour", halls: [], arms: [] },
  ground: { x: 0, z: 0, w: 24, d: 24 },
  spawns: [
    { x: 2, z: 12 },
    { x: 22, z: 12 },
  ],
};
const many = (piece: string, count: number): Thing[] =>
  Array.from({ length: count }, (_, i) => ({
    ...{ piece, x: 1 + 2 * (i % 11), z: 1 + 2 * Math.floor(i / 11) },
  }));
const withThings = (...things: Thing[]): Blueprint => ({ ...YARD, things });
const settling = { magnet: false, turn: null, lift: 0 } as const;

/** Ce que disent les fichiers : la boîte et le poids de chaque maillage */
function inFile(path: string) {
  const file = readFileSync(path) as Uint8Array & {
    readUInt32LE(at: number): number;
  };
  const long = file.readUInt32LE(12);
  const { nodes, meshes, accessors } = JSON.parse(
    new TextDecoder().decode(file.subarray(20, 20 + long)),
  ) as {
    nodes: { name: string; mesh?: number; translation?: number[] }[];
    meshes: {
      primitives: { indices: number; attributes: { POSITION: number } }[];
    }[];
    accessors: { count: number; min: number[]; max: number[] }[];
  };
  return nodes.flatMap(({ name, mesh, translation = [0, 0, 0] }) => {
    if (mesh === undefined) {
      return [];
    }
    const { primitives } = meshes[mesh]!;
    const sides = (end: "min" | "max") =>
      [0, 1, 2].map((k) =>
        Math[end](
          ...primitives.map(
            ({ attributes }) =>
              accessors[attributes.POSITION]![end][k]! + translation[k]!,
          ),
        ),
      );
    return [
      {
        ...{ name, min: sides("min"), max: sides("max") },
        triangles: primitives.reduce(
          (sum, { indices }) => sum + accessors[indices]!.count / 3,
          0,
        ),
      },
    ];
  });
}

describe("la liste des figurants", () => {
  it("six bêtes, et des gens de la troupe, sans les morts-vivants", () => {
    expect([...BEASTS].sort()).toEqual(
      ["chat", "chien", "corbeau", "pigeon", "poule", "rat"].sort(),
    );
    expect(PEOPLE.length).toBeGreaterThan(30);
    expect(PEOPLE.filter((id) => !CASTS.includes(id) || UNDEAD[id])).toEqual(
      [],
    );
    expect(EXTRAS.map(({ id }) => id)).toEqual(
      [...BEASTS, ...PEOPLE].map((id) => `vie/${id}`),
    );
  });

  it("chacun est un objet à poser, de la famille « extras »", () => {
    for (const { id } of EXTRAS) {
      expect([id, objectOf(id)?.family]).toEqual([id, "extras"]);
      expect(isExtra({ piece: id })).toBe(true);
    }
    expect(isExtra({ piece: "poule" })).toBe(false);
    expect(extraIn("vie/licorne")).toBeNull();
    expect(extraIn("vie/lucienne")).toEqual({ kind: "person", id: "lucienne" });
    expect(extraIn("vie/chat")).toEqual({ kind: "beast", id: "chat" });
  });

  it("le poids et la boîte des bêtes sont ceux de leur fichier", () => {
    const parts = inFile("src/assets/kit/vie.glb");
    for (const id of BEASTS) {
      const own = parts.filter(({ name }) => name.startsWith(`${id}_`));
      const { box, triangles } = objectOf(`vie/${id}`)!;
      expect([id, triangles]).toEqual([
        id,
        own.reduce((sum, part) => sum + part.triangles, 0),
      ]);
      [0, 1, 2].forEach((k) => {
        const low = Math.min(...own.map(({ min }) => min[k]!));
        const high = Math.max(...own.map(({ max }) => max[k]!));
        expect([id, k, low - box[k]! > -1e-3, low - box[k]! < 0.02]).toEqual([
          ...[id, k, true, true],
        ]);
        expect([
          ...[id, k, box[k + 3]! - high > -1e-3, box[k + 3]! - high < 0.02],
        ]).toEqual([id, k, true, true]);
      });
    }
  });

  it("le poids et la taille des gens sont ceux de leur fichier", () => {
    for (const id of PEOPLE) {
      const own = inFile(`src/assets/cast/${id}.glb`);
      const { box, triangles } = objectOf(`vie/${id}`)!;
      expect([id, triangles]).toEqual([
        id,
        own.reduce((sum, part) => sum + part.triangles, 0),
      ]);
      const tall = Math.max(...own.map(({ max }) => max[1]!));
      expect([id, Math.abs(tall - box[4]) < 0.01]).toEqual([id, true]);
    }
  });
});

describe("les figurants d'une carte", () => {
  it("dit qui est où, dans l'arène", () => {
    const plan = withThings(
      { piece: "tonneau", x: 3, z: 3 },
      { piece: "vie/chat", x: 5, z: 6, y: 0.5, level: 1, turn: 90, scale: 2 },
      { piece: "vie/lucienne", x: 8, z: 9 },
    );
    const [dx, dz] = shiftOf(new Lattice(plan));
    expect(extrasOf(plan)).toEqual([
      {
        ...{ kind: "beast", id: "chat", x: 5 + dx, y: 4.3, z: 6 + dz },
        ...{ turn: Math.PI / 2, scale: 2 },
      },
      {
        ...{ kind: "person", id: "lucienne", x: 8 + dx, y: 0, z: 9 + dz },
        ...{ turn: 0, scale: 1 },
      },
    ]);
    expect(extrasOf(YARD)).toEqual([]);
    expect(extrasOf(SAMPLES.ressorts)).toEqual([]);
  });

  it("garde les premiers, pas plus qu'il n'en faut", () => {
    const things = [
      ...many("vie/lucienne", 5),
      ...many("vie/poule", 20),
      { piece: "tonneau", x: 9, z: 9 },
      ...many("vie/hana", 5),
      ...many("vie/rat", 9),
    ];
    const kept = thinned(things);
    const count = (piece: string) =>
      kept.filter((one) => one.piece === piece).length;
    expect(count("vie/lucienne") + count("vie/hana")).toBe(MOST_PEOPLE);
    expect(count("vie/hana")).toBe(3);
    expect(count("vie/poule") + count("vie/rat")).toBe(MOST_BEASTS);
    expect(count("tonneau")).toBe(1);
    // (rien de trop : la même liste)
    expect(thinned(kept)).toBe(kept);
  });

  it("une carte lue avec trop de figurants en perd, pas ses meubles", () => {
    const plan = withThings(
      ...many("vie/lucienne", 12),
      ...many("vie/poule", 30),
      { piece: "tonneau", x: 9, z: 9 },
      { piece: "vie/licorne", x: 9, z: 9 },
    );
    const { things = [] } = readBlueprint(JSON.parse(JSON.stringify(plan)))!;
    expect(things).toEqual([
      ...plan.things!.slice(0, MOST_PEOPLE),
      ...plan.things!.slice(12, 12 + MOST_BEASTS),
      plan.things![42],
    ]);
  });
});

describe("poser un figurant", () => {
  const at = { x: 12, z: 20, level: 0 };
  const refused = (plan: Blueprint, piece: string) =>
    settleThing(new Lattice(plan), piece, at, settling).refused;

  it("pas plus de huit personnes, ni de vingt-quatre bêtes", () => {
    const people = withThings(...many("vie/nyx", MOST_PEOPLE));
    expect(refused(people, "vie/lucienne")).toBe("crowd");
    expect(refused(people, "vie/poule")).toBeNull();
    expect(refused(people, "tonneau")).toBeNull();
    const beasts = withThings(...many("vie/rat", MOST_BEASTS));
    expect(refused(beasts, "vie/poule")).toBe("crowd");
    expect(refused(beasts, "vie/lucienne")).toBeNull();
    const some = withThings(...many("vie/nyx", MOST_PEOPLE - 1));
    expect(refused(some, "vie/lucienne")).toBeNull();
  });

  it("on en remplace un par un autre, mais pas un meuble par un de trop", () => {
    const plan = withThings(...many("vie/nyx", MOST_PEOPLE), {
      ...{ piece: "tonneau", x: 12, z: 20 },
    });
    const swap = (own: number) =>
      settleOwn(new Lattice(plan), own, "vie/lucienne", at, settling).refused;
    expect(swap(8)).toBe("crowd");
    expect(swap(0)).toBe("taken");
    const free = settleOwn(
      ...([new Lattice(plan), 0, "vie/lucienne"] as const),
      ...([{ x: 6, z: 20, level: 0 }, settling] as const),
    );
    expect(free.refused).toBeNull();
  });

  it("une carte pleine d'objets le dit d'abord", () => {
    const plan = withThings(...many("sac", MOST_THINGS));
    expect(refused(plan, "vie/lucienne")).toBe("full");
  });

  it("une personne prend sa place, une bête non ; les deux tournent finement", () => {
    const plan = withThings({ piece: "vie/nyx", x: 12, z: 20 });
    expect(refused(plan, "vie/lucienne")).toBe("taken");
    expect(refused(plan, "tonneau")).toBe("taken");
    expect(refused(plan, "vie/poule")).toBeNull();
    const turned = settleThing(
      ...([new Lattice(YARD), "vie/lucienne", at] as const),
      { ...settling, turn: 40 },
    );
    expect(turned.thing.turn).toBe(45);
  });

  it("une bête se pose sur une table", () => {
    const plan = withThings({ piece: "table-jeu", x: 12, z: 20 });
    const { thing, snap } = settleThing(
      ...([new Lattice(plan), "vie/chat", at] as const),
      { ...settling, magnet: true },
    );
    expect([snap, thing.y]).toEqual(["top", 0.9]);
  });

  it("on les touche du doigt", () => {
    const plan = withThings(
      { piece: "vie/lucienne", x: 5, z: 5 },
      { piece: "vie/chien", x: 9, z: 5 },
    );
    const down = (x: number, z: number) =>
      thingAt(plan, { from: [x, 9, z], way: [0, -1, 0] }, 0);
    expect(down(5.1, 5.1)).toBe(0);
    expect(down(9, 5)).toBe(1);
    expect(down(7, 5)).toBeNull();
  });
});

describe("les figurants en jeu", () => {
  const plan = withThings(
    { piece: "vie/lucienne", x: 12, z: 12 },
    ...many("vie/chien", 12),
  );
  const [dx, dz] = shiftOf(new Lattice(plan));
  const { blocks } = buildRoom(plan);
  const [bare, solid] = [buildRoom(YARD).blocks, blocks.filter((b) => b.open)];

  it("une personne arrête les corps, et rien d'autre ; une bête, rien du tout", () => {
    expect(solid).toHaveLength(1);
    expect(blocks.length).toBe(bare.length + 1);
    const [one] = solid;
    expect(one).toMatchObject({ hidden: true, open: true });
    expect(one!.max[1]).toBeGreaterThan(1.6);
    const body: Body = {
      ...{ x: 12 + dx - 2, y: 0, z: 12 + dz, vx: 3, vy: 0, vz: 0 },
      grounded: true,
    };
    for (let i = 0; i < 120; i++) {
      body.vx = 3;
      moveBody(body, blocks, 1 / 60);
    }
    expect(body.x).toBeLessThan(12 + dx - 0.5);
  });

  it("les balles et les regards la traversent", () => {
    const ray = { x: 2 + dx, y: 1.2, z: 12 + dz, dx: 1, dy: 0, dz: 0 };
    const [hit, free] = [blocks, bare].map((all) => castRay(ray, all, [], 60));
    expect(hit?.t).toBe(free?.t);
  });

  it("les bots en font le tour", () => {
    const nav = navIn(buildRoom(plan));
    const [from, to] = [
      { x: 2 + dx, y: 0, z: 12 + dz },
      { x: 22 + dx, y: 0, z: 12 + dz },
    ];
    expect(nav.path(from, to, [])).toBe(true);
    expect(nav.walkable(12 + dx, 12 + dz, 0)).toBe(false);
  });
});

describe("le poids des figurants", () => {
  const file = readFileSync("src/assets/kit/western.glb") as Uint8Array;
  const kit = readKit(new Uint8Array(file).buffer);
  const shown = { level: 0, roofs: true };

  it("compte dans la jauge, leurs triangles exacts", () => {
    const plan = withThings(
      { piece: "vie/lucienne", x: 5, z: 5 },
      { piece: "vie/chat", x: 9, z: 5 },
    );
    const [full, bare] = [plan, YARD].map((one) => modelOf(one, kit, shown));
    expect(full!.triangles - bare!.triangles).toBe(
      objectOf("vie/lucienne")!.triangles + objectOf("vie/chat")!.triangles,
    );
    // (dessinés à part : les mêmes maillages)
    expect(full!.zones).toEqual(bare!.zones);
    expect(full!.extras).toHaveLength(2);
    expect(bare!.extras).toBeUndefined();
  });

  it("ne se soudent pas à la carte, ni pour jouer, ni en maquette", () => {
    const plan = withThings({ piece: "vie/lucienne", x: 5, z: 5 });
    for (const leaves of [true, false]) {
      expect(placePieces(new Lattice(plan), leaves)).toEqual(
        placePieces(new Lattice(YARD), leaves),
      );
    }
  });
});

describe("une bête sur une clôture", () => {
  const plan: Blueprint = {
    ...YARD,
    fences: [{ x: 4, z: 8, along: "x", long: 6 }],
  };
  const put = (piece: string, z: number, magnet = true) =>
    settleThing(
      new Lattice(plan),
      piece,
      { x: 6.3, z, level: 0 },
      {
        ...{ ...settling, magnet },
      },
    );

  it("l'aimant la pose sur la lisse, si le doigt en est tout près", () => {
    const { thing, snap, refused } = put("vie/corbeau", 8.2);
    expect({ snap, refused }).toEqual({ snap: "top", refused: null });
    expect(thing).toMatchObject({ x: 6.3, z: 8, y: 1.05 });
    expect(put("vie/corbeau", 8.6).thing.y).toBeUndefined();
  });

  it("sans l'aimant, ou pour autre chose qu'une bête, on reste au sol", () => {
    expect(put("vie/corbeau", 8.2, false).thing.y).toBeUndefined();
    expect(put("bougie", 8.2).thing.y).toBeUndefined();
  });
});
