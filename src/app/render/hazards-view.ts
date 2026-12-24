import {
  AdditiveBlending,
  BoxGeometry,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  Quaternion,
  Vector3,
} from "three/webgpu";
import type { Cloud, Fire } from "../sim/hazards";
import { MINE, Mine } from "../sim/mines";
import type { Arsenal } from "./arsenal";
import { disposeTree } from "./dispose";
import { Flames } from "./flames";
import { FogView } from "./fog-view";

/** Flammes par flaque */
const TONGUES = 14;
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
  private readonly fog: FogView;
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
    this.fog = new FogView(clouds);
    this.beams = new InstancedMesh(
      new BoxGeometry(1, 1, 1).translate(0, 0, 0.5),
      new MeshBasicMaterial({
        ...{ color: "#ff2a1c", transparent: true, opacity: 0.75 },
        ...{ blending: AdditiveBlending, depthWrite: false, fog: false },
      }),
      mines.length,
    );
    this.beams.frustumCulled = false;
    this.dummy.scale.setScalar(0);
    this.dummy.updateMatrix();
    for (let i = 0; i < mines.length; i++) {
      this.beams.setMatrixAt(i, this.dummy.matrix);
    }
    this.shells = mines.map(() => {
      const shell = arsenal.part("P_mine");
      shell.scale.setScalar(SIZE);
      shell.visible = false;
      return shell;
    });
    this.root.add(this.flames.root, this.fog.mesh, this.beams, ...this.shells);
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
    const { mesh } = this.fog;
    mesh.visible = this.clouds.some(({ left }) => left > 0) || first;
    if (mesh.visible && !first) {
      this.fog.update(dt, eye);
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
