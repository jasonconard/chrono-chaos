import { BODY, type Body, moveBody } from "../sim/collide";
import { castRay } from "../sim/ray";
import type { Block } from "../sim/room";
import { buildRoom } from "./build-room";
import { BODIES } from "./extras";
import { readKit } from "./kit";
import { kitOnDisk } from "./kit-on-disk";
import { SHAPES } from "./shapes";

const kit = readKit(kitOnDisk());
/** Tout ce qui est solide, sauf les gens, qui ne sont pas dans le kit (extras.spec.ts) */
const SOLID = Object.entries(SHAPES).filter(([piece]) => !BODIES[piece]);

type Six = readonly [number, number, number, number, number, number];
/** La boîte de ce qu'on voit, autour de l'origine de l'objet */
function seen(piece: string): Six {
  const box = [9, 9, 9, -9, -9, -9];
  for (const { places } of kit.get(piece)!) {
    places.forEach((value, i) => {
      box[i % 3] = Math.min(box[i % 3]!, value);
      box[(i % 3) + 3] = Math.max(box[(i % 3) + 3]!, value);
    });
  }
  return box as unknown as Six;
}

const known = new Map<string, readonly Block[]>();
/** L'objet seul au milieu d'un terrain, posé par terre ; son origine est en (0, 0) */
function blocksOf(piece: string): readonly Block[] {
  let blocks = known.get(piece);
  if (!blocks) {
    const y = Math.max(0, -seen(piece)[1]);
    ({ blocks } = buildRoom({
      ...{ version: 1, name: "essai", halls: [], spawns: [], arms: [] },
      ground: { x: 0, z: 0, w: 20, d: 20 },
      things: [{ piece, x: 10, z: 10, y }],
    }));
    known.set(piece, blocks);
  }
  return blocks;
}
type Way = readonly [dx: number, dz: number];
const WAYS: readonly Way[] = [
  ...([
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ] as const),
];

/** Marche tout droit depuis (x, z) : où l'on arrive, et `top`, le plus haut qu'on soit monté */
function walk(piece: string, x: number, z: number, [dx, dz]: Way, y = 0) {
  const body: Body = { ...{ x, y, z, vx: 0, vy: 0, vz: 0, grounded: true } };
  let top = 0;
  for (let k = 0; k < 150; k++) {
    [body.vx, body.vy, body.vz] = [4 * dx, -4, 4 * dz];
    moveBody(body, blocksOf(piece), 1 / 60);
    top = Math.max(top, body.y);
  }
  return { ...body, top };
}
/** Un tir droit passe à côté de l'objet, ou s'arrête dessus à cette distance du départ */
function shoot(piece: string, x: number, y: number, z: number, [dx, dz]: Way) {
  const ray = { x: x - 4 * dx, y, z: z - 4 * dz, dx, dy: 0, dz };
  const far = castRay(ray, blocksOf(piece), [], 8)?.t ?? Infinity;
  return far < 8 ? far : null;
}

