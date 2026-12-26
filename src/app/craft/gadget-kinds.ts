import type { Gadget, GadgetKind } from "./blueprint";
import { type HUNG, isSwitch } from "./works";

/** Ce qui se ferme en travers d'un passage */
export const isLeaf = (kind: GadgetKind): kind is "door" | "gate" | "secret" =>
  kind === "door" || kind === "gate" || kind === "secret";
/** Ce qui s'accroche à un mur, ou s'y adosse ; un plafond piégé, par sa poulie */
export type HungKind = keyof typeof HUNG;
export const isHung = (kind: GadgetKind): kind is HungKind =>
  kind === "button" ||
  kind === "target" ||
  kind === "ceiling" ||
  kind === "camera" ||
  kind === "computer";
/** Ce qui a une arrivée */
export const isSent = (
  kind: GadgetKind,
): kind is "platform" | "portal" | "spring" =>
  kind === "platform" || kind === "portal" || kind === "spring";
/** Ce qui est posé au sol comme un vrai meuble : on s'y cogne */
export const isFurniture = ({ kind }: Gadget): boolean =>
  kind === "turret" || kind === "computer";
/** Il n'en tient qu'un par carte */
export const isUnique = (kind: GadgetKind): boolean =>
  kind === "turret" || kind === "lustre" || kind === "ceiling";
/** D'où part un fil : un déclencheur, ou un ordinateur vers ses caméras */
export const isSource = (kind: GadgetKind): boolean =>
  isSwitch(kind) || kind === "computer";
