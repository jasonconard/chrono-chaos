import {
  AdditiveBlending,
  BoxGeometry,
  DoubleSide,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Object3D,
  Quaternion,
  Vector3,
} from "three/webgpu";
import type { Cloud, Fire } from "../sim/hazards";
import { MINE, Mine } from "../sim/mines";
import type { Arsenal } from "./arsenal";
import { disposeTree } from "./dispose";
import { Flames } from "./flames";

/** Flammes par flaque, et boules par nuage */
const TONGUES = 14;
const PUFFS = 11;
/** Temps pour prendre, et pour s'éteindre (s) */
const CATCH = 0.35;
const FADE = 1.2;
/** Angle d'or : des points répartis sans se superposer */
const TURN = 2.39996;
const BEAM = 0.02;
/** La mine posée, plus grosse que nature (m pour m) */
const SIZE = 1.35;

interface Tongue {
  x: number;
  y: number;
  z: number;
  size: number;
}

const AHEAD = new Vector3(0, 0, 1);

/** Ce qui traîne dans l'arène : flaques de feu, nuages, mines et leurs rayons */
export class HazardsView {
  readonly root = new Group();
  private readonly tongues: readonly Tongue[];
  private readonly flames: Flames;
  private readonly puffs: InstancedMesh;
  private readonly beams: InstancedMesh;
  private readonly shells: readonly Mesh[];
  private readonly dummy = new Object3D();
  private readonly way = new Vector3();
  private readonly turn = new Quaternion();
  private time = 0;

  constructor(
    private readonly fires: readonly Fire[],
    private readonly clouds: readonly Cloud[],
    private readonly mines: readonly Mine[],
    arsenal: Arsenal,
  ) {
    this.tongues = Array.from({ length: fires.length * TONGUES }, () => ({
      ...{ x: 0, y: 0, z: 0, size: 0 },
    }));
    this.flames = new Flames(this.tongues);
    this.puffs = new InstancedMesh(
      new IcosahedronGeometry(1, 1),
      // (vue de l'intérieur, la fumée bouche tout)
      new MeshLambertMaterial({
        ...{ color: "#eef3f5", emissive: "#5a6468", side: DoubleSide },
        flatShading: true,
      }),
      clouds.length * PUFFS,
    );
    this.beams = new InstancedMesh(
      new BoxGeometry(1, 1, 1).translate(0, 0, 0.5),
      new MeshBasicMaterial({
        ...{ color: "#ff2a1c", transparent: true, opacity: 0.75 },
        ...{ blending: AdditiveBlending, depthWrite: false, fog: false },
      }),
      mines.length,
    );
    this.puffs.frustumCulled = this.beams.frustumCulled = false;
    this.dummy.scale.setScalar(0);
    this.dummy.updateMatrix();
    for (const mesh of [this.puffs, this.beams]) {
      for (let i = 0; i < mesh.count; i++) {
        mesh.setMatrixAt(i, this.dummy.matrix);
      }
    }
    this.shells = mines.map(() => {
      const shell = arsenal.part("P_mine");
      shell.scale.setScalar(SIZE);
      shell.visible = false;
      return shell;
    });
    this.root.add(this.flames.root, this.puffs, this.beams, ...this.shells);
  }

  update(dt: number, eye: Object3D): void {
    // (dessinés une fois au chargement, pour que leurs programmes soient prêts)
    const first = this.time === 0;
    this.time += dt;
    const lit = this.fires.some(({ left }) => left > 0);
    this.flames.root.visible = lit || first;
    if (lit) {
      this.burn();
    }
    if (lit || first) {
      this.flames.update(eye, (i) => (this.tongues[i]!.size > 0 ? 0 : null));
    }
    this.puffs.visible = this.clouds.some(({ left }) => left > 0) || first;
    if (this.puffs.visible && !first) {
      this.smoke();
    }
    this.beams.visible = this.mines.some(({ live }) => live) || first;
    if (!first) {
      this.trap();
    }
  }

  dispose(): void {
    disposeTree(this.root);
  }

  private burn(): void {
    this.fires.forEach((fire, f) => {
      const { left, x, y, z, radius, def } = fire;
      const age = (def.fire?.last ?? 0) - left;
      const k = left <= 0 ? 0 : Math.min(1, age / CATCH, left / FADE);
      for (let i = 0; i < TONGUES; i++) {
        const far = Math.sqrt((i + 0.3) / TONGUES) * radius * 0.85 * k;
        const tongue = this.tongues[f * TONGUES + i]!;
        const beat = 1 + 0.18 * Math.sin(this.time * 9 + i * 2.1);
        tongue.x = x + Math.cos(i * TURN) * far;
        tongue.z = z + Math.sin(i * TURN) * far;
        tongue.y = y + 0.1;
        tongue.size = k * beat * (2.7 - (far / radius) * 1.1);
      }
    });
  }

  private smoke(): void {
    const { dummy, puffs } = this;
    this.clouds.forEach((cloud, c) => {
      const { left, x, y, z, radius } = cloud;
      const k = left <= 0 ? 0 : Math.min(1, left / FADE);
      for (let i = 0; i < PUFFS; i++) {
        const a = i * TURN + this.time * 0.15;
        const far = Math.sqrt(i / PUFFS) * radius * 0.62;
        dummy.position.set(
          x + Math.cos(a) * far,
          y + (((i * 7) % PUFFS) / PUFFS - 0.5) * 1.5,
          z + Math.sin(a) * far,
        );
        dummy.rotation.set(i, a, 0);
        const beat = 1 + 0.07 * Math.sin(this.time * 1.7 + i);
        dummy.scale.setScalar(k * beat * radius * 0.44);
        dummy.updateMatrix();
        puffs.setMatrixAt(c * PUFFS + i, dummy.matrix);
      }
    });
    puffs.instanceMatrix.needsUpdate = true;
  }

  private trap(): void {
    const { dummy, beams } = this;
    this.mines.forEach((mine, i) => {
      const { live, x, y, z, nx, ny, nz, length, age } = mine;
      const shell = this.shells[i]!;
      shell.visible = live;
      const armed = live && age >= MINE.arm;
      this.turn.setFromUnitVectors(AHEAD, this.way.set(nx, ny, nz));
      if (live) {
        shell.position.set(x - nx * 0.04, y - ny * 0.04, z - nz * 0.04);
        shell.quaternion.copy(this.turn);
      }
      dummy.position.set(x, y, z);
      dummy.quaternion.copy(this.turn);
      const thick = BEAM * (0.85 + 0.15 * Math.sin(this.time * 30 + i));
      dummy.scale.set(thick, thick, length);
      if (!armed) {
        dummy.scale.setScalar(0);
      }
      dummy.updateMatrix();
      beams.setMatrixAt(i, dummy.matrix);
    });
    beams.instanceMatrix.needsUpdate = true;
  }
}