/** On voit à travers à mi-hauteur : la hauteur de ce qui arrête (m) */
const HOLLOW: Readonly<Record<string, number>> = {
  ...{ "grille-guichet": 0.08, puits: 0.6, toilette: 0.77, coffre: 0.2 },
  "etal-primeurs": 0.55,
  ...{ "tower/table-reunion": 0.76, "tower/table-basse": 0.4 },
  ...{ "tower/telescope": 1.1, "tower/lavabos": 0.8, "tower/cireuse": 0.14 },
  ...{ "tower/renne-carton": 0.8, "tower/echafaudage": 1.33 },
  ...{ "tower/etabli": 0.81, "tower/pancarte": 1.3 },
  ...{ "castle/trone": 0.5, "castle/table-banquet": 0.8, "castle/cage": 1.02 },
  ...{ "castle/table-cuisine": 0.9, "castle/table-mage": 0.9 },
  ...{
    "castle/table-chatouilles": 0.9,
    "castle/etal": 1,
    "castle/pilori": 1.5,
  },
  ...{
    "castle/banc": 0.43,
    "castle/squelette": 0.06,
    "castle/oie": 0.3,
    "castle/cierges": 0.78,
    "castle/tonneau-lances": 0.4,
  },
  ...{
    "castle/longue-vue": 0.95,
    "castle/catapulte": 0.5,
    "castle/fumier": 0.15,
  },
  ...{ "manor/cheminee": 1.2, "manor/console": 0.8, "manor/harpe": 1.3 },
  ...{ "manor/tabouret-piano": 0.4, "manor/bureau": 0.9, "manor/puits": 0.6 },
  ...{ "manor/table-lecture": 0.75, "manor/table-botanique": 0.8 },
  ...{ "manor/lit-baldaquin": 0.5, "manor/lit": 0.5, "manor/toilettes": 0.4 },
  ...{
    "manor/lit-cercueil": 0.7,
    "manor/coiffeuse": 0.7,
    "manor/alambic": 0.2,
  },
  ...{ "manor/fauteuil-roulant": 0.54, "manor/vaisselier": 0.9 },
  ...{ "manor/fourneau": 0.8, "manor/pancarte": 1.3 },
  ...{ "alley/bureau-employe": 0.76, "alley/bureau-enquete": 0.76 },
  ...{ "alley/etagere-lingots": 0.05, "alley/chariot-lingots": 0.77 },
  ...{ "alley/banc-marbre": 0.45, "alley/table-bois": 0.85 },
  ...{ "alley/cuisiniere": 0.6, "alley/etabli": 1, "alley/potager": 0.4 },
  ...{ "alley/lanterneau": 0.4, "alley/table-echecs": 0.7 },
  ...{ "planet/table": 0.76, "planet/etagere": 1.4 },
  ...{ "planet/carte-sable": 0.88, "planet/console-alien": 1.14 },
  ...{ "planet/siege-alien": 0.3, "planet/velo-dynamo": 0.06 },
  ...{ "planet/panneau": 2.2, "planet/cote": 2.5, "planet/pancarte": 1.3 },
  ...{
    "karaoke/danse": 0.1,
    "karaoke/canape": 0.3,
    "karaoke/lavabos": 0.7,
    "karaoke/pancarte": 1.3,
  },
  ...{ "alley/transat": 0.21, "alley/lit-camp": 0.54, "alley/pancarte": 1.3 },
};
/** Pas au milieu de sa boîte : où viser, et par où passer (m) */
const AIM: Readonly<Record<string, readonly [x: number, z: number]>> = {
  ...{ "alley/antenne": [0, 0], "alley/girouette-chat": [0, 0] },
  "alley/bidons": [0.2, 0.24],
  ...{ "karaoke/douches": [0, 0.08], "karaoke/bento": [0, -0.2] },
  ...{ "karaoke/lampadaire": [0, 0], "karaoke/micro": [0, 0] },
  ...{ "karaoke/poteau-rue": [0, 0], "karaoke/plante": [0, 0] },
  ...{ "planet/mat": [0, 0], "planet/dard": [0, 0] },
};
/** On passe dessous, ou on entre dedans : seuls ses bords arrêtent */
const ARCHES: ReadonlySet<string> = new Set([
  ...["planet/cote", "planet/debris-coque"],
]);
const middle = (piece: string, [x0, , z0, x1, , z1]: Six) =>
  AIM[piece] ?? ([(x0 + x1) / 2, (z0 + z1) / 2] as const);

describe("les formes des objets solides", () => {
  it("arrêtent un corps de chaque côté, ou le font monter dessus", () => {
    for (const [piece] of SOLID.filter(([one]) => !ARCHES.has(one))) {
      const [x0, , z0, x1, , z1] = seen(piece);
      const [mx, mz] = middle(piece, seen(piece));
      for (const way of WAYS) {
        const [dx, dz] = way;
        const x = dx === 0 ? mx : dx > 0 ? x0 - 1 : x1 + 1;
        const z = dz === 0 ? mz : dz > 0 ? z0 - 1 : z1 + 1;
        const end = walk(piece, x, z, way);
        const past = (end.x - mx) * dx + (end.z - mz) * dz;
        const held = past < 0 || end.top > 0.1;
        expect([piece, way, held]).toEqual([piece, way, true]);
      }
    }
  });

  it("arrêtent un tir en leur milieu", () => {
    for (const [piece] of SOLID) {
      const box = seen(piece);
      const [y0, y1] = [box[1], box[4]];
      const [mx, mz] = middle(piece, box);
      const y = HOLLOW[piece] ?? (y1 - y0) / 2;
      const hits = WAYS.filter((way) => shoot(piece, mx, y, mz, way) !== null);
      expect([piece, hits.length]).toEqual([piece, 4]);
    }
  });

  it("ne dépassent pas de l'objet de plus de 5 cm", () => {
    for (const [piece, { hull, boxes }] of SOLID) {
      const box = seen(piece);
      for (const part of [...(hull ? [hull] : []), ...boxes]) {
        const out = [0, 1, 2].filter(
          (k) => part[k]! < box[k]! - 0.05 || part[k + 3]! > box[k + 3]! + 0.05,
        );
        expect([piece, out]).toEqual([piece, []]);
      }
    }
  });
});

