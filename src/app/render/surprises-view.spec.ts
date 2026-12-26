import { type BufferAttribute, Mesh, type Object3D } from "three/webgpu";
import { buildRoom } from "../craft/build-room";
import { SCREEN } from "../sim/screens";
import type { Room } from "../sim/room";
import { type World, createWorld } from "../sim/world";
import { WorksView } from "./works-view";
import { RESSORTS } from "../craft/sample-works";

const room = buildRoom(RESSORTS) as Room & Required<Pick<Room, "works">>;
const fixtures = { ...room, style: "town" } as const;
const frame = 1 / 60;

const meshes = (root: Object3D): Mesh[] =>
  root.children.filter((one) => one instanceof Mesh);
const attribute = (view: WorksView, name: string) =>
  meshes(view.root)[0]!.geometry.getAttribute(name) as BufferAttribute;
const run = (view: WorksView, world: World | null, time = 2) => {
  for (let t = 0; t < time; t += frame) {
    view.update(frame, world);
  }
};
interface Point {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}
/** Les sommets de cette boîte : combien, leurs bornes, et ceux qui sont allumés */
function around(view: WorksView, at: Point, reach: number, tall = reach) {
  const position = attribute(view, "position");
  const [live, paint] = [attribute(view, "live"), attribute(view, "paint")];
  const found = { count: 0, low: Infinity, high: -Infinity, lit: 0, red: 0 };
  for (let k = 0; k < position.count; k++) {
    const [x, y, z] = [position.getX(k), position.getY(k), position.getZ(k)];
    if (
      Math.abs(x - at.x) <= reach &&
      Math.abs(z - at.z) <= reach &&
      Math.abs(y - at.y) <= tall
    ) {
      found.count++;
      found.low = Math.min(found.low, y);
      found.high = Math.max(found.high, y);
      const share = paint.array[4 * k + 3]!;
      const on = live.getX(k) > 0.5;
      found.lit += on && share > 0 && share < 128 ? 1 : 0;
      found.red += on && share >= 128 ? 1 : 0;
    }
  }
  return found;
}
const gun = {
  ...{ x: room.turret!.gun[0], z: room.turret!.gun[2] },
  y: room.turret!.y + 0.4,
};
const wheel = room.chandelier!;
const [cam] = room.works.cameras!;

