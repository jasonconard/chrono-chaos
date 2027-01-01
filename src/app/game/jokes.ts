import type { WeaponId } from "../sim/weapon";

/** « a [past] Untel[rest] » : tout suit le verbe avoir, « vous » passe donc partout */
export type Hit = readonly [past: string, rest: string];

/** Les façons d'y passer, selon l'arme ou la cause */
export type Kind =
  | ("gun" | "auto" | "shot" | "sniper" | "blast" | "ray" | "wand" | "arrow")
  | ("sling" | "blade" | "blunt" | "guitar" | "pan" | "acid" | "fire")
  | ("steam" | "mic" | "plush" | "car")
  | ("crush" | "head" | "claw" | "turret" | "ally" | "push" | "dunk" | "trip");

/** Tout seul, comme un grand : « a [phrase] » */
export type Alone =
  "void" | "water" | "bomb" | "flames" | "cat" | "self" | "fall" | "car";

export const HITS: Readonly<Record<Kind, readonly Hit[]>> = {
  gun: [
    ["transformé", " en gruyère"],
    ["percé", " de courants d’air"],
    ["envoyé", " au tapis"],
    ["plombé", " sans préavis"],
  ],
  auto: [
    ["transformé", " en passoire"],
    ["arrosé", " sans compter"],
    ["transformé", " en gruyère"],
    ["troué", " comme un vieux ticket"],
  ],
  shot: [
    ["distribué", " un peu partout"],
    ["soufflé", " comme une bougie"],
    ["repeint", " à la chevrotine"],
  ],
  sniper: [
    ["cueilli", " de très loin"],
    ["rayé", " de la carte"],
    ["effacé", " entre deux respirations"],
  ],
  blast: [
    ["envoyé", " en orbite"],
    ["réduit", " en confettis"],
    ["éparpillé", " dans tout le quartier"],
  ],
  ray: [
    ["grillé", " à point"],
    ["réduit", " en petit tas de cendres"],
    ["désintégré", " bien poliment"],
  ],
  wand: [
    ["changé", " en courant d’air"],
    ["fait disparaître", " sans lapin ni chapeau"],
  ],
  arrow: [
    ["transformé", " en porte-manteau"],
    ["épinglé", " comme un papillon"],
    ["embroché", " sans barbecue"],
  ],
  sling: [
    ["calmé", " à coups de cailloux"],
    ["eu", " comme à la récré"],
  ],
  blade: [
    ["découpé", " en rondelles"],
    ["débité", " en tranches fines"],
    ["raccourci", " sans rendez-vous"],
  ],
  blunt: [
    ["aplati", " comme une crêpe"],
    ["envoyé", " hors du stade"],
    ["bordé", " pour une longue sieste"],
  ],
  guitar: [
    ["assommé", " en musique"],
    ["achevé", " sur une fausse note"],
  ],
  pan: [
    ["fait sauter", " comme une crêpe"],
    ["servi", " à la poêle"],
  ],
  acid: [
    ["dissous", " sans laisser de trace"],
    ["fait fondre", " comme neige au soleil"],
  ],
  fire: [
    ["servi", " bien cuit"],
    ["grillé", " comme une merguez"],
  ],
  mic: [
    ["achevé", " sur le refrain"],
    ["fait taire", " en plein couplet"],
  ],
  plush: [
    ["écrasé", " sous la tendresse"],
    ["vaincu", " à coups de peluches"],
    ["offert", " un gros lot"],
  ],
  steam: [
    ["cuit", " à la vapeur"],
    ["ébouillanté", " comme un ravioli"],
  ],
  crush: [
    ["aplati", " comme une crêpe"],
    ["plié", " en quatre"],
  ],
  head: [
    ["décoiffé", " pour de bon"],
    ["coiffé", " au poteau"],
    ["visé", " entre les deux oreilles"],
  ],
  claw: [
    ["croqué", " à l’apéritif"],
    ["goûté", " sans demander"],
    ["dévoré", " et repris deux fois"],
  ],
  turret: [
    ["arrosé", " à la tourelle"],
    ["transformé", " en passoire"],
  ],
  car: [
    ["garé", " trop près du moteur"],
    ["recalé", " au contrôle technique"],
    ["klaxonné", " un peu fort"],
  ],
  ally: [
    ["confondu", " avec un ennemi"],
    ["pris", " pour un autre"],
  ],
  push: [
    ["poussé", " dans le vide"],
    ["aidé", " à tester la gravité"],
    ["raccompagné", " vers la sortie"],
  ],
  trip: [
    ["fait tomber", " de bien trop haut"],
    ["aidé", " à prendre le raccourci"],
  ],
  dunk: [
    ["envoyé", " nourrir les poissons"],
    ["mis", " à tremper"],
  ],
};

export const ALONE: Readonly<Record<Alone, readonly string[]>> = {
  void: [
    "testé la gravité… brutalement",
    "oublié le parachute",
    "pris l’ascenseur, sans l’ascenseur",
    "raté une marche. La dernière.",
  ],
  car: [
    "fait le plein… de trop près",
    "laissé tourner le moteur… en feu",
    "regardé sous le capot",
  ],
  water: [
    "bu la tasse. Toute la tasse.",
    "confondu nager et couler",
    "voulu parler aux poissons",
  ],
  bomb: [
    "gardé la bombe un peu trop longtemps",
    "confondu lancer et lâcher",
    "fini en feu d’artifice",
  ],
  flames: ["joué avec le feu", "voulu tester le barbecue"],
  cat: ["perdu contre un chat", "caressé le mauvais chat"],
  fall: [
    "oublié de plier les genoux",
    "rencontré le sol, très vite",
    "pris le raccourci par le toit",
  ],
  self: ["marqué contre son camp", "trouvé la sortie la plus courte"],
};

/** Ce que fait chaque arme */
export const KINDS: Readonly<Record<WeaponId, Kind>> = {
  ...({ revolver: "gun", pair: "gun", silenced: "gun" } as const),
  ...({ broom: "gun", flintlock: "gun", musket: "gun" } as const),
  ...({ steam: "gun", umbrella: "gun", nine: "gun" } as const),
  ...({ ninepair: "gun", colt: "gun", tommy: "auto" } as const),
  ...({ kalash: "auto", sten: "auto", minigun: "auto" } as const),
  ...({ uzi: "auto", blunder: "shot", sawed: "shot" } as const),
  ...({ pump: "shot", sniper: "sniper", raygun: "ray" } as const),
  ...({ laser: "ray", beam: "ray", ricochet: "ray" } as const),
  ...({ wand: "wand", bow: "arrow", crossbow: "arrow" } as const),
  ...({ blowgun: "arrow", trident: "arrow", sling: "sling" } as const),
  ...({ khopesh: "blade", axe: "blade", katana: "blade" } as const),
  ...({ shinai: "blunt", bat: "blunt", hammer: "blunt" } as const),
  ...({ knuckles: "blunt", extinguisher: "blunt" } as const),
  ...({ guitar: "guitar", pan: "pan", acid: "acid" } as const),
  ...({ potion: "acid", molotov: "fire", dynamite: "blast" } as const),
  ...({ launcher: "blast", rocket: "blast", mine: "blast" } as const),
  ...({ mic: "mic", plush: "plush", can: "blunt", fists: "blunt" } as const),
};
