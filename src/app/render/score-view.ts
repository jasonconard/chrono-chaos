import {
  CanvasTexture,
  Mesh,
  MeshBasicNodeMaterial,
  PlaneGeometry,
  SRGBColorSpace,
} from "three/webgpu";
import { SHOWN } from "../game/judge";
import { FLOORS } from "../sim/karaoke-shell";

/** L'image (px), et l'écran des paroles qu'elle couvre : design/karaoke/inner.py, `paroles2` (m) */
const SIZE = { w: 192, h: 104 } as const;
const SCREEN = {
  ...{ x: -10.1, y: FLOORS.two + 1.75, z: 5.46 },
  ...{ wide: 2.4, high: 1.3 },
} as const;
const SANS = '"Hiragino Sans", "Noto Sans JP", "Noto Sans CJK JP", sans-serif';

/** Ce qu'en pense la machine : « Un génie ! », « Pas mal », « Sans oreille » */
export const verdict = (note: number): string =>
  note >= 90 ? "天才!" : note >= 40 ? "まあまあ" : "音痴";

/** La note d'un tir, à la place des paroles */
export class ScoreView {
  readonly mesh: Mesh;
  private readonly canvas = new OffscreenCanvas(SIZE.w, SIZE.h);
  private readonly image = new CanvasTexture(this.canvas);
  private left = 0;

  constructor() {
    this.image.colorSpace = SRGBColorSpace;
    this.mesh = new Mesh(
      new PlaneGeometry(SCREEN.wide, SCREEN.high),
      new MeshBasicNodeMaterial({ map: this.image }),
    );
    this.mesh.position.set(SCREEN.x, SCREEN.y, SCREEN.z);
    this.mesh.visible = false;
  }

  show(note: number): void {
    const pen = this.canvas.getContext("2d")!;
    const { w, h } = SIZE;
    const good = note >= 90;
    pen.fillStyle = good ? "#b01e5a" : "#1c2a6a";
    pen.fillRect(0, 0, w, h);
    pen.strokeStyle = good ? "#ffd84a" : "#6ad0ff";
    pen.lineWidth = 6;
    pen.strokeRect(3, 3, w - 6, h - 6);
    pen.textAlign = "center";
    pen.textBaseline = "middle";
    pen.fillStyle = "#ffffff";
    pen.font = `900 50px ${SANS}`;
    pen.fillText(`${note}点`, w / 2, 40, w - 20);
    pen.fillStyle = good ? "#ffe890" : "#a8e8ff";
    pen.font = `700 22px ${SANS}`;
    pen.fillText(verdict(note), w / 2, 81, w - 20);
    this.image.needsUpdate = true;
    this.left = SHOWN;
    this.mesh.visible = true;
  }

  update(dt: number): void {
    this.left -= dt;
    this.mesh.visible = this.left > 0;
  }
}
