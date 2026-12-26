import { PAD, PadEdges, type PadLike, stick } from "../../input/gamepad";

/** Ce que le clavier et la manette demandent à l'éditeur */
export type Order =
  | "choose"
  | "back"
  | "turn"
  | "menu"
  | "higher"
  | "lower"
  | "undo"
  | "redo"
  | "copy"
  | "remove"
  | "left"
  | "right"
  | "closer"
  | "farther"
  | "visit";

type KeyLike = Pick<KeyboardEvent, "key" | "ctrlKey" | "metaKey" | "shiftKey">;

/** D'après ce qui est écrit sur la touche : les lettres changent de place d'un clavier à l'autre */
const KEYS: Readonly<Record<string, Order>> = {
  ...{ enter: "choose", escape: "back", r: "turn", v: "visit" },
  ...{ pageup: "higher", pagedown: "lower" },
  ...{ delete: "remove", backspace: "remove" },
  ...{ a: "left", e: "right", "+": "closer", "=": "closer", "-": "farther" },
};
const WITH_CTRL: Readonly<Record<string, Order>> = {
  ...{ z: "undo", y: "redo", d: "copy" },
};

export function orderOf({
  key,
  ctrlKey,
  metaKey,
  shiftKey,
}: KeyLike): Order | null {
  const name = key.toLowerCase();
  if (ctrlKey || metaKey) {
    const order = WITH_CTRL[name] ?? null;
    return order === "undo" && shiftKey ? "redo" : order;
  }
  return KEYS[name] ?? null;
}

const BUTTONS: readonly (readonly [button: number, order: Order])[] = [
  ...([
    [PAD.a, "choose"],
    [PAD.b, "back"],
    [PAD.x, "turn"],
    [PAD.y, "menu"],
    [PAD.up, "higher"],
    [PAD.down, "lower"],
    [PAD.left, "undo"],
    [PAD.right, "redo"],
    [PAD.start, "visit"],
  ] as const),
];
/** Un appui sur A ou E tourne la vue d'autant (rad) */
export const SWING = Math.PI / 12;
/** À fond : la vue (pixels/s), sa rotation (rad/s), et de combien elle s'approche en 1 s */
const SPEED = { pan: 520, turn: 1.9, zoom: 2.4 } as const;

/** La manette quand elle conduit la maquette, et non les boutons */
export class PadRoam {
  private readonly edges = new PadEdges();

  update(
    pad: PadLike,
    dt: number,
  ): {
    readonly orders: readonly Order[];
    /** Le sol suit, en pixels */
    readonly pan: readonly [number, number];
    readonly turn: number;
    readonly zoom: number;
  } {
    const pressed = this.edges.update(pad);
    const [ax = 0, ay = 0, bx = 0, by = 0] = pad.axes;
    const [x, y] = stick(ax, ay, 1.6);
    const [spin, near] = stick(bx, by, 1.6);
    return {
      orders: BUTTONS.flatMap(([button, order]) =>
        pressed(button) ? [order] : [],
      ),
      pan: [-x * SPEED.pan * dt || 0, -y * SPEED.pan * dt || 0],
      turn: spin * SPEED.turn * dt,
      zoom: SPEED.zoom ** (-near * dt),
    };
  }

  /** La manette conduisait autre chose : ce qui est déjà tenu ne compte pas */
  reset(): void {
    this.edges.reset();
  }
}
