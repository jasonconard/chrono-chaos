import {
  BufferGeometry,
  CanvasTexture,
  PlaneGeometry,
  SRGBColorSpace,
} from "three/webgpu";
import { RANGE } from "../sim/drill";
import type { MapId } from "../sim/maps";
import { CARD, TARGET } from "../sim/targets";

type Pen = OffscreenCanvasRenderingContext2D;
/** Une forme et sa couleur, en mètres depuis les pieds */
type Part = readonly [color: string, shape: (pen: Pen) => void];

/** Pixels par mètre */
const SCALE = 288;
const WIDE = CARD.half * 2;
const COUNT = RANGE.looks + 1;
const INK = "#2a1c18";

const oval =
  (x: number, y: number, a: number, b = a) =>
  (pen: Pen) =>
    pen.ellipse(x, y, a, b, 0, 0, Math.PI * 2);
const poly =
  (...points: readonly (readonly [x: number, y: number])[]) =>
  (pen: Pen) => {
    points.forEach(([x, y], i) => (i ? pen.lineTo(x, y) : pen.moveTo(x, y)));
    pen.closePath();
  };
const box = (x: number, y: number, w: number, h: number) =>
  poly(
    ...([
      [x - w / 2, y],
      [x + w / 2, y],
    ] as const),
    ...([
      [x + w / 2, y + h],
      [x - w / 2, y + h],
    ] as const),
  );

/** Un buste large, sur une planche qui le tient debout */
const bust = (color: string): Part[] => [
  ["#8a5f3a", box(0, 0, 0.62, 0.09)],
  [
    color,
    poly(
      ...([
        [-0.24, 0.08],
        [0.24, 0.08],
        [0.33, 0.95],
      ] as const),
      ...([
        [0.24, 1.3],
        [-0.24, 1.3],
        [-0.33, 0.95],
      ] as const),
    ),
  ],
];
const head = (skin: string): Part => [skin, oval(0, 1.43, 0.17, 0.18)];
const eyes = (angry: boolean): Part[] => [
  ["#fff", oval(-0.065, 1.47, 0.045, 0.05)],
  ["#fff", oval(0.065, 1.47, 0.045, 0.05)],
  [INK, oval(-0.06, 1.465, 0.016)],
  [INK, oval(0.06, 1.465, 0.016)],
  ...(angry
    ? ([
        [INK, poly([-0.13, 1.57], [-0.02, 1.51], [-0.02, 1.535])],
        [INK, poly([0.13, 1.57], [0.02, 1.51], [0.02, 1.535])],
      ] satisfies Part[])
    : []),
];
/** Un bandit porte sa cible : la mouche à 100, l'anneau à 50 */
const bullseye = (): Part[] => {
  const at = TARGET.center;
  const [[bull], [ring]] = RANGE.rings;
  return [
    ["#fff6e0", oval(0, at, ring)],
    ["#e23a2e", oval(0, at, ring - 0.05)],
    ["#fff6e0", oval(0, at, bull + 0.04)],
    ["#e23a2e", oval(0, at, bull)],
  ];
};
const stetson = (color: string): Part[] => [
  [color, poly([-0.15, 1.58], [-0.1, 1.76], [0.1, 1.76], [0.15, 1.58])],
  [color, oval(0, 1.58, 0.34, 0.045)],
];
const mask = (color: string): Part => [
  color,
  poly([-0.17, 1.42], [0.17, 1.42], [0.12, 1.29], [0, 1.23], [-0.12, 1.29]),
];
const moustache = (color: string): Part => [
  color,
  poly([0, 1.4], [0.16, 1.37], [0.09, 1.34], [-0.09, 1.34], [-0.16, 1.37]),
];
const smile: Part = [
  "#7a2a2a",
  poly([-0.07, 1.375], [0.07, 1.375], [0.03, 1.32], [-0.03, 1.32]),
];
const hands = (skin: string): Part[] => [
  [skin, oval(-0.31, 1.28, 0.055)],
  [skin, oval(0.31, 1.28, 0.055)],
];

