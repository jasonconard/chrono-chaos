import { Object3D, Vector3 } from "three/webgpu";
import { Fingers, STEPS, bend, reachFor } from "./fingers";

const SIZES = [0.7, 0.9, 0.9] as const;
const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

/** Le squelette du modèle, réduit à ce que les doigts regardent */
function start() {
  const root = new Object3D();
  const base = new Object3D();
  base.name = "root";
  base.rotation.x = -Math.PI / 2;
  const chest = new Object3D();
  chest.name = "chest";
  chest.position.set(0, 0, 1.2);
  root.add(base.add(chest));
  for (let i = 1; i <= 6; i++) {
    for (const part of "abc") {
      const bone = new Object3D();
      bone.name = `doigt${i}${part}`;
      base.add(bone);
    }
  }
  const fingers = Fingers.of(root)!;
  fingers.update(1 / 60, null, 0);
  const walk = (seconds: number, speed: number) => {
    const taps: Vector3[] = [];
    let most = 0;
    for (let i = 0; i < seconds * 60; i++) {
      root.position.z += speed / 60;
      const before = fingers.nails.map((nail) => nail.clone());
      fingers.update(1 / 60, null, 0);
      const moving = fingers.nails.filter(
        (nail, k) => nail.distanceTo(before[k]!) > 1e-6,
      );
      most = Math.max(most, moving.length);
      if (fingers.tapped) {
        taps.push(fingers.tapped.clone());
      }
    }
    return { taps, most };
  };
  return { root, base, chest, fingers, walk };
}

describe("un doigt de Veuve Filandre", () => {
  it("garde la longueur de ses phalanges et pose son ongle où il faut", () => {
    const joints = [V(0, 0, 1.3), V(0, 0, 0), V(0, 0, 0), V(0.9, 0, 0.1)];
    const [a, g, c, e] = joints as [Vector3, Vector3, Vector3, Vector3];
    bend([a, g, c, e], SIZES, V(1, 0, 0));
    expect(a.distanceTo(g)).toBeCloseTo(0.7, 5);
    expect(g.distanceTo(c)).toBeCloseTo(0.9, 5);
    expect(c.distanceTo(e)).toBeCloseTo(0.9, 5);
    expect(e.distanceTo(V(0.9, 0, 0.1))).toBeLessThan(1e-5);
    // (l'articulation est en haut, comme une patte d'araignée)
    expect(g.z).toBeGreaterThan(a.z);
  });

  it("se tend sans s'étirer quand c'est trop loin", () => {
    const joints = [V(0, 0, 1), V(0, 0, 0), V(0, 0, 0), V(9, 0, 0)];
    const [a, g, c, e] = joints as [Vector3, Vector3, Vector3, Vector3];
    bend([a, g, c, e], SIZES, V(1, 0, 0));
    expect(a.distanceTo(g)).toBeCloseTo(0.7, 5);
    expect(c.distanceTo(e)).toBeCloseTo(0.9, 5);
    expect(e.x).toBeLessThan(3);
  });

  it("tient le fil au-dessus d'elle avant la chute, et le sol après", () => {
    const rest = V(0.69, -0.53, STEPS.nail);
    const at = (t: number) => {
      const nail = rest.clone();
      reachFor("Plunge", t, 0, 1, rest, nail);
      return nail;
    };
    expect(at(0.2).z).toBeGreaterThan(3);
    expect(at(2.05).distanceTo(rest)).toBeLessThan(0.01);
  });
});

describe("les six doigts", () => {
  it("n'existent que sur le modèle qui en a", () => {
    expect(Fingers.of(new Object3D())).toBeNull();
  });

  it("restent plantés tant qu'elle ne bouge pas", () => {
    const { chest, fingers, walk } = start();
    const before = fingers.nails.map((nail) => nail.clone());
    chest.position.x = 0.1;
    expect(walk(1, 0).taps).toHaveLength(0);
    fingers.nails.forEach((nail, i) =>
      expect(nail.distanceTo(before[i]!)).toBeLessThan(1e-6),
    );
  });

  it("marchent trois par trois, et suivent", () => {
    const { root, fingers, walk } = start();
    const { taps, most } = walk(3, 3);
    expect(taps.length).toBeGreaterThan(12);
    expect(most).toBeLessThanOrEqual(4);
    fingers.nails.forEach((nail) =>
      expect(Math.abs(nail.z - root.position.z)).toBeLessThan(2),
    );
  });

  it("se posent sur le mur ou le plafond où elle marche", () => {
    const { root, fingers } = start();
    root.position.set(4, 3, 0);
    root.rotation.z = Math.PI;
    fingers.update(1 / 60, null, 0);
    fingers.nails.forEach((nail) => expect(nail.y).toBeCloseTo(3, 5));
  });

  it("la rejoignent d'un coup quand elle réapparaît ailleurs", () => {
    const { root, fingers } = start();
    root.position.x = 20;
    fingers.update(1 / 60, null, 0);
    fingers.nails.forEach((nail) => expect(nail.x).toBeGreaterThan(18));
  });
});

describe("les doigts repliés dans son dos", () => {
  const settle = (one: ReturnType<typeof start>, folded: boolean) => {
    for (let i = 0; i < 120; i++) {
      one.fingers.update(1 / 60, null, 0, folded);
    }
    return one.fingers.joints.map((joints) => joints.map((j) => j.clone()));
  };

  it("restent derrière elle, au-dessus du sol, et sans s'étirer", () => {
    const one = start();
    const open = settle(one, false);
    const shut = settle(one, true);
    shut.forEach((joints, i) => {
      // (dans le repère de Blender : y vers l'arrière, z vers le haut)
      expect(Math.min(...joints.map(({ y }) => y))).toBeGreaterThan(0.1);
      expect(Math.min(...joints.map(({ z }) => z))).toBeGreaterThan(0.6);
      expect(Math.max(...joints.map(({ x }) => Math.abs(x)))).toBeLessThan(0.8);
      for (let k = 0; k < 3; k++) {
        const size = open[i]![k]!.distanceTo(open[i]![k + 1]!);
        expect(joints[k]!.distanceTo(joints[k + 1]!)).toBeCloseTo(size, 4);
      }
    });
  });

  it("ne tapotent pas le sol quand elle marche", () => {
    const { root, fingers } = start();
    let taps = 0;
    for (let i = 0; i < 180; i++) {
      root.position.z += 4 / 60;
      fingers.update(1 / 60, null, 0, true);
      taps += i > 60 && fingers.tapped ? 1 : 0;
    }
    expect(taps).toBe(0);
  });

  it("remuent un peu, comme un éventail", () => {
    const one = start();
    const [a] = settle(one, true);
    for (let i = 0; i < 40; i++) {
      one.fingers.update(1 / 60, null, 0, true);
    }
    expect(a![3]!.distanceTo(one.fingers.joints[0]![3]!)).toBeGreaterThan(0.01);
  });

  it("se déplient pour la victoire", () => {
    const one = start();
    settle(one, true);
    const open = settle(one, false);
    expect(Math.min(...open.map((j) => j[3]!.z))).toBeLessThan(0.3);
  });
});
