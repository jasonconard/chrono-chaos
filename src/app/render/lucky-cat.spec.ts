import { Object3D, Vector3 } from "three/webgpu";
import { LuckyCat } from "./lucky-cat";

const PLACE = { min: [17, 0, -5], max: [18, 2, -4] } as const;
/** Combien de fois la patte change de sens en `seconds` */
function waves(cat: LuckyCat, seconds: number): number {
  let [turns, way, last] = [0, 0, cat.root.rotation.x];
  for (let t = 0; t < seconds; t += 1 / 60) {
    cat.update(1 / 60);
    const next = Math.sign(cat.root.rotation.x - last);
    turns += next !== way && way !== 0 ? 1 : 0;
    [way, last] = [next, cat.root.rotation.x];
  }
  return turns;
}

describe("le chat porte-bonheur", () => {
  it("salue sans se presser, s'emballe sous les balles, puis se calme", () => {
    const paw = new Object3D();
    const cat = new LuckyCat(paw, PLACE);
    const calm = waves(cat, 2);
    expect(calm).toBeGreaterThan(0);
    cat.tickle();
    expect(waves(cat, 2)).toBeGreaterThan(calm * 3);
    waves(cat, 4);
    expect(waves(cat, 2)).toBeLessThanOrEqual(calm + 1);
  });

  it("tourne sa patte autour de l'épaule, sans toucher à la taille du modèle", () => {
    const paw = new Object3D();
    paw.position.set(0, 0.3, 0);
    paw.scale.setScalar(1 / 512);
    const cat = new LuckyCat(paw, PLACE);
    cat.update(1);
    cat.root.updateMatrixWorld(true);
    const [middle, size] = [new Vector3(), new Vector3()];
    paw.getWorldPosition(middle);
    paw.getWorldScale(size);
    expect(size.x).toBeCloseTo(1 / 512, 5);
    expect(middle.distanceTo(cat.root.position)).toBeCloseTo(0.3, 3);
  });
});
