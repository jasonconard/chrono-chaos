// @ts-expect-error (les types de Node ne sont pas installés)
import { readFileSync } from "node:fs";
import { SIDES, type Side } from "../../craft/blueprint";
import { CLIFF } from "../../craft/rims";
import type { Edges } from "../desert";
import { propOf } from "../horizon";
import { type Model, readFar } from "../horizon-file";
import { type Spot, layOut } from "../horizon-layout";
import { Site } from "../horizon-site";
import { groundOf } from "./ground";
import { CURB, LOW, Lot, PIT, ROADS, WALK } from "./lot";
import { inSight } from "./sight";

const file = readFar(
  new Uint8Array(readFileSync("src/assets/horizons/tower.glb") as Uint8Array)
    .buffer,
);
const props = new Map(
  [...file.models].map(([name, model]) => [name, propOf(model)]),
);
const edges = (w: number, d = w): Edges => ({
  ...{ left: -w / 2, right: w / 2, back: -d / 2, front: d / 2 },
});
const CASES = [edges(20), edges(80), edges(80, 20), edges(26, 60)].flatMap(
  (size) =>
    ([[], ["s"], ["n", "e"], SIDES] as const).map(
      (open: readonly Side[]) => new Site("avenue", size, open),
    ),
);
const plain = new Site("avenue", edges(40), []);
const holed = new Site("avenue", edges(40), ["e"]);
const [w, s, e] = [ROADS.w, ROADS.s, ROADS.e];

/** L'emprise au sol d'un objet posé, à 1,5 m de haut au moins */
function feet({ name, x, z, turn }: Spot): Edges {
  const { places } = file.models.get(name)!;
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  const [xs, zs]: [number[], number[]] = [[], []];
  for (let i = 0; i < places.length; i += 3) {
    if (places[i + 1]! > 1.5) {
      const [u, v] = [places[i]!, places[i + 2]!];
      xs.push(x + u * cos + v * sin);
      zs.push(z - u * sin + v * cos);
    }
  }
  return {
    ...{ left: Math.min(...xs), right: Math.max(...xs) },
    ...{ back: Math.min(...zs), front: Math.max(...zs) },
  };
}
const meet = (a: Edges, b: Edges, gap = 0): boolean =>
  a.left < b.right - gap &&
  b.left < a.right - gap &&
  a.back < b.front - gap &&
  b.back < a.front - gap;
const built = (site: Site) =>
  layOut(site, props).filter(({ name }) =>
    /^(bas|mi|haut|enseigne)\d/.test(name),
  );

/** Les hauteurs de ce qui couvre ce point, vu d'en haut */
function levels(
  places: ArrayLike<number>,
  px: number,
  pz: number,
): readonly number[] {
  const found: number[] = [];
  for (let i = 0; i < places.length; i += 9) {
    const [a, b, c] = [0, 3, 6].map(
      (k) => [places[i + k]!, places[i + k + 2]!] as const,
    ) as [...[number, number][]] as [
      ...[[number, number], [number, number], [number, number]],
    ];
    const side = (p: readonly number[], q: readonly number[]) =>
      (q[0]! - p[0]!) * (pz - p[1]!) - (q[1]! - p[1]!) * (px - p[0]!);
    const turns = [side(a, b), side(b, c), side(c, a)];
    if (turns.every((t) => t > 0) || turns.every((t) => t < 0)) {
      found.push(places[i + 1]!);
    }
  }
  return found;
}
/** Tout ce qui est à plat ou debout dans la rue, sans les objets */
function surfaces(site: Site): number[] {
  const { roads, tiles } = groundOf(site, file.models);
  const flat: number[] = [];
  roads.index.forEach((k) =>
    flat.push(...roads.places.slice(3 * k, 3 * k + 3)),
  );
  return [...flat, ...tiles.places];
}

