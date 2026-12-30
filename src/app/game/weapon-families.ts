import type { WeaponId } from "../sim/weapon";

/** Les rayons du catalogue d'armes */
export const FAMILIES: readonly {
  readonly name: string;
  readonly title: string;
  readonly weapons: readonly WeaponId[];
}[] = [
  {
    ...{ name: "Poing", title: "Armes de poing" },
    weapons: [
      ...(["revolver", "pair", "nine", "ninepair", "colt"] as const),
      ...(["silenced", "broom", "flintlock", "uzi"] as const),
    ],
  },
  {
    ...{ name: "Longues", title: "Armes longues" },
    weapons: [
      ...(["tommy", "kalash", "sten", "minigun", "sawed", "pump"] as const),
      ...(["blunder", "sniper", "musket", "steam", "umbrella"] as const),
    ],
  },
  {
    ...{ name: "Spéciales", title: "Armes spéciales" },
    weapons: [
      ...(["bow", "sling", "crossbow", "blowgun", "dynamite"] as const),
      ...(["molotov", "mine", "launcher", "rocket", "potion"] as const),
      ...(["wand", "extinguisher", "plush"] as const),
    ],
  },
  {
    ...{ name: "Mêlée", title: "Corps à corps" },
    weapons: [
      ...(["katana", "khopesh", "axe", "trident", "shinai"] as const),
      ...(["bat", "guitar", "pan", "knuckles", "mic"] as const),
    ],
  },
  {
    ...{ name: "Futur", title: "Armes du futur" },
    weapons: ["raygun", "laser", "beam", "acid", "ricochet", "hammer"],
  },
];
