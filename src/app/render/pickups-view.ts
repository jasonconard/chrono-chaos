import {
  AdditiveBlending,
  Box3,
  Group,
  Mesh,
  MeshBasicMaterial,
  RingGeometry,
  Vector3,
} from "three/webgpu";
import type { Pickup } from "../sim/pickups";
import { ARMS } from "../sim/armory";
import type { WeaponId } from "../sim/weapon";
import type { Arsenal } from "./arsenal";
import { disposeTree } from "./dispose";

/** Toutes se voient d'aussi loin : la plus grande dimension visée (m) */
const LENGTH = 0.85;
const HEIGHT = 0.8;
/** Les armes hautes et fines sont montrées penchées (rad) */
const LEAN = 0.6;

/** Le butin : plus petit et plus bas, au pied du vaincu */
const FALLEN = { height: 0.4, size: 0.75 } as const;

/** Les armes à ramasser : elles tournent au-dessus d'un anneau doré */
export class PickupsView {
  readonly root = new Group();
  private readonly guns: Group[];
  /** L'arme montrée à chaque place : celle d'un butin change */
  private readonly shown: (WeaponId | null)[];
  private readonly spares = new Map<string, Group>();
  private time = 0;

  constructor(
    private readonly pickups: readonly Pickup[],
    private readonly arsenal: Arsenal,
  ) {
    const ring = new Mesh(
      new RingGeometry(0.34, 0.44, 24).rotateX(-Math.PI / 2),
      new MeshBasicMaterial({
        color: "#ffce7a",
        blending: AdditiveBlending,
        depthWrite: false,
        transparent: true,
        opacity: 0.7,
      }),
    );
    this.guns = pickups.map(({ x, y, z, gives, loot }) => {
      const place = new Group();
      const gun = loot ? new Group() : showcase(gives.id, arsenal);
      const mark = ring.clone();
      mark.position.y = 0.02;
      place.scale.setScalar(loot ? FALLEN.size : 1);
      place.position.set(x, y, z);
      place.add(gun, mark);
      this.root.add(place);
      return gun;
    });
    this.shown = pickups.map(({ gives, loot }) => (loot ? null : gives.id));
  }

  update(dt: number): void {
    this.time += dt;
    this.guns.forEach((gun, i) => {
      const { wait, loot, left, gives, x, y, z } = this.pickups[i]!;
      const place = gun.parent!;
      // (il clignote avant de disparaître)
      place.visible = wait === 0 && !(loot && left < 3 && left % 0.4 < 0.15);
      if (wait > 0) {
        return;
      }
      if (loot) {
        place.position.set(x, y, z);
        this.show(gun, i, gives.id);
      }
      gun.rotation.y = this.time * 2;
      gun.position.y =
        (loot ? FALLEN.height : HEIGHT) + Math.sin(this.time * 2.6 + i) * 0.06;
    });
  }

  /** Change l'arme d'une place de butin ; chaque modèle n'est fait qu'une fois */
  private show(gun: Group, i: number, id: WeaponId): void {
    if (this.shown[i] === id) {
      return;
    }
    this.shown[i] = id;
    const key = `${i} ${id}`;
    const model = this.spares.get(key) ?? showcase(id, this.arsenal);
    this.spares.set(key, model);
    gun.clear();
    gun.add(model);
  }

  dispose(): void {
    disposeTree(this.root);
  }
}

/** L'arme centrée et mise à la bonne taille ; la paire en montre deux */
function showcase(id: WeaponId, arsenal: Arsenal): Group {
  const tilted = new Group();
  const size = new Vector3();
  const middle = new Vector3();
  const box = new Box3();
  const both = ARMS[id].hold === "pair" ? [-0.12, 0.12] : [0];
  for (const side of both) {
    const model = arsenal.make(id);
    box.setFromObject(model);
    box.getSize(size);
    box.getCenter(middle).negate();
    model.position.copy(middle);
    model.position.x += side;
    model.castShadow = true;
    tilted.add(model);
  }
  tilted.scale.setScalar(
    Math.min(2, LENGTH / Math.max(size.x, size.y, size.z)),
  );
  tilted.rotation.x = size.y > size.z ? LEAN : 0;
  const gun = new Group();
  gun.add(tilted);
  return gun;
}
