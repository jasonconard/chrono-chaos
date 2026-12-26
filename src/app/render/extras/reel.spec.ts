import { type Bone, Quaternion, Vector3 } from "three/webgpu";
import { POSES } from "../../sim/idles";
import { dummy } from "../alive/dummy.testing";
import { mannerOf } from "./manners";
import { Reel, lean, postureOf, wear } from "./reel";
import { bonesIn, rehearse } from "./rehearse";

/** Un os et le bassin : une posture de sept nombres */
const turned = (angle: number, x: number): number[] => [
  ...new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), angle).toArray(),
  ...[x, 1, 0],
];
const film = (loops: boolean) =>
  new Reel(
    new Float32Array([...turned(0, 0), ...turned(1, 1), ...turned(2, 2)]),
    ...([7, 3, loops] as const),
  );
const angle = (out: Float32Array) => 2 * Math.atan2(out[1]!, out[3]!);

describe("un mouvement calculé d'avance", () => {
  it("glisse d'une posture à la suivante", () => {
    const out = new Float32Array(7);
    film(false).at(0.75, out);
    expect(angle(out)).toBeCloseTo(0.5);
    expect(out[4]).toBeCloseTo(0.5);
    expect(out[5]).toBeCloseTo(1);
  });

  it("s'arrête à la dernière, ou revient à la première", () => {
    const out = new Float32Array(7);
    film(false).at(99, out);
    expect(angle(out)).toBeCloseTo(2);
    film(true).at(2.5, out);
    expect(angle(out)).toBeCloseTo(1);
    film(true).at(3, out);
    expect(angle(out)).toBeCloseTo(0);
  });

  it("se rapproche d'une autre posture", () => {
    const out = new Float32Array(turned(0, 0));
    lean(out, new Float32Array(turned(1, 2)), 0.25);
    expect(angle(out)).toBeCloseTo(0.25);
    expect(out[4]).toBeCloseTo(0.5);
  });
});

/** Où sont ces os quand il porte cette posture */
function stage(manner = mannerOf("lucienne")) {
  const root = dummy();
  const known = rehearse(root, manner);
  const { bones, hips } = bonesIn(root, known.bones);
  const out = postureOf(bones);
  const at = (reel: Reel, time: number, name: string): Vector3 => {
    reel.at(time, out);
    wear(out, bones, hips);
    root.updateMatrixWorld(true);
    const bone = root.getObjectByName(name) as Bone;
    return bone.getWorldPosition(new Vector3());
  };
  return { known, at };
}

describe("ce qu'un figurant répète d'avance", () => {
  it("sa pose recommence sans sursaut, quelle qu'elle soit", () => {
    for (const pose of POSES) {
      const { known, at } = stage({ pose, gestes: [] });
      const { stand } = known;
      for (const name of ["handL", "handR", "head", "footL"]) {
        const end = at(stand, stand.seconds - 1e-3, name);
        expect(end.distanceTo(at(stand, 0, name)), pose).toBeLessThan(0.02);
      }
    }
  });

  it("ses pieds ne glissent pas d'une posture à l'autre", () => {
    const { known, at } = stage();
    const home = at(known.stand, 0, "footR");
    for (let t = 0; t < known.stand.seconds; t += 0.37) {
      expect(at(known.stand, t, "footR").distanceTo(home)).toBeLessThan(0.01);
    }
  });

  it("il se baisse, les mains à la tête ; en jupe, sans plier les genoux", () => {
    for (const [id, low] of [
      ["johnny", 0.35],
      ["hana", 0.12],
    ] as const) {
      const { known, at } = stage(mannerOf(id));
      const head = at(known.stand, 0, "head").y;
      expect(head - at(known.cower, 0.5, "head").y, id).toBeGreaterThan(low);
      const hand = at(known.cower, 0.5, "handL");
      expect(hand.distanceTo(at(known.cower, 0.5, "head"))).toBeLessThan(0.3);
      const knee =
        at(known.stand, 0, "shinL").y - at(known.cower, 0, "shinL").y;
      expect(knee < 0.05, id).toBe(id === "hana");
    }
  });
});
