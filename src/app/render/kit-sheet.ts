import {
  CanvasTexture,
  ImageLoader,
  NearestFilter,
  SRGBColorSpace,
  type Texture,
  TextureLoader,
} from "three/webgpu";
import type { Layout } from "../craft/sheets";
import { sheetFile } from "./kit-files";

/** Les planches d'une carte en une seule image : une matière, un appel par maillage */
export async function fetchSheet(layout: Layout): Promise<Texture> {
  const map = await (layout.eras.length === 1
    ? new TextureLoader().loadAsync(sheetFile(layout.eras[0]!))
    : gather(layout));
  map.magFilter = NearestFilter;
  map.colorSpace = SRGBColorSpace;
  map.flipY = false;
  return map;
}

async function gather({ eras, wide, high, at }: Layout): Promise<Texture> {
  const images = await Promise.all(
    eras.map((era) => new ImageLoader().loadAsync(sheetFile(era))),
  );
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = [wide, high];
  const pen = canvas.getContext("2d", { alpha: false })!;
  eras.forEach((era, k) => pen.drawImage(images[k]!, ...at[era]!));
  return new CanvasTexture(canvas);
}
