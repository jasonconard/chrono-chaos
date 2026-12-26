import {
  type BufferAttribute,
  InstancedMesh,
  Mesh,
  type Object3D,
} from "three/webgpu";
import { uniform } from "three/tsl";
import { BRIGHT } from "../craft/bake";
import type { Blueprint } from "../craft/blueprint";
import { Lattice } from "../craft/lattice";
import { RESSORTS } from "../craft/sample-works";
import { worksOf } from "../craft/works";
import { createWorks } from "../sim/movers";
import type { Works, WorksSpec } from "../sim/works";
import { WorksView } from "./works-view";
import type { Setting } from "./works/matter";

const specOf = (plan: Blueprint): WorksSpec =>
  worksOf(plan, new Lattice(plan))!;
/** Sans ses caméras, qui balaient sans cesse : elles ont leurs tests (surprises-view.spec.ts) */
const spec: WorksSpec = {
  ...specOf(RESSORTS),
  ...{ cameras: undefined, screens: undefined },
};
const viewOf = (works: WorksSpec, setting?: Pick<Setting, "glow">) =>
  new WorksView({ works, style: "town" }, setting);
const frame = 1 / 60;

const meshes = (root: Object3D): Mesh[] => {
  const found: Mesh[] = [];
  root.traverse((one) => {
    if (one instanceof Mesh && one.visible) {
      found.push(one);
    }
  });
  return found;
};
const attribute = (mesh: Mesh, name: string) =>
  mesh.geometry.getAttribute(name) as BufferAttribute;
/** Le maillage de tout ce qui est solide */
const solid = ({ root }: WorksView) =>
  meshes(root).find(({ castShadow }) => castShadow)!;
const placesOf = (view: WorksView) =>
  Float32Array.from(attribute(solid(view), "position").array);
const run = (view: WorksView, works: Works | null, time = 2) => {
  for (let t = 0; t < time; t += frame) {
    view.update(frame, works && { works });
  }
};
/** Les sommets qui ne sont plus où ils étaient : leur boîte */
function changed(before: Float32Array, after: Float32Array) {
  const [min, max] = [
    [Infinity, Infinity, Infinity],
    [-Infinity, -Infinity, -Infinity],
  ];
  for (let k = 0; k < after.length; k += 3) {
    if (
      [0, 1, 2].some((i) => Math.abs(before[k + i]! - after[k + i]!) > 1e-5)
    ) {
      for (const i of [0, 1, 2]) {
        min[i] = Math.min(min[i]!, after[k + i]!);
        max[i] = Math.max(max[i]!, after[k + i]!);
      }
    }
  }
  return { min, max } as { min: number[]; max: number[] };
}
/** Bouge le bloc d'une porte ou d'une plateforme, comme les règles le font */
function shift({ block, spot }: Works["movers"][number], by: number[]): void {
  for (const k of [0, 1, 2] as const) {
    block.min[k] = spot.min[k] + by[k]!;
    block.max[k] = spot.max[k] + by[k]!;
  }
}

