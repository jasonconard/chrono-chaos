import type { Joint, Side } from "../../craft/blueprint";
import type { IconName } from "../../shared/icon.component";

/** Ce qui se met sur un côté de mur, dans l'ordre du panneau */
export const JOINTS: readonly {
  readonly kind: Joint;
  readonly name: string;
  readonly icon: IconName;
}[] = [
  { kind: "wall", name: "Mur plein", icon: "wall" },
  { kind: "door", name: "Porte", icon: "door" },
  { kind: "arch", name: "Arche", icon: "arch" },
  { kind: "window", name: "Fenêtre", icon: "window" },
  { kind: "glass", name: "Vitre", icon: "glass" },
  { kind: "rail", name: "Balustrade", icon: "rail" },
  { kind: "none", name: "Rien", icon: "gap" },
];

/** (le garde-corps d'une terrasse se met tout seul) */
export const jointOf = (kind: Joint) =>
  JOINTS.find((one) => one.kind === (kind === "parapet" ? "rail" : kind))!;

export const SIDE_NAMES: Readonly<Record<Side, string>> = {
  ...{ n: "Côté nord", s: "Côté sud", w: "Côté ouest", e: "Côté est" },
};

export const levelName = (level: number): string =>
  level === 0 ? "RDC" : `${level}`;
