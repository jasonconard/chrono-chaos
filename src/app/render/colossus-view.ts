import { Color, Group, PerspectiveCamera, Shape } from "three/webgpu";
import { eyeHeight } from "../sim/player";
import { castRay } from "../sim/ray";
import type { World } from "../sim/world";
import { Beacons } from "./beacon";
import { disposeTree } from "./dispose";

const FIRE = new Color("#ff6a2a");
/** Tous les combien vérifier qu'on le voit (s) */
const LOOK = 0.2;
/** La longueur d'un de ses pas (m) */
const STRIDE = 2.3;

/** Le repère du Colosse quand un mur le cache, et le bruit de ses pas */
export class ColossusView {
  readonly root = new Group();
  private readonly sign = new Beacons(emblem(), 1);
  private hidden = true;
  private wait = 0;
  private walked = 0;
  private readonly last = { x: 0, z: 0 };

  constructor(
    private readonly world: World,
    /** Un pied se pose */
    private readonly stomp: () => void,
  ) {
    this.root.add(this.sign.root);
  }

  update(dt: number, camera: PerspectiveCamera): void {
    const { reign, me, match } = this.world;
    const who = reign?.who;
    this.sign.look(camera);
    if (!who?.alive || match?.over) {
      this.sign.set(0, null, FIRE);
      return;
    }
    const { x, z, grounded } = who.body;
    const step = Math.hypot(x - this.last.x, z - this.last.z);
    Object.assign(this.last, { x, z });
    this.walked += grounded && step < 1 ? step : 0;
    if (this.walked > STRIDE) {
      this.walked = 0;
      this.stomp();
    }
    if (who === me) {
      this.sign.set(0, null, FIRE);
      return;
    }
    const top = eyeHeight(who.body);
    this.wait -= dt;
    if (this.wait <= 0) {
      this.wait = LOOK;
      this.hidden = this.masked(camera, x, top - 0.3, z);
    }
    this.sign.set(0, { x, y: top + 0.75, z }, FIRE, {
      plain: this.hidden ? 0 : Infinity,
    });
  }

  dispose(): void {
    disposeTree(this.root);
  }

  private masked(
    { position: eye }: PerspectiveCamera,
    x: number,
    y: number,
    z: number,
  ): boolean {
    const far = Math.hypot(x - eye.x, y - eye.y, z - eye.z) || 1;
    const ray = {
      ...{ x: eye.x, y: eye.y, z: eye.z },
      dx: (x - eye.x) / far,
      dy: (y - eye.y) / far,
      dz: (z - eye.z) / far,
    };
    return castRay(ray, this.world.room.blocks, [], far) !== null;
  }
}

/** Une couronne à trois pointes */
function emblem(): Shape {
  const shape = new Shape();
  shape.moveTo(-0.5, 0.42);
  shape.lineTo(-0.24, 0.06);
  shape.lineTo(0, 0.5);
  shape.lineTo(0.24, 0.06);
  shape.lineTo(0.5, 0.42);
  shape.lineTo(0.4, -0.4);
  shape.lineTo(-0.4, -0.4);
  shape.closePath();
  return shape;
}
