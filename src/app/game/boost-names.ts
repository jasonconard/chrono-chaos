import type { IconName } from "../shared/icon.component";
import type { BoostKind } from "../sim/boosts";

export const BOOST_NAMES: Readonly<
  Record<BoostKind, { readonly name: string; readonly icon: IconName }>
> = {
  force: { name: "Dégâts doublés", icon: "force" },
  speed: { name: "Vitesse", icon: "bolt" },
  ghost: { name: "Invisible", icon: "ghost" },
  rapid: { name: "Tir rapide", icon: "rapid" },
};
