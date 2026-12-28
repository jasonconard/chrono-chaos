import { STRIDE } from "./bake";
import { type Blueprint, type Hall, type Thing } from "./blueprint";
import { breaks } from "./breakables";
import { isExtra } from "./extras";
import { shiftOf } from "./build-room";
import { kitOnDisk } from "./kit-on-disk";
import { Lattice } from "./lattice";
import {
  Nearby,
  Veil,
  changesOf,
  latticeFor,
  orderOf,
  sameShell,
} from "./retouch";
import { SAMPLES } from "./samples";
import { addThing, moveThing, removeThing, ridersOf } from "./things";
import { type Baked, type Job, work } from "./workshop";

const kit = kitOnDisk();
/** Combien de triangles de ce morceau se voient encore */
const seen = (index: Uint32Array) => {
  let found = 0;
  for (let k = 0; k < index.length; k += 3) {
    const [a, b, c] = [index[k], index[k + 1], index[k + 2]];
    found += a !== b && b !== c && c !== a ? 1 : 0;
  }
  return found;
};

const room: Hall = { x: 2, z: 2, w: 8, d: 6, dress: "saloon" };
const things: readonly Thing[] = [
  { piece: "comptoir", x: 6, z: 5 },
  { piece: "chat", x: 5.4, z: 5, y: 1.16 },
  { piece: "tonneau", x: 9, z: 3 },
];
const plan: Blueprint = {
  ...{ version: 1, name: "Essai", halls: [room], things, signs: [] },
  ...{ ground: { x: 0, z: 0, w: 16, d: 12 }, spawns: [], arms: [] },
};

describe("ce qui a changé entre deux cartes", () => {
  it("ajouter ne fait rien disparaître", () => {
    const sack = { piece: "sac", x: 3, z: 3 };
    const next = addThing(plan, sack).plan;
    expect(changesOf(plan, next)).toEqual({ gone: [], fresh: [sack] });
  });

  it("déplacer ou tourner emporte ce qui est dessus, et rien d'autre", () => {
    const at = { ...things[0]!, x: 7 };
    const next = moveThing(plan, 0, at);
    const { gone, fresh } = changesOf(plan, next);
    expect(gone).toEqual([0, 1]);
    expect(fresh).toEqual([at, next.things![1]]);
    const turned = moveThing(plan, 2, { ...things[2]!, turn: 90 });
    expect(changesOf(plan, turned).gone).toEqual([2]);
  });

  it("remplacer et supprimer", () => {
    const crate = { piece: "sac", x: 9, z: 3 };
    expect(changesOf(plan, moveThing(plan, 2, crate))).toEqual({
      ...{ gone: [2], fresh: [crate] },
    });
    // (les rangs sont ceux d'avant : ils désignent les triangles déjà soudés)
    const without = removeThing(plan, 0);
    expect(changesOf(plan, without)).toEqual({ gone: [0, 1], fresh: [] });
  });

  it("défaire ramène tout", () => {
    const next = moveThing(plan, 2, { ...things[2]!, x: 8 });
    expect(changesOf(next, plan)).toEqual({ gone: [2], fresh: [things[2]] });
    expect(changesOf(plan, plan)).toEqual({ gone: [], fresh: [] });
    expect(changesOf(plan, { ...plan })).toEqual({ gone: [], fresh: [] });
  });

  it("marche sans aucun objet", () => {
    const bare = { ...plan, things: undefined };
    expect(changesOf(plan, bare).gone).toEqual([0, 1, 2]);
    expect(changesOf(bare, plan).fresh).toEqual(things);
  });
});

describe("la même coquille", () => {
  it("ne regarde ni les objets, ni les points de jeu, ni ce qui se casse", () => {
    const moved = moveThing(plan, 0, things[0]!);
    expect(sameShell(plan, moved)).toBe(true);
    const spawns = [{ x: 3, z: 3 }];
    expect(sameShell(plan, { ...plan, spawns, name: "Autre" })).toBe(true);
  });

  it("change avec une salle, le terrain, un escalier, une enseigne ou l'heure", () => {
    const others: Partial<Blueprint>[] = [
      { halls: [{ ...room, w: 7 }] },
      { ground: { x: 0, z: 0, w: 20, d: 12 } },
      { flights: [{ x: 4, z: 1, to: "n" }] },
      { signs: undefined },
      { mood: { hour: "night" } },
    ];
    for (const other of others) {
      expect(sameShell(plan, { ...plan, ...other })).toBe(false);
    }
  });
});

const bake = (plan: Blueprint): Baked["made"] =>
  work({ type: "assemble", plan, kit } satisfies Job, () => 0)[0] as never;

