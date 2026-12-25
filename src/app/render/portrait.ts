import {
  Box3,
  DirectionalLight,
  HemisphereLight,
  OrthographicCamera,
  Scene,
  Vector3,
} from "three/webgpu";
import type { CharacterView } from "./character-view";
import { disposeTree } from "./dispose";
import { squeeze } from "./portrait-size";
import type { CreatedRenderer } from "./renderer-factory";
import { shrunk, snapshot } from "./snapshot";

/** Les mêmes réglages que design/roster/thumbs.py, pour les images de la troupe */
const SIZE = { width: 240, height: 440 } as const;
const TALL = 2.2;
const MIDDLE = 1.04;
const YAW = (22 * Math.PI) / 180;
const PITCH = (4 * Math.PI) / 180;
const POSE = 0.25;
/** Dessiné en plus grand, puis réduit : des bords lisses */
const FINE = 4;

/** Son image en pied, au repos, sur fond transparent (data:image/webp) */
export async function portraitOf(
  gpu: CreatedRenderer,
  body: CharacterView,
): Promise<string> {
  const scene = new Scene();
  const key = new DirectionalLight("#ffffff", 2.8);
  key.position.set(0.07, 0.53, 0.85);
  const rim = new DirectionalLight("#ffffff", 2.4);
  rim.position.set(0.15, 0.5, -0.85);
  scene.add(new HemisphereLight("#fff2f4", "#c9b6bc", 1.8), key, rim);
  scene.add(body.root);
  body.play("Idle");
  body.update(POSE);
  scene.updateMatrixWorld(true);

  const box = new Box3().setFromObject(body.root, true);
  // (un grand coiffé d'un haut-de-forme : on recule un peu)
  const tall = Math.max(TALL, (box.max.y - box.min.y) * 1.04);
  const half = (tall * SIZE.width) / SIZE.height / 2;
  const camera = new OrthographicCamera(-half, half, tall / 2, -tall / 2, 0.1);
  camera.far = 20;
  const aim = new Vector3(
    (box.min.x + box.max.x) / 2,
    box.min.y + (MIDDLE * tall) / TALL,
    0,
  );
  camera.position
    .set(
      Math.sin(YAW) * Math.cos(PITCH),
      Math.sin(PITCH),
      Math.cos(YAW) * Math.cos(PITCH),
    )
    .multiplyScalar(5)
    .add(aim);
  camera.lookAt(aim);
  camera.updateProjectionMatrix();

  try {
    const large = await snapshot(
      ...([gpu, scene, camera] as const),
      ...([SIZE.width * FINE, SIZE.height * FINE] as const),
    );
    // (réduire de moitié à chaque fois garde les traits fins du visage)
    const middle = shrunk(large, large.width / 2, large.height / 2);
    return squeeze((scale, quality) =>
      shrunk(middle, SIZE.width * scale, SIZE.height * scale).toDataURL(
        "image/webp",
        quality,
      ),
    );
  } finally {
    scene.remove(body.root);
    disposeTree(scene);
  }
}
