import { type InstancedMesh, Matrix4, Texture, Vector3 } from "three/webgpu";
import { KARAOKE } from "../sim/karaoke";
import { WARD, type Wards } from "../sim/wards";
import { WardsView, remains, strength } from "./wards-view";

const make = () => {
  const spots = KARAOKE.wards!.map((spot) => ({
    ...spot,
    open: true,
    left: 0,
  }));
  const wards: Wards = { spots, places: KARAOKE.charms!, at: -1, due: false };
  return { wards, spots, view: new WardsView(wards, new Texture()) };
};

describe("les talismans à l'écran", () => {
  it("se consument, et vacillent à la fin", () => {
    expect([remains(WARD.time), remains(0), remains(-1)]).toEqual([1, 0, 0]);
    expect(remains(WARD.time / 2)).toBe(0.5);
    expect(strength(20, 3)).toBe(1);
    expect(strength(0, 3)).toBe(0);
    const late = [0, 0.1, 0.2, 0.3].map((time) => strength(2, time));
    expect(new Set(late).size).toBe(4);
    late.forEach((k) => expect(k).toBeGreaterThan(0));
  });

  it("n'en dessinent que les cadres quand rien ne brûle", () => {
    const { view } = make();
    const seen = view.root.children.filter(({ visible }) => visible);
    expect(seen).toHaveLength(1);
    expect((seen[0] as InstancedMesh).count).toBe(16);
    view.dispose();
  });

  it("tendent une corde dans le passage fermé, et là seulement", () => {
    const { view, spots } = make();
    spots[3]!.left = WARD.time;
    view.update(0.1, false);
    const [, , ropes] = view.root.children as InstancedMesh[];
    const wide = spots.map((_, i) => {
      const at = new Matrix4();
      ropes!.getMatrixAt(i, at);
      return new Vector3().setFromMatrixScale(at).x > 0.1;
    });
    expect(ropes!.visible).toBe(true);
    expect(wide).toEqual(spots.map((_, i) => i === 3));
    view.dispose();
  });

  it("montrent celui qui attend, là où il attend", () => {
    const { view, wards } = make();
    wards.at = 2;
    view.update(0.1, true);
    const lying = view.root.children.at(-1)!;
    expect(lying.visible).toBe(true);
    expect(lying.position.x).toBe(wards.places[2]!.x);
    view.dispose();
  });
});
