import { Bone, Object3D, Vector3 } from "three/webgpu";
import { TONGUE, Tongue } from "./tongue";

/** Une bouche à 1,2 m de haut, et six os qui pendent devant */
function mouth() {
  const root = new Object3D();
  const chest = new Bone();
  chest.name = "chest";
  chest.position.set(0, 1.2, 0.1);
  root.add(chest);
  let parent: Object3D = chest;
  for (let i = 1; i <= TONGUE.bones; i++) {
    const bone = new Bone();
    bone.name = `langue${i}`;
    if (i === 1) {
      // (l'os pointe vers le bas, un peu vers l'avant)
      bone.quaternion.setFromUnitVectors(
        new Vector3(0, 1, 0),
        new Vector3(0, -1, 0.35).normalize(),
      );
    } else {
      bone.position.set(0, 0.05, 0);
    }
    parent.add(bone);
    parent = bone;
  }
  root.updateMatrixWorld(true);
  const tongue = Tongue.of(root)!;
  const at = (name: string) =>
    root.getObjectByName(name)!.getWorldPosition(new Vector3());
  const go = (seconds: number, each: (dt: number) => void = () => {}) => {
    for (let t = 0; t < seconds; t += 1 / 60) {
      each(1 / 60);
      tongue.update(1 / 60);
    }
  };
  const long = () => at("langue1").distanceTo(at("langue6"));
  return { root, tongue, at, go, long };
}

describe("la langue de Pépin", () => {
  it("n'existe que pour qui en a les os", () => {
    expect(Tongue.of(new Object3D())).toBeNull();
  });

  it("pend devant la bouche, et ne tient jamais en place", () => {
    const { at, go } = mouth();
    go(2);
    const tip = at("langue6");
    expect(tip.y).toBeLessThan(1.1);
    expect(tip.z).toBeGreaterThan(0.1);
    let moved = 0;
    go(1, () => (moved = Math.max(moved, at("langue6").distanceTo(tip))));
    expect(moved).toBeGreaterThan(0.04);
    expect(moved).toBeLessThan(0.4);
  });

  it("traîne derrière un bond, puis file devant à l'arrêt", () => {
    const { root, at, go } = mouth();
    go(1);
    const ahead = () => at("langue6").z - at("langue1").z;
    const calm = ahead();
    go(0.35, (dt) => (root.position.y += 5 * dt));
    // (il monte : elle s'étire vers le bas)
    expect(at("langue1").y - at("langue6").y).toBeGreaterThan(0.2);
    go(0.4, (dt) => (root.position.y -= 5 * dt));
    expect(at("langue6").y).toBeGreaterThan(at("langue1").y - 0.12);
    go(0.5, (dt) => (root.position.z += 5 * dt));
    let most = -1;
    go(0.4, () => (most = Math.max(most, ahead())));
    expect(most).toBeGreaterThan(calm + 0.05);
  });

  it("claque loin devant quand il attaque", () => {
    const { tongue, at, go, long } = mouth();
    go(1);
    const calm = long();
    tongue.lash();
    let reach = 0;
    go(0.4, () => (reach = Math.max(reach, at("langue6").z)));
    expect(reach).toBeGreaterThan(0.45);
    go(2);
    expect(long()).toBeLessThan(calm * 1.5);
  });

  it("ne rentre pas dans la toile, même en reculant", () => {
    const { root, at, go } = mouth();
    go(1, (dt) => (root.position.z -= 6 * dt));
    let least = 1;
    go(0.5, (dt) => {
      root.position.z += 6 * dt;
      least = Math.min(least, at("langue6").z - root.position.z);
    });
    expect(least).toBeGreaterThan(0.05);
  });

  it("supporte un saut d'un bout à l'autre de la carte et une image perdue", () => {
    const { root, tongue, at, long } = mouth();
    root.position.set(40, 3, -20);
    tongue.update(1.5);
    tongue.update(0);
    expect(long()).toBeLessThan(0.8);
    expect(Number.isFinite(at("langue6").x)).toBe(true);
    expect(Math.abs(at("langue6").x - 40)).toBeLessThan(1);
  });
});