describe("la rue autour d'une carte", () => {
  it("a son avenue au sud, plus large que les trois rues", () => {
    expect(ROADS.s).toBeGreaterThanOrEqual(12);
    for (const side of ["n", "w", "e"] as const) {
      expect(ROADS[side]).toBeLessThan(ROADS.s - 4);
    }
  });

  it("met un trottoir, la chaussée, puis un trottoir de chaque côté", () => {
    const flat = surfaces(plain);
    const at = (x: number, z: number) => Math.max(...levels(flat, x, z));
    const road = 20 + CURB;
    for (const [x, z, wide] of [
      ...([
        [0.3, 1, s],
        [1, 0.3, e],
        [-1, 0.3, w],
      ] as const),
    ]) {
      const along = (out: number) =>
        at(x === 0.3 ? 0.3 : x * out, z === 0.3 ? 0.3 : z * out);
      expect(along(20 + CURB / 2)).toBeCloseTo(0, 5);
      expect(along(road + wide * 0.3)).toBeLessThan(LOW + 0.1);
      expect(along(road + wide + WALK / 2)).toBeCloseTo(0, 5);
    }
  });

  it("n'a ni trou ni sol en double, de la carte au pied des façades", () => {
    for (const site of [plain, holed]) {
      const flat = surfaces(site);
      const { roads } = groundOf(site, file.models);
      expect(roads.index.length % 3).toBe(0);
      for (let x = -44.3; x < 45; x += 2.7) {
        for (let z = -43.6; z < 45; z += 2.7) {
          if (Math.max(Math.abs(x), Math.abs(z)) > 20.1) {
            const all = levels(flat, x, z).filter(
              (y) => y > -CLIFF - 1 && y < 0.1,
            );
            // (un trait de peinture est posé 4 cm au-dessus de la chaussée)
            const soils = all.filter((y) => Math.abs(y - LOW - 0.04) > 1e-6);
            expect(soils.length, `${x} ${z}`).toBe(1);
          }
        }
      }
    }
  });

  it("creuse une fosse de chantier du côté d'un vide, et nulle part ailleurs", () => {
    const flat = surfaces(holed);
    for (const z of [-19, 0.3, 19]) {
      for (const x of [20.4, 20.7 + PIT / 2, 19.6 + PIT]) {
        expect(levels(flat, x, z)).toContain(-CLIFF);
      }
      expect(levels(flat, 20.4 + PIT, z)).toContain(0);
    }
    expect(levels(flat, 0.3, 20.4)).toEqual([0]);
    expect(levels(flat, 30, 20.4)).toEqual([0]);
    expect(
      Math.min(...surfaces(plain).filter((_, i) => i % 3 === 1)),
    ).toBeCloseTo(LOW, 5);
    expect(layOut(holed, props).some(({ name }) => name === "potence")).toBe(
      true,
    );
    expect(layOut(plain, props).some(({ name }) => name === "potence")).toBe(
      false,
    );
  });

  it("serre des immeubles tout autour, sans en mettre un dans un autre", () => {
    for (const site of CASES) {
      const all = built(site);
      const boxes = all.map(feet);
      boxes.forEach((one, i) =>
        boxes.slice(i + 1).forEach((two, j) => {
          const names = `${all[i]!.name}+${all[i + 1 + j]!.name}`;
          expect(meet(one, two, 0.01), names).toBe(false);
        }),
      );
      // En face de chaque côté, le premier est juste derrière le trottoir
      const lot = new Lot(site);
      for (const side of SIDES) {
        const { edges: map } = site;
        const near = Math.min(
          ...boxes.map(({ left, right, back, front }) => {
            const [across, along] = [
              left < map.right && right > map.left,
              back < map.front && front > map.back,
            ];
            return {
              n: across && front < 0 ? map.back - front : Infinity,
              s: across && back > 0 ? back - map.front : Infinity,
              w: along && right < 0 ? map.left - right : Infinity,
              e: along && left > 0 ? left - map.right : Infinity,
            }[side];
          }),
        );
        const front = lot.gap(side) + ROADS[side] + WALK;
        expect(near, side).toBeGreaterThanOrEqual(front);
        const here = `${side} ${site.edges.right * 2} ${site.edges.front * 2} ${site.open}`;
        expect(near, here).toBeLessThan(front + 4);
      }
    }
  });

  it("laisse les rues libres : aucun immeuble dessus, et des autos seulement là", () => {
    for (const site of CASES) {
      const { outer, inner } = new Lot(site);
      const roads: Edges[] = [
        { left: -90, right: 90, back: outer.back, front: inner.back },
        { left: -90, right: 90, back: inner.front, front: outer.front },
        { left: outer.left, right: inner.left, back: -90, front: 90 },
        { left: inner.right, right: outer.right, back: -90, front: 90 },
      ];
      const all = layOut(site, props);
      for (const spot of built(site)) {
        const box = feet(spot);
        const far = Math.hypot(spot.x, spot.z) > 95;
        const hits = roads.filter((road) => meet(box, road));
        expect(far || hits.length === 0, spot.name).toBe(true);
      }
      const cars = all.filter(({ name }) => name.startsWith("auto"));
      expect(cars.length).toBeGreaterThan(5);
      for (const { x, z, y } of cars) {
        const own = { left: x - 1, right: x + 1, back: z - 1, front: z + 1 };
        expect(roads.some((road) => meet(own, road, 1.9))).toBe(true);
        expect(y).toBe(LOW);
      }
      const boxes = cars.map(feetOf);
      boxes.forEach((one, i) =>
        expect(boxes.slice(i + 1).some((two) => meet(one, two))).toBe(false),
      );
    }
  });
});

/** Une auto est trop basse pour `feet` */
function feetOf({ name, x, z, turn }: Spot): Edges {
  const { box } = props.get(name)!;
  const lying = Math.abs(Math.sin(turn)) > 0.5;
  const [u, v] = lying ? [box.front, box.right] : [box.right, box.front];
  return { left: x - u, right: x + u, back: z - v, front: z + v };
}

describe("ce qu'on ne voit jamais d'une rue", () => {
  const face = (...places: number[]): Model => ({
    places: new Float32Array(places),
    uvs: new Uint16Array(6).map((_, i) => i),
    tints: new Uint8Array(12).fill(200),
  });
  const map = edges(20);

  it("n'est pas dessiné : le dos d'un immeuble, son toit", () => {
    const front = face(-5, 0, -30, 5, 0, -30, 5, 40, -30);
    const back = face(5, 0, -45, -5, 0, -45, -5, 40, -45);
    const roof = face(-5, 60, -30, 5, 60, -30, 5, 60, -45);
    expect(inSight(front, map).places).toEqual(front.places);
    expect(inSight(front, map).uvs).toEqual(front.uvs);
    expect(inSight(back, map).places).toHaveLength(0);
    expect(inSight(roof, map).places).toHaveLength(0);
    // (un toit bas se voit du haut de la carte)
    const low = face(-5, 5, -30, 5, 5, -30, 5, 5, -45);
    expect(inSight(low, map).places).toHaveLength(9);
  });

  it("ni ce qui est sous terre", () => {
    const deep = face(-5, -20, -30, 5, -20, -30, 5, -1, -30);
    expect(inSight(deep, map).places).toHaveLength(0);
    // (sauf dans la fosse : elle, on y tombe)
    expect(inSight(deep, map, true).places).toHaveLength(9);
  });
});
