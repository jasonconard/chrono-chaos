export type Way = "up" | "down" | "left" | "right";

/** Un bouton à l'écran (px), et la liste ou la grille dont il fait partie */
export interface Box {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
  readonly kin?: unknown;
}

/** Ce que coûte un pixel d'écart en travers : ailleurs, et dans sa propre grille */
const [ASIDE, KIN] = [2, 0.25];
/** L'écart en travers toujours permis, en montant ou en descendant (px) */
const NEAR = 40;

interface Span {
  readonly from: number;
  readonly to: number;
}

const middle = ({ from, to }: Span) => (from + to) / 2;
/** De combien deux segments sont séparés ; 0 s'ils se font face */
const apart = (a: Span, b: Span) => Math.max(0, a.from - b.to, b.from - a.to);

/**
 * Où mène une direction, d'après les bords des boutons et non leur milieu : un bouton
 * large ne fait pas sauter la rangée d'à côté. `lane` est la colonne d'où l'on vient,
 * qu'on retrouve après un bouton large. De haut en bas, on boucle ; de côté, on s'arrête.
 */
export function wayTo(
  boxes: readonly Box[],
  at: number,
  way: Way,
  lane: number | null = null,
  loops = true,
): { readonly at: number; readonly lane: number | null } {
  const here = boxes[at];
  if (!here) {
    return { at, lane: null };
  }
  const tall = way === "up" || way === "down";
  const ahead = way === "down" || way === "right" ? 1 : -1;
  /** Le long de la marche, toujours vers l'avant */
  const along = (box: Box): Span => {
    const [a, b] = tall ? [box.top, box.bottom] : [box.left, box.right];
    return ahead > 0 ? { from: a, to: b } : { from: -b, to: -a };
  };
  const across = (box: Box): Span =>
    tall
      ? { from: box.left, to: box.right }
      : { from: box.top, to: box.bottom };
  const mine = along(here);
  const row = across(here);
  const track = tall ? (lane ?? middle(row)) : middle(row);

  const pick = (cost: (box: Box) => number) => {
    let best = -1;
    let least = Infinity;
    boxes.forEach((box, i) => {
      const side = across(box);
      const off = apart(row, side) * (box.kin === here.kin ? KIN : ASIDE);
      // (à égalité, celui de sa colonne)
      const drift = apart({ from: track, to: track }, side) * 0.01;
      const far =
        cost(box) + off + drift + Math.abs(middle(side) - track) * 0.001;
      if (i !== at && far < least) {
        best = i;
        least = far;
      }
    });
    return best;
  };

  /** Combien il faut avancer pour l'atteindre ; infini s'il est derrière */
  const gap = (box: Box) => {
    const span = along(box);
    // (deux voisins penchés se chevauchent un peu)
    const slack = apart(row, across(box))
      ? 0
      : Math.min(mine.to - mine.from, span.to - span.from) / 2;
    return span.from >= mine.to - slack
      ? Math.max(0, span.from - mine.to)
      : Infinity;
  };
  const first = Math.min(...boxes.map((box) => along(box).from));
  const tries: ((box: Box) => number)[] = tall
    ? [
        // Dans sa colonne, ou à peu près
        (box) => {
          const far = gap(box);
          const near = apart(row, across(box)) <= far + NEAR;
          return near || box.kin === here.kin ? far : Infinity;
        },
        // Tout au bout, on repart de l'autre
        (box) =>
          loops && !apart(row, across(box))
            ? along(box).from - first
            : Infinity,
        // Seul dans sa colonne : au plus proche
        (box) => (loops ? gap(box) : Infinity),
      ]
    : [
        // Sur sa rangée, sinon au plus proche
        (box) => (apart(row, across(box)) ? Infinity : gap(box)),
        gap,
      ];
  for (const cost of tries) {
    const next = pick(cost);
    if (next >= 0) {
      return { at: next, lane: tall ? track : null };
    }
  }
  return { at, lane: null };
}
