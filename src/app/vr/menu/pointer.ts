import {
  BoxGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  SphereGeometry,
} from "three/webgpu";
import { PadEdges } from "../../input/gamepad";
import { type Wearer, shake } from "../wearer";
import type { Screen } from "./screen";
import type { Button, Sheet } from "./sheet";

const TRIGGER = 0;
/** À côté du panneau, le rayon s'arrête là (m) */
const LOST = 1.2;
const TICK = { force: 0.25, time: 18 } as const;
const SIDES = ["right", "left"] as const;

/** Un rayon par manette : celle qui a appuyé la dernière vise */
export class Pointer {
  /** À accrocher au même support que le panneau */
  readonly root = new Group();
  private readonly beam: Mesh;
  private readonly dot: Mesh;
  private readonly edges = { left: new PadEdges(), right: new PadEdges() };
  private side: (typeof SIDES)[number] = "right";
  private lit: string | null = null;

  constructor() {
    const paint = (color: number, opacity: number) =>
      new MeshBasicMaterial({
        ...{ color, opacity, transparent: true, depthTest: false },
        ...{ fog: false, toneMapped: false },
      });
    this.beam = new Mesh(
      new BoxGeometry(0.004, 0.004, 1).translate(0, 0, -0.5),
      paint(0x2fdcff, 0.6),
    );
    this.dot = new Mesh(new SphereGeometry(0.011, 12, 8), paint(0xffffff, 1));
    this.beam.renderOrder = this.dot.renderOrder = 1003;
    this.root.add(this.beam, this.dot);
    this.root.visible = false;
  }

  /** Un menu s'ouvre : une gâchette déjà tenue n'y appuie pas */
  reset(): void {
    this.edges.left.reset();
    this.edges.right.reset();
    this.lit = null;
  }

  /** Montre la page, et rend le bouton sur lequel on vient d'appuyer */
  step(wearer: Wearer, screen: Screen, sheet: Sheet): Button | null {
    const { beam, dot, edges, root } = this;
    let pressed = false;
    for (const side of SIDES) {
      const pad = wearer.held[side];
      if (pad && edges[side].update(pad)(TRIGGER)) {
        // (le premier appui de l'autre main la fait viser, sans rien choisir)
        pressed = this.side === side;
        this.side = side;
      }
    }
    if (!wearer.held[this.side]) {
      this.side = this.side === "right" ? "left" : "right";
    }
    const { at, ray } = wearer.palms[this.side];
    const hit = screen.aimed(sheet, at, ray);
    const button = hit?.button ?? null;
    screen.show(sheet, button);
    const label = button && `${button.label}${button.at.x}${button.at.y}`;
    if (label !== this.lit && button) {
      shake(wearer.held[this.side], TICK);
    }
    this.lit = label;
    root.visible = wearer.held[this.side] !== null;
    beam.position.copy(at);
    beam.quaternion.copy(ray);
    beam.scale.z = hit?.far ?? LOST;
    dot.visible = hit !== null;
    dot.position.set(0, 0, -(hit?.far ?? 0)).applyQuaternion(ray);
    dot.position.add(at);
    return pressed ? button : null;
  }
}
