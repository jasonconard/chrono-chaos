import { type Material, MeshBasicNodeMaterial, Texture } from "three/webgpu";
import { type Layout, layoutOf } from "../craft/sheets";
import { Coats } from "./coats";

const town = layoutOf(["town"]);
const both: Layout = { ...town, eras: ["town", "tower"], high: 2048 };

const start = () => {
  const asked: Layout[] = [];
  const freed: unknown[] = [];
  const watch = <T extends Texture | Material>(one: T): T => {
    one.addEventListener("dispose", () => freed.push(one));
    return one;
  };
  const coats = new Coats(
    () => watch(new MeshBasicNodeMaterial()),
    async (layout) => {
      asked.push(layout);
      if (layout.wide === 0) {
        throw new Error("404");
      }
      return watch(new Texture());
    },
  );
  return { coats, asked, freed };
};

describe("les matières d'une maquette, une par mélange d'univers", () => {
  it("ne charge chacune qu'une fois, et la rend tout de suite après", async () => {
    const { coats, asked } = start();
    expect(coats.get(town)).toBeNull();
    const [one, same] = await Promise.all([
      ...[coats.fetch(town), coats.fetch({ ...town })],
    ]);
    expect(one).toBe(same);
    expect(coats.get(town)).toBe(one);
    expect(coats.get(both)).toBeNull();
    expect(asked).toHaveLength(1);
  });

  it("libère celles qui ne servent plus, et la reprend si besoin", async () => {
    const { coats, asked, freed } = start();
    const [one, two] = [await coats.fetch(town), await coats.fetch(both)];
    coats.keep([both]);
    expect(freed).toEqual([one.matter, one.map]);
    expect(coats.get(town)).toBeNull();
    expect(coats.get(both)).toBe(two);
    expect(await coats.fetch(town)).not.toBe(one);
    expect(asked).toHaveLength(3);
  });

  it("libère aussi celle qui arrive trop tard", async () => {
    const { coats, freed } = start();
    const late = coats.fetch(town);
    coats.dispose();
    await late;
    expect(freed).toHaveLength(2);
  });

  it("redemande celle qui n'a pas pu venir", async () => {
    const { coats, asked } = start();
    const broken = { ...town, wide: 0 };
    await expect(coats.fetch(broken)).rejects.toThrow("404");
    await expect(coats.fetch(broken)).rejects.toThrow("404");
    expect(asked).toHaveLength(2);
  });
});
