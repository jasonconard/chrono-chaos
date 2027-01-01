import {
  CanvasTexture,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  SRGBColorSpace,
} from "three/webgpu";

/** Redessiné aussi souvent (s) : au-delà, le Quest passerait son temps à envoyer l'image */
const EVERY = 1 / 15;

/** Un petit dessin carré qui bouge sans cesse : le radar, ou les regards des gardes */
export class Dial {
  readonly mesh: Mesh<PlaneGeometry, MeshBasicMaterial>;
  private readonly texture: CanvasTexture;
  private readonly pen: CanvasRenderingContext2D;
  private age = EVERY;
  private paint: ((pen: CanvasRenderingContext2D) => void) | null = null;

  /** `wide` : son côté en vrai (m) ; `size` : celui de son image (px) */
  constructor(wide: number, size: number, order = 1001) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    this.pen = canvas.getContext("2d")!;
    this.texture = new CanvasTexture(canvas);
    this.texture.colorSpace = SRGBColorSpace;
    this.mesh = new Mesh(
      new PlaneGeometry(wide, wide),
      new MeshBasicMaterial({
        ...{ map: this.texture, transparent: true, depthTest: false },
        ...{ fog: false, toneMapped: false },
      }),
    );
    this.mesh.renderOrder = order;
    this.mesh.visible = false;
  }

  /** Ce qu'il montre maintenant ; nul : rien */
  show(paint: ((pen: CanvasRenderingContext2D) => void) | null): void {
    this.paint = paint;
  }

  update(dt: number, wanted: boolean): void {
    const { mesh, paint, pen, texture } = this;
    this.age += dt;
    mesh.visible = wanted && paint !== null;
    if (mesh.visible && this.age >= EVERY) {
      this.age = 0;
      paint!(pen);
      texture.needsUpdate = true;
    }
  }
}

/** Le fond du cadran : soi au milieu, son regard devant, deux cercles */
export function dialFace(pen: CanvasRenderingContext2D, size: number): void {
  const c = size / 2;
  const disc = (r: number) => {
    pen.beginPath();
    pen.arc(c, c, r, 0, 2 * Math.PI);
  };
  // (dessous : ce qui est déjà dessiné reste devant)
  pen.globalCompositeOperation = "destination-over";
  pen.fillStyle = "#ffffff";
  disc(size * 0.025);
  pen.fill();
  pen.strokeStyle = "#35e0ff66";
  pen.lineWidth = 2;
  disc(size * 0.17);
  pen.stroke();
  pen.strokeStyle = "#35e0ffb0";
  disc(c - 2);
  pen.stroke();
  pen.fillStyle = "#35e0ff2e";
  pen.beginPath();
  pen.moveTo(c, c);
  pen.arc(c, c, c - 2, -Math.PI / 2 - 0.576, -Math.PI / 2 + 0.576);
  pen.fill();
  pen.fillStyle = "#04101cd8";
  disc(c - 2);
  pen.fill();
  pen.globalCompositeOperation = "source-over";
}
