// @ts-expect-error (les types de Node ne sont pas installés)
import { readFileSync } from "node:fs";
import { float } from "three/tsl";
import {
  type BufferGeometry,
  type EventDispatcher,
  type Material,
  type Mesh,
  Texture,
} from "three/webgpu";
import { HORIZONS, type Horizon, SIDES, type Side } from "../craft/blueprint";
import { CLIFF, scarpAt, sheer } from "../craft/rims";
import { type Edges, desert, mesas } from "./desert";
import { type Horizon as View, farFile, horizonOf, propOf } from "./horizon";
import { readFar } from "./horizon-file";
import { type Props, LIMIT, layOut } from "./horizon-layout";
import { STREET, Site } from "./horizon-site";

const FARS = HORIZONS.filter((era) => era !== "town");
const load = async (era: Horizon): Promise<ArrayBuffer> =>
  new Uint8Array(readFileSync(`src/${farFile(era)}`) as Uint8Array).buffer;

/** Une carte de cette taille, son milieu au milieu du monde */
const edges = (w: number, d = w): Edges => ({
  ...{ left: -w / 2, right: w / 2, back: -d / 2, front: d / 2 },
});
const SIZES = [edges(20), edges(80), edges(80, 20), edges(26, 60)];
const OPENS: readonly (readonly Side[])[] = [[], ["s"], ["n", "e"], SIDES];
const CASES = SIZES.flatMap((size) =>
  OPENS.map((open) => [size, open] as const),
);

const meshes = ({ root }: View) => root.children as Mesh<BufferGeometry>[];
/** Les sommets, trois par triangle */
function corners({ geometry }: Mesh<BufferGeometry>): Float32Array {
  const flat = geometry.index ? geometry.toNonIndexed() : geometry;
  return flat.getAttribute("position").array as Float32Array;
}
const triangles = (mesh: Mesh<BufferGeometry>) => corners(mesh).length / 9;

/** Appelle `see` avec le milieu de chaque triangle, et ses trois sommets */
function each(
  places: Float32Array,
  see: (x: number, y: number, z: number, at: number) => void,
): void {
  for (let i = 0; i < places.length; i += 9) {
    const mean = (k: number) =>
      (places[i + k]! + places[i + k + 3]! + places[i + k + 6]!) / 3;
    see(mean(0), mean(1), mean(2), i);
  }
}

