import { BufferAttribute, BufferGeometry, Vector3 } from "three/webgpu";

/**
 * Toutes les têtes d'un corps ont les mêmes sommets (design/roster/parts_visage.py) : un nez
 * ou une bouche n'est qu'une liste d'écarts, qui s'additionnent. Rend la tête moulée, sans
 * toucher à la pièce chargée. « _soude » : les sommets d'une couture partagent leur normale.
 */
export function mold(
  face: BufferGeometry,
  shifts: readonly BufferGeometry[],
): BufferGeometry {
  const { uv, position, _soude: welds } = face.attributes;
  const places = new Float32Array(position!.array);
  for (const { attributes } of shifts) {
    const by = attributes["position"]!;
    const spots = attributes["_sommet"]!;
    for (let i = 0; i < by.count; i++) {
      const at = spots.getX(i) * 3;
      places[at] = places[at]! + by.getX(i);
      places[at + 1] = places[at + 1]! + by.getY(i);
      places[at + 2] = places[at + 2]! + by.getZ(i);
    }
  }
  const molded = new BufferGeometry();
  molded.setIndex(face.index);
  molded.setAttribute("uv", uv!);
  molded.setAttribute("position", new BufferAttribute(places, 3));
  const normals = normalsOf(places, face.index!, welds!);
  molded.setAttribute("normal", new BufferAttribute(normals, 3));
  return molded;
}

const a = new Vector3();
const b = new Vector3();
const c = new Vector3();

function normalsOf(
  places: Float32Array,
  order: BufferAttribute,
  welds: BufferGeometry["attributes"][string],
): Float32Array {
  const normals = new Float32Array(places.length);
  for (let i = 0; i < order.count; i += 3) {
    a.fromArray(places, order.getX(i) * 3);
    b.fromArray(places, order.getX(i + 1) * 3).sub(a);
    c.fromArray(places, order.getX(i + 2) * 3).sub(a);
    b.cross(c);
    for (let k = 0; k < 3; k++) {
      const at = welds.getX(order.getX(i + k)) * 3;
      a.fromArray(normals, at).add(b).toArray(normals, at);
    }
  }
  // (un sommet soudé vient toujours après celui qu'il copie)
  for (let i = 0; i < places.length / 3; i++) {
    const from = welds.getX(i);
    a.fromArray(normals, from * 3);
    (from === i ? a.normalize() : a).toArray(normals, i * 3);
  }
  return normals;
}

/**
 * Pose des cils, des sourcils ou une moustache sur une tête moulée : chaque point suit
 * quelques sommets de la peau (« _ancre », selon « _part »), à distance fixe.
 */
export function perch(
  posed: BufferGeometry,
  face: BufferGeometry,
): BufferGeometry {
  const { position, _ancre: anchors, _part: shares } = posed.attributes;
  const skin = face.attributes["position"]!.array;
  const places = new Float32Array(position!.array);
  for (let i = 0; i < places.length / 3; i++) {
    for (let k = 0; k < 4; k++) {
      const share = shares!.array[i * 4 + k]! / 65535;
      const from = anchors!.array[i * 4 + k]! * 3;
      for (let axis = 0; axis < 3; axis++) {
        const at = i * 3 + axis;
        places[at] = places[at]! + share * skin[from + axis]!;
      }
    }
  }
  const { normal, uv } = posed.attributes;
  const held = new BufferGeometry();
  held.setIndex(posed.index);
  held.setAttribute("position", new BufferAttribute(places, 3));
  if (normal && uv) {
    held.setAttribute("normal", normal);
    held.setAttribute("uv", uv);
  }
  return held;
}
