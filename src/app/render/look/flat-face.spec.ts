import { BufferAttribute, BufferGeometry } from "three/webgpu";
import { describe, expect, it } from "vitest";
import { DRAWN, MOVES, placeOf } from "./airs";
import {
  type FaceSheet,
  flatten,
  lidTint,
  mouthOnly,
  movesOf,
  paintFlat,
  turned,
} from "./flat-face";

const COLUMNS = 21;
const ROWS = 31;
const SCALE = 1.03;
const BIG = 1.1;
const LOW = 0.02;

/** Une peau bombée : un point tous les centimètres sur 6 mm, puis un cil et un chapeau */
function mesh(): BufferGeometry {
  const places: number[] = [];
  const uvs: number[] = [];
  const order: number[] = [];
  const put = (x: number, z: number, ahead: number) =>
    places.push(
      x * BIG * SCALE,
      (1.66 + (z - 1.66) * BIG - LOW) * SCALE,
      ahead * SCALE,
    );
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLUMNS; c++) {
      const x = (c - 10) * 0.01;
      put(x, 1.64 + r * 0.006, 0.12 - x * x * 4);
      // (dans l'atlas, le visage est couché sur le côté)
      uvs.push(r / (ROWS - 1), c / (COLUMNS - 1));
      if (r && c) {
        const at = r * COLUMNS + c;
        order.push(at, at - 1, at - COLUMNS);
        order.push(at - 1, at - COLUMNS - 1, at - COLUMNS);
      }
    }
  }
  put(0.037, 1.758, 0.13);
  put(0.037, 1.759, 0.13);
  put(0, 1.9, 0);
  uvs.push(0, 0, 0, 0, 0, 0);
  const geometry = new BufferGeometry();
  const floats = (values: number[], size: number) =>
    new BufferAttribute(new Float32Array(values), size);
  geometry.setAttribute("position", floats(places, 3));
  geometry.setAttribute("uv", floats(uvs, 2));
  geometry.setIndex(order);
  return geometry;
}

const SKIN = COLUMNS * ROWS;
const sheet: FaceSheet = {
  oeil: {
    ...{ ox: 0.037, oz: 1.744, ow: 0.024, oh: 0.014 },
    ...{ cap: 0.012, ob: 0.014, tilt: 0 },
  },
  bouche: {
    ...{ mw: 0.025, mc: 3, ms: 0, lu: 0.005, ll: 0.008, dents: 0, mz: 1.677 },
  },
  sourcils: 1.7655,
  tete: [BIG, LOW, SCALE],
  ...{ peau: [0, SKIN], poses: [], cils: [SKIN, 2] },
};

describe("flatten", () => {
  const face = flatten(mesh(), sheet);

  it("retrouve la peau aux mesures du dessin, de face", () => {
    expect(face.head.attributes["position"]!.count).toBe(SKIN);
    const eye = 17 * COLUMNS + 14;
    const place = placeOf(face.head.attributes["uv"]!, eye);
    expect(place.x).toBeCloseTo(0.04, 4);
    expect(place.z).toBeCloseTo(1.742, 4);
  });

  it("n'accroche que les cils, à la peau qu'ils touchent, et laisse le chapeau", () => {
    expect(face.posed).toHaveLength(1);
    const [{ geometry, lashes }] = face.posed as [(typeof face.posed)[0]];
    expect(lashes).toBe(true);
    const { _ancre: anchors, _part: shares } = geometry.attributes;
    let x = 0;
    let total = 0;
    for (let k = 0; k < 4; k++) {
      const share = shares!.array[k]! / 65535;
      total += share;
      const uv = face.head.attributes["uv"]!;
      x += share * placeOf(uv, anchors!.array[k]!).x;
    }
    expect(total).toBeCloseTo(1, 3);
    expect(x).toBeCloseTo(0.037, 4);
    expect(face.places).toHaveLength(SKIN + 2);
    expect(face.places).not.toContain(SKIN + 2);
  });

  it("fait vivre les yeux et la bouche, pas les bords", () => {
    expect(face.alive[17 * COLUMNS + 14]).toBe(1);
    expect(face.alive[6 * COLUMNS + 10]).toBe(1);
    expect(face.alive[17 * COLUMNS]).toBe(0);
    expect(face.alive[30 * COLUMNS + 10]).toBe(0);
  });

  it("déroule la nuque hors du visage", () => {
    const geometry = mesh();
    // (un point derrière la tête, au milieu)
    geometry.attributes["position"]!.setXYZ(5, 0, 1.7, -0.13);
    const { head, alive } = flatten(geometry, sheet);
    expect(placeOf(head.attributes["uv"]!, 5).x).toBeGreaterThan(0.12);
    expect(alive[5]).toBe(0);
  });
});

