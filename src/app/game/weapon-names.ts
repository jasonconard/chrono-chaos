import type { WeaponId } from "../sim/weapon";

/** Le nom court de chaque arme, à l'écran */
export const WEAPON_NAMES: Readonly<Record<WeaponId, string>> = {
  ...{ revolver: "Revolver", pair: "Revolvers", bow: "Arc" },
  ...{ sling: "Lance-pierre", silenced: "Silencieux" },
  ...{ broom: "Pistolet d’aviateur", raygun: "Pistolet à rayons" },
  ...{ flintlock: "Silex", musket: "Mousquet", steam: "Fusil à vapeur" },
  ...{ laser: "Fusil laser", acid: "Glande à acide" },
  ...{ umbrella: "Parapluie-fusil", crossbow: "Arbalète" },
  ...{ blowgun: "Sarbacane", tommy: "Tommy gun", kalash: "Kalachnikov" },
  ...{ sten: "Mitraillette", minigun: "Sulfateuse", blunder: "Tromblon" },
  ...{ sawed: "Fusil à pompe", wand: "Baguette magique", potion: "Potions" },
  ...{ dynamite: "Dynamite", shinai: "Sabre de bambou", khopesh: "Khépesh" },
  ...{ trident: "Trident", axe: "Hache viking", katana: "Katana" },
  ...{ bat: "Batte", guitar: "Guitare", pan: "Poêle à frire" },
  hammer: "Marteau à plasma",
};
