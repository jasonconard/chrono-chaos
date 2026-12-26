import { BufferGeometry, Color, Float32BufferAttribute } from "three/webgpu";

/** Les verres d'un vitrail, et le plomb qui les tient */
export const STAINS = [
  ...["#d8323c", "#2f6fd8", "#f2b632", "#7a3fc0", "#2f9a58", "#e9e2c8"],
] as const;
const LEAD = "#23232b";
/** Le verre laisse voir dehors ; le plomb, non */
const ALPHA = { stain: 0.66, clear: 0.14, lead: 1 } as const;
/** La largeur d'un plomb (part du carreau) */
const THIN = 0.016;

type Dot = readonly [x: number, y: number];

/** Des morceaux plats dans un carreau de 1 m, du fond vers l'avant */
class Leads {
  private readonly places: number[] = [];
  private readonly colors: number[] = [];
  private depth = 0;

  /** Un polygone convexe */
  glass(hex: string, alpha: number, corners: readonly Dot[]): void {
    const { r, g, b } = new Color(hex);
    for (let k = 1; k + 1 < corners.length; k++) {
      for (const [x, y] of [corners[0]!, corners[k]!, corners[k + 1]!]) {
        this.places.push(x, y, this.depth);
        this.colors.push(r, g, b, alpha);
      }
    }
  }

  /** Un plomb d'un point à l'autre ; `tall` : ce que le carreau aura de haut pour 1 de large */
  lead([x0, y0]: Dot, [x1, y1]: Dot, tall: number): void {
    const [dx, dy] = [x1 - x0, (y1 - y0) * tall];
    const long = Math.hypot(dx, dy);
    const [nx, ny] = [(-dy / long) * THIN, ((dx / long) * THIN) / tall];
    this.glass(LEAD, ALPHA.lead, [
      ...([
        [x0 + nx, y0 + ny],
        [x0 - nx, y0 - ny],
        [x1 - nx, y1 - ny],
        [x1 + nx, y1 + ny],
      ] as const),
    ]);
  }

  ring(corners: readonly Dot[], tall: number): void {
    corners.forEach((dot, k) =>
      this.lead(dot, corners[(k + 1) % corners.length]!, tall),
    );
  }

  /** Ce qui suit est devant */
  forward(): void {
    this.depth += 0.002;
  }

  done(): BufferGeometry {
    const { places, colors } = this;
    const geometry = new BufferGeometry();
    const normals = places.map((_, i) => (i % 3 === 2 ? 1 : 0));
    const put = (name: string, list: readonly number[], size: number) =>
      geometry.setAttribute(name, new Float32BufferAttribute([...list], size));
    put("position", places, 3);
    put("normal", normals, 3);
    put("color", colors, 4);
    return geometry;
  }
}

const SQUARE: readonly Dot[] = [
  ...([
    [-0.5, -0.5],
    [0.5, -0.5],
    [0.5, 0.5],
    [-0.5, 0.5],
  ] as const),
];

/** Une fenêtre de château : du verre clair, et des losanges de plomb */
export function leadedSheet(): BufferGeometry {
  const made = new Leads();
  made.glass("#d9e6c4", ALPHA.clear, SQUARE);
  made.forward();
  // (les diagonales d'une grille de trois sur trois, coupées aux bords)
  for (const k of [-2, -1, 0, 1, 2]) {
    const from = k / 3;
    const [x0, x1] = [Math.max(-0.5, from - 0.5), Math.min(0.5, from + 0.5)];
    made.lead([x0, x0 - from], [x1, x1 - from], 1);
    made.lead([x0, from - x0], [x1, from - x1], 1);
  }
  made.ring(SQUARE, 1);
  return made.done();
}

/** Ce que mesure une baie, pour que ses ronds restent ronds (haut pour 1 de large) */
const TALL = 1.88;
/** Une cuisse de poulet, dans un rond de 1 m : la viande, puis l'os */
const DRUMSTICK = {
  meat: [
    ...([
      [-0.05, -0.18],
      [0.14, -0.2],
      [0.3, -0.04],
      [0.3, 0.16],
      [0.14, 0.3],
      [-0.06, 0.26],
      [-0.18, 0.08],
    ] as const),
  ],
  bone: [
    ...([
      [-0.13, -0.06],
      [-0.03, -0.15],
      [-0.24, -0.36],
      [-0.36, -0.28],
    ] as const),
  ],
} as const;

/** Une baie de château : des losanges de couleur, et la Sainte Cuisse dans son rond */
export function stainedSheet(): BufferGeometry {
  const made = new Leads();
  const [COLS, ROWS] = [4, 8];
  const at = (i: number, j: number): Dot => [i / COLS - 0.5, j / ROWS - 0.5];
  for (let j = 0; j < ROWS; j++) {
    for (let i = 0; i < COLS; i++) {
      // (pareil à gauche et à droite, et d'une rangée à l'autre les pointes se répondent)
      const mirror = Math.min(i, COLS - 1 - i);
      const rising = (i + j) % 2 === 0;
      const [a, b, c, d] = [
        ...[at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)],
      ] as [Dot, Dot, Dot, Dot];
      const [low, high] = [
        STAINS[(2 * mirror + j) % 5]!,
        STAINS[(2 * mirror + j + 2) % 5]!,
      ];
      made.glass(low, ALPHA.stain, rising ? [a, b, c] : [a, b, d]);
      made.glass(high, ALPHA.stain, rising ? [a, c, d] : [b, c, d]);
    }
  }
  made.forward();
  for (let j = 0; j < ROWS; j++) {
    for (let i = 0; i < COLS; i++) {
      const rising = (i + j) % 2 === 0;
      made.lead(
        at(i, j + (rising ? 0 : 1)),
        at(i + 1, j + (rising ? 1 : 0)),
        TALL,
      );
    }
  }
  for (let j = 0; j <= ROWS; j += 2) {
    made.lead(at(0, j), at(COLS, j), TALL);
  }
  for (const i of [0, 2, COLS]) {
    made.lead(at(i, 0), at(i, ROWS), TALL);
  }
  // Le rond, au tiers supérieur
  const [high, wide] = [0.16, 0.36];
  const spot = ([x, y]: Dot, size = 1): Dot => [
    ...([x * size * wide * 2, high + (y * size * wide * 2) / TALL] as const),
  ];
  const round = (r: number) =>
    Array.from({ length: 14 }, (_, k) => {
      const turn = (k / 14) * 2 * Math.PI;
      return spot([r * Math.cos(turn), r * Math.sin(turn)]);
    });
  made.forward();
  made.glass(LEAD, 0.95, round(0.5));
  made.forward();
  made.glass(STAINS[2], 0.92, round(0.45));
  made.forward();
  made.glass(
    "#f7f0dc",
    1,
    DRUMSTICK.bone.map((dot) => spot(dot)),
  );
  for (const [x, y] of [
    ...([
      [-0.33, -0.36],
      [-0.4, -0.27],
    ] as const),
  ]) {
    const knob = [0, 1, 2, 3, 4, 5].map((k) => (k / 3) * Math.PI);
    made.glass(
      ...(["#f7f0dc", 1] as const),
      knob.map((turn) =>
        spot([x + 0.07 * Math.cos(turn), y + 0.07 * Math.sin(turn)]),
      ),
    );
  }
  made.glass(
    "#c4581e",
    1,
    DRUMSTICK.meat.map((dot) => spot(dot)),
  );
  return made.done();
}
