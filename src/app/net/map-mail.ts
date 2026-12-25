import { MOST_PACKED, type Parcel, unpack } from "../game/parcel";
import type { Link } from "./link";

/** Ce qu'un message emporte (octets) : 16 Ko une fois écrit en base 64 */
const SLICE = 12 * 1024;
const LONGEST = (SLICE / 3) * 4;
const MOST_PARTS = Math.ceil(MOST_PACKED / SLICE);
const CODED = /^[A-Za-z0-9+/]+={0,2}$/;

/** Le numéro d'une carte dans un salon : il monte à chaque carte */
export const isStamp = (value: unknown): value is number =>
  Number.isSafeInteger(value) && (value as number) > 0;

/** (chaque tranche se lit seule : son texte finit juste) */
export const partsOf = (bytes: Uint8Array): readonly string[] =>
  Array.from({ length: Math.ceil(bytes.length / SLICE) }, (_, i) =>
    btoa(String.fromCharCode(...bytes.subarray(i * SLICE, (i + 1) * SLICE))),
  );

/**
 * La carte de l'hôte, envoyée à un joueur : une seule fois tant qu'elle ne change pas,
 * en morceaux qu'une liaison accepte
 */
export class MapMail {
  private sent = 0;

  constructor(private readonly link: Pick<Link, "send">) {}

  send(stamp: number, parts: readonly string[]): void {
    if (stamp === this.sent) {
      return;
    }
    this.sent = stamp;
    parts.forEach((text, i) =>
      this.link.send(true, ["map", stamp, i, parts.length, text]),
    );
  }
}

/** Les morceaux reçus de l'hôte : la dernière carte annoncée, et elle seule */
export class MapBox {
  private stamp = 0;
  private parts: (string | undefined)[] = [];
  private left = 0;
  /** Relue, ou en train de l'être ; nulle tant qu'il en manque */
  private whole: Promise<Parcel | null> | null = null;

  /** Le colis, à son dernier morceau ; nul sinon, ou s'il n'est pas lisible */
  async take([
    ,
    stamp,
    at,
    total,
    text,
  ]: readonly unknown[]): Promise<Parcel | null> {
    if (
      !(isStamp(stamp) && stamp >= this.stamp) ||
      !(isCount(total) && total > 0 && total <= MOST_PARTS) ||
      !(isCount(at) && at < total) ||
      !(typeof text === "string" && text.length <= LONGEST && CODED.test(text))
    ) {
      return null;
    }
    if (stamp > this.stamp) {
      this.stamp = stamp;
      this.parts = Array.from({ length: total });
      this.left = total;
      this.whole = null;
    }
    const { parts } = this;
    if (total !== parts.length || parts[at] !== undefined) {
      return null;
    }
    parts[at] = text;
    if (--this.left > 0) {
      return null;
    }
    this.whole = open(parts as string[]);
    parts.fill("");
    return this.whole.then((parcel) => (stamp === this.stamp ? parcel : null));
  }

  /** Celle de ce numéro, relue ; nulle si elle n'est pas arrivée en entier */
  find(stamp: number): Promise<Parcel | null> {
    return (stamp === this.stamp && this.whole) || Promise.resolve(null);
  }
}

const isCount = (value: unknown): value is number =>
  Number.isSafeInteger(value) && (value as number) >= 0;

async function open(parts: readonly string[]): Promise<Parcel | null> {
  try {
    const text = parts.map((part) => atob(part)).join("");
    return await unpack(Uint8Array.from(text, (sign) => sign.charCodeAt(0)));
  } catch {
    // (du texte en base 64, mais mal fini)
    return null;
  }
}
