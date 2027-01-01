import {
  CanvasTexture,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  Quaternion,
  SRGBColorSpace,
  Vector3,
} from "three/webgpu";
import {
  type Button,
  type Item,
  type MedalSign,
  type Picture,
  SIZE,
  type Sheet,
  type Text,
  buttonAt,
  faceOf,
} from "./sheet";

/** En vrai (m) */
const WIDE = 1.9;
/** À cette distance de celui qui regarde */
export const AWAY = 1.8;
const TALL = (WIDE * SIZE.h) / SIZE.w;
const FONT = '"Chakra Petch", "Arial Narrow", sans-serif';
/** Les couleurs des autres écrans (styles.scss) */
const INK = {
  ...{ back: "#06101ef2", edge: "#2fdcff", plate: "#0d2336", dim: "#3b5266" },
  ...{ plain: "#ffffff", soft: "#a9c4d6", gold: "#ffc94d", alarm: "#ff8a7a" },
  ...{ lit: "#123f58", on: "#2fdcff", main: "#ff8b2b", dark: "#06101e" },
} as const;
const METAL = {
  ...{ bronze: "#d9834a", silver: "#dfe9f0", gold: "#ffc94d" },
  platinum: "#b8fff4",
} as const;
/** Coin coupé des boutons (px) */
const CUT = 16;
/** Un portrait en pied : la part du haut où est le visage ; en petit, de plus près */
const FACE = { skip: 0.03, part: 0.34, close: 0.58, small: 150 } as const;

const back = new Quaternion();
const spot = new Vector3();
const way = new Vector3();

/** Où un rayon touche ce rectangle, en parts de sa largeur et de sa hauteur ; nul : à côté */
export function strike(
  from: Vector3,
  ray: Quaternion,
  at: Vector3,
  turn: Quaternion,
  { w, h }: { readonly w: number; readonly h: number },
): { readonly u: number; readonly v: number; readonly far: number } | null {
  back.copy(turn).invert();
  spot.copy(from).sub(at).applyQuaternion(back);
  way.set(0, 0, -1).applyQuaternion(ray).applyQuaternion(back);
  const far = -spot.z / way.z;
  if (spot.z <= 0 || way.z >= 0 || !Number.isFinite(far)) {
    return null;
  }
  const u = (spot.x + way.x * far) / w + 0.5;
  const v = 0.5 - (spot.y + way.y * far) / h;
  return u >= 0 && u <= 1 && v >= 0 && v <= 1 ? { u, v, far } : null;
}

/** Le panneau des menus : il dessine une page, et dit quel bouton est visé */
export class Screen {
  readonly mesh: Mesh<PlaneGeometry, MeshBasicMaterial>;
  private readonly texture: CanvasTexture;
  private readonly pen: CanvasRenderingContext2D;
  private readonly images = new Map<string, HTMLImageElement>();
  private sheet: Sheet = { title: "", items: [] };
  /** Ce qui est dessiné : pareil, on ne refait rien */
  private drawn = "";
  private fresh = false;

  constructor() {
    const canvas = document.createElement("canvas");
    canvas.width = SIZE.w;
    canvas.height = SIZE.h;
    this.pen = canvas.getContext("2d")!;
    this.texture = new CanvasTexture(canvas);
    this.texture.colorSpace = SRGBColorSpace;
    this.mesh = new Mesh(
      new PlaneGeometry(WIDE, TALL),
      new MeshBasicMaterial({
        ...{ map: this.texture, transparent: true, depthTest: false },
        ...{ fog: false, toneMapped: false },
      }),
    );
    // (par-dessus le voile et les panneaux du jeu)
    this.mesh.renderOrder = 1002;
    this.mesh.visible = false;
    // (la police du jeu arrive parfois après la première page)
    void document.fonts?.load(`700 32px ${FONT}`).then(() => {
      this.fresh = true;
    });
  }

  /** Posé devant celui qui regarde, à hauteur de ses yeux */
  stand(head: Vector3, yaw: number, far = AWAY): void {
    const { position, rotation } = this.mesh;
    position.set(-Math.sin(yaw), 0, -Math.cos(yaw)).multiplyScalar(far);
    position.add(head).y -= 0.08;
    rotation.set(0, yaw, 0);
  }

