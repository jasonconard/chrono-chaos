import { SIDES, type Side } from "../craft/blueprint";
import { CLIFF, SCARP } from "../craft/rims";
import { LEDGE, type Site } from "./horizon-site";

/** Le sol du lointain : des points et leurs triangles, à éclairer facette par facette */
export interface Earth {
  readonly places: Float32Array;
  readonly index: Uint32Array;
}

/** Les lignes du sol, de plus en plus écartées (m) */
const REACH = [0, 5, 10, 17, 26, 37, 50, 66, 86, 110, 140];
/** Une ligne tous les huit mètres, le long de la carte */
const ALONG = 8;

/** Une ligne de la grille, et de combien elle dépasse chacun des deux bords (m) */
interface Line {
  readonly at: number;
  readonly low: number;
  readonly high: number;
}

function linesOf(
  [from, to]: readonly [number, number],
  [low, high]: readonly [open: boolean, open: boolean],
): readonly Line[] {
  const outward = (open: boolean) =>
    open ? [...SCARP.map(([out]) => out), ...REACH.slice(2)] : REACH;
  const parts = Math.max(2, Math.round((to - from) / ALONG));
  const middle = Array.from(
    { length: parts - 1 },
    (_, k) => from + ((to - from) * (k + 1)) / parts,
  );
  const line = (at: number): Line => ({ at, low: from - at, high: at - to });
  return [
    ...outward(low)
      .map((out) => line(from - out))
      .reverse(),
    ...middle.map(line),
    ...outward(high).map((out) => line(to + out)),
  ];
}

/** La hauteur à cette distance d'un escarpement (m) : zéro avant, tout en bas après */
function fall(out: number): number {
  if (out <= 0) {
    return 0;
  }
  const next = SCARP.findIndex(([at]) => at >= out - 1e-6);
  if (next < 0) {
    return -CLIFF;
  }
  const [[a, from], [b, to]] = [SCARP[next - 1]!, SCARP[next]!];
  return from + ((to - from) * (out - a)) / (b - a);
}

/**
 * Le sol autour d'une carte. Du côté d'un vide, il reprend en contrebas : la falaise de la
 * carte (rim-pieces.ts) continue de part et d'autre par un escarpement qui s'en écarte.
 * `bare` : la carte n'a pas dessiné sa falaise, le sol la fait aussi.
 */
export function earthOf(site: Site, bare = false): Earth {
  const { left, right, back, front } = site.edges;
  const opens = (side: Side) => site.open.includes(side);
  const xs = linesOf([left, right], [opens("w"), opens("e")]);
  const zs = linesOf([back, front], [opens("n"), opens("s")]);
  const places: number[] = [];
  for (const z of zs) {
    for (const x of xs) {
      const past = { n: z.low, s: z.high, w: x.low, e: x.high };
      let [px, pz] = [x.at, z.at];
      let low = 0;
      for (const side of site.open) {
        const out = past[side];
        low = Math.min(low, fall(out));
        if (out >= 0) {
          // (loin de la carte, il n'y a plus rien à écarter)
          const more = site.drift(side, x.at, z.at) * (1 - out / 150);
          px += side === "e" ? more : side === "w" ? -more : 0;
          pz += side === "s" ? more : side === "n" ? -more : 0;
        }
      }
      places.push(px, site.wave(px, pz) + low, pz);
    }
  }
  const index: number[] = [];
  const last = SCARP.at(-1)![0];
  for (let j = 0; j + 1 < zs.length; j++) {
    for (let i = 0; i + 1 < xs.length; i++) {
      const [x, z] = [
        ...([
          (xs[i]!.at + xs[i + 1]!.at) / 2,
          (zs[j]!.at + zs[j + 1]!.at) / 2,
        ] as const),
      ];
      const [across, along] = [x > left && x < right, z > back && z < front];
      const cliff = (side: Side, span: boolean) =>
        span &&
        !bare &&
        opens(side) &&
        site.beyond(side, x, z) > 0 &&
        site.beyond(side, x, z) < last;
      const drawn =
        (across && along) ||
        cliff("n", across) ||
        cliff("s", across) ||
        cliff("w", along) ||
        cliff("e", along);
      if (!drawn) {
        const a = j * xs.length + i;
        const c = a + xs.length;
        index.push(
          ...((i + j) % 2
            ? [a, c, a + 1, a + 1, c, c + 1]
            : [a, c, c + 1, a, c + 1, a + 1]),
        );
      }
    }
  }
  return { places: new Float32Array(places), index: new Uint32Array(index) };
}

/** Le toit d'un immeuble : ce qui dépasse derrière un bord fermé ; un vide est à fleur */
export function roofOf({ edges, open }: Site): {
  readonly earth: Earth;
  readonly edges: Site["edges"];
} {
  const { left, right, back, front } = edges;
  const [n, s, w, e] = SIDES.map((side) => (open.includes(side) ? 0 : LEDGE));
  const outer = {
    ...{ left: left - w!, right: right + e! },
    ...{ back: back - n!, front: front + s! },
  };
  const xs = [outer.left, left, right, outer.right];
  const zs = [outer.back, back, front, outer.front];
  const places = zs.flatMap((z) => xs.flatMap((x) => [x, 0, z]));
  const index: number[] = [];
  for (let j = 0; j < 3; j++) {
    for (let i = 0; i < 3; i++) {
      const wide = xs[i + 1]! > xs[i]! && zs[j + 1]! > zs[j]!;
      if (wide && !(i === 1 && j === 1)) {
        const a = 4 * j + i;
        index.push(a, a + 4, a + 1, a + 1, a + 4, a + 5);
      }
    }
  }
  return {
    earth: { places: new Float32Array(places), index: new Uint32Array(index) },
    edges: outer,
  };
}
