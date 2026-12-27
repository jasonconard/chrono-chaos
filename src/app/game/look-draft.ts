import {
  type Catalog,
  type Channel,
  fabricsOf,
  piecesFor,
} from "../render/look/catalog";
import type { CastId } from "../sim/cast";
import type { GaitId } from "../sim/gait";
import {
  BODIES,
  type BodyId,
  type Hex,
  type Look,
  FEATURES,
  isOptional,
  type Measure,
  MEASURES,
  type Mood,
  MOODS,
  type Pose,
  POSES,
  readShape,
  type Shape,
  SLOTS,
  type Slot,
  type Tint,
  TINTS,
} from "../sim/look";
import { LONGEST_NAME } from "./creations";

/** Ce que le joueur est en train de faire, avant d'enregistrer */
export interface Draft {
  readonly name: string;
  readonly voice: CastId;
  readonly look: Look;
}

/** Ce qu'on peut recolorer (« fixe » ne se change pas) */
export type Dyed = Exclude<Channel, "fixe">;

/** Un corps se propose quand il a de quoi s'habiller en entier */
export const isUsable = (catalog: Catalog): boolean =>
  SLOTS.every(
    (slot) =>
      isOptional(slot) ||
      slot === "jambes" ||
      // (sans traits à part, le visage est d'un seul bloc)
      FEATURES.some((one) => one === slot) ||
      piecesFor(catalog, slot).length > 0,
  );

/** Met une pièce ; `null` enlève le chapeau, la barbe ou la tenue */
export function wear(look: Look, slot: Slot, piece: string | null): Look {
  const next = put(look, slot, piece);
  // (sous une tenue complète, on ne verrait pas ce qu'on vient de choisir)
  return slot === "haut" || slot === "bas" ? put(next, "tenue", null) : next;
}

function put(look: Look, slot: Slot, piece: string | null): Look {
  const pieces = { ...look.pieces };
  if (piece) {
    pieces[slot] = piece;
  } else {
    delete pieces[slot];
  }
  return { ...look, pieces };
}

/**
 * La même apparence sur ce corps : la pièce du même nom, sinon du même numéro, sinon la
 * première. Sert aussi à relire un personnage dont une pièce a disparu du jeu. `from` :
 * les pièces du corps qu'on quitte, pour leurs noms.
 */
export function fitLook(
  look: Look,
  body: BodyId,
  catalog: Catalog,
  from = catalog,
): Look {
  let next: Look = { ...look, body };
  for (const slot of SLOTS) {
    const all = piecesFor(catalog, slot);
    const wanted = look.pieces[slot];
    // (toute une famille absente n'est pas une pièce disparue : on garde le choix)
    const absent = !all.length && (body === look.body || !isOptional(slot));
    const same = all.find((id) => id === wanted);
    if (absent || (same && body === look.body)) {
      continue;
    }
    const lost = isOptional(slot) && (!wanted || body === look.body);
    // (un même numéro peut désigner deux coupes différentes d'un corps à l'autre)
    const name = from.pieces[wanted ?? ""]?.nom;
    const twin = all.find((id) => catalog.pieces[id]!.nom === name) ?? same;
    next = put(next, slot, lost ? null : (twin ?? all[0] ?? null));
  }
  return next;
}

/** Où se règle chaque couleur du corps : elle vaut pour toutes les pièces qui la portent */
const PLACES: Readonly<Record<Tint, readonly Slot[]>> = {
  ...{ peau: ["visage"], iris: ["yeux"], paupieres: ["yeux"] },
  ...{ levres: ["bouche"], cheveux: ["coiffure", "sourcils", "barbe"] },
};

/** Les couleurs à régler dans une famille : seulement celles que la pièce contient */
export function channelsOf(
  look: Look,
  slot: Slot,
  catalog: Catalog,
): readonly Dyed[] {
  const sheet = catalog.pieces[look.pieces[slot] ?? ""];
  return (sheet?.canaux ?? []).filter((channel): channel is Dyed => {
    if (channel === "fixe") {
      return false;
    }
    if (channel === "tissu1" || channel === "tissu2") {
      return true;
    }
    const places = PLACES[channel];
    // (sans traits à part, le visage est d'un seul bloc et garde leurs couleurs)
    const apart = places.some((one) => piecesFor(catalog, one).length > 0);
    return places.includes(slot) || (slot === "visage" && !apart);
  });
}

/** La couleur actuelle d'un canal */
export function colorOf(
  look: Look,
  slot: Slot,
  channel: Dyed,
  catalog: Catalog,
): Hex {
  if (channel !== "tissu1" && channel !== "tissu2") {
    return look.colors[channel];
  }
  const sheet = catalog.pieces[look.pieces[slot] ?? ""]!;
  return fabricsOf(look, slot, sheet)[channel === "tissu1" ? 0 : 1];
}

export function paint(
  look: Look,
  slot: Slot,
  channel: Dyed,
  hex: Hex,
  catalog: Catalog,
): Look {
  if (channel !== "tissu1" && channel !== "tissu2") {
    return { ...look, colors: { ...look.colors, [channel]: hex } };
  }
  const pair = (["tissu1", "tissu2"] as const).map((one) =>
    one === channel ? hex : colorOf(look, slot, one, catalog),
  ) as [Hex, Hex];
  return { ...look, fabrics: { ...look.fabrics, [slot]: pair } };
}

/** Change la pose ; l'ordinaire ne s'enregistre pas */
export const strike = (look: Look, pose: Pose): Look =>
  pose === POSES[0] ? without(look, "pose") : { ...look, pose };

/** Change l'humeur, de même */
export const cheer = (look: Look, mood: Mood): Look =>
  mood === MOODS[0] ? without(look, "mood") : { ...look, mood };

/** Change sa course ; nulle : l'ordinaire */
export const trot = (look: Look, gait: GaitId | null): Look =>
  gait ? { ...look, gait } : without(look, "gait");

/** Toute la silhouette d'un coup */
export function figure(look: Look, wanted: Shape): Look {
  const shape = readShape(wanted);
  return shape ? { ...look, shape } : without(look, "shape");
}

/** Une seule jauge */
export const gauge = (look: Look, measure: Measure, notch: number): Look =>
  figure(look, { ...look.shape, [measure]: notch });

function without(look: Look, key: "pose" | "mood" | "gait" | "shape"): Look {
  const next = { ...look };
  delete next[key];
  return next;
}

export function sameDraft(a: Draft, b: Draft): boolean {
  const flat = ({ name, voice, look }: Draft) =>
    JSON.stringify([
      ...[name, voice, look.body, look.pose, look.mood, look.gait],
      ...TINTS.map((tint) => look.colors[tint]),
      ...SLOTS.map((slot) => [look.pieces[slot], look.fabrics[slot]]),
      ...MEASURES.map((measure) => look.shape?.[measure] ?? 0),
    ]);
  return flat(a) === flat(b);
}

/** La voix du nouveau corps, sauf si le joueur en a choisi une autre */
export const defaultVoice = (
  voice: CastId,
  from: BodyId,
  to: BodyId,
): CastId => (voice === BODIES[from].cast ? BODIES[to].cast : voice);

/** Pendant la frappe : les règles de `cleanName`, sans manger l'espace de la fin */
export const typedName = (typed: string): string =>
  typed
    .normalize("NFC")
    .replace(/[^\p{L}\p{N} '_-]/gu, "")
    .trimStart()
    .slice(0, LONGEST_NAME);
