import type { Build } from "./zones";

export interface Role extends Build {
  readonly name: string;
  readonly era: string;
}

const role = (
  name: string,
  era: string,
  legs: number,
  more: Partial<Build> = {},
): Role => ({ name, era, legs, ...more });

/** Les morts-vivants : abattus à la tête, ils la perdent (horde.ts) */
export type Undead = "zombie" | "mutant";

/** La troupe, dans l'ordre des époques */
export const CAST = {
  grok: role("Grouk", "Préhistoire", 0.14),
  nefret: role("Nefret", "Égypte antique", 0.17),
  dorian: role("Dorian", "Grèce antique", 0.15),
  tibere: role("Tibère", "Rome antique", 0.14),
  sigrun: role("Sigrun", "Ère viking", 0.15),
  goro: role("Goro", "Japon féodal", 0.16),
  gontran: role("Sire Gontran", "Moyen Âge", 0.16),
  melisande: role("Mélisande", "Moyen Âge", 0.24),
  itzel: role("Itzel", "Empire aztèque", 0.14),
  malo: role("Malo", "Renaissance", 0.15),
  rascasse: role("Rascasse", "Piraterie", 0.18),
  alba: role("Capitaine Alba", "Piraterie", 0.2),
  margot: role("Citoyenne Margot", "Révolution française", 0.22),
  rosa: role("Rosa", "Conte de fées", 0.26),
  anselme: role("Anselme", "Conte de fées", 0.12),
  noel: role("Père Noël", "Pôle Nord", 0.15, { belly: 0.3 }),
  ophelia: role("Lady Ophélia", "Ère de la vapeur", 0.2),
  barnabe: role("Barnabé", "Ruée vers l’or", 0.14, { size: 0.93, belly: 0.23 }),
  cowboy: role("Le Cow-boy", "Far West", 0.13),
  ada: role("Miss Ada", "Belle Époque", 0.22),
  otto: role("Baron Otto", "Années 1910", 0.15),
  vinnie: role("Vinnie", "Années 30", 0.13),
  marlow: role("Sam Mallone", "Années 30", 0.14),
  dahlia: role("Dahlia Swing", "Années 30", 0.18),
  donato: role("Don Gelato", "Années 30", 0.15, { belly: 0.25 }),
  lucienne: role("Lucienne", "Années 40", 0.18),
  eddie: role("Eddie", "Années 50", 0.12),
  sunny: role("Sunny", "Années 60", 0.14),
  suaire: role("Mademoiselle Suaire", "Années 60", 0.18),
  compost: role("Père Compost", "Années 60", 0.15),
  canape: role("Monsieur Canapé", "Années 60", 0.13),
  rogaton: role("Berthe Rogaton", "Années 60", 0.22, { belly: 0.23 }),
  demesure: role("Professeur Démesure", "Années 60", 0.16, { size: 1.04 }),
  girolle: role("Girolle", "Années 60", 0.16, { size: 1.03, belly: 0.22 }),
  comete: role("Colonel Comète", "Rétrofutur", 0.14),
  johnny: role("Johnny Flamingo", "Années 70", 0.14),
  roxy: role("Roxy Tonnerre", "Années 80", 0.12),
  frisson: role("Franky Frisson", "Années 80", 0.14),
  katya: role("Katya", "Années 90", 0.13),
  bruno: role("Jack Dalton", "Années 90", 0.14),
  victoria: role("Victoria Stern", "Années 90", 0.17),
  kevin: role("Kévin Octet", "Années 90", 0.12),
  lenny: role("Lenny", "Années 2000", 0.12),
  gaston: role("Chef Gaston", "Aujourd’hui", 0.15, { belly: 0.25 }),
  hana: role("Hana", "Aujourd’hui", 0.17, { size: 0.88 }),
  monica: role("Monica Gothica", "Aujourd’hui", 0.18),
  jun: role("Jun Toujours-Là", "Aujourd’hui", 0.17),
  reiko: role("Reiko Décibel", "Aujourd’hui", 0.15, { size: 0.97 }),
  wasabi: role("Maître Wasabi", "Aujourd’hui", 0.17, {
    ...{ size: 0.95, belly: 0.22 },
  }),
  ponpon: role("Ponpon", "Aujourd’hui", 0.15, {
    ...{ size: 0.96, belly: 0.24, head: 0.21 },
  }),
  nyx: role("Nyx", "Futur proche", 0.12),
  rouille: role("Rouille", "Post-apocalypse", 0.14),
  juno: role("Juno", "Conquête spatiale", 0.14),
  grabuge: role("Adjudante Grabuge", "Conquête spatiale", 0.14),
  brutus: role("BR-U7", "Futur robotique", 0.15),
  xzirr: role("Xzirr", "Futur intergalactique", 0.14),
  vrac: role("Commandant Vrac", "Futur intergalactique", 0.12),
  broutille: role("Broutille", "Futur intergalactique", 0.15, {
    ...{ size: 0.9, belly: 0.25 },
  }),
  // (les loufoques, de toutes les époques)
  piquant: role("Anatole Piquant", "Far West", 0.14, { size: 1.02 }),
  thermidor: role("Achille Thermidor", "Belle Époque", 0.13, { size: 1.03 }),
  ramier: role("Honoré Ramier", "Années 30", 0.17),
  cabriole: role("Odile Cabriole", "Années 70", 0.17),
  barbotin: role("Barbotin", "Années 80", 0.14, { belly: 0.22 }),
  cagouille: role("Fulgence Cagouille", "Aujourd’hui", 0.13, { belly: 0.22 }),
  hortense: role("Hortense Croquetout", "Années 50", 0.25, { size: 1.02 }),
  coprin: role("Enguerrand Coprin", "Moyen Âge", 0.14),
  // (les robots)
  firmin: role("Firmin 2000", "Années 60", 0.13),
  toner: role("Toner de Brest", "Années 90", 0.14, {
    ...{ size: 1.03, belly: 0.23 },
  }),
  soupape: role("Amédée Soupape", "Belle Époque", 0.14, {
    ...{ size: 1.04, belly: 0.22 },
  }),
  planton: role("Planton 12 bis", "Conquête spatiale", 0.13, { size: 1.05 }),
  // (les yōkai de Karaoké-chō, voir YOKAI)
  personne: role("Monsieur Personne", "Folklore japonais", 0.13),
  pepin: role("Pépin", "Folklore japonais", 0.1, { size: 0.82, belly: 0.27 }),
  glouglou: role("Maître Glouglou", "Folklore japonais", 0.13, {
    ...{ size: 0.93, belly: 0.26 },
  }),
  etirette: role("Madame Étirette", "Folklore japonais", 0.17, { size: 0.98 }),
  rancune: role("Dame Rancune", "Folklore japonais", 0.17),
  filandre: role("Veuve Filandre", "Folklore japonais", 0.17),
  // (la sécurité de l'hôtel capsule, voir WATCHMEN)
  kenji: role("Kenji Fait-Sa-Ronde", "Aujourd’hui", 0.15),
  mika: role("Mika Halte-Là", "Aujourd’hui", 0.14, { size: 0.96 }),
  ronfle: role("Chef Ronflemard", "Aujourd’hui", 0.17, {
    ...{ size: 1.04, belly: 0.23 },
  }),
} as const satisfies Record<string, Role>;

