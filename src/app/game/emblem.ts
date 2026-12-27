import { CAST, CASTS, type CastId } from "../sim/cast";
import { BODIES, type Look } from "../sim/look";
import { findCreation } from "./creations";
import { lockOf } from "./ligue";
import { loadLoadout } from "./loadout";
import { type Profile, favourite } from "./profile";

/** Un personnage à montrer : de la troupe, ou créé */
export interface Emblem {
  readonly id: string;
  readonly name: string;
  readonly cast: CastId;
  readonly made: string | null;
  readonly look: Look | null;
}

/** Nul : effacé depuis, ou inconnu */
export function emblemFrom(id: string): Emblem | null {
  const cast = CASTS.find((one) => one === id);
  if (cast) {
    return { id, name: CAST[cast].name, cast, made: null, look: null };
  }
  const own = findCreation(id);
  return (
    own && {
      ...{ id, name: own.name, made: id, look: own.look },
      cast: BODIES[own.look.body].cast,
    }
  );
}

/** Le visage du joueur : le sien s'il l'a encore, sinon le plus joué */
export function emblemOf({ emblem, casts }: Profile): Emblem {
  const chosen = emblem && !lockOf(emblem) ? emblemFrom(emblem) : null;
  const usual = favourite(casts, (id) => emblemFrom(id) !== null)?.id;
  return (
    chosen ??
    emblemFrom(usual ?? loadLoadout().cast ?? CASTS[0]!) ??
    emblemFrom(CASTS[0]!)!
  );
}