/** Trois bandits par époque, et un passant qui n'a rien demandé */
const CROWDS: Readonly<Record<MapId, readonly [...(readonly Part[])[]]>> =
  (() => {
    const west = (coat: string, hat: string, face: Part): Part[] => [
      ...bust(coat),
      head("#e0a878"),
      ...eyes(true),
      ...[face, ...stetson(hat), ...bullseye()],
    ];
    const helm = (steel: string, plume: string): Part[] => [
      ...bust("#5a6a78"),
      head("#d8a07a"),
      ...eyes(true),
      ["#c84a3a", poly([-0.03, 1.6], [-0.2, 1.77], [0.22, 1.74], [0.04, 1.6])],
      [plume, poly([0, 1.6], [-0.12, 1.77], [0.16, 1.76])],
      [steel, poly([-0.19, 1.54], [-0.13, 1.67], [0.13, 1.67], [0.19, 1.54])],
      [steel, box(0, 1.36, 0.045, 0.2)],
      ...bullseye(),
    ];
    const mob = (suit: string, hat: string, face: Part): Part[] => [
      ...bust(suit),
      ["#f2ece0", poly([-0.1, 1.3], [0.1, 1.3], [0, 1.1])],
      head("#e8b48a"),
      ...eyes(true),
      ...[face, ...stetson(hat)],
      ["#14141c", box(0, 1.59, 0.29, 0.035)],
      ...bullseye(),
    ];
    const alien = (skin: string, suit: string): Part[] => [
      ...bust(suit),
      [skin, poly([-0.12, 1.55], [-0.2, 1.77], [-0.04, 1.6])],
      [skin, poly([0.12, 1.55], [0.2, 1.77], [0.04, 1.6])],
      [skin, oval(0, 1.44, 0.22, 0.17)],
      ["#fff", oval(0, 1.47, 0.085)],
      [INK, oval(0, 1.46, 0.035, 0.05)],
      [INK, poly([-0.12, 1.6], [0.12, 1.55], [0.12, 1.58], [-0.12, 1.63])],
      ["#fff", poly([-0.08, 1.36], [0.08, 1.36], [0.04, 1.31], [-0.04, 1.31])],
      ...bullseye(),
    ];
    // La mamie à la tarte
    const granny: Part[] = [
      ...bust("#8a6ab8"),
      ["#f4efe6", poly([-0.17, 0.1], [0.17, 0.1], [0.14, 0.9], [-0.14, 0.9])],
      ["#e8e4ee", oval(0, 1.62, 0.13, 0.1)],
      ["#e8e4ee", oval(0, 1.47, 0.21, 0.18)],
      head("#f0c4a0"),
      ...[...eyes(false), smile, ...hands("#f0c4a0")],
      [
        "#d8a24a",
        poly([-0.22, 0.93], [0.22, 0.93], [0.16, 0.82], [-0.16, 0.82]),
      ],
      ["#b8402e", oval(0, 0.94, 0.2, 0.05)],
    ];
    // Le moine et son fromage
    const monk: Part[] = [
      ...bust("#7a5232"),
      ["#5a3a22", oval(0, 1.47, 0.2, 0.17)],
      head("#f0c4a0"),
      ["#f0c4a0", oval(0, 1.6, 0.11, 0.07)],
      ...[...eyes(false), smile, ...hands("#f0c4a0")],
      ["#ffd045", poly([-0.24, 0.72], [0.24, 0.72], [0.24, 0.88], [-0.18, 1])],
      ["#d89a20", oval(-0.06, 0.82, 0.035)],
      ["#d89a20", oval(0.11, 0.8, 0.045)],
    ];
    // Le livreur de lait
    const milk: Part[] = [
      ...bust("#f2f4f8"),
      [
        "#2a6ab8",
        poly([-0.05, 1.28], [0.05, 1.28], [0.07, 1.05], [-0.07, 1.05]),
      ],
      head("#f0c4a0"),
      ...[...eyes(false), smile, ...hands("#f0c4a0")],
      [
        "#f2f4f8",
        poly([-0.18, 1.57], [-0.16, 1.72], [0.16, 1.72], [0.18, 1.57]),
      ],
      [INK, box(0, 1.55, 0.36, 0.035)],
      ...[-0.15, 0, 0.15].map((x): Part => [
        "#dff0ff",
        box(x, 0.65, 0.1, 0.25),
      ]),
      ["#8a5f3a", box(0, 0.6, 0.48, 0.14)],
    ];
    // Le touriste de l'espace, en chemise à fleurs
    const tourist: Part[] = [
      ...bust("#ff7a4a"),
      ...(
        [
          [-0.2, 1.12],
          [0.17, 0.62],
          [-0.13, 0.5],
          [0.22, 1.13],
        ] as const
      ).map(([x, y]): Part => ["#ffe05a", oval(x, y, 0.05)]),
      ["#bfeaff", oval(0, 1.48, 0.26, 0.27)],
      head("#f0c4a0"),
      ...[...eyes(false), smile, ...hands("#f0c4a0")],
      ["#30343c", box(0, 0.84, 0.28, 0.18)],
      ["#8fd8ff", oval(0, 0.93, 0.065)],
    ];
    const town = [
      west("#7a4a2c", "#4a2c1c", mask("#c8402e")),
      west("#4a5a3a", "#8a6a42", moustache("#3a2418")),
      west("#3a4a6a", "#2a2a34", mask("#2a2a34")),
      granny,
    ];
    const crowds = {
      castle: [
        helm("#aab4c0", "#e0c04a"),
        helm("#8a7a5a", "#4a8a5a"),
        helm("#6a7280", "#8a4ac0"),
        monk,
      ],
      alley: [
        mob("#34343e", "#4a4a58", moustache(INK)),
        mob("#5a2a34", "#3a1c24", mask("#14141c")),
        mob("#2a4a4a", "#c8b890", moustache("#8a5a2a")),
        milk,
      ],
      planet: [
        alien("#7ac84a", "#4a3a6a"),
        alien("#c86ad8", "#2a4a5a"),
        alien("#4ab8c8", "#6a3a2a"),
        tourist,
      ],
    };
    return { town, ...crowds, tower: town, manor: town, karaoke: town };
  })();