describe("cacher un objet soudé", () => {
  it.each(Object.entries(SAMPLES))(
    "retire exactement ses triangles : %s",
    (_, plan) => {
      const { zones, shade } = bake(plan);
      // Chacun est quelque part, et une seule fois, sauf ce qui se casse ou qui vit
      const owned = zones.flatMap(({ spans }) =>
        Array.from(spans).filter((_, k) => k % 3 === 0),
      );
      expect(owned.sort((a, b) => a - b)).toEqual(
        plan.things!.flatMap((thing, k) =>
          breaks(thing) || isExtra(thing) ? [] : [k],
        ),
      );
      for (const zone of [...zones, shade]) {
        const { index, spans } = zone;
        const before = index.slice();
        const total = seen(before);
        const veil = new Veil(zone);
        const ranks = new Set(spans.filter((_, k) => k % 3 === 0));
        for (const rank of ranks) {
          const touched: number[] = [];
          veil.hide(new Set([rank]), (...one) => touched.push(rank, ...one));
          expect(touched).toEqual(
            Array.from(spans).filter((_, k) => spans[k - (k % 3)] === rank),
          );
          // Les siens ont tous disparu, les autres n'ont pas bougé
          let own = 0;
          const rest = veil.index.slice();
          for (let k = 0; k < touched.length; k += 3) {
            const [from, to] = [
              touched[k + 1]!,
              touched[k + 1]! + touched[k + 2]!,
            ];
            expect(seen(veil.index.subarray(from, to))).toBe(0);
            own += seen(before.subarray(from, to));
            rest.set(before.subarray(from, to), from);
          }
          expect(own).toBeGreaterThan(0);
          expect(seen(veil.index)).toBe(total - own);
          expect(rest).toEqual(before);
          veil.hide(new Set(), () => undefined);
        }
        // Tout revient à l'octet près, et l'original n'a jamais bougé
        expect(veil.index).toEqual(before);
        expect(index).toEqual(before);
      }
    },
  );

  it("n'envoie que ce qui change", () => {
    const zone = {
      index: Uint32Array.from({ length: 12 }, (_, k) => k),
      spans: new Uint32Array([4, 3, 3, 5, 6, 6]),
    };
    const veil = new Veil(zone);
    const sent: number[][] = [];
    const hide = (...ranks: number[]) => {
      sent.length = 0;
      veil.hide(new Set(ranks), (...one) => sent.push(one));
      return sent;
    };
    expect(hide(9)).toEqual([]);
    expect(veil.index).toBe(zone.index);
    expect(hide(4)).toEqual([[3, 3]]);
    expect(hide(4)).toEqual([]);
    expect(hide(5)).toEqual([
      [3, 3],
      [6, 6],
    ]);
    expect([...veil.index]).toEqual([0, 1, 2, 3, 4, 5, 6, 6, 6, 6, 6, 6]);
  });
});

describe("l'ordre des carrés à remplacer", () => {
  it("commence là où l'on vient de toucher", () => {
    const squares = ["-2,0", "0,0", "ombre", "1,0", "3,3"];
    expect(orderOf(squares, [{ x: 20, z: 5 }])).toEqual([
      ...["1,0", "0,0", "ombre", "-2,0", "3,3"],
    ]);
    // (rien n'a changé, par exemple au chargement : tous y passent quand même)
    expect(orderOf(squares, []).sort()).toEqual([...squares].sort());
  });
});

describe("l'ombre d'une carte", () => {
  it("vient aussi des blocs, dont les faces regardent dehors", () => {
    const { blocks, shade } = bake({ ...plan, things: [] });
    const { places, index, spans } = shade;
    expect(spans).toHaveLength(0);
    const solid = blocks.filter(({ open, edge }) => !open && !edge);
    expect(index.length).toBeGreaterThanOrEqual(36 * solid.length);
    // Le volume compté par les faces : positif si elles sont dans le bon sens
    let volume = 0;
    for (let k = index.length - 36 * solid.length; k < index.length; k += 3) {
      const [a, b, c] = [0, 1, 2].map((n) =>
        places.subarray(3 * index[k + n]!, 3 * index[k + n]! + 3),
      ) as [Float32Array, Float32Array, Float32Array];
      volume +=
        (a[0]! * (b[1]! * c[2]! - b[2]! * c[1]!) +
          a[1]! * (b[2]! * c[0]! - b[0]! * c[2]!) +
          a[2]! * (b[0]! * c[1]! - b[1]! * c[0]!)) /
        6;
    }
    // (une rampe est la moitié de sa boîte)
    const wanted = solid.reduce(
      (sum, { min, max, rise }) =>
        sum +
        ((max[0] - min[0]) * (max[1] - min[1]) * (max[2] - min[2])) /
          (rise ? 2 : 1),
      0,
    );
    expect(solid.some(({ rise }) => rise)).toBe(true);
    // (un mur entre un peu chez son voisin : jamais moins, et à peine plus)
    expect(volume / wanted).toBeGreaterThan(0.999);
    expect(volume / wanted).toBeLessThan(1.05);
  });

  it("celle d'un meuble en salle s'en va avec lui", () => {
    const { shade } = bake(plan);
    const ranks = new Set(shade.spans.filter((_, k) => k % 3 === 0));
    // (le chat se traverse : au fond d'une salle, il n'a pas d'ombre)
    expect([...ranks].sort()).toEqual([0, 2]);
    expect(ridersOf(plan, 0)).toEqual([1]);
    // Dehors, si
    const out = { ...plan, things: [{ piece: "chat", x: 13, z: 9 }] };
    expect([...bake(out).shade.spans.filter((_, k) => k % 3 === 0)]).toEqual([
      0,
    ]);
  });
});

