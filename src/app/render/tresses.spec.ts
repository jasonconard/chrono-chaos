import {
  BufferGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
} from "three/webgpu";
import type { Fighter } from "../sim/fighter";
import { createStunt } from "../sim/stunt";
import { Tresses } from "./tresses";

function start() {
  const geometry = new BufferGeometry();
  geometry.setAttribute("_meche", new Float32BufferAttribute([1, 0, 0], 3));
  const root = new Group().add(new Mesh(geometry));
  const who = { stunt: createStunt("sink", 9) } as Fighter;
  const hair = Tresses.of(root)!;
  const run = (seconds: number, speed: number) => {
    for (let i = 0; i < seconds * 60; i++) {
      root.position.z += speed / 60;
      hair.update(1 / 60, who, root);
    }
  };
  return { root, hair, run, who };
}

describe("les cheveux de Dame Rancune", () => {
  it("n'existent que sur le modèle qui en a", () => {
    expect(Tresses.of(new Group())).toBeNull();
    expect(start().hair).not.toBeNull();
  });

  it("traînent derrière elle, puis dépassent et reviennent", () => {
    const { hair, run } = start();
    run(1.5, 4);
    expect(hair.trail.z).toBeLessThan(-0.2);
    let most = 0;
    for (let i = 0; i < 30; i++) {
      run(1 / 30, 0);
      most = Math.max(most, hair.trail.z);
    }
    expect(most).toBeGreaterThan(0.02);
    run(3, 0);
    expect(Math.abs(hair.trail.z)).toBeLessThan(0.01);
  });

  it("suivent son corps quand elle se tourne", () => {
    const { root, hair, run } = start();
    root.rotation.y = Math.PI;
    run(1.5, 4);
    expect(hair.trail.z).toBeGreaterThan(0.2);
  });

  it("ne claquent pas quand elle ressort ailleurs", () => {
    const { root, hair, run } = start();
    run(0.5, 0);
    root.position.x += 9;
    run(0.1, 0);
    expect(hair.trail.length()).toBeLessThan(0.01);
  });

  it("montent quand elle s'enfonce", () => {
    const { hair, run, who } = start();
    who.stunt!.since = 1.5;
    run(1, 0);
    expect(hair.trail.y).toBeGreaterThan(0.15);
  });
});
