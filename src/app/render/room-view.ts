import {
  BoxGeometry,
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshLambertMaterial,
} from "three/webgpu";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Block } from "../sim/room";
import { pixelTexture } from "./pixel-textures";

/** Mètres couverts par une texture : 32 texels par mètre, partout pareil */
const TILE = 2;

/** Un seul maillage (donc un seul draw call) par sorte de bloc */
export function buildRoom(all: readonly Block[]): Group {
  const blocks = all.filter(({ hidden }) => !hidden);
  const room = new Group();
  for (const look of new Set(blocks.map((b) => b.look))) {
    const parts = blocks.filter((b) => b.look === look).map(blockGeometry);
    if (parts.length === 0) {
      continue;
    }
    const mesh = new Mesh(
      mergeGeometries(parts),
      new MeshLambertMaterial({ map: pixelTexture(look), vertexColors: true }),
    );
    parts.forEach((part) => part.dispose());
    mesh.castShadow = look !== "floor" && look !== "wall" && look !== "sand";
    mesh.receiveShadow = true;
    room.add(mesh);
  }
  return room;
}

/** Abaisse au ras du sol le bord bas d'une rampe */
function slope(
  geometry: BufferGeometry,
  rise: NonNullable<Block["rise"]>,
  height: number,
): void {
  const position = geometry.getAttribute("position");
  const up = rise[1] === "+" ? 1 : -1;
  for (let i = 0; i < position.count; i++) {
    const along = rise[0] === "x" ? position.getX(i) : position.getZ(i);
    if (position.getY(i) > 0 && along * up < 0) {
      position.setY(i, -height / 2);
    }
  }
  geometry.computeVertexNormals();
}

function blockGeometry({ min, max, look, rise, tint }: Block): BufferGeometry {
  const [w, h, d] = [0, 1, 2].map((k) => max[k]! - min[k]!) as [
    number,
    number,
    number,
  ];
  const geometry = new BoxGeometry(w, h, d);
  if (rise) {
    slope(geometry, rise, h);
  }
  // (une caisse montre toujours son dessin entier)
  if (look !== "crate") {
    const uv = geometry.getAttribute("uv");
    const normal = geometry.getAttribute("normal");
    for (let i = 0; i < uv.count; i++) {
      const alongX = Math.abs(normal.getX(i)) > 0.5;
      const alongY = Math.abs(normal.getY(i)) > 0.5;
      uv.setXY(
        i,
        (uv.getX(i) * (alongX ? d : w)) / TILE,
        (uv.getY(i) * (alongY ? d : h)) / TILE,
      );
    }
  }
  const { r, g, b } = new Color(tint ?? "#ffffff");
  const { count } = geometry.getAttribute("position");
  const colors = Array.from({ length: count }, () => [r, g, b]).flat();
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  geometry.translate(min[0] + w / 2, min[1] + h / 2, min[2] + d / 2);
  return geometry;
}
