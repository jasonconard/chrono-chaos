import type { CastId } from "../sim/cast";

/** Un arrêt de la frise des personnages */
export interface Era {
  /** Sous le trait de la frise, en court */
  readonly name: string;
  readonly title: string;
  readonly cast: readonly CastId[];
}

export const ERAS: readonly Era[] = [
  {
    ...{ name: "Antiquité", title: "Préhistoire et Antiquité" },
    cast: ["grok", "nefret", "dorian", "tibere"],
  },
  {
    ...{ name: "Moyen Âge", title: "Moyen Âge" },
    cast: ["sigrun", "goro", "gontran", "melisande", "itzel"],
  },
  {
    ...{ name: "Pirates", title: "Pirates et contes" },
    cast: ["malo", "rascasse", "alba", "margot", "rosa", "anselme", "noel"],
  },
  {
    ...{ name: "Far West", title: "Far West et vapeur" },
    cast: ["ophelia", "barnabe", "cowboy", "ada", "otto", "soupape"],
  },
  {
    ...{ name: "1930-50", title: "Années 30 à 50" },
    cast: ["vinnie", "marlow", "dahlia", "donato", "lucienne", "eddie"],
  },
  {
    ...{ name: "1960-80", title: "Années 60 à 80" },
    cast: ["sunny", "comete", "johnny", "roxy", "frisson", "firmin"],
  },
  {
    ...{ name: "Manoir", title: "Morts-vivants de la Villa Sépulcre, 1960" },
    cast: [
      ...(["suaire", "compost", "canape"] as const),
      ...(["rogaton", "demesure", "girolle"] as const),
    ],
  },
  {
    ...{ name: "1990 et +", title: "Années 90 à aujourd’hui" },
    cast: [
      ...(["katya", "bruno", "victoria", "kevin"] as const),
      ...(["lenny", "gaston", "hana", "monica"] as const),
      "toner",
    ],
  },
  {
    ...{ name: "Tokyo", title: "Karaoké-chō, Tokyo, la nuit" },
    cast: ["jun", "reiko", "wasabi", "ponpon", "kenji", "mika", "ronfle"],
  },
  {
    ...{ name: "Yōkai", title: "Yōkai du folklore japonais" },
    cast: [
      ...(["personne", "pepin", "glouglou"] as const),
      ...(["etirette", "rancune", "filandre"] as const),
    ],
  },
  {
    ...{ name: "Futur", title: "Futur" },
    cast: [
      ...(["nyx", "rouille", "juno", "grabuge", "brutus"] as const),
      ...(["xzirr", "vrac", "broutille", "planton"] as const),
    ],
  },
  {
    ...{ name: "Loufoques", title: "Loufoques, de toutes les époques" },
    cast: [
      ...(["piquant", "thermidor", "ramier"] as const),
      ...(["cabriole", "barbotin", "cagouille"] as const),
      ...(["hortense", "coprin"] as const),
    ],
  },
];
