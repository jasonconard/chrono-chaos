import type { CastId, Undead } from "../sim/cast";

interface Bleeder {
  readonly cast: CastId;
  readonly undead?: Undead | null;
}

/** Ce qui coule d'un personnage : la goutte, puis la flaque qu'elle laisse */
export interface Blood {
  readonly drop: string;
  readonly pool: string;
  /** Un robot : des pièces de ces couleurs, et rien qui tache */
  readonly scraps?: readonly string[];
}

const RED: Blood = { drop: "#b3121a", pool: "#7d0c12" };
const SLIME: Blood = { drop: "#7be03a", pool: "#4fae22" };

/** L'équipage du vaisseau écrasé, et deux loufoques */
const AZURE: Blood = { drop: "#2f7df0", pool: "#1c4fb0" };
const AMBER: Blood = { drop: "#ffb020", pool: "#c97a0c" };

/** Un cactus : de la sève */
const SAP: Blood = { drop: "#a5d86a", pool: "#6f9c3c" };

/** Un mort-vivant : ce n'est plus de première fraîcheur */
const STALE: Blood = { drop: "#6d4a1c", pool: "#46310f" };

/** Un coprin fond en encre, un yōkai y retourne */
const INK: Blood = { drop: "#2b2536", pool: "#14101c" };

/** Un robot : boulons, tôle à sa couleur, et étincelles */
const robot = (...paint: string[]): Blood => ({
  ...{ drop: "#2c2622", pool: "#12100f" },
  scraps: ["#aab4bd", "#ffd04a", "#ff9a2e", ...paint],
});

const OTHERS: Partial<Record<CastId, Blood>> = {
  ...{ xzirr: SLIME, vrac: AZURE, broutille: AMBER },
  // (homard et escargot : leur sang est vraiment bleu)
  ...{ thermidor: AZURE, cagouille: AZURE, piquant: SAP },
  ...{ hortense: SAP, coprin: INK },
  // (les yōkai : de l'encre, comme sur les estampes)
  ...{ personne: INK, pepin: INK, glouglou: INK, etirette: INK },
  ...{ rancune: INK, filandre: INK },
  ...{ brutus: robot("#e0b020"), firmin: robot("#8fe0c4", "#ffb3b8") },
  ...{ toner: robot("#efe8d8", "#2fb4e0"), planton: robot("#a5552a") },
  ...{ soupape: robot("#1f7a50", "#c0703a") },
};

export const bloodOf = ({ cast, undead }: Bleeder): Blood =>
  undead ? STALE : (OTHERS[cast] ?? RED);
