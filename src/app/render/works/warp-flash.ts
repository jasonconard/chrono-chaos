import { Mesh, MeshBasicNodeMaterial, PlaneGeometry } from "three/webgpu";
import {
  float,
  mix,
  positionGeometry,
  screenUV,
  smoothstep,
  uniform,
  vec3,
  vec4,
} from "three/tsl";
import { CYAN } from "./matter";

/** Il s'efface en (s) */
const TIME = 0.25;

/** Le bref éclat cyan de celui qui sort d'un téléporteur : plus dense aux bords, doux au milieu */
export class WarpFlash {
  readonly mesh: Mesh;
  private readonly glow = uniform(0);
  private left = 0;
  private ready = false;

  constructor() {
    const material = new MeshBasicNodeMaterial({
      ...{ transparent: true, depthTest: false, depthWrite: false, fog: false },
    });
    // (collé à l'écran, comme le voile de l'eau : pools-view.ts)
    material.vertexNode = vec4(positionGeometry.xy, 0, 1);
    const edge = smoothstep(0.1, 0.75, screenUV.sub(0.5).length());
    material.colorNode = mix(vec3(0.55, 0.95, 1), CYAN, edge);
    material.opacityNode = this.glow.mul(mix(float(0.24), float(0.72), edge));
    this.mesh = new Mesh(new PlaneGeometry(2, 2), material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 11;
  }

  /** De 0 à 1 */
  get force(): number {
    return this.glow.value;
  }

  start(): void {
    this.left = TIME;
  }

  update(dt: number): void {
    this.left = Math.max(0, this.left - dt);
    const share = this.left / TIME;
    this.glow.value = share * share;
    // (dessiné une fois au chargement, pour que son programme soit prêt)
    this.mesh.visible = share > 0 || !this.ready;
    this.ready = true;
  }
}
