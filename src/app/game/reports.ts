import type { Report } from "../audio/sounds";
import type { WeaponId } from "../sim/weapon";

interface Noise {
  readonly sound: Report;
  /** Du feu au bout du canon */
  readonly flash: boolean;
}
const loud = (sound: Report): Noise => ({ sound, flash: true });
const quiet = (sound: Report): Noise => ({ sound, flash: false });
const blow = quiet("whoosh");

/** Ce qu'on entend et ce qu'on voit quand une arme tire ou frappe */
export const REPORT: Readonly<Record<WeaponId, Noise>> = {
  ...{ revolver: loud("shot"), pair: loud("shot") },
  ...{ bow: quiet("loose"), sling: quiet("snap") },
  ...{ silenced: quiet("hush"), broom: loud("nine") },
  ...{
    raygun: loud("zap"),
    flintlock: loud("flintlock"),
    musket: loud("musket"),
  },
  ...{ steam: loud("steam"), laser: loud("zap"), acid: quiet("squirt") },
  ...{ umbrella: loud("nine"), crossbow: quiet("twang") },
  ...{ blowgun: quiet("blow"), tommy: loud("burst"), kalash: loud("assault") },
  ...{
    sten: loud("burst"),
    minigun: loud("zap"),
    blunder: loud("blunderbuss"),
  },
  ...{ sawed: loud("sawed"), wand: loud("spell") },
  ...{ potion: blow, dynamite: blow, shinai: blow, khopesh: blow },
  ...{ trident: blow, axe: blow, katana: blow, bat: blow, guitar: blow },
  ...{ pan: blow, hammer: blow },
  ...{ nine: loud("nine"), ninepair: loud("nine"), colt: loud("shot") },
  ...{ uzi: loud("burst"), pump: loud("pump"), sniper: loud("sniper") },
  ...{ launcher: loud("thunk"), rocket: loud("rocket"), mine: quiet("clack") },
  ...{ molotov: blow, knuckles: blow, extinguisher: blow },
  ...{ beam: loud("ray"), ricochet: quiet("spit") },
  ...{ mic: quiet("tap"), plush: quiet("plop"), can: blow, fists: blow },
};
