import {
  type Camera,
  RenderTarget,
  type Scene,
  SRGBColorSpace,
} from "three/webgpu";
import type { CreatedRenderer } from "./renderer-factory";

/** Une vignette, dessinée `fine` fois plus grande pour rester nette */
export const PHOTO = { width: 320, height: 200, fine: 4 } as const;

/** La vignette de ce que voit cette caméra (data:image/webp) */
export async function postcard(
  gpu: CreatedRenderer,
  scene: Scene,
  camera: Camera,
): Promise<string> {
  const { width, height, fine } = PHOTO;
  const [wide, high] = [width * fine, height * fine];
  const large = await snapshot(gpu, scene, camera, wide, high);
  const middle = shrunk(large, 2 * width, 2 * height);
  return shrunk(middle, width, height).toDataURL("image/webp", 0.8);
}

/** Dessine une scène à part, sur fond transparent ; la largeur, par multiples de 64 */
export async function snapshot(
  { renderer, api }: CreatedRenderer,
  scene: Scene,
  camera: Camera,
  width: number,
  height: number,
): Promise<HTMLCanvasElement> {
  const target = new RenderTarget(width, height, {
    colorSpace: SRGBColorSpace,
  });
  try {
    const before = renderer.getRenderTarget();
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    renderer.setRenderTarget(before);
    const pixels = (await renderer.readRenderTargetPixelsAsync(
      target,
      ...([0, 0, width, height] as const),
    )) as Uint8Array;
    const image = new ImageData(width, height);
    const row = width * 4;
    for (let y = 0; y < height; y++) {
      // (WebGL lit les lignes de bas en haut)
      const from = (api === "webgl2" ? height - 1 - y : y) * row;
      image.data.set(pixels.subarray(from, from + row), y * row);
    }
    const canvas = canvasOf(width, height);
    canvas.getContext("2d")!.putImageData(image, 0, 0);
    return canvas;
  } finally {
    target.dispose();
  }
}

export function shrunk(
  from: HTMLCanvasElement,
  width: number,
  height: number,
): HTMLCanvasElement {
  const to = canvasOf(width, height);
  const context = to.getContext("2d")!;
  context.imageSmoothingQuality = "high";
  context.drawImage(from, 0, 0, to.width, to.height);
  return to;
}

const canvasOf = (width: number, height: number): HTMLCanvasElement =>
  Object.assign(document.createElement("canvas"), {
    width: Math.round(width),
    height: Math.round(height),
  });
