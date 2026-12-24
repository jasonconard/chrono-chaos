import type { CastId } from "../sim/cast";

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

const OTHERS: Partial<Record<CastId, Blood>> = {
  ...{ xzirr: SLIME, brutus: OIL, vrac: AZURE, broutille: AMBER },
};

export const bloodOf = (cast: CastId): Blood => OTHERS[cast] ?? RED;
