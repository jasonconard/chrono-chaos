import type { PropKind, PropSpot } from "../sim/props";
import { type Blueprint, STOREY, type Thing } from "./blueprint";
import { degrees } from "./thing-box";

interface Breakable {
  readonly kind: PropKind;
  /** Large, haut et profond (m), comme dans le kit */
  readonly size: PropSpot["size"];
}

/**
 * Les objets qui se cassent. On les pose et on les déplace comme les autres ; en jeu, ils
 * se dessinent à part, avec leurs débris (sim/props.ts, render/props-view.ts).
 */
export const BREAKABLES: Readonly<Record<string, Breakable>> = {
  bouteille: { kind: "bottle", size: [0.1, 0.34, 0.1] },
  cruche: { kind: "jug", size: [0.24, 0.32, 0.24] },
  vase: { kind: "vase", size: [0.2, 0.42, 0.2] },
  lampe: { kind: "lamp", size: [0.26, 0.46, 0.26] },
  pasteque: { kind: "melon", size: [0.3, 0.28, 0.3] },
};

export const breaks = ({ piece }: Pick<Thing, "piece">): boolean =>
  !!BREAKABLES[piece];

const round = (v: number) => Math.round(v * 1000) / 1000;

/** Ce que le jeu en fait, dans le repère de la carte */
function propOf(thing: Thing): PropSpot | null {
  const spec = BREAKABLES[thing.piece];
  if (!spec) {
    return null;
  }
  const { x, z, y = 0, level = 0, turn = 0, scale = 1 } = thing;
  const [w, h, d] = spec.size.map((side) => round(side * scale)) as [
    number,
    number,
    number,
  ];
  return {
    ...{ kind: spec.kind, x, z, size: [w, h, d] },
    y: round(level * STOREY + y + h / 2),
    ...(turn ? { turn: round((turn * Math.PI) / 180) } : {}),
  };
}

export const propsIn = ({ things = [] }: Blueprint): readonly PropSpot[] =>
  things.flatMap((thing) => propOf(thing) ?? []);

/** Une chose à casser du jeu, rendue à l'éditeur ; nulle si le kit n'en a pas de telle */
export function thingFrom(prop: PropSpot): Thing | null {
  const { kind, x, y, z, size, turn = 0 } = prop;
  const [piece, spec] =
    Object.entries(BREAKABLES).find(([, one]) => one.kind === kind) ?? [];
  if (!piece || !spec) {
    return null;
  }
  const foot = y - size[1] / 2;
  const level = Math.floor(foot / STOREY + 1e-6);
  const up = round(foot - level * STOREY);
  const scale = Math.round((size[1] / spec.size[1]) * 100) / 100;
  const facing = degrees(Math.round((turn * 180) / Math.PI));
  return {
    ...{ piece, x: round(x), z: round(z) },
    ...(level ? { level } : {}),
    ...(up ? { y: up } : {}),
    ...(facing ? { turn: facing } : {}),
    ...(scale === 1 ? {} : { scale }),
  };
}
