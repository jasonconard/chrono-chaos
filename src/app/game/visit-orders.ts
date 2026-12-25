import type { Actions } from "../input/actions";
import { PAD, PadEdges, type PadLike } from "../input/gamepad";

/** Ce qu'on demande pendant la visite, en plus de marcher */
export type VisitOrder =
  /** Prendre ce qu'on vise, ou poser ce qu'on tient */
  | "hold"
  | "turn"
  | "swap"
  | "copy"
  | "add"
  | "remove"
  | "cancel"
  | "undo"
  | "redo"
  | "photo"
  /** Rendre la main aux boutons du haut */
  | "menu";

type Asked = keyof Pick<
  Actions,
  "fire" | "reload" | "switchWeapon" | "cover" | "use" | "crouch" | "pause"
>;

/** Les commandes du jeu, dans leur rôle d'ici */
const ROLES: readonly (readonly [Asked, VisitOrder])[] = [
  ...([
    ["fire", "hold"],
    ["reload", "turn"],
    ["switchWeapon", "swap"],
    ["cover", "copy"],
    ["use", "add"],
    ["crouch", "cancel"],
    ["pause", "menu"],
  ] as const),
];
const CROSS: readonly (readonly [number, VisitOrder])[] = [
  ...([
    [PAD.left, "undo"],
    [PAD.right, "redo"],
    [PAD.down, "remove"],
    [PAD.up, "photo"],
  ] as const),
];
const KEYS: Readonly<Record<string, VisitOrder>> = {
  ...{ Delete: "remove", Backspace: "remove", KeyO: "photo" },
};

/** Les appuis nouveaux, au doigt, au clavier ou à la manette */
export class VisitOrders {
  private readonly held = new Set<Asked>();
  private readonly edges = new PadEdges();
  /** À la première lecture, ce qui est déjà tenu ne compte pas */
  private fresh = false;

  read(actions: Readonly<Actions>, pad: PadLike | null): VisitOrder[] {
    const orders: VisitOrder[] = [];
    for (const [asked, order] of ROLES) {
      if (!actions[asked]) {
        this.held.delete(asked);
      } else if (!this.held.has(asked)) {
        this.held.add(asked);
        if (!this.fresh) {
          orders.push(order);
        }
      }
    }
    this.fresh = false;
    if (!pad) {
      this.edges.reset();
      return orders;
    }
    const pressed = this.edges.update(pad);
    for (const [button, order] of CROSS) {
      if (pressed(button)) {
        orders.push(order);
      }
    }
    return orders;
  }

  /** On revient à la visite */
  reset(): void {
    this.held.clear();
    this.edges.reset();
    this.fresh = true;
  }
}

type KeyLike = Pick<
  KeyboardEvent,
  "code" | "key" | "ctrlKey" | "metaKey" | "shiftKey"
>;

/** Les touches que le jeu n'a pas */
export function visitKey({
  code,
  key,
  ctrlKey,
  metaKey,
  shiftKey,
}: KeyLike): VisitOrder | null {
  if (ctrlKey || metaKey) {
    // (d'après la lettre : Z et W changent de place d'un clavier à l'autre)
    const name = key.toLowerCase();
    return name === "y" || (name === "z" && shiftKey)
      ? "redo"
      : name === "z"
        ? "undo"
        : null;
  }
  return KEYS[code] ?? null;
}
