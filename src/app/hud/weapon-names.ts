import type { HudState } from "../game/hud-state";

/** Le nom court de chaque arme, à l'écran */
export const WEAPON_NAMES: Readonly<Record<HudState["weapon"], string>> = {
  revolver: "Revolver",
  pair: "Revolvers",
  bow: "Arc",
  sling: "Lance-pierre",
};
