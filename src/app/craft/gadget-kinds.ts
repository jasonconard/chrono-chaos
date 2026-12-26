import type { GadgetKind } from "./blueprint";

/** Ce qui se ferme en travers d'un passage */
export const isLeaf = (kind: GadgetKind): kind is "door" | "gate" | "secret" =>
  kind === "door" || kind === "gate" || kind === "secret";
/** Ce qui s'accroche à un mur */
export const isHung = (kind: GadgetKind): kind is "button" | "target" =>
  kind === "button" || kind === "target";
/** Ce qui a une arrivée */
export const isSent = (
  kind: GadgetKind,
): kind is "platform" | "portal" | "spring" =>
  kind === "platform" || kind === "portal" || kind === "spring";