/** Toutes les silhouettes côte à côte : bandits, puis passant */
export function drawCards(map: MapId): CanvasTexture<OffscreenCanvas> {
  const [w, h] = [WIDE * SCALE, CARD.high * SCALE];
  const canvas = new OffscreenCanvas(Math.ceil(w * COUNT), Math.ceil(h));
  const pen = canvas.getContext("2d")!;
  pen.lineJoin = "round";
  CROWDS[map].forEach((parts, i) => {
    pen.setTransform(SCALE, 0, 0, -SCALE, w * (i + 0.5), h);
    const trace = (draw: Part[1], color: string, width: number) => {
      pen.beginPath();
      draw(pen);
      pen.strokeStyle = color;
      pen.lineWidth = width;
      pen.stroke();
    };
    // Le carton découpé : orange pour un bandit, vert pour un passant
    const edge = i < RANGE.looks ? "#ff7a3a" : "#58e08a";
    parts.forEach(([, draw]) => trace(draw, edge, 0.085));
    parts.forEach(([, draw]) => trace(draw, INK, 0.035));
    for (const [color, draw] of parts) {
      trace(draw, INK, 0.02);
      pen.fillStyle = color;
      pen.fill();
    }
  });
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/** Une silhouette de la planche, debout sur le sol */
export function cardShape(look: number): BufferGeometry {
  const shape = new PlaneGeometry(WIDE, CARD.high);
  shape.translate(0, CARD.high / 2, 0);
  const uv = shape.getAttribute("uv");
  for (let i = 0; i < uv.count; i++) {
    uv.setX(i, (uv.getX(i) + look) / COUNT);
  }
  return shape;
}
