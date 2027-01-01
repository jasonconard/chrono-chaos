import type { Catalog, PartSheet } from "../render/look/catalog";
import { type BodyId, type Look, type Slot, SLOTS } from "../sim/look";

const CHANNELS: Partial<Record<Slot, readonly string[]>> = {
  ...{ visage: ["peau", "fixe"], yeux: ["peau", "iris", "paupieres"] },
  ...{ sourcils: ["cheveux"], nez: ["peau"], bouche: ["peau", "levres"] },
  ...{ barbe: ["cheveux", "fixe"], coiffure: ["cheveux", "tissu1"] },
};
/** De quoi s'habiller sans rien charger : deux pièces par famille */
export const catalogFor = (
  body: BodyId,
  without: readonly Slot[] = [],
  extra: Record<string, PartSheet> = {},
): Catalog => {
  const names = body === "femme" ? ["un", "deux"] : ["deux", "trois"];
  const bare = body === "femme" ? [...without, "barbe"] : without;
  const pieces = SLOTS.filter((slot) => !bare.includes(slot)).flatMap(
    (famille) =>
      names.map((nom) => {
        const canaux = CHANNELS[famille] ?? ["tissu1"];
        const sheet = { famille, nom: `${famille} ${nom}`, canaux };
        return [`${famille}-${nom}`, sheet as unknown as PartSheet];
      }),
  );
  return {
    pieces: { ...Object.fromEntries(pieces), ...extra },
  } as unknown as Catalog;
};
export const LOOK: Look = {
  body: "femme",
  pieces: {
    ...{ yeux: "yeux-un", sourcils: "sourcils-un" },
    ...{ nez: "nez-un", bouche: "bouche-un" },
    ...{ visage: "visage-un", coiffure: "coiffure-un", haut: "haut-un" },
    ...{ bas: "bas-deux", chaussures: "chaussures-un" },
    jambes: "jambes-un",
  },
  colors: {
    ...{ peau: "#f6d6c2", cheveux: "#8a3a1c", iris: "#4f9a5a" },
    ...{ levres: "#b8443f", paupieres: "#8a6a9a" },
  },
  fabrics: {},
};
