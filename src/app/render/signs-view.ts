import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Group,
  Mesh,
  MeshBasicNodeMaterial,
  type NodeMaterial,
  SRGBColorSpace,
  type TextureNode,
} from "three/webgpu";
import { texture, uv } from "three/tsl";
import {
  type Hand,
  MOST_PLACARDS,
  type Placard,
  fitText,
} from "../craft/placards";

/** Une case par pancarte, sur une seule image (px) */
export const CELL = { w: 340, h: 128 };
const ACROSS = 3;
export const SHEET = {
  w: ACROSS * CELL.w,
  h: Math.ceil(MOST_PLACARDS / ACROSS) * CELL.h,
};
/** De l'encre très sombre : elle se lit sur une planche claire, à toute heure */
const INKS: Readonly<Record<Hand, string>> = {
  town: "#241009",
  tower: "#10141c",
};
const FONTS: Readonly<Record<Hand, string>> = {
  town: '"Rockwell", "Noto Serif", Georgia, serif',
  tower: '"Chakra Petch", "Arial Narrow", sans-serif',
};
/** Ce qu'une ligne garde d'air au-dessus et en dessous, et ce que le texte laisse au bord */
const [LINE, MARGIN] = [1.04, 0.94];

type Pen = OffscreenCanvasRenderingContext2D;
/** Les pixels d'un mètre : la face entière tient dans sa case */
const scaleOf = ({ w, h }: Placard): number => Math.min(CELL.w / w, CELL.h / h);
const cornerOf = (at: number): readonly [number, number] => [
  (at % ACROSS) * CELL.w,
  Math.floor(at / ACROSS) * CELL.h,
];

/** Une face par texte, deux quand la pancarte se lit des deux côtés */
export function signShape(placards: readonly Placard[]): BufferGeometry {
  const faces = placards.flatMap((one, at) =>
    [false, ...(one.both ? [true] : [])].map((back) => ({ one, at, back })),
  );
  const count = faces.length * 4;
  const places = new Float32Array(count * 3);
  const uvs = new Float32Array(count * 2);
  // (les mêmes octets que la maquette, pour que sa coupe emporte aussi le texte)
  const facing = new Int8Array(count * 4);
  const colors = new Uint8Array(count * 4).fill(255);
  const index = new Uint16Array(faces.length * 6);
  faces.forEach(({ one, at, back }, face) => {
    const { x, y, z, w, h, yaw, deep, sides = 0 } = one;
    const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
    const way = back ? -1 : 1;
    const behind = back ? 2 * deep : 0;
    const [left, up] = cornerOf(at);
    const px = scaleOf(one);
    for (let k = 0; k < 4; k++) {
      const i = face * 4 + k;
      const [right, high] = [k === 1 || k === 2, k > 1];
      const along = (right ? w / 2 : -w / 2) * way;
      places.set(
        [
          x - sin * behind + cos * along,
          y + (high ? h / 2 : -h / 2),
          z - cos * behind - sin * along,
        ],
        i * 3,
      );
      uvs.set(
        [
          (left + (right ? w * px : 0)) / SHEET.w,
          1 - (up + (high ? 0 : h * px)) / SHEET.h,
        ],
        i * 2,
      );
      facing.set(
        [Math.round(sin * way * 127), 0, Math.round(cos * way * 127), sides],
        i * 4,
      );
    }
    index.set(
      [0, 1, 2, 0, 2, 3].map((k) => face * 4 + k),
      face * 6,
    );
  });
  const shape = new BufferGeometry();
  shape.setAttribute("position", new BufferAttribute(places, 3));
  shape.setAttribute("uv", new BufferAttribute(uvs, 2));
  shape.setAttribute("facing", new BufferAttribute(facing, 4, true));
  shape.setAttribute("color", new BufferAttribute(colors, 4, true));
  shape.setAttribute(
    "glow",
    new BufferAttribute(new Uint8Array(count * 3), 3, true),
  );
  return shape.setIndex(new BufferAttribute(index, 1));
}

