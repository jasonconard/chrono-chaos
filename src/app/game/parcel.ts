import { fillPoints } from "../craft/auto";
import type { Blueprint } from "../craft/blueprint";
import { readBlueprint } from "../craft/read";
import { cleanName } from "../net/code";
import type { Playable } from "./craft-modes";
import { isPortrait } from "./faces";
import {
  type Score,
  UNSIGNED,
  challenged,
  readScore,
  scoreOf,
} from "./map-scores";
import { type SavedMap, type Shelf, newMapId, unusedName } from "./map-shelf";

/** Une carte telle qu'elle voyage, en ligne ou en fichier */
export interface Parcel {
  /** Son identité chez son auteur : reconnaît une carte déjà gardée */
  readonly key: string;
  /** Vide : inventée ici, elle est à soi */
  readonly by: string;
  /** L'auteur de la carte dont elle vient */
  readonly after?: string;
  readonly plan: Blueprint;
  readonly photo: string;
  /** Le score à battre à son défi */
  readonly score?: Score;
}

/** Ce que contient un fichier ; `format` augmente si une vieille version ne sait plus le lire */
const LABEL = { game: "chrono-chaos", format: 1 } as const;
/** Le plus gros colis qu'on accepte, puis ce qu'il peut devenir en se dépliant (octets) */
export const MOST_PACKED = 512 * 1024;
const MOST_OPEN = 4 * 1024 * 1024;
/** (12 Ko d'ordinaire ; Safari ne sait pas écrire le WebP, et son PNG pèse bien plus) */
const MOST_PHOTO = 256 * 1024;

/** (une carte reçue et jamais touchée reste celle de son auteur) */
export function parcelOf(
  { id, plan, photo, origin, scores }: Playable,
  me: string,
): Parcel {
  const signed =
    origin && !origin.changed
      ? { key: origin.key, by: origin.by, after: origin.after }
      : { key: id, by: me || UNSIGNED, after: origin?.by };
  const { after, ...rest } = signed;
  const score = scoreOf({ plan, scores }, me);
  return {
    ...{ ...rest, ...(after ? { after } : {}), plan, photo },
    ...(score ? { score } : {}),
  };
}

/** Un colis reçu, vérifié et recopié ; nul s'il est abîmé */
export function readParcel(value: unknown): Parcel | null {
  const { key, by, after, plan, photo, score } = (value ?? {}) as Partial<
    Record<keyof Parcel, unknown>
  >;
  const read = readBlueprint(plan);
  if (!read || typeof key !== "string" || !/^[a-z0-9]{1,24}$/.test(key)) {
    return null;
  }
  const from = cleanName(after, "");
  const best = readScore(score, read);
  return {
    ...{ key, by: cleanName(by, UNSIGNED), plan: read },
    ...(from ? { after: from } : {}),
    photo: isPortrait(photo) && photo.length <= MOST_PHOTO ? photo : "",
    ...(best ? { score: best } : {}),
  };
}

const streamOf = (bytes: Uint8Array): ReadableStream<Uint8Array> =>
  new ReadableStream({
    start(out) {
      out.enqueue(bytes);
      out.close();
    },
  });

/** Tout ce flux, d'un bloc ; au-delà de la limite, on s'arrête là */
async function drain(
  stream: ReadableStream<Uint8Array>,
  most: number,
): Promise<Uint8Array> {
  const reader = stream.getReader();
  const parts: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }
    size += value.length;
    if (size > most) {
      void reader.cancel().catch(() => undefined);
      throw new Error("Trop gros");
    }
    parts.push(value);
  }
  const whole = new Uint8Array(size);
  let at = 0;
  for (const part of parts) {
    whole.set(part, at);
    at += part.length;
  }
  return whole;
}

const through = (
  bytes: Uint8Array,
  gate: CompressionStream | DecompressionStream,
): ReadableStream<Uint8Array> =>
  streamOf(bytes).pipeThrough(
    gate as unknown as ReadableWritablePair<Uint8Array, Uint8Array>,
  );

export function pack(parcel: Parcel): Promise<Uint8Array> {
  const text = JSON.stringify({ ...LABEL, ...parcel });
  const bytes = new TextEncoder().encode(text);
  return drain(through(bytes, new CompressionStream("gzip")), Infinity);
}

/** Nul : ce n'est pas une carte, elle est abîmée, ou vient d'une version plus récente */
export async function unpack(bytes: Uint8Array): Promise<Parcel | null> {
  if (bytes.length > MOST_PACKED) {
    return null;
  }
  try {
    const packed = bytes[0] === 0x1f && bytes[1] === 0x8b;
    const open = packed
      ? await drain(through(bytes, new DecompressionStream("gzip")), MOST_OPEN)
      : bytes;
    const value = JSON.parse(new TextDecoder().decode(open)) as {
      readonly game?: unknown;
      readonly format?: unknown;
    } | null;
    return value?.game === LABEL.game && value.format === LABEL.format
      ? readParcel(value)
      : null;
  } catch {
    return null;
  }
}

/** Le même plan, à son nom près */
function same(a: Blueprint | null, b: Blueprint): boolean {
  const bare = (plan: Blueprint) =>
    JSON.stringify(readBlueprint({ ...plan, name: "-" }));
  const empty = { spawns: [], arms: [], kits: [] };
  return (
    !!a &&
    (bare(a) === bare(b) ||
      // (en ligne, elle voyage avec ses départs, ses armes et ses soins déjà posés)
      (bare({ ...a, ...empty }) === bare({ ...b, ...empty }) &&
        bare(fillPoints(a).plan) === bare(fillPoints(b).plan)))
  );
}

/** Celle qu'on a déjà : la sienne revenue d'un ami, ou une carte gardée et jamais touchée */
export const keptOf = (
  maps: readonly SavedMap[],
  { key, plan }: Parcel,
): SavedMap | null =>
  maps.find(
    ({ id, origin, plan: own }) =>
      (origin ? !origin.changed && origin.key === key : id === key) &&
      same(own, plan),
  ) ?? null;

/** La range dans les cartes de l'appareil, ou retrouve celle qu'on a ; nulle s'il refuse */
export async function keepParcel(
  shelf: Shelf,
  parcel: Parcel,
): Promise<SavedMap | null> {
  const maps = await shelf.all();
  const kept = keptOf(maps, parcel);
  if (kept) {
    // (elle revient peut-être avec un score à battre)
    const next = challenged(kept, parcel.score ?? null);
    return next === kept || (await shelf.put(next)) ? next : kept;
  }
  const { key, by, after, plan, photo } = parcel;
  const name = unusedName(plan.name, maps);
  const fresh: SavedMap = {
    ...{ id: by ? newMapId() : key, name, plan: { ...plan, name }, photo },
    ...{ touched: Date.now(), before: null },
    ...(by
      ? { origin: { key, by, ...(after ? { after } : {}), changed: false } }
      : {}),
  };
  const map = challenged(fresh, parcel.score ?? null);
  return (await shelf.put(map)) ? map : null;
}

/** De qui elle vient ; vide pour les siennes */
export const creditOf = ({ origin }: Pick<SavedMap, "origin">): string =>
  !origin
    ? ""
    : origin.changed
      ? `D’après une carte de ${origin.by}`
      : `Une carte de ${origin.by}`;

/** Le nom de son fichier, sans rien de ce qu'un système refuse */
export function fileNameOf(name: string): string {
  const plain = name
    // eslint-disable-next-line no-control-regex
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, "")
    .replace(/\s+/g, " ")
    .replace(/^[. ]+|[. ]+$/g, "");
  return `${plain || "Carte"}.chrono`;
}
