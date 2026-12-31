import {
  CanvasTexture,
  DoubleSide,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  SRGBColorSpace,
} from "three/webgpu";

const SIZE = { w: 640, h: 400 } as const;
/** Redessiné aussi souvent (s) */
const EVERY = 0.5;

/** Un panneau de texte : petit au-dessus de la main gauche, ou grand devant soi */
export class Wrist {
  readonly mesh: Mesh<PlaneGeometry, MeshBasicMaterial>;
  private readonly texture: CanvasTexture;
  private readonly pen: CanvasRenderingContext2D;
  private age = EVERY;

  /** `wide` : sa largeur en vrai (m) ; `front` : il passe devant tout, voile compris */
  constructor(wide = 0.22, front = false) {
    const canvas = document.createElement("canvas");
    canvas.width = SIZE.w;
    canvas.height = SIZE.h;
    this.pen = canvas.getContext("2d")!;
    this.texture = new CanvasTexture(canvas);
    this.texture.colorSpace = SRGBColorSpace;
    this.mesh = new Mesh(
      new PlaneGeometry(wide, (wide * SIZE.h) / SIZE.w),
      new MeshBasicMaterial({
        ...{ map: this.texture, side: DoubleSide },
        ...{ fog: false, toneMapped: false },
        ...{ depthTest: !front, transparent: front },
      }),
    );
    this.mesh.renderOrder = front ? 1001 : 0;
    this.mesh.visible = false;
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
    const { title, lines } = write();
    pen.fillStyle = "#1b1420";
    pen.fillRect(0, 0, SIZE.w, SIZE.h);
    pen.fillStyle = "#ffc94d";
    pen.font = "bold 40px sans-serif";
    pen.fillText(title, 28, 60, SIZE.w - 56);
    pen.fillStyle = "#ffffff";
    pen.font = "28px sans-serif";
    lines.forEach((line, i) =>
      pen.fillText(line, 28, 116 + i * 44, SIZE.w - 56),
    );
    texture.needsUpdate = true;
  }
}