export type CastId = keyof typeof CAST;

/** Les yōkai de la horde de Karaoké-chō (horde.ts) */
export type Yokai =
  ("personne" | "pepin" | "glouglou" | "etirette") | ("rancune" | "filandre");
export const YOKAI: Readonly<Partial<Record<CastId, Yokai>>> = {
  ...{ personne: "personne", pepin: "pepin" },
  ...{ glouglou: "glouglou", etirette: "etirette" },
  ...{ rancune: "rancune", filandre: "filandre" },
};

/** La sécurité, dans l'infiltration seulement : ni au choix, ni tirée au sort */
export const WATCHMEN = [
  ...(["kenji", "mika", "ronfle"] as const),
] as const satisfies readonly CastId[];
const onDuty: ReadonlySet<string> = new Set(WATCHMEN);
export const isWatchman = (id: CastId): id is (typeof WATCHMEN)[number] =>
  onDuty.has(id);

/** Tous ceux qu'on peut choisir */
export const CASTS: readonly CastId[] = (Object.keys(CAST) as CastId[]).filter(
  (id) => !onDuty.has(id),
);

/** Les personnages déjà morts. En ajouter un : une ligne ici. */
export const UNDEAD: Readonly<Partial<Record<CastId, Undead>>> = {
  ...{ suaire: "zombie", compost: "zombie", canape: "zombie" },
  ...{ rogaton: "zombie", demesure: "mutant", girolle: "mutant" },
  frisson: "zombie",
};

/** Une espèce de la horde : elle dit la santé, l'allure et les gestes */
export type Breed = Undead | Yokai;
export const BREEDS: readonly Breed[] = [
  ...(["zombie", "mutant", "personne", "pepin"] as const),
  ...(["glouglou", "etirette", "rancune", "filandre"] as const),
];

export const yokaiOf = ({
  cast,
  made,
}: {
  readonly cast: CastId;
  readonly made: unknown;
}): Yokai | null => (made ? null : (YOKAI[cast] ?? null));

export const breedOf = (who: {
  readonly cast: CastId;
  readonly made: unknown;
  readonly undead: Undead | null;
}): Breed => who.undead ?? yokaiOf(who) ?? "zombie";