describe("les surprises d'une carte, dessinées", () => {
  it("tout tient dans le budget, même sur une carte qui a tout", () => {
    const all = meshes(new WorksView(fixtures).root);
    const calls = all.reduce((sum, one) => sum + (one.castShadow ? 2 : 1), 0);
    const triangles = all.reduce(
      (sum, { geometry }) => sum + geometry.index!.count / 3,
      0,
    );
    expect(calls).toBeLessThanOrEqual(12);
    expect(triangles).toBeLessThan(8000);
  });

  it("sans partie, montre un début de partie", () => {
    const [alone, playing] = [new WorksView(fixtures), new WorksView(fixtures)];
    alone.update(frame, null);
    playing.update(0, createWorld(room));
    for (const name of ["position", "live"]) {
      expect(attribute(alone, name).array).toEqual(
        attribute(playing, name).array,
      );
    }
  });

  it("un pied sous la tourelle, dont le voyant dit si elle marche", () => {
    const view = new WorksView(fixtures);
    const world = createWorld(room);
    const foot = around(view, gun, 0.35, 0.5);
    expect(foot.low).toBeCloseTo(room.turret!.y);
    expect(foot.high).toBeCloseTo(0.8, 1);
    world.turret!.live = false;
    run(view, world, 0.5);
    expect(around(view, gun, 0.35, 0.5).lit).toBe(0);
    world.turret!.live = true;
    run(view, world, 0.5);
    expect(around(view, gun, 0.35, 0.5).lit).toBeGreaterThan(0);
    // (hors service en ligne)
    run(view, { ...world, turret: null } as World, 0.5);
    expect(around(view, gun, 0.35, 0.5).lit).toBe(0);
  });

  it("le lustre suit sa chute, et sa chaîne ne traverse pas le plafond", () => {
    const view = new WorksView(fixtures);
    const world = createWorld(room);
    const one = world.chandelier!;
    const mid = { x: wheel.x, y: wheel.top! / 2, z: wheel.z };
    const seen = () => around(view, mid, 1.3, 2.2);
    expect(seen().low).toBeCloseTo(wheel.hung, 1);
    expect(seen().red).toBeGreaterThan(0);
    Object.assign(one, { mode: "fall", y: 1.2 });
    view.update(frame, world);
    expect(seen().low).toBeCloseTo(1.2, 1);
    Object.assign(one, { mode: "down", y: 0 });
    run(view, world, 1);
    // (de travers, mais posé dessus, pas dedans)
    expect(seen().low).toBeCloseTo(0, 1);
    expect(seen().low).toBeGreaterThan(-0.01);
    // (écrasé, il s'éteint)
    expect(seen().red).toBe(0);
    for (const y of [0.4, 1.1, 2]) {
      Object.assign(one, { mode: "rise", y });
      view.update(frame, world);
      expect(seen().high).toBeLessThanOrEqual(wheel.top! + 0.021);
      expect(seen().low).toBeCloseTo(y, 1);
    }
  });

  it("un lustre entre deux pas de la simulation", () => {
    const view = new WorksView(fixtures);
    const world = createWorld(room);
    const one = world.chandelier!;
    Object.assign(one, { mode: "fall", y: 2 });
    view.remember(world);
    one.y = 1;
    view.update(frame, world, 0.5);
    const mid = { x: wheel.x, y: 1.5, z: wheel.z };
    expect(around(view, mid, 1.3, 2).low).toBeCloseTo(1.5, 1);
  });

  it("une caméra balaie, puis suit celui qui regarde par elle", () => {
    const view = new WorksView(fixtures);
    const world = createWorld(room);
    // (les autres balaient toujours)
    const places = () => {
      const { array } = attribute(view, "position");
      const near = (k: number) =>
        Math.hypot(array[k]! - cam!.x, array[k + 2]! - cam!.z) < 0.6;
      return Array.from(array).filter((_, k) => near(k - (k % 3)));
    };
    const still = places();
    run(view, world, 1);
    expect(places()).not.toEqual(still);
    expect(around(view, cam!, 0.6).lit).toBeGreaterThan(0);
    expect(around(view, cam!, 0.6).red).toBe(0);
    const screen = world.works!.screens[0]!;
    screen.by = world.fighters.find((one) => one !== world.me) ?? {
      ...world.me,
    };
    screen.yaw = cam!.yaw + 1;
    screen.pitch = 0;
    run(view, world, 2);
    const held = places();
    run(view, world, 1);
    expect(places()).toEqual(held);
    // (sa diode rouge : on nous regarde)
    expect(around(view, cam!, 0.6).red).toBeGreaterThan(0);
  });

  it("s'efface quand c'est moi qui regarde : elle boucherait la vue", () => {
    const view = new WorksView(fixtures);
    const world = createWorld(room);
    const whole = around(view, cam!, 0.6).count;
    world.works!.screens[0]!.by = world.me;
    run(view, world, 0.2);
    // (il ne reste que son support, derrière l'œil)
    const eye = {
      x: cam!.x - Math.sin(cam!.yaw) * SCREEN.out,
      y: cam!.y,
      z: cam!.z - Math.cos(cam!.yaw) * SCREEN.out,
    };
    expect(around(view, eye, 0.12).count).toBe(0);
    expect(whole).toBeGreaterThan(0);
  });

  it("cassée, elle pend, éteinte ; réparée, elle repart", () => {
    const view = new WorksView(fixtures);
    const world = createWorld(room);
    const high = around(view, cam!, 0.6).low;
    world.works!.cameras[0]!.left = 20;
    run(view, world, 2);
    const dead = around(view, cam!, 0.6);
    expect(dead.lit + dead.red).toBe(0);
    expect(dead.low).toBeLessThan(high - 0.02);
    world.works!.cameras[0]!.left = 0;
    run(view, world, 2);
    expect(around(view, cam!, 0.6).lit).toBeGreaterThan(0);
  });

  it("l'écran s'éteint quand il n'y a plus rien à voir", () => {
    const view = new WorksView(fixtures);
    const world = createWorld(room);
    const { x, y, z, yaw } = room.works.screens![0]!;
    const desk = {
      ...{ x: x - Math.sin(yaw) * 0.7, z: z - Math.cos(yaw) * 0.7 },
      y: y + 0.8,
    };
    run(view, world, 1);
    expect(around(view, desk, 0.5, 0.8).lit).toBeGreaterThan(0);
    world.works!.cameras.forEach((one) => (one.left = 9));
    run(view, world, 1);
    expect(around(view, desk, 0.5, 0.8).lit).toBe(0);
  });
});
