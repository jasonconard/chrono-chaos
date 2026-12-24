import {
  BoxGeometry,
  BufferGeometry,
  ConeGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshLambertMaterial,
  TorusGeometry,
} from "three/webgpu";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { DoorSpot } from "../sim/doors";
import type { Trap, TrapSpot } from "../sim/trap";
import type { Decor } from "./decor";
import { tint, tintedBox as box } from "./tint";

const STEEL = "#4a4c54";
/** Une grille tombe en (s) */
const DROP = 0.18;
/** Épaisseur du plafond qui descend (m) */
const SLAB = 0.5;

const paint = () =>
  new MeshLambertMaterial({ vertexColors: true, flatShading: true });

/** La pièce piégée : son plafond, ses grilles et la poulie qui les tient */
export class TrapView {
  readonly root = new Group();
  private readonly slab: Mesh;
  private readonly gates: Mesh;
  private readonly wheel: Mesh;
  private shut = 0;

  /** `parts` : les modèles du décor ; à défaut, des formes simples */
  constructor(
    private readonly trap: Trap,
    { slab, gate, wheel }: NonNullable<Decor["parts"]> = {},
  ) {
    const { spot } = trap;
    this.slab = slab ?? new Mesh(ceiling(spot), paint());
    this.gates = gate
      ? new Mesh(mergeGeometries(spot.gates.map(twin(gate))), gate.material)
      : new Mesh(mergeGeometries(spot.gates.map(grille)), paint());
    this.wheel = wheel ?? new Mesh(pulley(), paint());
    const { x, y, z } = spot.pulley;
    this.wheel.position.set(x, y, z);
    this.root.add(this.slab, this.gates, this.wheel);
    this.update(0);
  }

  update(dt: number): void {
    const { trap, slab, gates, wheel } = this;
    const { mode, y, spot } = trap;
    const closed = trap.gates.some(({ open }) => !open);
    this.shut = Math.min(
      1,
      Math.max(0, this.shut + ((closed ? 1 : -1) * dt) / DROP),
    );
    // (levées, les grilles rentrent dans le linteau)
    const high = spot.gates[0]?.high ?? 0;
    gates.visible = this.shut > 0;
    gates.position.y = (1 - this.shut) * high;
    gates.scale.y = Math.max(0.01, this.shut);
    slab.position.y = y;
    // (en haut, il se confond avec le vrai plafond)
    slab.visible = mode !== "set";
    if (mode === "fall") {
      wheel.rotation.z += dt * 5;
    } else if (mode === "rise") {
      wheel.rotation.z -= dt * 9;
    }
  }
}

/** La même grille à chaque porte ; son modèle a le pied à l'origine, le long de x */
const twin =
  ({ geometry }: Mesh) =>
  ({ x, y, z, along }: DoorSpot): BufferGeometry => {
    const one = geometry.clone();
    if (along === "z") {
      one.rotateY(Math.PI / 2);
    }
    return one.translate(x, y, z);
  };

/** Des poutres, des plaques et des pointes ; le bas des pointes est à y = 0 */
function ceiling({ min, max }: TrapSpot): BufferGeometry {
  const [x0, x1] = [min[0] + 0.03, max[0] - 0.03];
  const [z0, z1] = [min[2] + 0.03, max[2] - 0.03];
  const parts = [box([x0, x1], [0.22, SLAB], [z0, z1], "#6a4a30")];
  for (let x = x0; x <= x1 - 0.2; x += (x1 - x0 - 0.2) / 6) {
    parts.push(box([x, x + 0.2], [0.14, 0.24], [z0, z1], STEEL));
  }
  for (let x = x0 + 0.7; x < x1; x += 1) {
    for (let z = z0 + 0.6; z < z1; z += 1) {
      const spike = new ConeGeometry(0.09, 0.24, 4)
        .rotateX(Math.PI)
        .translate(x, 0.12, z);
      parts.push(tint(spike, "#9a9ea8"));
    }
  }
  return mergeGeometries(parts);
}

function grille({ x, y, z, along, wide, high }: DoorSpot): BufferGeometry {
  const bars: BufferGeometry[] = [];
  const count = Math.round(wide / 0.24);
  for (let i = 0; i <= count; i++) {
    const at = -wide / 2 + (wide * i) / count;
    bars.push(
      tint(new BoxGeometry(0.05, high, 0.05).translate(at, 0, 0), STEEL),
    );
  }
  for (const up of [-0.42, -0.1, 0.22, 0.46]) {
    const rail = new BoxGeometry(wide, 0.06, 0.07).translate(0, up * high, 0);
    bars.push(tint(rail, "#5c5f69"));
  }
  const all = mergeGeometries(bars);
  if (along === "z") {
    all.rotateY(Math.PI / 2);
  }
  return all.translate(x, y + high / 2, z);
}

/** Une roue rouge à quatre rayons, bien visible sur son mur */
function pulley(): BufferGeometry {
  const spoke = (turn: number) =>
    tint(new BoxGeometry(0.46, 0.06, 0.05).rotateZ(turn), "#c8cdd6");
  return mergeGeometries([
    tint(new TorusGeometry(0.25, 0.05, 6, 14), "#c8322e"),
    spoke(0),
    spoke(Math.PI / 2),
    tint(
      new CylinderGeometry(0.08, 0.08, 0.14, 8).rotateX(Math.PI / 2),
      "#e8c04a",
    ),
  ]);
}
