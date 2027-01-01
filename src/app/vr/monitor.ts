import {
  HalfFloatType,
  Mesh,
  MeshBasicMaterial,
  type Object3D,
  PerspectiveCamera,
  PlaneGeometry,
  RenderTarget,
  RingGeometry,
  type Scene,
  type WebGPURenderer,
} from "three/webgpu";
import type { Ray } from "../sim/ray";

/** L'image de la caméra (px), et l'écran où on la voit (m) */
const IMAGE = { w: 640, h: 360 } as const;
const WIDE = 1.5;
const TALL = (WIDE * IMAGE.h) / IMAGE.w;
/** Une image sur trois suffit : la carte est déjà dessinée deux fois, une par œil */
const EVERY = 3;

function sunsOf(scene: Scene): { autoUpdate: boolean }[] {
  const suns: { autoUpdate: boolean }[] = [];
  scene.traverse((object) => {
    const { shadow } = object as { shadow?: { autoUpdate: boolean } };
    if (shadow) {
      suns.push(shadow);
    }
  });
  return suns;
}

/**
 * Ce que filme une caméra, sur un écran devant soi : y mettre toute la vue, comme hors du
 * casque, donnerait la nausée.
 */
export class Monitor {
  readonly root: Mesh;
  private readonly target = new RenderTarget(IMAGE.w, IMAGE.h, {
    type: HalfFloatType,
  });
  private readonly camera = new PerspectiveCamera(
    ...([60, IMAGE.w / IMAGE.h, 0.1, 170] as const),
  );
  private turn = 0;

  /** Les lumières à ombre de la scène, cherchées une fois */
  private suns: { autoUpdate: boolean }[] | null = null;

  constructor() {
    const flat = { fog: false, depthTest: false, transparent: true } as const;
    const plate = (
      geometry: PlaneGeometry | RingGeometry,
      material: MeshBasicMaterial,
      order: number,
    ) => {
      const mesh = new Mesh(geometry, material);
      mesh.renderOrder = order;
      return mesh;
    };
    this.root = plate(
      new PlaneGeometry(WIDE + 0.06, TALL + 0.06),
      new MeshBasicMaterial({ ...flat, color: 0x2fdcff, toneMapped: false }),
      1001,
    );
    const picture = new PlaneGeometry(WIDE, TALL);
    const { uv } = picture.attributes;
    // (three lit de haut en bas ce qu'il a dessiné lui-même)
    for (let i = 0; i < uv!.count; i++) {
      uv!.setY(i, 1 - uv!.getY(i));
    }
    this.root.add(
      plate(
        picture,
        new MeshBasicMaterial({ ...flat, map: this.target.texture }),
        1002,
      ),
      plate(
        new RingGeometry(0.016, 0.02, 24),
        new MeshBasicMaterial({ ...flat, color: 0xff3a2a, toneMapped: false }),
        1003,
      ),
    );
    this.root.visible = false;
  }

  /** Filme d'ici, sans rien de ce qui entoure celui qui regarde (`mine`) */
  film(
    renderer: WebGPURenderer,
    scene: Scene,
    { x, y, z, dx, dy, dz }: Ray,
    mine: readonly Object3D[],
  ): void {
    if (this.turn++ % EVERY !== 0) {
      return;
    }
    const { camera, target } = this;
    camera.position.set(x, y, z);
    camera.lookAt(x + dx, y + dy, z + dz);
    const shown = mine.filter(({ visible }) => visible);
    const before = renderer.getRenderTarget();
    this.suns ??= sunsOf(scene);
    // (les ombres de l'image d'avant suffisent : les refaire coûte autant que l'image)
    const suns = this.suns.filter(({ autoUpdate }) => autoUpdate);
    suns.forEach((sun) => (sun.autoUpdate = false));
    shown.forEach((one) => (one.visible = false));
    try {
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
    } finally {
      renderer.setRenderTarget(before);
      shown.forEach((one) => (one.visible = true));
      suns.forEach((sun) => (sun.autoUpdate = true));
    }
  }

  dispose(): void {
    this.target.dispose();
  }
}
