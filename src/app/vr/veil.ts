import { Mesh, MeshBasicNodeMaterial, PlaneGeometry } from "three/webgpu";
import {
  cameraProjectionMatrix,
  color,
  dot,
  max,
  mix,
  normalize,
  positionGeometry,
  smoothstep,
  uniform,
  vec2,
  vec4,
} from "three/tsl";

/** Où commence l'ombre des bords, et où elle est pleine (tangente de l'angle au centre) */
const EDGE = [0.45, 0.95] as const;
/** Pas tout à fait noir : on devine encore le sol */
const SHADE = 0.92;
const PACE = { edge: 6, dark: 12, pain: 2.6 } as const;
/** Un coup reçu : le rouge du côté d'où il vient, et ce qu'il en reste en face */
const PAIN = { full: 0.85, far: 0.12 } as const;
/** À bout de vie, les bords restent rouges */
const PERIL = 0.45;

const toward = (from: number, to: number, pace: number, dt: number) =>
  to + (from - to) * Math.exp(-pace * dt);

/**
 * Collé devant les yeux : les bords s'assombrissent en marchant et rougissent quand on est
 * blessé, tout devient noir dans un mur
 */
export class Veil {
  readonly mesh: Mesh;
  private readonly edge = uniform(0);
  private readonly dark = uniform(1);
  private readonly pain = uniform(0);
  private readonly peril = uniform(0);
  private readonly fromX = uniform(0);
  private readonly fromY = uniform(1);

  constructor() {
    const material = new MeshBasicNodeMaterial({
      ...{ transparent: true, fog: false },
      ...{ depthTest: false, depthWrite: false },
    });
    // (dans le repère de chaque œil : il ne traîne jamais derrière la tête)
    material.vertexNode = cameraProjectionMatrix.mul(vec4(positionGeometry, 1));
    const { xy } = positionGeometry;
    const rim = smoothstep(...EDGE, xy.length());
    const black = max(this.dark, rim.mul(this.edge));
    const side = dot(normalize(xy), vec2(this.fromX, this.fromY));
    const near = mix(PAIN.far, 1, smoothstep(0.2, 0.9, side));
    const red = rim.mul(max(this.pain.mul(near), this.peril));
    const all = max(black, red);
    material.opacityNode = all;
    material.colorNode = mix(
      ...([color(0x000000), color(0xa00812)] as const),
      red.div(max(all, 0.001)),
    );
    const plane = new PlaneGeometry(12, 12, 24, 24).translate(0, 0, -1);
    this.mesh = new Mesh(plane, material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 1000;
  }

  /** Touché de là (rad) : 0 devant, donc en haut ; positif vers la droite */
  hit(angle: number): void {
    this.pain.value = PAIN.full;
    this.fromX.value = Math.sin(angle);
    this.fromY.value = Math.cos(angle);
  }

  /** `blind` : de 0, on voit, à 1, tout est noir ; `peril` : de 0 à 1, à bout de vie */
  update(dt: number, moving: boolean, blind: number, peril = 0): void {
    const { edge, dark, pain, mesh } = this;
    edge.value = toward(edge.value, moving ? SHADE : 0, PACE.edge, dt);
    dark.value = toward(dark.value, blind, PACE.dark, dt);
    pain.value = toward(pain.value, 0, PACE.pain, dt);
    this.peril.value = toward(this.peril.value, peril * PERIL, PACE.edge, dt);
    mesh.visible =
      Math.max(edge.value, dark.value, pain.value, this.peril.value) > 0.01;
  }
}
