import type { Dice } from "./dice";

/** De quoi nommer une carte : un début d'après sa forme, et une fin au hasard */
const STARTS = {
  duel: ["Face-à-face à", "Règlement à", "Midi à", "Duel à", "Querelle à"],
  arena: ["La place de", "Le rond de", "Bagarre à", "Foire à", "L’arène de"],
  street: ["La rue de", "Grand-rue de", "Samedi à", "Tumulte à", "Halte à"],
  building: ["L’hôtel de", "La bâtisse de", "Le relais de", "Le gîte de"],
  valley: ["Le val de", "La combe de", "Les hauts de", "Détour par"],
} as const;

/** Des lieux sans article : « de » et « à » leur vont à tous */
const PLACES = [
  ...["Vieille-Mule", "Dent-Creuse", "Bout-du-Rail", "Clou-Rouillé"],
  ...["Trois-Cactus", "Sec-Ruisseau", "Pic-Vautour", "Deux-Bosses"],
  ...["Bas-de-Laine", "Mille-Mouches", "Fond-Perdu", "Belle-Poussière"],
  ...["Botte-Percée", "Grand-Soif", "Six-Coups", "Triste-Mine"],
  ...["Casse-Selle", "Poêle-à-Frire", "Crotale", "Basse-Cour"],
  ...["Quatre-Vents", "Sabot-Fendu", "Gros-Sel", "Mauvaise-Pioche"],
] as const;

export function nameOf(
  dice: Dice,
  shape: keyof typeof STARTS,
  longest: number,
): string {
  const names = STARTS[shape]
    .flatMap((start) => PLACES.map((place) => `${start} ${place}`))
    .filter((name) => name.length <= longest);
  return dice.pick(names);
}
