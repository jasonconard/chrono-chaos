import { Mesh, MeshBasicNodeMaterial, PlaneGeometry } from "three/webgpu";
import {
  cameraProjectionMatrix,
  max,
  positionGeometry,
  smoothstep,
  uniform,
  vec4,
} from "three/tsl";

/** Où commence l'ombre des bords, et où elle est pleine (tangente de l'angle au centre) */
const EDGE = [0.45, 0.95] as const;
/** Pas tout à fait noir : on devine encore le sol */
const SHADE = 0.92;
const PACE = { edge: 6, dark: 12 } as const;

const toward = (from: number, to: number, pace: number, dt: number) =>
  to + (from - to) * Math.exp(-pace * dt);

/** Collé devant les yeux : les bords s'assombrissent en marchant, tout devient noir dans un mur */
export class Veil {
  readonly mesh: Mesh;
  private readonly edge = uniform(0);
  private readonly dark = uniform(1);

  constructor() {
    const material = new MeshBasicNodeMaterial({
      ...{ color: 0x000000, transparent: true, fog: false },
      ...{ depthTest: false, depthWrite: false },
    });
    // (dans le repère de chaque œil : il ne traîne jamais derrière la tête)
    material.vertexNode = cameraProjectionMatrix.mul(vec4(positionGeometry, 1));
    const far = positionGeometry.xy.length();
    material.opacityNode = max(
      ...([this.dark, smoothstep(...EDGE, far).mul(this.edge)] as const),
    );
    const plane = new PlaneGeometry(12, 12, 24, 24).translate(0, 0, -1);
    this.mesh = new Mesh(plane, material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 1000;
  }

  update(dt: number, moving: boolean, blind: boolean): void {
    const { edge, dark, mesh } = this;
    edge.value = toward(edge.value, moving ? SHADE : 0, PACE.edge, dt);
    dark.value = toward(dark.value, blind ? 1 : 0, PACE.dark, dt);
    mesh.visible = edge.value > 0.01 || dark.value > 0.01;
  }
}
