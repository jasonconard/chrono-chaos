// @ts-expect-error (les types de Node ne sont pas installés)
import { readFileSync } from "node:fs";
import {
  AnimationMixer,
  Bone,
  BufferGeometry,
  Object3D,
  Quaternion,
  Skeleton,
  SkinnedMesh,
  Vector3,
} from "three/webgpu";
import { CASTS, type CastId } from "../sim/cast";
import { GAITS, type GaitId, feralGait, gaitOf } from "../sim/gait";
import { STYLES, footAt, paceOf } from "./gaits";
import { gaitClip } from "./gait-clip";
import { Poise } from "./poise";

interface Node {
  readonly name: string;
  readonly children?: readonly number[];
  readonly translation?: [number, number, number];
  readonly rotation?: [number, number, number, number];
}

/** Le squelette d'un personnage du jeu, sans son corps */
function skeletonOf(cast: string): Object3D {
  const file = readFileSync(`src/assets/cast/${cast}.glb`) as Uint8Array;
  const view = new DataView(file.buffer, file.byteOffset);
  const end = 20 + view.getUint32(12, true);
  const text = new TextDecoder().decode(file.subarray(20, end));
  const { nodes } = JSON.parse(text) as { nodes: readonly Node[] };
  const bones = nodes.map(({ name, translation, rotation }) => {
    const bone = new Bone();
    bone.name = name.replace(".", "");
    bone.position.fromArray(translation ?? [0, 0, 0]);
    bone.quaternion.fromArray(rotation ?? [0, 0, 0, 1]);
    return bone;
  });
  nodes.forEach(({ children = [] }, i) => {
    children.forEach((child) => bones[i]!.add(bones[child]!));
  });
  const base = bones.find(({ name }) => name === "root")!;
  const root = new Object3D().add(base);
  root.updateMatrixWorld(true);
  const known: Bone[] = [];
  base.traverse((bone) => known.push(bone as Bone));
  const mesh = new SkinnedMesh(new BufferGeometry());
  mesh.bind(new Skeleton(known));
  return root.add(mesh);
}

/** Joue une foulée ; rend la place des os à chaque instant */
function film(id: GaitId, cast = "barnabe", shots = 60) {
  const root = skeletonOf(cast);
  const clip = gaitClip(root, id)!;
  const mixer = new AnimationMixer(root);
  mixer.clipAction(clip).play();
  return Array.from({ length: shots }, (_, i) => {
    const at = i / shots;
    mixer.setTime(at * clip.duration);
    root.updateMatrixWorld(true);
    // (relevées tout de suite : le squelette sert à toutes les images)
    const seen = new Map(
      ["hips", "footL", "footR"].map((name) => [
        name,
        root.getObjectByName(name)!.getWorldPosition(new Vector3()),
      ]),
    );
    const spot = (name: string) => seen.get(name)!.clone();
    return { at, spot };
  });
}

