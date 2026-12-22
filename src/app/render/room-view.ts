import {
  BoxGeometry,
  BufferGeometry,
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
export function buildRoom(blocks: readonly Block[]): Group {
  const room = new Group();
  for (const look of ["floor", "wall", "crate"] as const) {
    const parts = blocks.filter((b) => b.look === look).map(blockGeometry);
    if (parts.length === 0) {
      continue;
    }
    const mesh = new Mesh(
      mergeGeometries(parts),
      new MeshLambertMaterial({ map: pixelTexture(look) }),
    );
    parts.forEach((part) => part.dispose());
    mesh.castShadow = look === "crate";
    mesh.receiveShadow = true;
    room.add(mesh);
  }
  return room;
}

function blockGeometry({ min, max, look }: Block): BufferGeometry {
  const [w, h, d] = [0, 1, 2].map((k) => max[k]! - min[k]!) as [
    number,
    number,
    number,
  ];
  const geometry = new BoxGeometry(w, h, d);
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
  geometry.translate(min[0] + w / 2, min[1] + h / 2, min[2] + d / 2);
  return geometry;
}