  /** La page du moment, et le bouton visé */
  show(sheet: Sheet, lit: Button | null): void {
    const face = `${lit ? sheet.items.indexOf(lit) : -1} ${faceOf(sheet)}`;
    this.sheet = sheet;
    if (face !== this.drawn || this.fresh) {
      this.drawn = face;
      this.fresh = false;
      this.paint(lit);
    }
  }

  /** Où ce rayon touche le panneau, et le bouton de cette page qui est là */
  aimed(sheet: Sheet, from: Vector3, ray: Quaternion) {
    const { position, quaternion } = this.mesh;
    const size = { w: WIDE, h: TALL };
    const hit = strike(from, ray, position, quaternion, size);
    return (
      hit && {
        far: hit.far,
        button: buttonAt(sheet, hit.u * SIZE.w, hit.v * SIZE.h),
      }
    );
  }

  private paint(lit: Button | null): void {
    const { pen, sheet, texture } = this;
    const { w, h } = SIZE;
    pen.clearRect(0, 0, w, h);
    this.plate({ x: 3, y: 3, w: w - 6, h: h - 6 }, 34);
    pen.fillStyle = INK.back;
    pen.fill();
    pen.strokeStyle = INK.edge;
    pen.lineWidth = 4;
    pen.stroke();
    pen.textBaseline = "middle";
    this.write(sheet.title.toUpperCase(), 50, 70, w - 100, 50, INK.plain);
    for (const item of sheet.items) {
      this.item(item, item === lit);
    }
    texture.needsUpdate = true;
  }

  private item(item: Item, lit: boolean): void {
    if (item.kind === "button") {
      this.button(item, lit);
    } else if (item.kind === "image") {
      this.picture(item);
    } else if (item.kind === "medal") {
      this.medal(item);
    } else {
      this.text(item);
    }
  }

  private button(button: Button, lit: boolean): void {
    if (button.color) {
      this.swatch(button, lit);
      return;
    }
    const { at, label, more, image, face, tone, on, off, badge } = button;
    const { pen } = this;
    const main = tone === "main";
    const full = on || main;
    this.plate(at, CUT);
    pen.fillStyle = off
      ? INK.dark
      : on
        ? INK.on
        : main
          ? INK.main
          : lit
            ? INK.lit
            : INK.plate;
    pen.fill();
    pen.strokeStyle = off ? INK.dim : lit ? INK.plain : INK.edge;
    pen.lineWidth = lit ? 6 : 3;
    pen.stroke();
    const color = off ? INK.dim : full ? INK.dark : INK.plain;
    if (button.card) {
      this.card(button, color);
      return;
    }
    let { x, w } = at;
    if (image) {
      const wide = Math.min(at.h * (face ? 1 : 1.5), at.w * 0.42);
      this.picture({
        ...{ kind: "image", image, face },
        at: { x: x + 10, y: at.y + 10, w: wide - 10, h: at.h - 20 },
      });
      x += wide;
      w -= wide;
    }
    w -= badge ? at.h * 0.75 : 0;
    // (une flèche, ou une touche du clavier, se lit de loin)
    const size =
      label.length === 1
        ? at.h * 0.6
        : Math.min(40, at.h * (more ? 0.34 : 0.46));
    const middle = at.y + at.h / 2;
    const align = image ? "left" : "center";
    const room = [x + 16, w - 32] as const;
    if (more) {
      this.write(
        label,
        room[0],
        middle - size * 0.5,
        room[1],
        size,
        color,
        align,
      );
      const soft = off ? INK.dim : full ? INK.dark : INK.soft;
      const small = size * 0.68;
      this.write(
        more,
        room[0],
        middle + size * 0.72,
        room[1],
        small,
        soft,
        align,
      );
    } else {
      this.write(label, room[0], middle + 2, room[1], size, color, align);
    }
  }

  /** Une couleur à prendre ; celle qu'on porte a un double bord */
  private swatch({ at, color, on }: Button, lit: boolean): void {
    const { pen } = this;
    pen.fillStyle = color!;
    pen.fillRect(at.x, at.y, at.w, at.h);
    if (on) {
      pen.strokeStyle = INK.dark;
      pen.lineWidth = 14;
      pen.strokeRect(at.x, at.y, at.w, at.h);
    }
    pen.strokeStyle = on || lit ? INK.plain : INK.dim;
    pen.lineWidth = on || lit ? 6 : 2;
    pen.strokeRect(at.x, at.y, at.w, at.h);
  }