describe("les façons de courir", () => {
  it("en donne une à ceux qui en ont une, une seule chacun", () => {
    expect(gaitOf({ cast: "barnabe" })).toBe("balourd");
    expect(gaitOf({ cast: "dahlia" })).toBeNull();
    const odd = CASTS.filter((cast) => gaitOf({ cast }));
    expect(odd.length).toBeGreaterThan(40);
    const made = (gait?: GaitId) => {
      const cast: CastId = "bruno";
      return { cast, made: { look: gait ? { gait } : {} } };
    };
    expect(gaitOf(made())).toBeNull();
    expect(gaitOf(made("robot"))).toBe("robot");
    expect(gaitOf({ ...made(), undead: "zombie" })).toBe("patte");
  });

  it("dans la horde, un zombie traîne la patte, sauf celui qui danse", () => {
    const zombie = { undead: "zombie" as const };
    expect(feralGait({ cast: "suaire", ...zombie })).toBe("patte");
    expect(feralGait({ cast: "frisson", ...zombie })).toBe("macabre");
    const made = (gait: GaitId) => ({
      ...{ cast: "bruno" as const, ...zombie, made: { look: { gait } } },
    });
    expect(feralGait(made("macabre"))).toBe("macabre");
    expect(feralGait(made("ninja"))).toBe("patte");
    expect(feralGait({ cast: "girolle", undead: "mutant" })).toBeNull();
  });

  it("raccourcit la foulée dans une robe longue, sauf si on en a choisi une autre", () => {
    const wearing = (tenue: string, gait?: GaitId) => ({
      cast: "victoria" as const,
      made: { look: { pieces: { tenue }, ...(gait && { gait }) } },
    });
    expect(gaitOf(wearing("tenue-princesse"))).toBe("cour");
    expect(gaitOf(wearing("tenue-annees30"))).toBe("cour");
    expect(gaitOf(wearing("tenue-gothique-longue"))).toBe("cour");
    expect(gaitOf(wearing("tenue-kimono"))).toBe("cour");
    expect(gaitOf(wearing("tenue-kimono-lys"))).toBe("cour");
    expect(gaitOf(wearing("tenue-ecole-marin"))).toBeNull();
    expect(gaitOf(wearing("tenue-princesse", "robot"))).toBe("robot");
    expect(gaitOf({ ...wearing("tenue-princesse"), undead: "zombie" })).toBe(
      "patte",
    );
  });

  it("n'est pas perturbé par la pose du moment", () => {
    const root = skeletonOf("barnabe");
    const calm = gaitClip(root, "ninja")!;
    root.getObjectByName("hips")!.rotation.set(1, 2, 3);
    root.updateMatrixWorld(true);
    const again = gaitClip(root, "ninja")!;
    expect(again.tracks[1]!.values).toEqual(calm.tracks[1]!.values);
    expect(gaitClip(new Object3D(), "ninja")).toBeNull();
  });

  it("vise toujours au même endroit, les deux mains sur l'arme", () => {
    const aim = (id: GaitId, at: number) => {
      const root = skeletonOf("barnabe");
      const mixer = new AnimationMixer(root);
      const clip = gaitClip(root, id)!;
      const poise = Poise.of(root, STYLES[id])!;
      mixer.clipAction(clip).play();
      mixer.setTime(at * clip.duration);
      poise.update(5, true);
      root.updateMatrixWorld(true);
      const get = (name: string) => root.getObjectByName(name)!;
      const left = get("handL").getWorldPosition(new Vector3());
      return {
        turn: get("upper_armR").getWorldQuaternion(new Quaternion()),
        grip: get("handR").worldToLocal(left),
      };
    };
    const straight = aim("militaire", 0);
    for (const id of GAITS) {
      for (const at of [0, 0.2, 0.45, 0.7]) {
        const { turn, grip } = aim(id, at);
        expect(turn.angleTo(straight.turn)).toBeLessThan(0.02);
        expect(grip.distanceTo(straight.grip)).toBeLessThan(0.01);
      }
    }
  });

  for (const id of GAITS) {
    it(`${id} : les pieds posés suivent le sol, sans s'y enfoncer`, () => {
      const style = STYLES[id];
      const shots = film(id);
      for (const [side, late, leg] of [
        ["L", 0, style.left],
        ["R", 0.5, style.right ?? style.left],
      ] as const) {
        for (const { at, spot } of shots) {
          const foot = footAt(style, leg, at + late);
          const ankle = spot(`foot${side}`);
          expect(ankle.y).toBeGreaterThan(0.08);
          expect(ankle.y).toBeLessThan(0.75);
          const down = (leg.front + leg.back) / style.cycle;
          const part = ((at + late) % 1) / down;
          if (part > 0.2 && part < 0.55) {
            // (à plat : la cheville est à la verticale du pied)
            expect(Math.abs(ankle.z - foot.ahead)).toBeLessThan(0.05);
          }
        }
      }
      expect(paceOf(style)).toBeGreaterThan(2);
    });

    it(`${id} : la tête reste à peu près dans sa zone`, () => {
      const shots = film(id);
      const mean = new Vector3();
      for (const { spot } of shots) {
        const hips = spot("hips");
        const { lean } = STYLES[id].pelvis(0);
        const tilt = ((lean + 4) * Math.PI) / 180;
        hips.y += 0.8 * Math.cos(tilt);
        hips.z += 0.8 * Math.sin(tilt);
        mean.addScaledVector(hips, 1 / shots.length);
      }
      expect(Math.abs(mean.x)).toBeLessThan(0.04);
      expect(Math.abs(mean.z - 0.07)).toBeLessThan(0.17);
      expect(mean.y).toBeGreaterThan(1.48);
    });
  }
});
