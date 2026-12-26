import { Matrix4, type Object3D, Quaternion, Vector3 } from "three/webgpu";
import {
  type Face,
  type Form,
  type Paint,
  type Span,
  type Vec,
  flat,
  join,
  moved,
  tube,
} from "./form";

/**
 * Une pièce : ses morceaux, chacun autour de son propre pivot. Le premier ne bouge jamais.
 * Ce qui va au mur a le dos en z = 0 et regarde vers -z ; ce qui est au sol part de y = 0.
 */
export interface Piece {
  readonly limbs: readonly Form[];
  /** Le ressort de ce qui bascule : raideur, puis frein ; rien, s'il suit un bloc */
  readonly sway?: readonly [stiff: number, brake: number];
  /** Où va ce morceau, à partir du deuxième ; `x` : 0 au repos, 1 à fond */
  pose?(limb: number, x: number, at: Object3D): void;
}

/** Des bandes de chantier, jaunes sur noir, dans ce rectangle vu de face */
export function hazard(
  toward: Face,
  at: number,
  across: Span,
  up: Span,
  [light, dark]: readonly [Paint, Paint],
  count = 5,
): Form {
  const [x0, x1] = across;
  const [y0, y1] = up;
  const lean = Math.min(y1 - y0, (x1 - x0) / count);
  const wide = (x1 - x0 - lean) / count;
  const out = toward[0] === "+" ? 0.004 : -0.004;
  const ground = flat(
    [
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1],
    ],
    toward,
    at,
    dark,
  );
  const stripes = Array.from({ length: count }, (_, k) => {
    const from = x0 + k * wide;
    return flat(
      [
        [from, y0],
        [from + wide * 0.55, y0],
        [from + wide * 0.55 + lean, y1],
        [from + lean, y1],
      ],
      toward,
      at + out,
      light,
    );
  });
  return join(ground, ...stripes);
}

/** Un chevron au sol, sa pointe vers -z */
export function chevron(
  y: number,
  z: number,
  paint: Paint,
  wide = 0.24,
  thick = 0.1,
): Form {
  const side = (s: 1 | -1) =>
    flat(
      [
        [0, z],
        [s * wide, z + wide * 0.8],
        [s * wide, z + wide * 0.8 + thick],
        [0, z + thick],
      ],
      "+y",
      y,
      paint,
    );
  return join(side(1), side(-1));
}

/** Une tige ou un câble, d'un point à l'autre */
export function rod(
  from: Vec,
  to: Vec,
  radius: number,
  paint: Paint,
  sides = 3,
): Form {
  const [a, b] = [new Vector3(...from), new Vector3(...to)];
  const way = b.clone().sub(a);
  const long = way.length();
  const shape = { axis: "y", at: [0, 0], along: [0, long], sides } as const;
  const turn = new Quaternion().setFromUnitVectors(
    ...([new Vector3(0, 1, 0), way.normalize()] as const),
  );
  return moved(
    tube({ ...shape, radius, caps: "none" }, paint),
    new Matrix4().compose(a, turn, new Vector3(1, 1, 1)),
  );
}