  /** L'image entière, puis le nom ; verrouillée, elle est pâle */
  private card({ at, label, more, image, off }: Button, color: string): void {
    const { pen } = this;
    const source = image ? this.find(image) : null;
    const line = more ? 19 : 22;
    const words = line * (more ? 2.5 : 1.4);
    if (source) {
      const { naturalWidth: iw, naturalHeight: ih } = source;
      const k = Math.min((at.w - 12) / iw, (at.h - words - 10) / ih);
      const [w, h] = [iw * k, ih * k];
      pen.globalAlpha = off ? 0.3 : 1;
      pen.drawImage(source, at.x + (at.w - w) / 2, at.y + 6, w, h);
      pen.globalAlpha = 1;
    }
    const last = at.y + at.h - line * 0.8;
    const width = at.w - 16;
    const put = (words: string, y: number, ink: string) =>
      this.write(words, at.x + 8, y, width, line, ink, "center");
    put(label, more ? last - line * 1.1 : last, color);
    if (more) {
      put(more, last, INK.gold);
    }
  }

  /** Un disque et son bord ; pas encore gagnée, un simple cercle */
  private medal({ at, medal }: MedalSign): void {
    const { pen } = this;
    const [x, y] = [at.x + at.w / 2, at.y + at.h / 2];
    const r = Math.min(at.w, at.h) * 0.32;
    const disc = (radius: number) => {
      pen.beginPath();
      pen.arc(x, y, radius, 0, 2 * Math.PI);
    };
    pen.lineWidth = Math.max(3, r * 0.14);
    disc(r);
    if (medal) {
      pen.fillStyle = METAL[medal];
      pen.fill();
      pen.strokeStyle = INK.dark;
      disc(r * 0.72);
    } else {
      pen.strokeStyle = INK.dim;
    }
    pen.stroke();
  }

  private text({ at, text, size = 30, tone = "plain", align }: Text): void {
    this.write(text, at.x, at.y + at.h / 2, at.w, size, INK[tone], align);
  }

  private write(
    text: string,
    x: number,
    y: number,
    w: number,
    size: number,
    color: string,
    align: "left" | "center" = "left",
  ): void {
    const { pen } = this;
    pen.font = `700 ${size}px ${FONT}`;
    pen.fillStyle = color;
    pen.textAlign = align;
    pen.fillText(text, align === "center" ? x + w / 2 : x, y, w);
  }

  /** L'image remplit sa case, coupée s'il le faut */
  private picture({ at, image, face }: Picture): void {
    const source = this.find(image);
    const { pen } = this;
    if (!source) {
      return;
    }
    const { naturalWidth: iw, naturalHeight: ih } = source;
    const top = face ? ih * FACE.skip : 0;
    const high = face ? ih * FACE.part : ih;
    const wide = face && at.h < FACE.small ? iw * FACE.close : iw;
    const k = Math.max(at.w / wide, at.h / (high * (wide / iw)));
    const [sw, sh] = [at.w / k, at.h / k];
    const [sx, sy] = [(iw - sw) / 2, top + (face ? 0 : (high - sh) / 2)];
    pen.drawImage(source, sx, sy, sw, sh, at.x, at.y, at.w, at.h);
  }

  /** Nulle tant qu'elle n'est pas arrivée : la page sera redessinée */
  private find(url: string): HTMLImageElement | null {
    let image = this.images.get(url);
    if (!image) {
      image = new Image();
      image.onload = () => (this.fresh = true);
      image.src = url;
      this.images.set(url, image);
    }
    return image.complete && image.naturalWidth > 0 ? image : null;
  }

  /** Un rectangle aux deux coins coupés, comme les boutons des menus */
  private plate({ x, y, w, h }: Item["at"], cut: number): void {
    const { pen } = this;
    pen.beginPath();
    pen.moveTo(x + cut, y);
    pen.lineTo(x + w, y);
    pen.lineTo(x + w, y + h - cut);
    pen.lineTo(x + w - cut, y + h);
    pen.lineTo(x, y + h);
    pen.lineTo(x, y + cut);
    pen.closePath();
  }
}
