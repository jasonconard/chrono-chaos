import type { CastId, Undead } from "../sim/cast";

interface Bleeder {
  readonly cast: CastId;
  readonly undead?: Undead | null;
}

/** Ce qui coule d'un personnage : la goutte, puis la flaque qu'elle laisse */
export interface Blood {
  readonly drop: string;
  readonly pool: string;
}

const RED: Blood = { drop: "#b3121a", pool: "#7d0c12" };
const SLIME: Blood = { drop: "#7be03a", pool: "#4fae22" };
const OIL: Blood = { drop: "#2c2622", pool: "#12100f" };

/** L'équipage du vaisseau écrasé */
const AZURE: Blood = { drop: "#2f7df0", pool: "#1c4fb0" };
const AMBER: Blood = { drop: "#ffb020", pool: "#c97a0c" };

/** Un mort-vivant : ce n'est plus de première fraîcheur */
const STALE: Blood = { drop: "#6d4a1c", pool: "#46310f" };

const OTHERS: Partial<Record<CastId, Blood>> = {
  ...{ xzirr: SLIME, brutus: OIL, vrac: AZURE, broutille: AMBER },
};

export const bloodOf = ({ cast, undead }: Bleeder): Blood =>
  undead ? STALE : (OTHERS[cast] ?? RED);
