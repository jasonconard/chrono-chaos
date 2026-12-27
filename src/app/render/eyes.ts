import {
  Object3D,
  PerspectiveCamera,
  Scene,
  SkinnedMesh,
  WebGPURenderer,
} from "three/webgpu";

/**
 * Ce qui est à cette distance (m) se voit à la surface de la télé, comme le HUD : plus
 * près, ça en sort ; plus loin, ça s'enfonce.
 */
export const SCREEN = 4;
/**
 * L'arme est dessinée tout près de l'œil (`SHRINK`, weapon-view.ts) : avec le plein écart,
 * on la verrait double. Elle n'en garde que cette part.
 */
export const HELD = 0.1;

/** L'œil d'un côté : décalé, et l'image recentrée sur la surface de la télé */
export class Eye extends PerspectiveCamera {
  /** De combien il est décalé (m), vers la droite */
  private shift = 0;

  /** Se met à la place de cette caméra, décalé de `shift` */
  from(head: PerspectiveCamera, shift: number): void {
    this.shift = shift;
    this.fov = head.fov;
    this.aspect = head.aspect;
    this.near = head.near;
    this.far = head.far;
    this.layers.mask = head.layers.mask;
    head.matrixWorld.decompose(this.position, this.quaternion, this.scale);
    this.translateX(shift);
    this.updateProjectionMatrix();
  }

  // (three le rappelle quand il passe de WebGL à WebGPU)
  override updateProjectionMatrix(): void {
    super.updateProjectionMatrix();
    const { elements } = this.projectionMatrix;
    // (appelé aussi par le constructeur de three, avant que `shift` existe)
    elements[8] = (-elements[0]! * (this.shift ?? 0)) / SCREEN;
    this.projectionMatrixInverse.copy(this.projectionMatrix).invert();
  }
}

/** Dessine la scène deux fois, une moitié d'image par œil : le « side by side » des télés 3D */
export class Eyes {
  private readonly eye = new Eye();

  /**
   * `gap` : l'écart des yeux (m) ; `keep` : la part de l'image gardée par le zoom, pour
   * que la lunette n'exagère pas le relief ; `held` : ce qu'il tient, accroché à `head`
   */
  render(
    renderer: WebGPURenderer,
    scene: Scene,
    head: PerspectiveCamera,
    gap: number,
    keep: number,
    held: Object3D,
  ): void {
    const { width, height } = renderer.domElement;
    const ratio = renderer.getPixelRatio();
    const [half, high] = [width / ratio / 2, height / ratio];
    const suns: { autoUpdate: boolean }[] = [];
    scene.traverse((object) => {
      const { shadow } = object as { shadow?: { autoUpdate: boolean } };
      if (shadow?.autoUpdate) {
        suns.push(shadow);
      }
    });
    const { x } = held.position;
    try {
      for (const side of [-1, 1] as const) {
        const shift = (side * gap * keep) / 2;
        held.position.x = x + shift * (1 - HELD);
        head.updateWorldMatrix(true, false);
        held.updateMatrixWorld(true);
        // (three ne bouge les os qu'une fois par image : l'autre œil verrait l'arme ailleurs)
        held.traverseVisible((part) => {
          if (part instanceof SkinnedMesh) {
            part.skeleton.update();
          }
        });
        this.eye.from(head, shift);
        renderer.setViewport(side < 0 ? 0 : half, 0, half, high);
        renderer.render(scene, this.eye);
        // (la deuxième moitié s'ajoute à la première, avec les mêmes ombres)
        renderer.autoClear = false;
        suns.forEach((shadow) => (shadow.autoUpdate = false));
      }
    } finally {
      held.position.x = x;
      suns.forEach((shadow) => (shadow.autoUpdate = true));
      renderer.autoClear = true;
      renderer.setViewport(0, 0, half * 2, high);
    }
  }
}