describe("la lumière d'un objet qu'on vient de poser", () => {
  /** Deux salles côte à côte : tout le sol de la première est éclairé, l'autre est noire */
  const lattice = new Lattice({
    ...plan,
    halls: [
      { ...room, x: 0, w: 4, z: 0, d: 4 },
      { ...room, x: 4, w: 4, z: 0, d: 4 },
    ],
  });
  const spots = [
    ...[0.5, 1.5, 2.5, 3.5].map((x) => ({ x, n: [0, 1, 0], lit: 1 })),
    ...[4.5, 5.5, 6.5, 7.5].map((x) => ({ x, n: [0, 1, 0], lit: 0 })),
    // L'autre face du mur, en plein soleil
    { x: 4.02, n: [-1, 0, 0], lit: 9 },
  ];
  const [dx, dz] = [-8, -6];
  const light = new Float32Array(STRIDE * spots.length);
  spots.forEach(({ lit }, i) => light.set([lit, lit], STRIDE * i));
  const nearby = new Nearby(
    lattice,
    {
      count: spots.length,
      places: Float32Array.from(spots.flatMap(({ x }) => [x + dx, 0.03, dz])),
      normals: Float32Array.from(spots.flatMap(({ n }) => n)),
      coarse: new Uint8Array(spots.length),
    },
    light,
  );
  const at = (x: number, y = 0.5) => {
    const out = new Float32Array(STRIDE);
    nearby.at(x + dx, y, dz, out);
    return out[1]!;
  };

  it("est celle de sa salle, jamais celle d'à côté", () => {
    expect(at(1)).toBeCloseTo(1);
    expect(at(3.7)).toBeCloseTo(1);
    expect(at(4.3)).toBe(0);
    expect(at(7)).toBe(0);
  });

  it("se trouve plus loin s'il n'y a rien tout près", () => {
    expect(at(1, 3)).toBeCloseTo(1);
  });

  it("est celle du plein air, hors de la carte", () => {
    const out = new Float32Array(STRIDE).fill(7);
    nearby.at(90, 1, 90, out);
    expect([...out]).toEqual([1, 0, 0, 0, 0, 1, 1, 1, 0]);
  });

  it("gardent la même grille tant que les salles ne changent pas", () => {
    const { moyenne: plan } = SAMPLES;
    const first = latticeFor(plan, null);
    expect(latticeFor(plan, first)).toBe(first);
    let last = first;
    for (let i = 0; i < 3; i++) {
      const next = { ...plan, things: plan.things!.slice(i + 1) };
      last = latticeFor(next, last);
      expect(last.plan).toBe(next);
      expect(last.halls).toBe(first.halls);
      // (elles ne s'enfilent pas l'une sur l'autre)
      expect(Object.getPrototypeOf(last)).toBe(first);
    }
    const larger = { ...plan, halls: plan.halls.slice(1) };
    expect(latticeFor(larger, last).halls).not.toBe(first.halls);
  });

  it("est celle de l'étage d'un bâtiment, et de lui seul", () => {
    const house = { id: "saloon", x: 2, z: 2 };
    const ground = { x: 0, z: 0, w: 24, d: 20 };
    const inn: Blueprint = { ...plan, ...{ halls: [], ground } };
    const lattice = new Lattice({ ...inn, houses: [house] });
    const [dx, dz] = shiftOf(lattice);
    const spot = (x: number, y: number, z: number) => [x + dx, y, z + dz];
    const light = new Float32Array(3 * STRIDE);
    light.set([0, 1], 0);
    light.set([0, 5], STRIDE);
    light.set([0, 9], 2 * STRIDE);
    const nearby = new Nearby(
      lattice,
      {
        ...{ count: 3, coarse: new Uint8Array(3) },
        places: Float32Array.from([
          ...spot(8, 3.83, 8),
          ...spot(8, 0.23, 8),
          ...spot(16, 0.03, 8),
        ]),
        normals: Float32Array.from([0, 1, 0, 0, 1, 0, 0, 1, 0]),
      },
      light,
    );
    const at = (x: number, y: number) => {
      const out = new Float32Array(STRIDE);
      nearby.at(...(spot(x, y, 8) as [number, number, number]), out);
      return out[1];
    };
    expect(at(8, 4.4)).toBeGreaterThan(0.9);
    expect(at(8, 4.4)).toBeLessThan(1.6);
    expect(at(14, 0.8)).toBeCloseTo(5);
    expect(at(16, 0.8)).toBeCloseTo(9);
  });
});
