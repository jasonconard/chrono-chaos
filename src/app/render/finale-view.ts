import {
  AdditiveBlending,
  Color,
  ConeGeometry,
  Group,
  IcosahedronGeometry,
  LatheGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  Vector2,
} from "three/webgpu";
import { WeaponDef, WeaponId, areaOf } from "../sim/weapon";
import { projectile } from "./bombs-view";
import { arrowGeometry } from "./arrows-view";
import type { Arsenal } from "./arsenal";
import { PLASMA } from "./plasma-view";

interface Point {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** Les armes qui tirent autre chose que du plomb */
const BEAMS: Partial<Record<WeaponId, string>> = {
  ...{ raygun: "#7dff9a", laser: "#ff5fd0", acid: "#b6ff3a" },
  ...{ wand: "#ff9af0", beam: "#5fd8ff", ricochet: PLASMA },
};
const DARTS = new Set<WeaponId>(["bow", "crossbow", "blowgun"]);

/** Le projectile du dernier coup, vu de tout près, et l'air qu'il déchire */
export class FinaleView {
  readonly root = new Group();
  private readonly shot = new Group();
  private readonly wake: Mesh;
  private readonly tumbles: boolean;
  private spin = 0;

  constructor(def: WeaponDef, arsenal: Arsenal) {
    const beam = BEAMS[def.id];
    const bomb = areaOf(def) > 0 || def.id === "plush";
    this.tumbles = (bomb && def.flight?.fall !== 0) || def.id === "sling";
    this.shot.add(
      bomb
        ? projectile(def, arsenal)
        : beam
          ? orb(beam)
          : DARTS.has(def.id)
            ? dart(def.id === "blowgun" ? 0.3 : 0.55)
            : def.id === "sling"
              ? pebble()
              : bullet(def.wide ? 0.6 : 1),
    );
    this.wake = new Mesh(
      new ConeGeometry(0.024, 1, 12, 1, true).rotateX(-Math.PI / 2),
      new MeshBasicMaterial({
        ...{ color: beam ?? "#fff1d6", transparent: true, opacity: 0.12 },
        ...{ blending: AdditiveBlending, depthWrite: false },
      }),
    );
    // (la pointe du cône loin derrière, sa bouche sur le projectile)
    this.wake.position.z = -0.52;
    this.root.add(this.shot, this.wake);
  }

  update(at: Point, way: Point, dt: number): void {
    const { root, shot } = this;
    root.position.set(at.x, at.y, at.z);
    root.lookAt(at.x + way.x, at.y + way.y, at.z + way.z);
    this.spin += dt;
    if (this.tumbles) {
      shot.rotation.x = this.spin * 7;
    } else {
      shot.rotation.z = this.spin * 16;
    }
    const wave = 1 + Math.sin(this.spin * 40) * 0.08;
    this.wake.scale.set(wave, wave, this.tumbles ? 0.4 : 1);
  }
}

/** Une balle de laiton et de cuivre, gravée : on voit qu'elle tourne. Avant : +z */
function bullet(size: number): Object3D {
  const outline = [
    ...[new Vector2(0, -0.034), new Vector2(0.0125, -0.034)],
    ...[new Vector2(0.014, -0.03), new Vector2(0.014, 0.004)],
    ...[new Vector2(0.0125, 0.02), new Vector2(0.008, 0.034)],
    new Vector2(0, 0.042),
  ];
  const group = new Group();
  const lathe = new LatheGeometry(outline, 14).rotateX(Math.PI / 2);
  const metal = new MeshStandardMaterial({
    ...{ color: "#d98a4a", metalness: 0.35, roughness: 0.3 },
    emissive: new Color("#4a2208"),
  });
  group.add(new Mesh(lathe, metal));
  const dark = new MeshBasicMaterial({ color: "#6a3514" });
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const groove = new Mesh(new IcosahedronGeometry(1, 0), dark);
    groove.position.set(Math.cos(a) * 0.0135, Math.sin(a) * 0.0135, -0.012);
    groove.scale.set(0.0022, 0.0022, 0.014);
    group.add(groove);
  }
  group.scale.setScalar(size * 1.5);
  return group;
}

function dart(size: number): Object3D {
  const mesh = new Mesh(
    arrowGeometry(),
    new MeshBasicMaterial({ vertexColors: true }),
  );
  mesh.scale.setScalar(size);
  return mesh;
}

function pebble(): Object3D {
  const mesh = new Mesh(
    new IcosahedronGeometry(0.032, 1),
    new MeshStandardMaterial({ color: "#a9a294", flatShading: true }),
  );
  mesh.scale.set(1, 0.8, 1.2);
  return mesh;
}

function orb(color: string): Object3D {
  const group = new Group();
  const shape = new IcosahedronGeometry(0.03, 2);
  const glow = new MeshBasicMaterial({
    ...{ color, transparent: true, opacity: 0.55 },
    ...{ blending: AdditiveBlending, depthWrite: false },
  });
  const core = new Mesh(shape, new MeshBasicMaterial({ color: "#ffffff" }));
  core.scale.set(0.6, 0.6, 2.2);
  const halo = new Mesh(shape, glow);
  halo.scale.set(1.3, 1.3, 3.2);
  group.add(core, halo);
  return group;
}
