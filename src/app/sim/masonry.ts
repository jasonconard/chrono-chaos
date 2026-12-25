import type { Block } from "./room";

type Point = readonly [x: number, y: number, z: number];

const AXES = [0, 1, 2] as const;
const TINY = 1e-6;

const apart = (block: Block, min: Point, max: Point): boolean =>
  AXES.some(
    (k) => max[k] <= block.min[k] + TINY || min[k] >= block.max[k] - TINY,
  );

/** Ce qui reste d'un bloc une fois ce volume creusé : six morceaux au plus */
function minus(block: Block, min: Point, max: Point): Block[] {
  if (apart(block, min, max)) {
    return [block];
  }
  if (block.rise) {
    throw new Error("On ne creuse pas une rampe");
  }
  const rest: Block[] = [];
  const low = [...block.min] as [number, number, number];
  const high = [...block.max] as [number, number, number];
  // (d'abord en hauteur : les sols restent d'un seul tenant)
  for (const k of [1, 0, 2] as const) {
    if (min[k] > low[k] + TINY) {
      const top = [...high] as typeof high;
      top[k] = min[k];
      rest.push({ ...block, min: [...low], max: top });
      low[k] = min[k];
    }
    if (max[k] < high[k] - TINY) {
      const foot = [...low] as typeof low;
      foot[k] = max[k];
      rest.push({ ...block, min: foot, max: [...high] });
      high[k] = max[k];
    }
  }
  return rest;
}

/**
 * Bâtit une arène comme un tailleur de pierre : on pose un volume plein, puis on y
 * creuse les salles, les portes et les escaliers. Rien ne se chevauche jamais.
 */
export class Masonry {
  private all: Block[] = [];

  /** Creuse tout ce qui se trouve là */
  carve(min: Point, max: Point): this {
    this.all = this.all.flatMap((block) => minus(block, min, max));
    return this;
  }

  /** Rogne ce qui est posé, là où passent ces blocs ; eux ne se posent pas */
  trim(by: readonly Block[]): this {
    this.all = this.all.flatMap((block) => {
      const near = by.filter(({ min, max }) => !apart(block, min, max));
      return near.reduce(
        (left, { min, max }) => left.flatMap((one) => minus(one, min, max)),
        [block],
      );
    });
    return this;
  }

  /** Pose un volume, à la place de ce qui s'y trouvait */
  fill(look: Block["look"], min: Point, max: Point): this {
    return this.put({ look, min, max, hidden: true });
  }

  /** Une balustrade à barreaux : on tire à travers */
  bars(min: Point, max: Point): this {
    return this.put({ look: "plank", min, max, hidden: true, open: true });
  }

  /** Un objet sur pieds : on ne passe pas, mais on tire sous la hauteur `from` */
  raised(min: Point, max: Point, from: number): this {
    return this.hollow(min, max, [[[min[0], from, min[2]], max]]);
  }

  /**
   * Un objet ajouré : il arrête les corps en entier, et les balles par ses parties
   * pleines seulement. Elles tiennent dans sa boîte, sans se chevaucher.
   */
  hollow(
    min: Point,
    max: Point,
    parts: readonly (readonly [min: Point, max: Point])[],
  ): this {
    this.bars(min, max);
    for (const [low, high] of parts) {
      this.all.push({ look: "plank", hidden: true, min: low, max: high });
    }
    return this;
  }

  /** Un escalier plein, qui monte dans cette direction */
  stairs(
    rise: NonNullable<Block["rise"]>,
    look: Block["look"],
    min: Point,
    max: Point,
  ): this {
    return this.put({ look, min, max, rise, hidden: true });
  }

  put(block: Block): this {
    this.carve(block.min, block.max);
    this.all.push(block);
    return this;
  }

  get blocks(): readonly Block[] {
    return this.all;
  }
}