describe("ce qu'on voit, on le touche", () => {
  it("un comptoir : on tire juste au-dessus", () => {
    expect(shoot("comptoir", 0, 1.12, 0, [0, 1])).not.toBeNull();
    expect(shoot("comptoir", 0, 1.19, 0, [0, 1])).toBeNull();
  });

  it("un puits : on le longe, et son toit et ses poteaux arrêtent les balles", () => {
    // (à 20 cm du bord, sous l'avancée du toit)
    const side = 0.9 + BODY.radius + 0.02;
    const { x, z } = walk("puits", -side, -3, [0, 1]);
    expect(z).toBeGreaterThan(3);
    expect(x).toBeCloseTo(-side);
    expect(shoot("puits", 0.7, 1.7, 0, [0, 1])).not.toBeNull();
    expect(shoot("puits", 0, 2.4, 0.6, [1, 0])).not.toBeNull();
    // (entre la margelle et le toit, on voit à travers)
    expect(shoot("puits", 0.4, 1.9, 0, [0, 1])).toBeNull();
  });

  it("un cheval et un âne ont une tête et quatre pattes", () => {
    for (const [piece, head, legs] of [
      ["cheval", [1.6, 1], [-0.48, 0.47]],
      ["ane", [1.36, 0.9], [-0.41, 0.4]],
    ] as const) {
      const [y, z] = head;
      expect([piece, !!shoot(piece, 0, y, z, [1, 0])]).toEqual([piece, true]);
      for (const at of legs) {
        const hit = !!shoot(piece, 0, 0.4, at, [1, 0]);
        expect([piece, at, hit]).toEqual([piece, at, true]);
      }
      expect(shoot(piece, 0, 0.4, 0, [1, 0])).toBeNull();
    }
  });

  it("un château d'eau : ses pieds arrêtent les balles, et ses angles sont ronds", () => {
    expect(shoot("chateau-eau", 0.95, 0.5, 0.95, [1, 0])).not.toBeNull();
    expect(shoot("chateau-eau", 0.5, 0.5, 0.5, [1, 0])).toBeNull();
    const far = shoot("chateau-eau", 0, 2, 0, [1, 0])!;
    expect(Math.abs(4 - far - 1.28)).toBeLessThan(0.06);
    // (près du bord, le rond est déjà loin de l'angle du carré)
    expect(shoot("chateau-eau", 0, 2, 1.2, [1, 0])).toBeGreaterThan(4 - 0.6);
    expect(shoot("chateau-eau", 0, 2, 1.33, [1, 0])).toBeNull();
  });

  it("une diligence arrête les corps à ses roues, et les balles à sa caisse", () => {
    const { z } = walk("diligence", 1.6, -3, [0, 1]);
    expect(z).toBeLessThan(-0.88 - BODY.radius + 0.05);
    const far = shoot("diligence", 0, 1.5, 0, [0, 1])!;
    expect(Math.abs(4 - far - 0.74)).toBeLessThan(0.06);
  });

  it("un lit : on saute sur son matelas", () => {
    expect(walk("lit", 0, -0.4, [0, 0], 1.3).y).toBeCloseTo(0.634);
  });

  it("une niche : on passe à côté, par-dessus la gamelle", () => {
    const side = 0.48 + BODY.radius + 0.03;
    const { x, z } = walk("niche", side, -2, [0, 1]);
    expect(z).toBeGreaterThan(2);
    expect(x).toBeCloseTo(side);
  });

  it("une table ronde se contourne sans coin", () => {
    for (const [piece, r] of [
      ["table-jeu", 0.7],
      ["table-tonneau", 0.55],
    ] as const) {
      const far = shoot(piece, 0, r > 0.6 ? 0.85 : 0.9, 0.86 * r, [1, 0])!;
      // (un carré s'étendrait encore là de tout le rayon)
      expect([piece, 4 - far < 0.65 * r]).toEqual([piece, true]);
      const { x, z } = walk(piece, -3, 0.8 * r + BODY.radius, [1, 0]);
      expect([piece, x > 2, z < r + BODY.radius + 0.03]).toEqual([
        ...([piece, true, true] as const),
      ]);
    }
  });
});
