import { type Actions, emptyActions } from "../input/actions";
import { PAD } from "../input/gamepad";
import { VisitOrders } from "./visit-orders";

const act = (some: Partial<Actions> = {}) => ({ ...emptyActions(), ...some });
const pad = (...down: number[]) => ({
  axes: [0, 0, 0, 0],
  buttons: Array.from({ length: 17 }, (_, k) => ({
    ...{ pressed: down.includes(k), value: down.includes(k) ? 1 : 0 },
  })),
});
const key = (code: string, more: object = {}) =>
  ({ code, key: "", ctrlKey: false, ...more }) as KeyboardEvent;

describe("ce qu'on demande pendant la visite", () => {
  it("un appui tenu ne compte qu'une fois", () => {
    const orders = new VisitOrders();
    expect(orders.read(act({ fire: true }), null)).toEqual(["hold"]);
    expect(orders.read(act({ fire: true }), null)).toEqual([]);
    expect(orders.read(act(), null)).toEqual([]);
    expect(orders.read(act({ fire: true }), null)).toEqual(["hold"]);
  });

  it("chaque commande du jeu a son rôle", () => {
    const orders = new VisitOrders();
    const one = (some: Partial<Actions>) => {
      orders.read(act(), null);
      return orders.read(act(some), null);
    };
    expect(one({ reload: true })).toEqual(["turn"]);
    expect(one({ switchWeapon: true })).toEqual(["swap"]);
    expect(one({ cover: true })).toEqual(["copy"]);
    expect(one({ use: true })).toEqual(["add"]);
    expect(one({ crouch: true })).toEqual(["cancel"]);
    expect(one({ pause: true })).toEqual(["menu"]);
  });

  it("la croix de la manette défait, refait, supprime et photographie", () => {
    const orders = new VisitOrders();
    orders.read(act(), pad());
    for (const [button, order] of [
      [PAD.left, "undo"],
      [PAD.right, "redo"],
      [PAD.down, "remove"],
      [PAD.up, "photo"],
    ] as const) {
      expect(orders.read(act(), pad(button))).toEqual([order]);
      expect(orders.read(act(), pad(button))).toEqual([]);
      orders.read(act(), pad());
    }
  });

  it("ce qui est déjà tenu en revenant ne compte pas", () => {
    const orders = new VisitOrders();
    orders.reset();
    expect(orders.read(act({ fire: true, cover: true }), null)).toEqual([]);
    expect(orders.read(act({ cover: true }), null)).toEqual([]);
    expect(orders.read(act({ fire: true }), null)).toEqual(["hold"]);
  });

  it("le clavier a aussi ses touches", () => {
    const orders = new VisitOrders();
    expect(orders.keyOf(key("Delete"))).toBe("remove");
    expect(orders.keyOf(key("Backspace"))).toBe("remove");
    expect(orders.keyOf(key("KeyO"))).toBe("photo");
    // (d'après la lettre : Z et W changent de place d'un clavier à l'autre)
    const ctrl = { ctrlKey: true };
    expect(orders.keyOf(key("KeyW", { ...ctrl, key: "z" }))).toBe("undo");
    expect(orders.keyOf(key("KeyY", { ...ctrl, key: "y" }))).toBe("redo");
    const shift = { ...ctrl, key: "Z", shiftKey: true };
    expect(orders.keyOf(key("KeyW", shift))).toBe("redo");
    expect(orders.keyOf(key("KeyW", { key: "z" }))).toBeNull();
  });
});
