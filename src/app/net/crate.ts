import { fillPoints } from "../craft/auto";
import { type Playable } from "../game/craft-modes";
import { type Parcel, pack, parcelOf, unpack } from "../game/parcel";
import { partsOf } from "./map-mail";

/** La carte de l'hôte, prête à partir */
export interface Crate {
  readonly stamp: number;
  readonly parts: readonly string[];
  readonly parcel: Parcel;
  /** La carte d'ici d'où elle vient, à ce moment-là, et sa signature */
  readonly from: Pick<Playable, "id" | "touched">;
  readonly me: string;
}

/** Nulle si elle ne peut pas voyager */
export async function crateOf(
  map: Playable,
  me: string,
  stamp: number,
): Promise<Crate | null> {
  // (ce qui manque se place une fois pour toutes : chacun part du même plan)
  const { plan } = fillPoints(map.plan);
  const bytes = await pack(parcelOf({ ...map, plan }, me));
  // (relue ici aussi : l'hôte joue sur ce que lisent les autres)
  const parcel = await unpack(bytes);
  const { id, touched } = map;
  return (
    parcel && {
      stamp,
      parts: partsOf(bytes),
      parcel,
      from: { id, touched },
      me,
    }
  );
}

/** Rien n'a changé depuis : inutile de la refaire */
export const fits = (
  { from, me }: Crate,
  map: Playable,
  now: string,
): boolean => from.id === map.id && from.touched === map.touched && me === now;