describe("WorksView", () => {
  it("dessine toute la carte d'essai dans son budget", () => {
    const { root } = viewOf(spec);
    const all = meshes(root);
    const calls = all.reduce((sum, one) => sum + (one.castShadow ? 2 : 1), 0);
    const triangles = all.reduce(
      (sum, one) =>
        sum +
        (one.geometry.index!.count / 3) *
          (one instanceof InstancedMesh ? one.count : 1),
      0,
    );
    expect(calls).toBeLessThanOrEqual(12);
    expect(triangles).toBeLessThan(8000);
    expect(triangles).toBeGreaterThan(1000);
  });

  it("montre la même chose sans partie qu'au début d'une partie", () => {
    const [alone, playing] = [viewOf(spec), viewOf(spec)];
    run(alone, null);
    run(playing, createWorks(spec));
    expect(placesOf(alone)).toEqual(placesOf(playing));
    const live = (view: WorksView) => attribute(solid(view), "live").array;
    expect(live(alone)).toEqual(live(playing));
  });

  it("n'écrit plus rien tant que rien ne bouge", () => {
    const view = viewOf(spec);
    const works = createWorks(spec)!;
    run(view, works);
    const versions = () =>
      meshes(view.root).flatMap(({ geometry }) =>
        Object.values(geometry.attributes).map(
          (one) => (one as BufferAttribute).version,
        ),
      );
    const before = versions();
    run(view, works);
    expect(versions()).toEqual(before);
    works.switches[0]!.on = true;
    view.update(frame, works && { works });
    expect(versions()).not.toEqual(before);
  });

  it("bascule un bouton, une cible et une dalle, chacun à sa place", () => {
    for (const [at, { spot }] of createWorks(spec)!.switches.entries()) {
      const view = viewOf(spec);
      const works = createWorks(spec)!;
      const before = placesOf(view);
      works.switches[at]!.on = true;
      run(view, works);
      const { min, max } = changed(before, placesOf(view));
      for (const [k, v] of [spot.x, spot.y, spot.z].entries()) {
        expect([spot.kind, min[k]! < v + 0.6, max[k]! > v - 0.6]).toEqual([
          ...[spot.kind, true, true],
        ]);
        expect(max[k]! - min[k]!).toBeLessThan(1.05);
      }
      works.switches[at]!.on = false;
      run(view, works);
      expect(placesOf(view)).toEqual(before);
    }
  });

  it("allume ce qui marche, et éteint le reste", () => {
    const view = viewOf(spec);
    const works = createWorks(spec)!;
    const lit = () =>
      Array.from(attribute(solid(view), "live").array).reduce(
        (sum, v) => sum + v,
        0,
      );
    run(view, works);
    const before = lit();
    works.switches[0]!.on = true;
    run(view, works);
    expect(lit()).toBeGreaterThan(before);
  });

  it("fait rentrer une porte dans son linteau, sans jamais en sortir", () => {
    const doors = spec.movers.filter(({ kind }) => kind !== "platform");
    expect(doors).toHaveLength(3);
    for (const door of doors) {
      const at = spec.movers.indexOf(door);
      const view = viewOf(spec);
      const works = createWorks(spec)!;
      const before = placesOf(view);
      for (const k of [0.2, 0.5, 0.9, 1]) {
        shift(works.movers[at]!, [0, 2.5 * k, 0]);
        view.update(frame, works && { works });
        const { min, max } = changed(before, placesOf(view));
        expect(max[1]).toBeLessThanOrEqual(door.max[1]);
        expect(min[1]).toBeCloseTo(Math.min(2.42, 2.5 * k), 1);
      }
    }
  });

  it("suit une plateforme, entre deux pas de la simulation aussi", () => {
    const at = spec.movers.findIndex(({ way }) => way[0] > 1);
    const view = viewOf(spec);
    const works = createWorks(spec)!;
    const [x0, x1] = [spec.movers[at]!.min[0], spec.movers[at]!.max[0]];
    const before = placesOf(view);
    const seen = () => {
      const { min, max } = changed(before, placesOf(view));
      return [min[0]! - x0, max[0]! - x1];
    };
    shift(works.movers[at]!, [3, 0, 0]);
    view.update(frame, works && { works });
    seen().forEach((v) => expect(v).toBeCloseTo(3, 1));
    view.remember({ works });
    shift(works.movers[at]!, [4, 0, 0]);
    view.update(frame, { works }, 0.5);
    seen().forEach((v) => expect(v).toBeCloseTo(3.5, 1));
  });

  it("dit quand une porte ou une plateforme s'arrête, une seule fois", () => {
    const view = viewOf(spec);
    const works = createWorks(spec)!;
    const stops: number[] = [];
    view.onStop = (at) => stops.push(at);
    run(view, works, 0.1);
    const mover = works.movers[1]!;
    mover.goal = 1;
    mover.k = 0.5;
    run(view, works, 0.1);
    expect(stops).toEqual([]);
    mover.k = 1;
    run(view, works, 0.1);
    expect(stops).toEqual([1]);
  });

  it("détend un tremplin, qui se remet en place", () => {
    const view = viewOf(spec);
    const works = createWorks(spec)!;
    run(view, works);
    const before = placesOf(view);
    view.fling(0);
    let top = 0;
    for (let k = 0; k < 20; k++) {
      view.update(frame, works && { works });
      top = Math.max(top, changed(before, placesOf(view)).max[1]!);
    }
    expect(top - spec.springs[0]!.y).toBeGreaterThan(0.6);
    run(view, works, 4);
    expect(placesOf(view)).toEqual(before);
  });

  it("tourne un tremplin vers son arrivée", () => {
    const [spring] = spec.springs;
    const plan = (to: { x: number; z: number }): WorksSpec => ({
      ...{ switches: [], movers: [], portals: [], lamps: [[], [], []] },
      springs: [{ ...spring!, x: 0, y: 0, z: 0, to: { ...to, y: 0 }, by: [] }],
    });
    // La planche se relève derrière lui : du côté opposé à l'arrivée
    for (const [x, z] of [
      [10, 0],
      [0, 10],
      [-10, 0],
      [0, -10],
    ] as const) {
      const places = placesOf(viewOf(plan({ x, z })));
      let high = 0;
      for (let k = 0; k < places.length; k += 3) {
        high = places[k + 1]! > places[high + 1]! ? k : high;
      }
      expect(places[high]! * x + places[high + 2]! * z).toBeLessThan(0);
    }
  });

  it("n'allume un téléporteur ou un tremplin commandé que si on l'appelle", () => {
    const gadgets = RESSORTS.gadgets!;
    const plan: Blueprint = {
      ...RESSORTS,
      wires: [...RESSORTS.wires!, { from: 2, to: 11 }, { from: 2, to: 10 }],
    };
    expect(gadgets.some(({ id }) => id === 11)).toBe(true);
    const wired = specOf(plan);
    const view = viewOf(wired);
    const works = createWorks(wired)!;
    const pool = () =>
      attribute(
        meshes(view.root).find(({ castShadow }) => !castShadow)!,
        "live",
      ).array[0]!;
    run(view, works);
    expect(pool()).toBe(0);
    const folded = placesOf(view);
    works.switches[0]!.on = true;
    run(view, works);
    expect(pool()).toBe(1);
    expect(placesOf(view)).not.toEqual(folded);
    // Quelqu'un passe : un éclat, puis tout redevient comme avant
    view.warp(0);
    view.update(frame, works && { works });
    expect(pool()).toBeGreaterThan(1.3);
    run(view, works);
    expect(pool()).toBe(1);
  });

  it("prend la lumière de la pièce où elle est, de chaque côté d'un mur", () => {
    const at = spec.movers.findIndex(({ kind }) => kind === "secret");
    const only: WorksSpec = {
      ...{ switches: [], portals: [], springs: [], lamps: [[], [], []] },
      movers: [spec.movers[at]!],
    };
    const [x] = [(only.movers[0]!.min[0] + only.movers[0]!.max[0]) / 2];
    // Dehors, à l'ouest, plein ciel ; dedans, une lampe rouge et pas de ciel
    const nearby = {
      at: (px: number, _y: number, _z: number, out: Float32Array) => {
        out.fill(0);
        out.set(px < x ? [1] : [0, BRIGHT, 0, 0, 0, 1, 0, 0]);
      },
    };
    const power = [uniform(1), uniform(1), uniform(1), uniform(1)] as const;
    const view = viewOf(only, { glow: { nearby, power, bright: 2 } });
    const mesh = solid(view);
    const [position, tone, lamp] = ["position", "tone", "lamp"].map((name) =>
      attribute(mesh, name),
    ) as [BufferAttribute, BufferAttribute, BufferAttribute];
    for (let k = 0; k < position.count; k++) {
      const side = position.getX(k) - x;
      if (Math.abs(side) > 0.05) {
        expect(tone.getW(k)).toBe(side < 0 ? 1 : 0);
        expect(lamp.getX(k)).toBe(side < 0 ? 0 : 1);
        expect(tone.getX(k)).toBe(side < 0 ? 0 : 1);
      }
    }
  });

  it("habille chaque univers", () => {
    for (const horizon of [
      ...(["town", "castle", "tower"] as const),
      ...(["alley", "planet", "manor"] as const),
    ]) {
      const plan = { ...RESSORTS, mood: { horizon } };
      const { root } = viewOf(specOf(plan));
      const paints = attribute(meshes(root)[0]!, "paint").array;
      expect(paints.length).toBeGreaterThan(1000);
      // (rien de vide, ni de coordonnée folle)
      meshes(root).forEach((mesh) =>
        expect(attribute(mesh, "position").array.every(Number.isFinite)).toBe(
          true,
        ),
      );
    }
  });
});
