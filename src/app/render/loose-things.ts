import {
  BufferAttribute,
  BufferGeometry,
  Group,
  type Material,
  Mesh,
  MeshBasicMaterial,
  Vector3,
} from "three/webgpu";
import { STRIDE, type Shine, shine } from "../craft/bake";
import type { Thing } from "../craft/blueprint";
import type { Kit } from "../craft/kit";
import type { Lattice } from "../craft/lattice";
import { type Placed, placeThing } from "../craft/place-pieces";
import type { Nearby } from "../craft/retouch";
import { SHAPES } from "../craft/shapes";
import type { Layout } from "../craft/sheets";
import { type Zone, weld } from "../craft/weld";
import { casts } from "../craft/workshop";
import { discard } from "./dispose";
import { shadowOnly } from "./shadow-only";

/** Un objet neuf, et ce qu'il en manque dans la carte soudée : lui, son ombre */
export interface Missing {
  readonly thing: Thing;
  readonly body: boolean;
  readonly shadow: boolean;
}

/** Une pièce soudée autour de son origine, prête à être placée */
interface Form extends Pick<Placed, "piece" | "dress" | "circuit"> {
  readonly zone: Zone;
}

/** Une pièce dessinée seule : elle se déplace sans être ressoudée */
interface Piece {
  readonly form: Form;
  readonly body: Mesh;
  readonly shadow: Mesh;
  readonly paint: Shine;
  /** La lumière qu'elle a reçue ; vide avant la première */
  readonly light: Float32Array;
}

const HALF_TURN = 180;
/** Une lumière à peine différente ne se renvoie pas */
const SAME = 0.004;

/**
 * Les objets qui ne sont pas (encore) soudés à la carte : ce qu'on tient, et ce qu'on vient de
 * poser. Chacun a son maillage, une seule lumière, celle d'autour de lui, et son ombre.
 */
export class LooseThings {
  readonly root = new Group();
  private pieces: Piece[] = [];
  private readonly forms: Form[] = [];
  private readonly dark = new MeshBasicMaterial();
  private readonly middle = new Vector3();
  private readonly found = new Float32Array(STRIDE);

  constructor(
    private readonly kit: Kit,
    private readonly lattice: Lattice,
    private readonly matter: Material,
    /** La lumière de la carte, à changer quand elle est refaite */
    public nearby: Nearby,
    /** Où est chaque planche dans l'image de `matter` */
    private readonly layout: Layout,
  ) {}

  /** Montre ceux-ci, et seulement ceux-ci ; un maillage qui convient déjà ressert */
  show(missing: readonly Missing[], held: readonly Thing[]): void {
    const spare = this.pieces;
    this.pieces = [];
    for (const { thing, body, shadow } of missing) {
      this.put(thing, body, shadow, spare);
    }
    for (const thing of held) {
      this.put(thing, true, true, spare);
    }
    spare.forEach(drop);
  }

  dispose(): void {
    this.pieces.forEach(drop);
    this.pieces = [];
    this.dark.dispose();
    this.root.removeFromParent();
  }

  private put(
    thing: Thing,
    body: boolean,
    shadow: boolean,
    spare: Piece[],
  ): void {
    for (const placed of placeThing(this.lattice, thing)) {
      if (!this.kit.has(placed.piece)) {
        continue;
      }
      const at = spare.findIndex(({ form }) => fits(form, placed));
      const piece = at < 0 ? this.make(placed) : spare.splice(at, 1)[0]!;
      this.pieces.push(piece);
      for (const mesh of [piece.body, piece.shadow]) {
        mesh.position.set(placed.x, placed.y, placed.z);
        mesh.rotation.y = (placed.turn * Math.PI) / HALF_TURN;
        mesh.scale.set(...(placed.scale ?? ([1, 1, 1] as const)));
      }
      piece.body.visible = body;
      // (en salle, un petit objet n'a pas d'ombre une fois soudé non plus)
      piece.shadow.visible =
        shadow && (!!SHAPES[placed.piece] || casts(this.lattice, placed));
      this.light(piece);
    }
  }

  private make({ piece, dress, circuit }: Placed): Piece {
    const { matter, dark, forms } = this;
    const placed = { piece, dress, circuit };
    let form = forms.find((one) => fits(one, placed));
    if (!form) {
      const origin = { x: 0, y: 0, z: 0, turn: 0 };
      const [zone] = weld(
        ...([[{ ...placed, ...origin }], this.kit] as const),
        ...([Infinity, this.layout] as const),
      );
      forms.push((form = { ...placed, zone: zone! }));
    }
    const { zone } = form;
    const paint = shine(zone, null, new Float32Array(STRIDE));
    const body = new Mesh(litGeometry(zone, paint, zone.index), matter);
    body.receiveShadow = true;
    const outline = new BufferGeometry();
    outline.setAttribute("position", new BufferAttribute(zone.places, 3));
    outline.setIndex(new BufferAttribute(zone.index, 1));
    const shadow = shadowOnly(outline);
    shadow.material = dark;
    this.root.add(body, shadow);
    const light = new Float32Array(STRIDE).fill(NaN);
    return { form, body, shadow, paint, light };
  }

  /** Une seule lumière pour toute la pièce, prise en son milieu */
  private light({ form, body, paint, light }: Piece): void {
    const { middle, found } = this;
    const { geometry } = body;
    if (!geometry.boundingSphere) {
      geometry.computeBoundingSphere();
    }
    body.updateMatrix();
    middle.copy(geometry.boundingSphere!.center).applyMatrix4(body.matrix);
    this.nearby.at(middle.x, middle.y, middle.z, found);
    if (found.every((v, k) => Math.abs(v - light[k]!) < SAME)) {
      return;
    }
    light.set(found);
    shine(form.zone, null, light, paint);
    for (const name of ["color", "lamp", "tone"]) {
      geometry.getAttribute(name).needsUpdate = true;
    }
  }
}

const fits = (
  form: Pick<Placed, "piece" | "dress" | "circuit">,
  { piece, dress, circuit }: Pick<Placed, "piece" | "dress" | "circuit">,
): boolean =>
  form.piece === piece && form.dress === dress && form.circuit === circuit;

function drop({ body, shadow }: Piece): void {
  discard(body);
  discard(shadow);
}

/** Un maillage soudé et sa lumière, pour la carte graphique : la même forme partout */
export function litGeometry(
  zone: Zone,
  { colors, lamps, tones }: Shine,
  index: Uint32Array,
): BufferGeometry {
  const geometry = new BufferGeometry();
  const add = (
    name: string,
    array: Float32Array | Int8Array | Uint8Array | Uint16Array,
    size: number,
  ) =>
    geometry.setAttribute(
      name,
      new BufferAttribute(array, size, !(array instanceof Float32Array)),
    );
  add("position", zone.places, 3);
  add("normal", zone.normals, 4);
  add("uv", zone.uvs, 2);
  add("color", colors, 4);
  add("lamp", lamps, 4);
  add("tone", tones, 4);
  geometry.setIndex(new BufferAttribute(index, 1));
  return geometry;
}
