import {
  CanvasTexture,
  DoubleSide,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  SRGBColorSpace,
} from "three/webgpu";

const SIZE = { w: 640, h: 400 };
const FONT = '"Chakra Petch", "Arial Narrow", sans-serif';
/** Redessiné aussi souvent (s) */
const EVERY = 0.5;

/** Un panneau de texte : petit au-dessus de la main gauche, ou grand devant soi */
export class Wrist {
  readonly mesh: Mesh<PlaneGeometry, MeshBasicMaterial>;
  private readonly texture: CanvasTexture;
  private readonly pen: CanvasRenderingContext2D;
  private age = EVERY;

  /** `wide` : sa largeur en vrai (m) ; `front` : il passe devant tout, voile compris */
  constructor(
    wide = 0.22,
    front = false,
    private readonly size = SIZE,
  ) {
    const { w, h } = size;
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    this.pen = canvas.getContext("2d")!;
    this.texture = new CanvasTexture(canvas);
    this.texture.colorSpace = SRGBColorSpace;
    this.mesh = new Mesh(
      new PlaneGeometry(wide, (wide * h) / w),
      new MeshBasicMaterial({
        ...{ map: this.texture, side: DoubleSide },
        ...{ fog: false, toneMapped: false },
        ...{ depthTest: !front, transparent: front },
      }),
    );
    this.mesh.renderOrder = front ? 1001 : 0;
    this.mesh.visible = false;
  }

  /** Le texte a changé : sans attendre */
  refresh(): void {
    this.age = EVERY;
  }

  /** `write` n'est appelé que lorsqu'il faut redessiner */
  update(
    dt: number,
    shown: boolean,
    write: () => { title: string; lines: readonly string[] },
  ): void {
    this.mesh.visible = shown;
    this.age += dt;
    if (!shown || this.age < EVERY) {
      return;
    }
    this.age = 0;
    const { pen, texture } = this;
    const { w, h } = this.size;
    const { title, lines } = write();
    pen.fillStyle = "#1b1420";
    pen.fillRect(0, 0, w, h);
    pen.fillStyle = "#ffc94d";
    pen.font = `700 40px ${FONT}`;
    // (une annonce seule se centre)
    const alone = lines.length === 0;
    pen.textAlign = alone ? "center" : "left";
    pen.fillText(title, alone ? w / 2 : 28, 60, w - 56);
    pen.textAlign = "left";
    pen.fillStyle = "#ffffff";
    pen.font = `600 28px ${FONT}`;
    lines.forEach((line, i) => pen.fillText(line, 28, 116 + i * 44, w - 56));
    texture.needsUpdate = true;
  }
}