describe("le lointain d'une carte", () => {
  beforeEach(() => {
    vi.stubGlobal("createImageBitmap", async () => ({ close: vi.fn() }));
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("laisse la carte libre, quelle que soit sa taille", async () => {
    for (const era of FARS) {
      for (const [size, open] of CASES) {
        const [earth, things] = meshes(await horizonOf(era, size, open, load));
        const { left, right, back, front } = size;
        let inside = 0;
        const places = corners(things!);
        for (let i = 0; i < places.length; i += 3) {
          const [x, y, z] = [places[i]!, places[i + 1]!, places[i + 2]!];
          const over = x > left && x < right && z > back && z < front;
          // (la rue passe sous le toit de la tour)
          inside += over && (era !== "tower" || y > STREET + 1) ? 1 : 0;
        }
        expect(inside, `${era} ${right * 2} ${open}`).toBe(0);
        each(corners(earth!), (x, _, z) => {
          inside += x > left && x < right && z > back && z < front ? 1 : 0;
        });
        expect(inside, `sol ${era}`).toBe(0);
      }
    }
  });

  it("tient en deux appels de dessin et 15 000 triangles, au plus grand", async () => {
    for (const era of HORIZONS) {
      for (const [size, open] of CASES) {
        const all = meshes(await horizonOf(era, size, open, load));
        expect(all.length).toBeLessThanOrEqual(2);
        const total = all.reduce((sum, mesh) => sum + triangles(mesh), 0);
        expect(total, `${era} ${open}`).toBeLessThanOrEqual(15_000);
        // (assez pour un lointain, même le plus maigre)
        expect(total).toBeGreaterThan(500);
      }
    }
  });

  it("ne coûte pas plus de triangles au pied des tours que sur leur toit", async () => {
    const weigh = async (era: Horizon, size: Edges, open: readonly Side[]) =>
      meshes(await horizonOf(era, size, open, load)).reduce(
        (sum, mesh) => sum + triangles(mesh),
        0,
      );
    for (const wide of [12, 26, 40, 50, 60, 70, 80]) {
      for (const deep of [20, 50, 80]) {
        for (const open of [[], ["s"], ["n", "e"], SIDES] as const) {
          const [right, front] = [wide / 2, deep / 2];
          const size = { left: -right, right, back: -front, front };
          expect(
            await weigh("avenue", size, open),
            `${wide} × ${deep} ${open}`,
          ).toBeLessThanOrEqual(await weigh("tower", size, open));
        }
      }
    }
  });

  it("reste à portée de vue, depuis le coin opposé de la plus grande carte", async () => {
    for (const era of FARS) {
      const [, things] = meshes(await horizonOf(era, edges(80), [], load));
      let near = 0;
      const places = corners(things!);
      each(places, (x, _, z) => {
        near += Math.hypot(x, z) < 114 + 28 ? 1 : 0;
      });
      expect(near / (places.length / 9), era).toBeGreaterThan(0.99);
    }
  });

  it("pèse 700 Ko au plus, chacun", async () => {
    for (const era of FARS) {
      expect((await load(era)).byteLength).toBeLessThan(700 * 1024);
    }
  });

  it("n'étire aucun objet", async () => {
    // (chaque arête du lointain existe, de même longueur, dans le fichier)
    const { models } = readFar(await load("manor"));
    const long = (p: Float32Array, i: number) =>
      Math.hypot(
        p[i]! - p[i + 3]!,
        p[i + 1]! - p[i + 4]!,
        p[i + 2]! - p[i + 5]!,
      ).toFixed(2);
    const known = new Set(
      [...models.values()].flatMap(({ places }) =>
        Array.from({ length: places.length / 9 }, (_, k) =>
          long(places, 9 * k),
        ).flatMap((one) => [-0.01, 0, 0.01].map((e) => (+one + e).toFixed(2))),
      ),
    );
    const [, things] = meshes(await horizonOf("manor", edges(80), [], load));
    const places = corners(things!);
    let odd = 0;
    each(
      places,
      (_x, _y, _z, i) => (odd += known.has(long(places, i)) ? 0 : 1),
    );
    expect(odd).toBe(0);
  });

  it("commence en contrebas du côté d'un vide, et à niveau ailleurs", async () => {
    for (const era of HORIZONS.filter((one) => !sheer(one))) {
      const [earth] = meshes(await horizonOf(era, edges(40), ["s"], load));
      const [low, level]: [number[], number[]] = [[], []];
      const places = corners(earth!);
      each(places, (x, y, z) => {
        if (Math.abs(x) < 18 && z > 23 && z < 32) {
          low.push(y);
        }
        if (Math.abs(x) < 18 && z < -20 && z > -26) {
          level.push(y);
        }
      });
      expect(low.length, era).toBeGreaterThan(0);
      expect(Math.max(...low)).toBeLessThan(-CLIFF + 1.5);
      expect(level.length).toBeGreaterThan(0);
      expect(Math.max(...level.map(Math.abs))).toBeLessThan(0.5);
    }
  });

  it("suit le profil convenu au ras de la carte, où la falaise le rejoint", async () => {
    const [earth] = meshes(await horizonOf("manor", edges(40), ["s"], load));
    const places = corners(earth!);
    let count = 0;
    for (let i = 0; i < places.length; i += 3) {
      const [x, y, z] = [places[i]!, places[i + 1]!, places[i + 2]!];
      if (Math.abs(Math.abs(x) - 20) < 1e-3 && z > 20 && z < 22.6) {
        expect(z - 20).toBeCloseTo(scarpAt(y), 3);
        count++;
      }
    }
    expect(count).toBeGreaterThan(10);
  });

  it("donne une ville en contrebas de tous les côtés à la tour", async () => {
    const [earth, things] = meshes(
      await horizonOf("tower", edges(40), ["s"], load),
    );
    const deep = { n: 0, s: 0, w: 0, e: 0 };
    each(corners(things!), (x, y, z) => {
      if (y < -40) {
        deep.n += z < -25 ? 1 : 0;
        deep.s += z > 25 ? 1 : 0;
        deep.w += x < -25 ? 1 : 0;
        deep.e += x > 25 ? 1 : 0;
      }
    });
    expect(Math.min(...Object.values(deep))).toBeGreaterThan(50);
    // Un rebord de toit derrière un bord fermé, rien du côté du vide
    const roof = corners(earth!);
    expect(Math.min(...roof.filter((_, i) => i % 3 === 2))).toBeLessThan(-22);
    expect(Math.max(...roof.filter((_, i) => i % 3 === 2))).toBeLessThan(20.1);
  });

  it("est le même à chaque ouverture", async () => {
    const [one, two] = await Promise.all(
      [1, 2].map(() => horizonOf("planet", edges(40), ["w"], load)),
    );
    expect(corners(meshes(one!)[1]!)).toEqual(corners(meshes(two!)[1]!));
  });

  it("éclaire chaque facette d'une seule normale, écrite dans le maillage", async () => {
    // (calculée pixel par pixel, elle sème des pointillés sur les arêtes)
    for (const era of HORIZONS) {
      const [earth, things] = meshes(
        await horizonOf(era, edges(30), ["s"], load),
      );
      for (const mesh of era === "town" ? [earth!] : [earth!, things!]) {
        const { geometry, material } = mesh;
        expect((material as { flatShading?: boolean }).flatShading).toBeFalsy();
        expect(geometry.index).toBeNull();
        const normals = geometry.getAttribute("normal").array;
        for (let i = 0; i < normals.length; i += 9 * 41) {
          for (const k of [0, 1, 2]) {
            expect(normals[i + k + 3]).toBeCloseTo(normals[i + k]!, 5);
            expect(normals[i + k + 6]).toBeCloseTo(normals[i + k]!, 5);
          }
        }
      }
    }
  });
});

describe("la place des objets du lointain", () => {
  const propsOf = async (era: Horizon) => {
    const { models } = readFar(await load(era));
    return new Map([...models].map(([name, one]) => [name, propOf(one)]));
  };
  /** Les mêmes, chacun plus large ou plus lourd */
  const more = (props: Props, wider: number, heavier: number): Props =>
    new Map(
      [...props].map(([name, one]) => [
        name,
        {
          ...one,
          reach: one.reach * wider,
          triangles: one.triangles * heavier,
        },
      ]),
    );

  it("écarte de la carte même des objets très larges", async () => {
    for (const era of FARS.filter((one) => !sheer(one))) {
      const props = more(await propsOf(era), 4, 1);
      for (const [size, open] of CASES) {
        const site = new Site(era, size, open);
        for (const { name, x, z } of layOut(site, props)) {
          // (une façade regarde la carte : seule sa profondeur compte)
          if (!/^(immeuble|ligne|auto|lampadaire)/.test(name)) {
            expect(site.gap(x, z), name).toBeGreaterThan(
              props.get(name)!.reach,
            );
          }
        }
      }
    }
  });

  it("s'arrête avant de peser trop lourd", async () => {
    for (const era of FARS) {
      const props = more(await propsOf(era), 1, 12);
      const spots = layOut(new Site(era, edges(80), []), props);
      const total = spots.reduce(
        (sum, { name }) => sum + props.get(name)!.triangles,
        0,
      );
      expect(spots.length, era).toBeGreaterThan(5);
      expect(total, era).toBeLessThan(LIMIT);
    }
  });

  it("ne met jamais un bâtiment dans un autre", async () => {
    const kinds = {
      alley: /^(immeuble|tour)/,
      castle: /^(maison|eglise|moulin)/,
      tower: /^(bas|mi|haut|enseigne)/,
    };
    for (const [era, kind] of Object.entries(kinds) as [Horizon, RegExp][]) {
      const { models } = readFar(await load(era));
      const props = await propsOf(era);
      /** Son emprise, sans le trottoir ni les marches */
      const feet = (name: string) => {
        const { places } = models.get(name)!;
        const [xs, zs]: [number[], number[]] = [[], []];
        for (let i = 0; i < places.length; i += 3) {
          if (places[i + 1]! > 1.5) {
            xs.push(places[i]!);
            zs.push(places[i + 2]!);
          }
        }
        const [a, b] = [Math.min(...xs), Math.max(...xs)];
        const [c, d] = [Math.min(...zs), Math.max(...zs)];
        return [
          ...([
            [a, c],
            [b, c],
            [b, d],
            [a, d],
          ] as const),
        ];
      };
      for (const [size, open] of CASES) {
        const some = layOut(new Site(era, size, open), props)
          .filter(({ name }) => kind.test(name))
          .map(({ name, x, z, turn }) => {
            const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
            const points = feet(name).map(
              ([u, v]) =>
                [x + u * cos + v * sin, z - u * sin + v * cos] as const,
            );
            return {
              name,
              points,
              axes: [[cos, -sin] as const, [sin, cos] as const],
            };
          });
        type Box = (typeof some)[number];
        const apart = (one: Box, two: Box) =>
          [...one.axes, ...two.axes].some(([ax, az]) => {
            const [p, q] = [one, two].map(({ points }) =>
              points.map(([x, z]) => x * ax + z * az),
            );
            return (
              Math.max(...p!) < Math.min(...q!) + 0.3 ||
              Math.max(...q!) < Math.min(...p!) + 0.3
            );
          });
        const hits = some.flatMap((one, i) =>
          some
            .slice(i + 1)
            .filter((two) => !apart(one, two))
            .map((two) => `${one.name}+${two.name}`),
        );
        expect(hits, `${era} ${size.right * 2} ${open}`).toEqual([]);
      }
    }
  });
});

describe("le désert de la ville", () => {
  beforeEach(() => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
  });
  afterEach(() => vi.restoreAllMocks());

  it("ne change pas quand rien n'est réglé", async () => {
    const never = vi.fn(load);
    for (const era of [undefined, "town"] as const) {
      const [earth, far] = meshes(await horizonOf(era, edges(40), [], never));
      expect(corners(earth!)).toEqual(corners(desert(edges(40)) as never));
      expect(corners(far!)).toEqual(corners(mesas(0) as never));
    }
    expect(never).not.toHaveBeenCalled();
  });

  it("remplace un lointain introuvable ou abîmé", async () => {
    const lost = async (): Promise<ArrayBuffer> => {
      throw new Error("404");
    };
    const broken = async () => new ArrayBuffer(64);
    for (const bad of [lost, broken]) {
      const horizon = await horizonOf("castle", edges(40), [], bad);
      expect(corners(meshes(horizon)[1]!)).toEqual(corners(mesas(0) as never));
    }
    expect(console.warn).toHaveBeenCalledTimes(2);
  });

  it("descend ses plateaux avec le sol, du côté d'un vide", async () => {
    const [, far] = meshes(await horizonOf("town", edges(40), ["s"], load));
    const [before, after] = [corners(mesas(0) as never), corners(far!)];
    const [sunk, kept] = [new Set<number>(), new Set<number>()];
    each(before, (_, y, z, i) => {
      const drop = Math.round(before[i + 1]! - after[i + 1]!);
      if (z > 75) {
        sunk.add(drop);
      }
      if (z < -10) {
        kept.add(drop);
      }
    });
    expect([...sunk]).toEqual([CLIFF]);
    expect([...kept]).toEqual([0]);
  });
});

describe("ce qu'un lointain garde sur la puce graphique", () => {
  it("est tout libéré", async () => {
    vi.stubGlobal("createImageBitmap", async () => ({ close: vi.fn() }));
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    for (const era of HORIZONS) {
      for (const open of [[], ["s"]] as const) {
        const horizon = await horizonOf(era, edges(40), open, load);
        const left = new Set<string>();
        const watch = (name: string, one: object) => {
          left.add(name);
          const thing: EventDispatcher<{ dispose: object }> = one as never;
          thing.addEventListener("dispose", () => left.delete(name));
        };
        const matters = (when: string) =>
          meshes(horizon).forEach(({ material }, i) =>
            watch(`${when} matière ${i}`, material as Material),
          );
        watch("sol", horizon.ground);
        meshes(horizon).forEach(({ geometry }, i) => watch(`${i}`, geometry));
        matters("avant");
        horizon.follow({ hour: "night", weather: "rain" }, float(0));
        matters("après");
        const freed = vi.spyOn(Texture.prototype, "dispose");
        horizon.dispose();
        expect([...left], `${era} ${open}`).toEqual([]);
        // (sol et roche ; la planche en plus, ou la matière du désert d'avant)
        const textures = new Set(freed.mock.contexts).size;
        expect(textures).toBe(era === "town" ? 2 : 3);
        freed.mockRestore();
      }
    }
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });
});
