import type { Cut, Hall, Joint, Rect, Side } from "../blueprint";
import { sizeOf } from "../lattice";

/** Où deux salles se touchent : le côté de la première, et de quelle case à quelle case */
export interface Seam {
  readonly side: Side;
  readonly from: number;
  readonly to: number;
}

const BACK = { n: "s", s: "n", e: "w", w: "e" } as const;
export const across = (side: Side): Side => BACK[side];

export function seamOf(a: Rect, b: Rect): Seam | null {
  const side =
    a.x + a.w === b.x
      ? "e"
      : b.x + b.w === a.x
        ? "w"
        : a.z + a.d === b.z
          ? "s"
          : b.z + b.d === a.z
            ? "n"
            : null;
  if (!side) {
    return null;
  }
  const flat = side === "n" || side === "s";
  const from = flat ? Math.max(a.x, b.x) : Math.max(a.z, b.z);
  const to = flat
    ? Math.min(a.x + a.w, b.x + b.w)
    : Math.min(a.z + a.d, b.z + b.d);
  return to > from ? { side, from, to } : null;
}

/** Une salle dont on perce les côtés un à un ; ce qu'on n'a pas dit est un mur */
export class Pierced {
  private readonly cuts: Record<Side, Cut[]> = { n: [], s: [], w: [], e: [] };

  constructor(readonly hall: Hall) {}

  /** Perce ici (cases de la carte) ; faux si c'est déjà percé */
  cut(side: Side, from: number, kind: Joint, long?: number): boolean {
    const { hall, cuts } = this;
    const start = side === "n" || side === "s" ? hall.x : hall.z;
    const cut: Cut = { at: from - start, kind, ...(long ? { long } : {}) };
    const end = cut.at + sizeOf(cut);
    if (
      cuts[side].some((one) => one.at < end && cut.at < one.at + sizeOf(one))
    ) {
      return false;
    }
    cuts[side].push(cut);
    return true;
  }

  /** Avec ses côtés percés ; un grand hall garde à l'étage ce qu'il avait */
  get done(): Hall {
    const { n, s, w, e } = this.cuts;
    const sorted = (list: Cut[]) =>
      list.length > 0 ? list.sort((a, b) => a.at - b.at) : ("wall" as const);
    return {
      ...this.hall,
      walls: { n: sorted(n), s: sorted(s), w: sorted(w), e: sorted(e) },
    };
  }
}

/** Ces galeries s'ouvrent en grand l'une sur l'autre, et sur les caves qu'elles touchent */
export function opened(halls: readonly Hall[], ends: readonly Rect[]): Hall[] {
  const pierced = halls.map((hall) => new Pierced(hall));
  pierced.forEach((one, k) => {
    const others = [...halls.slice(k + 1), ...ends];
    for (const other of others) {
      const seam = seamOf(one.hall, other);
      if (seam) {
        one.cut(seam.side, seam.from, "none", seam.to - seam.from);
        const next = pierced.find(({ hall }) => hall === other);
        next?.cut(across(seam.side), seam.from, "none", seam.to - seam.from);
      }
    }
  });
  return pierced.map(({ done }) => done);
}
