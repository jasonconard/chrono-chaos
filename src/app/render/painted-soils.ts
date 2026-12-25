import {
  ClampToEdgeWrapping,
  DataArrayTexture,
  DataTexture,
  LinearMipmapLinearFilter,
  NearestFilter,
  type Node,
  RedFormat,
  RepeatWrapping,
  SRGBColorSpace,
  Vector2,
} from "three/webgpu";
import { int, positionWorld, texture, uniform } from "three/tsl";
import { ERAS, FIELD } from "../craft/blueprint";
import { SPAN, type SoilMap } from "../craft/soil-map";
import { grain } from "./pixel-textures";
import { soilOf } from "./soils";

/** Le côté d'une matière (pixels), et ce qu'elle couvre (m) */
const [SIZE, TILE] = [64, 2];
/** De combien un pixel peut sauter la limite entre deux sols (m) */
const JUMP = 0.34;

/**
 * Le terrain d'une carte aux sols peints : les six matières tiennent dans une texture à
 * couches, et une petite carte (soil-map.ts) dit laquelle montrer. Une seule matière, donc
 * pas un appel de dessin de plus. À la limite, chaque pixel choisit son côté.
 */
export class PaintedSoils {
  /** La couleur du terrain, et le rang de son sol dans `ERAS` */
  readonly paint: Node<"vec3">;
  readonly soil: Node<"float">;
  private readonly layers = layered();
  private readonly scatter = scattered();
  private readonly map = mapped();
  private readonly corner = uniform(new Vector2());

  constructor() {
    const at = positionWorld.xz;
    const jump = texture(this.scatter, at.div(TILE)).xy.sub(0.5).mul(JUMP);
    const spot = at.sub(this.corner).add(jump).div(FIELD);
    this.soil = texture(this.map, spot).r.mul(255).round().toVar();
    this.paint = texture(this.layers, at.div(TILE)).depth(int(this.soil)).rgb;
  }

  /** `shift` : de la grille au monde */
  show({ x, z, cells }: SoilMap, [dx, dz]: readonly [number, number]): void {
    this.corner.value.set(x + dx, z + dz);
    this.map.image.data!.set(cells);
    this.map.needsUpdate = true;
  }

  dispose(): void {
    [this.layers, this.scatter, this.map].forEach((one) => one.dispose());
  }
}

function layered(): DataArrayTexture {
  const bytes = 4 * SIZE * SIZE;
  const data = new Uint8Array(bytes * ERAS.length);
  ERAS.forEach((era, layer) => {
    const soil = soilOf(era);
    data.set(soil.image.data as Uint8Array, layer * bytes);
    soil.dispose();
  });
  const layers = new DataArrayTexture(data, SIZE, SIZE, ERAS.length);
  layers.colorSpace = SRGBColorSpace;
  return tiled(layers);
}

/** Deux hasards par pixel de matière */
function scattered(): DataTexture {
  const data = new Uint8Array(4 * SIZE * SIZE);
  for (let k = 0; k < SIZE * SIZE; k++) {
    const [x, y] = [k % SIZE, Math.floor(k / SIZE)];
    data.set([255 * grain(x, y, 71), 255 * grain(x, y, 72), 0, 255], 4 * k);
  }
  return tiled(new DataTexture(data, SIZE, SIZE));
}

function mapped(): DataTexture {
  const map = new DataTexture(
    ...([new Uint8Array(SPAN * SPAN), SPAN, SPAN, RedFormat] as const),
  );
  map.wrapS = map.wrapT = ClampToEdgeWrapping;
  map.magFilter = map.minFilter = NearestFilter;
  return map;
}

/** Répétée dans le monde ; de loin, ses pixels se fondent */
function tiled<T extends DataTexture | DataArrayTexture>(texture: T): T {
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.magFilter = NearestFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}