/** Écrit chaque texte dans sa case, le plus gros possible */
function write(pen: Pen, placards: readonly Placard[]): void {
  pen.clearRect(0, 0, SHEET.w, SHEET.h);
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  placards.forEach((one, at) => {
    const font = (size: number) => `700 ${size}px ${FONTS[one.hand]}`;
    pen.font = font(100);
    const wide = (line: string) => pen.measureText(line).width / 100;
    const px = scaleOf(one);
    const [w, h] = [one.w * px, one.h * px];
    const fit = fitText(one.text, wide, w * MARGIN, (h * MARGIN) / LINE);
    if (!fit) {
      return;
    }
    const [left, up] = cornerOf(at);
    const step = fit.size * LINE;
    pen.font = font(fit.size);
    pen.fillStyle = INKS[one.hand];
    fit.lines.forEach((line, k) => {
      const down = (k - (fit.lines.length - 1) / 2) * step;
      pen.fillText(line, left + w / 2, up + h / 2 + down);
    });
  });
}

/** La matière du texte, à partir de l'image où il est écrit */
export type Ink = (sheet: TextureNode<"vec4">) => NodeMaterial;

const plain: Ink = (sheet) => {
  const material = new MeshBasicNodeMaterial();
  material.colorNode = sheet.rgb;
  return material;
};

/**
 * Tout ce qui est écrit sur les pancartes d'une carte : une image, un maillage, et rien du
 * tout sans pancarte. Le texte se pose sur la planche, qui est un objet du kit.
 */
export class SignsView {
  readonly root = new Group();
  private pen: Pen | null = null;
  private sheet: CanvasTexture<OffscreenCanvas> | null = null;
  private mesh: Mesh | null = null;
  /** Ce qui est montré, et ce qui est écrit sur l'image */
  private shown = "[]";
  private written = "";
  private gone = false;

  constructor(
    private readonly ink: Ink = plain,
    /** À redessiner : la police vient d'arriver */
    private readonly wake: () => void = () => undefined,
  ) {}

  show(placards: readonly Placard[]): void {
    const now = JSON.stringify(placards);
    if (now === this.shown) {
      return;
    }
    this.shown = now;
    if (placards.length > 0) {
      this.mesh ??= this.prepare();
      this.mesh.geometry.dispose();
      this.mesh.geometry = signShape(placards);
      this.engrave(placards);
    }
    if (this.mesh) {
      this.mesh.visible = placards.length > 0;
    }
  }

  dispose(): void {
    this.gone = true;
    this.root.removeFromParent();
    this.mesh?.geometry.dispose();
    (this.mesh?.material as NodeMaterial | undefined)?.dispose();
    this.sheet?.dispose();
  }

  private prepare(): Mesh {
    const canvas = new OffscreenCanvas(SHEET.w, SHEET.h);
    this.pen = canvas.getContext("2d")!;
    const sheet = (this.sheet = new CanvasTexture(canvas));
    sheet.colorSpace = SRGBColorSpace;
    sheet.anisotropy = 4;
    const at = texture(sheet, uv()) as TextureNode<"vec4">;
    const material = this.ink(at);
    material.opacityNode = at.a;
    material.transparent = true;
    material.depthWrite = false;
    // (à deux doigts de la planche : de loin, les deux se disputeraient les pixels)
    material.polygonOffset = true;
    material.polygonOffsetFactor = material.polygonOffsetUnits = -2;
    const mesh = new Mesh(new BufferGeometry(), material);
    // (avant les vitres, qui passent devant)
    mesh.renderOrder = -1;
    this.root.add(mesh);
    return mesh;
  }

  /** N'écrit que si un texte a changé : déplacer une pancarte ne coûte que ses quatre coins */
  private engrave(placards: readonly Placard[]): void {
    const texts = JSON.stringify(
      placards.map(({ text, hand, w, h }) => [text, hand, w / h]),
    );
    if (texts === this.written) {
      return;
    }
    this.written = texts;
    write(this.pen!, placards);
    this.sheet!.needsUpdate = true;
    // (la police du jeu arrive parfois après la carte)
    const needed = [...new Set(placards.map(({ hand }) => FONTS[hand]))]
      .map((font) => `700 32px ${font}`)
      .filter((font) => !document.fonts.check(font));
    if (needed.length > 0) {
      void Promise.allSettled(
        needed.map((font) => document.fonts.load(font)),
      ).then(() => {
        if (!this.gone && this.written === texts) {
          write(this.pen!, placards);
          this.sheet!.needsUpdate = true;
          this.wake();
        }
      });
    }
  }
}
