import {
  BufferGeometry,
  CanvasTexture,
  Color,
  Float32BufferAttribute,
  Group,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PlaneGeometry,
  RepeatWrapping,
  SRGBColorSpace,
} from "three/webgpu";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Block, Room } from "../sim/room";
import type { Decor } from "./decor";
import { blockGeometry } from "./room-view";

/** Une teinte par immeuble, pour savoir où l'on est ; gris partout ailleurs */
export interface Quarter {
  readonly name: string;
  readonly tint: string;
  readonly min: readonly [x: number, z: number];
  readonly max: readonly [x: number, z: number];
  /** Le nom de chaque étage, du bas jusqu'au toit */
  readonly floors: readonly (readonly [name: string, y: number])[];
}

const STREET = "#8b8f9c";
const SOIL = "#6c707c";
/** Une page de la planche des noms (px), et la largeur d'une pancarte (m) */
const PAGE = { wide: 512, high: 64 } as const;
const BOARD = 4.4;

/** Carreaux de 1 m : on y lit les distances */
function grid(): CanvasTexture<OffscreenCanvas> {
  const size = 128;
  const canvas = new OffscreenCanvas(size, size);
  const pen = canvas.getContext("2d")!;
  pen.fillStyle = "#ffffff";
  pen.fillRect(0, 0, size, size);
  pen.fillStyle = "#e4e4ea";
  pen.fillRect(0, 0, size / 2, size / 2);
  pen.fillRect(size / 2, size / 2, size / 2, size / 2);
  pen.strokeStyle = "#a8a8b4";
  pen.lineWidth = 2;
  pen.strokeRect(0, 0, size / 2, size / 2);
  pen.strokeRect(size / 2, size / 2, size / 2, size / 2);
  const texture = new CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

const tintOf = (block: Block, quarters: readonly Quarter[]): string => {
  const [x, z] = [0, 2].map((k) => (block.min[k]! + block.max[k]!) / 2) as [
    number,
    number,
  ];
  if (block.max[1] <= 0.01) {
    return SOIL;
  }
  return (
    quarters.find(
      ({ min, max }) => x > min[0] && x < max[0] && z > min[1] && z < max[1],
    )?.tint ?? STREET
  );
};

function painted(block: Block, quarters: readonly Quarter[]): BufferGeometry {
  const geometry = blockGeometry(
    block.look === "crate" ? { ...block, look: "plank" } : block,
  );
  // (les meubles se détachent des murs)
  const shade =
    block.look === "plank" ? 0.72 : block.look === "crate" ? 0.55 : 1;
  const { r, g, b } = new Color(tintOf(block, quarters)).multiplyScalar(shade);
  const { count } = geometry.getAttribute("position");
  const color = Array.from({ length: count }, () => [r, g, b]).flat();
  geometry.setAttribute("color", new Float32BufferAttribute(color, 3));
  return geometry;
}

/** Le nom de chaque étage, sur les deux façades, du côté de l'avenue et de la ruelle */
function boards(quarters: readonly Quarter[]): Mesh {
  const names = quarters.flatMap((quarter) =>
    quarter.floors.map(([name, y]) => ({ ...quarter, name, y })),
  );
  const canvas = new OffscreenCanvas(PAGE.wide, PAGE.high * names.length);
  const pen = canvas.getContext("2d")!;
  pen.font = "bold 40px sans-serif";
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  const planes = names.flatMap(({ name, tint, y, min, max }, i) => {
    pen.fillStyle = "#14141c";
    pen.fillRect(0, i * PAGE.high, PAGE.wide, PAGE.high);
    pen.fillStyle = tint;
    pen.fillText(name, PAGE.wide / 2, (i + 0.5) * PAGE.high, PAGE.wide - 24);
    const x = (min[0] + max[0]) / 2;
    return [
      { z: max[1] + 0.03, turn: 0 },
      { z: min[1] - 0.03, turn: Math.PI },
    ].map(({ z, turn }) => {
      const plane = new PlaneGeometry(BOARD, (BOARD * PAGE.high) / PAGE.wide);
      const uv = plane.getAttribute("uv");
      for (let k = 0; k < uv.count; k++) {
        uv.setY(k, 1 - (i + 1 - uv.getY(k)) / names.length);
      }
      return plane.rotateY(turn).translate(x, y + 2.8, z);
    });
  });
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  const mesh = new Mesh(
    mergeGeometries(planes),
    new MeshBasicMaterial({ map: texture }),
  );
  planes.forEach((plane) => plane.dispose());
  return mesh;
}

/**
 * Une carte en chantier, en volumes : les blocs des collisions tels quels. Ce qui laisse
 * passer les balles est transparent. À remplacer par le vrai décor.
 */
export class DraftView implements Decor {
  readonly root = new Group();
  onNoise = null;

  constructor({ blocks }: Room, quarters: readonly Quarter[]) {
    const shown = blocks.filter(({ edge }) => !edge);
    const map = grid();
    for (const open of [false, true]) {
      // (les volées en fer se voient, même si les balles y passent)
      const parts = shown
        .filter((block) => (!!block.open && !block.rise) === open)
        .map((block) => painted(block, quarters));
      const mesh = new Mesh(
        mergeGeometries(parts),
        new MeshLambertMaterial({
          ...{ map, vertexColors: true },
          ...(open && { transparent: true, opacity: 0.35, depthWrite: false }),
        }),
      );
      parts.forEach((part) => part.dispose());
      mesh.castShadow = !open;
      mesh.receiveShadow = true;
      this.root.add(mesh);
    }
    this.root.add(boards(quarters));
  }

  update(): void {
    // (rien n'y bouge encore)
  }
}

const [ONE, TWO, ROOF] = [3.4, 6.8, 10.2];

export const KARAOKE_QUARTERS: readonly Quarter[] = [
  {
    ...{ name: "jeux", tint: "#c7a0e8", min: [-20.5, -18.5], max: [-4, -5] },
    floors: [
      ...([
        ["Pinces à peluches", 0],
        ["Bornes d'arcade", ONE],
        ["Jeu de danse", TWO],
        ["Toit des jeux", ROOF],
      ] as const),
    ],
  },
  {
    ...{ name: "restos", tint: "#f0a878", min: [-1, -18.5], max: [12, -5] },
    floors: [
      ...([
        ["Ramen", 0],
        ["Sushis", ONE],
        ["Bar minuscule", TWO],
        ["Toit du monstre", ROOF],
      ] as const),
    ],
  },
  {
    ...{ name: "karaoké", tint: "#f08cb4", min: [-12, 5], max: [1, 18.5] },
    floors: [
      ...([
        ["Supérette", 0],
        ["Petites salles", ONE],
        ["Grande salle", TWO],
        ["Toit du karaoké", ROOF],
      ] as const),
    ],
  },
  {
    ...{ name: "hôtel", tint: "#8cc8e0", min: [4, 5], max: [20.5, 18.5] },
    floors: [
      ...([
        ["Accueil et bains", 0],
        ["Cabines", ONE],
        ["Cabines et repos", TWO],
        ["Toit de l'hôtel", ROOF],
      ] as const),
    ],
  },
];