describe("paintFlat", () => {
  it("redresse les couleurs de l'atlas dans le dessin", () => {
    const geometry = mesh();
    const face = flatten(geometry, sheet);
    // (rouge de plus en plus haut, vert de plus en plus à droite)
    const [width, height] = [64, 64];
    const data = new Uint8ClampedArray(width * height * 4);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        data.set([x * 4, y * 4, 0, 255], (y * width + x) * 4);
      }
    }
    const flat = paintFlat(face, geometry, { width, height, data });
    const at = (x: number, z: number) => {
      const column = Math.round(DRAWN.middle + x * DRAWN.scale);
      const row = Math.round(DRAWN.top + (1.826 - z) * DRAWN.scale);
      const start = (row * DRAWN.size + column) * 4;
      return [flat[start]!, flat[start + 1]!];
    };
    const [red, green] = at(0.04, 1.742) as [number, number];
    expect(red).toBeGreaterThan((17 / 30) * 252 - 8);
    expect(red).toBeLessThan((17 / 30) * 252 + 8);
    expect(green).toBeGreaterThan((14 / 20) * 252 - 8);
    expect(green).toBeLessThan((14 / 20) * 252 + 8);
    expect(at(0, 1.7)[0]!).toBeLessThan(red);
  });

  it("ignore le dessous du menton, qui tombe sur le même dessin", () => {
    const geometry = mesh();
    // (les mêmes triangles, retournés, peints d'une autre couleur)
    const order = Array.from(geometry.index!.array);
    const turned = order.flatMap((_, i) =>
      i % 3 ? [] : [order[i]!, order[i + 2]!, order[i + 1]!],
    );
    geometry.setIndex([...order, ...turned.map((at) => at + SKIN)]);
    for (const [name, size] of [
      ["position", 3],
      ["uv", 2],
    ] as const) {
      const own = Array.from(geometry.attributes[name]!.array).slice(
        0,
        SKIN * size,
      );
      const twin = name === "uv" ? own.map(() => 1) : own;
      geometry.setAttribute(
        name,
        new BufferAttribute(new Float32Array([...own, ...twin]), size),
      );
    }
    const both = { ...sheet, peau: [0, SKIN * 2], cils: [] };
    const data = new Uint8ClampedArray(64 * 64 * 4).fill(40);
    data.fill(250, 63 * 65 * 4);
    const face = flatten(geometry, both);
    const flat = paintFlat(face, geometry, { width: 64, height: 64, data });
    expect(flat.every((value, i) => i % 4 === 3 || value < 60)).toBe(true);
  });

  it("ne laisse aucun trou autour du visage", () => {
    const geometry = mesh();
    const face = flatten(geometry, sheet);
    const data = new Uint8ClampedArray(16).fill(200);
    const flat = paintFlat(face, geometry, { width: 2, height: 2, data });
    expect(flat.every((value) => value >= 199)).toBe(true);
  });
});

describe("movesOf", () => {
  it("range chaque geste à sa place, et laisse le reste immobile", () => {
    const geometry = mesh();
    const moves = movesOf(geometry, {
      jaw: { sommets: [2, 1, 9, 2], ecarts: [1, -200, 3, 4, 5, 6, 0, 0, 7] },
      gaze: { sommets: [4, 1], ecarts: [30, 0, 0] },
    });
    expect(moves).toHaveLength(MOVES.length);
    const jaw = moves[MOVES.indexOf("jaw")]!;
    expect(jaw[2 * 3 + 1]).toBeCloseTo(-0.02);
    expect(jaw[10 * 3 + 2]).toBeCloseTo(0.0007);
    expect(jaw.filter(Boolean)).toHaveLength(7);
    expect(moves[MOVES.indexOf("gaze")]![4 * 3]).toBeCloseTo(0.003);
    expect(moves[MOVES.indexOf("lidL")]!.some(Boolean)).toBe(false);
  });
});

describe("mouthOnly", () => {
  it("fait vivre la bouche peinte, sans toucher aux yeux ni au front", () => {
    const { bouche, tete, peau } = sheet;
    const face = flatten(
      mesh(),
      mouthOnly({ gestes: {}, bouche, tete, peau })!,
    );
    const row = (z: number) => Math.round((z - 1.64) / 0.006);
    expect(face.alive[row(1.677) * COLUMNS + 10]).toBe(1);
    expect(face.alive[row(1.75) * COLUMNS + 10]).toBe(0);
    expect(mouthOnly({ gestes: {} })).toBeNull();
  });
});

describe("les paupières en coque", () => {
  /** Deux triangles à plat, tournés vers le haut : le premier est une paupière */
  function pair(): BufferGeometry {
    const geometry = new BufferGeometry();
    const set = (name: string, size: number, values: number[]) =>
      geometry.setAttribute(
        name,
        new BufferAttribute(new Float32Array(values), size),
      );
    set("position", 3, [0, 0, 0, 0, 0, 1, 1, 0, 0, 3, 0, 0, 3, 0, 1, 4, 0, 0]);
    set("normal", 3, [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]);
    set("uv", 2, [0.1, 0.5, 0.3, 0.5, 0.6, 0.5, 0.9, 0.5, 0.9, 0.5, 0.9, 0.5]);
    geometry.setIndex([0, 1, 2, 3, 4, 5]);
    return geometry;
  }

  it("prennent la lumière là où elles se ferment", () => {
    // (le premier triangle bascule : il regarde de côté)
    const shift = new Float32Array(18);
    shift.set([-1, 1, 0], 6);
    shift.set([0, 1, 0], 9);
    const by = turned(pair(), shift, [0, 3]);
    for (const v of [0, 1, 2]) {
      const [x, y, z] = [by[v * 3]!, by[v * 3 + 1]! + 1, by[v * 3 + 2]!];
      // (seul ce qui bouge tourne)
      expect(x).toBeCloseTo(v === 2 ? -1 : 0);
      expect(y).toBeCloseTo(v === 2 ? 0 : 1);
      expect(z).toBeCloseTo(0);
    }
    // (l'autre n'est pas une paupière)
    expect([...by.slice(9)].every((part) => part === 0)).toBe(true);
  });

  it("se teintent de leur côté clair, pas de leur dessous", () => {
    const data = new Uint8ClampedArray(
      [
        [20, 10, 0],
        [40, 20, 0],
        [200, 100, 50],
        [255, 255, 255],
      ].flatMap((one) => [...one, 255]),
    );
    const tint = lidTint(pair(), [0, 3], { data, width: 4, height: 1 });
    expect(tint).toEqual([200, 100, 50]);
  });
});
