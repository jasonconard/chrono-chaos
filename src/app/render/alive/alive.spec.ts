import {
  AnimationClip,
  Quaternion,
  QuaternionKeyframeTrack,
  Vector3,
} from "three/webgpu";
import { describe, expect, it } from "vitest";
import { GESTES, type GesteId, POSES } from "../../sim/idles";
import { createRng } from "../../sim/rng";
import { CharacterView } from "../character-view";
import { learnGait } from "../gait-run";
import { Alive } from "./alive";
import { dummy } from "./dummy.testing";
import { gesture, STANCES, step } from "./moves";
import { Rig } from "./rig";

/** Un tonneau pour tronc, large de `belly`, agrandi de `size` */
function person(belly?: number, size?: number): CharacterView {
  const root = dummy(belly, size);
  const nod = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), 1);
  const clip = (name: string, end: Quaternion) =>
    new AnimationClip(name, 1, [
      new QuaternionKeyframeTrack(
        "head.quaternion",
        [0, 1],
        [...end.toArray(), ...end.toArray()],
      ),
    ]);
  return CharacterView.of(root, [
    clip("Idle", new Quaternion()),
    clip("Hit", nod),
  ]);
}

const where = (view: CharacterView, bone: string) => {
  view.root.updateMatrixWorld(true);
  return view.root.getObjectByName(bone)!.getWorldPosition(new Vector3());
};
const ids = Object.keys(GESTES) as GesteId[];

describe("le personnage qui attend", () => {
  it("chaque geste part de la pose et y revient", () => {
    const view = person();
    const rig = new Rig(view.root);
    for (const pose of POSES) {
      const base = STANCES[pose](4);
      rig.pose(base);
      const hand = where(view, "handR");
      for (const id of ids) {
        for (const at of [0, GESTES[id].time - 1e-6]) {
          rig.pose(gesture(id, at, base));
          expect(where(view, "handR").distanceTo(hand)).toBeLessThan(0.002);
        }
      }
    }
  });

  it("court un instant à sa façon, puis reprend exactement sa pose", () => {
    const [view, calm] = [person(), person()];
    const alive = new Alive(view, createRng(1));
    const still = new Alive(calm, createRng(1));
    const gait = learnGait(view, "gorille")!;
    alive.run(gait, 1);
    for (let i = 0; i < 30; i++) {
      alive.update(1 / 60);
      still.update(1 / 60);
    }
    const apart = () => where(view, "footL").distanceTo(where(calm, "footL"));
    expect(apart()).toBeGreaterThan(0.03);
    // (et rien ne s'accumule d'une image à l'autre)
    expect(where(view, "head").y).toBeGreaterThan(1.3);
    for (let i = 0; i < 90; i++) {
      alive.update(1 / 60);
      still.update(1 / 60);
    }
    const spine = (one: CharacterView) =>
      one.root.getObjectByName("spine")!.quaternion;
    expect(spine(view).angleTo(spine(calm))).toBeLessThan(0.1);
  });

  it("le pied d'appui ne glisse pas et ne quitte pas le sol", () => {
    const view = person();
    const rig = new Rig(view.root);
    for (const pose of POSES) {
      const base = STANCES[pose](4);
      rig.pose(base);
      const foot = where(view, "footR");
      for (const id of ids.filter((id) => id !== "pied" && id !== "etirer")) {
        for (let at = 0; at < GESTES[id].time; at += 0.05) {
          rig.pose(gesture(id, at, base));
          expect(where(view, "footR").distanceTo(foot)).toBeLessThan(0.002);
        }
      }
    }
  });

  it("rien ne saute d'une image à l'autre", () => {
    const view = person();
    const rig = new Rig(view.root);
    for (const pose of POSES) {
      for (const id of ids) {
        let last: Vector3 | null = null;
        for (let at = 0; at < GESTES[id].time; at += 1 / 60) {
          rig.pose(gesture(id, at, STANCES[pose](at)));
          const hand = where(view, "handL");
          expect(last?.distanceTo(hand) ?? 0).toBeLessThan(0.08);
          last = hand;
        }
      }
    }
  });

  it("les mains contournent un gros ventre", () => {
    const view = person(0.32);
    const rig = new Rig(view.root);
    for (const pose of POSES) {
      rig.pose(STANCES[pose](4));
      const { x, y, z } = where(view, "handL");
      if (y < 1.4) {
        expect(Math.hypot(x, z)).toBeGreaterThan(0.31);
      }
    }
  });

  it("un petit garde les pieds au sol", () => {
    const [tall, small] = [person(), person(0.15, 0.87)];
    for (const view of [tall, small]) {
      new Rig(view.root).pose(STANCES.detendue(1));
    }
    const at = where(small, "footL").divideScalar(0.87);
    expect(at.distanceTo(where(tall, "footL"))).toBeLessThan(1e-4);
  });

  it("change de pose en levant les pieds, un seul à la fois", () => {
    const view = person();
    const rig = new Rig(view.root);
    let most = 0;
    for (let u = 0; u <= 1; u += 0.05) {
      rig.pose(step(STANCES.timide(1), STANCES.bagarreuse(1), u));
      const { body } = step(STANCES.timide(1), STANCES.bagarreuse(1), u);
      most = Math.max(most, body.liftL);
      expect(Math.min(body.liftL, body.liftR)).toBeLessThan(1e-6);
    }
    expect(most).toBeGreaterThan(0.03);
  });

  it("joue une animation du .glb, puis reprend sa pose", () => {
    const view = person();
    const alive = new Alive(view, createRng(1), "fiere");
    const head = view.root.getObjectByName("head")!;
    const run = (seconds: number) => {
      for (let t = 0; t < seconds; t += 1 / 60) {
        alive.update(1 / 60);
      }
    };
    const nod = () => 2 * Math.acos(Math.min(1, Math.abs(head.quaternion.w)));
    run(0.5);
    alive.act("Hit", 0.6);
    run(0.4);
    expect(nod()).toBeCloseTo(1, 2);
    run(1.2);
    expect(nod()).toBeLessThan(0.3);
    expect(alive.pose).toBe("fiere");
  });

  it("enchaîne les gestes, et garde le fil en changeant d'habits", () => {
    const alive = new Alive(person(), createRng(2));
    alive.play("saluer");
    alive.update(1);
    alive.wear(person(0.2));
    expect([alive.geste, alive.emotion]).toEqual(["saluer", "joie"]);
    alive.play("bras");
    alive.wear(person(0.36));
    expect(alive.geste).toBeNull();
    expect(alive.allowed()).not.toContain("bras");
  });
});
