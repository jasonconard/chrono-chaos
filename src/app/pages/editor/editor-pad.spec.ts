import { PAD } from "../../input/gamepad";
import { PadRoam, orderOf } from "./editor-pad";

const key = (name: string, more: Partial<KeyboardEvent> = {}) =>
  orderOf({
    key: name,
    ctrlKey: false,
    metaKey: false,
    shiftKey: false,
    ...more,
  });

describe("les raccourcis de l'éditeur", () => {
  it("suivent ce qui est écrit sur le clavier", () => {
    const orders = [
      ...["Enter", "Escape", "r", "R", "PageUp", "PageDown", "Delete"],
      ...["Backspace", "a", "e", "+", "=", "-"],
    ].map((name) => key(name));
    expect(orders).toEqual([
      ...["choose", "back", "turn", "turn", "higher", "lower", "remove"],
      ...["remove", "left", "right", "closer", "closer", "farther"],
    ]);
    expect(key("z")).toBeNull();
    expect(key("Tab")).toBeNull();
  });

  it("défont, refont et copient avec Ctrl ou Cmd", () => {
    for (const held of [{ ctrlKey: true }, { metaKey: true }]) {
      expect(key("z", held)).toBe("undo");
      expect(key("Z", { ...held, shiftKey: true })).toBe("redo");
      expect(key("y", held)).toBe("redo");
      expect(key("d", held)).toBe("copy");
      // (Ctrl + R recharge la page : ce n'est pas à nous)
      expect(key("r", held)).toBeNull();
    }
  });
});

describe("la manette dans la maquette", () => {
  const pad = (axes: number[], ...down: number[]) => ({
    axes,
    buttons: Array.from({ length: 17 }, (_, i) => ({
      pressed: down.includes(i),
      value: 0,
    })),
  });

  it("donne un ordre par appui", () => {
    const roam = new PadRoam();
    const press = (button: number) => {
      roam.update(pad([0, 0, 0, 0]), 0.016);
      return roam.update(pad([0, 0, 0, 0], button), 0.016).orders;
    };
    expect(press(PAD.a)).toEqual(["choose"]);
    expect(roam.update(pad([0, 0, 0, 0], PAD.a), 0.016).orders).toEqual([]);
    expect(
      [PAD.b, PAD.x, PAD.y, PAD.up, PAD.down, PAD.left, PAD.right].flatMap(
        press,
      ),
    ).toEqual(["back", "turn", "menu", "higher", "lower", "undo", "redo"]);
  });

  it("descend dans la carte avec Start", () => {
    const roam = new PadRoam();
    roam.update(pad([0, 0, 0, 0]), 0.016);
    const { orders } = roam.update(pad([0, 0, 0, 0], PAD.start), 0.016);
    expect(orders).toEqual(["visit"]);
  });

  it("déplace, tourne et zoome avec les sticks", () => {
    const roam = new PadRoam();
    const still = roam.update(pad([0.05, 0, 0, 0.05]), 0.1);
    expect([still.pan, still.turn, still.zoom]).toEqual([[0, 0], 0, 1]);
    const { pan } = roam.update(pad([1, 0, 0, 0]), 0.1);
    // (vers la droite : le sol part à gauche)
    expect(pan[0]).toBeLessThan(-10);
    expect(roam.update(pad([0, 0, 1, 0]), 0.1).turn).toBeGreaterThan(0);
    expect(roam.update(pad([0, 0, 0, -1]), 0.1).zoom).toBeGreaterThan(1);
  });
});
