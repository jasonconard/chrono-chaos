import { createPath, traceArc } from "./arc";
import { give } from "./arsenal";
import { ARMS } from "./armory";
import { loose } from "./arrows";
import { PLANET } from "./planet";
import { ROOM, Room } from "./room";
import { BOW } from "./weapon";
import { PlayerInput, createWorld, sightOf, stepWorld } from "./world";

const DT = 1 / 60;
const still: PlayerInput = {
  ...{ moveX: 0, moveY: 0, yaw: 0, pitch: 0 },
  ...{ jump: false, fire: false, reload: false },
};
const LIGHT: Room = { ...ROOM, gravity: 11 };

/** Saute en courant : la hauteur atteinte et le temps en l'air */
function leap(room: Room) {
  const world = createWorld(room);
  const { body } = world.me;
  Object.assign(body, { x: 0, y: 0, z: 2 });
  let [top, time] = [0, 0];
  stepWorld(world, { ...still, jump: true }, DT, () => undefined);
  while (!body.grounded && time < 5) {
    stepWorld(world, still, DT, () => undefined);
    top = Math.max(top, body.y);
    time += DT;
  }
  return { top, time };
}

/** De combien une flèche est tombée au bout d'une demi-seconde */
function sink(room: Room): number {
  const world = createWorld(room);
  give(world.me, BOW);
  const from = { x: 0, y: 3.8, z: 8, dx: 0, dy: 0, dz: -1 };
  loose(world, world.me, from, 0.2, () => undefined);
  for (let t = 0; t < 0.5 - 1e-6; t += DT) {
    stepWorld(world, still, DT, () => undefined);
  }
  return 3.8 - world.arrows.find(({ live }) => live)!.y;
}

describe("la gravité d'une carte", () => {
  it("laisse les autres cartes comme elles sont, et allège la Planète K", () => {
    expect(PLANET.gravity).toBe(11);
    expect(leap(ROOM).top).toBeCloseTo(1, 1);
    const { top, time } = leap(LIGHT);
    expect(top).toBeGreaterThan(1.8);
    expect(top).toBeLessThan(1.95);
    expect(time / leap(ROOM).time).toBeCloseTo(20 / 11, 1);
  });

  it("retient moins ce qu'on lance, dans la même proportion", () => {
    expect(sink(LIGHT) / sink(ROOM)).toBeCloseTo(11 / 20, 2);
  });

  it("montre la bonne courbe avant de lancer", () => {
    const world = createWorld(LIGHT);
    const { me } = world;
    give(me, ARMS.dynamite);
    Object.assign(me.body, { x: 0, y: 0, z: 8, yaw: 0, pitch: 0.3 });
    me.weapon.drawn = 0.3;
    const path = createPath();
    traceArc(world, me, path);
    let at = null as { x: number; y: number; z: number } | null;
    loose(world, me, sightOf(me), 0.3, () => undefined);
    for (let i = 0; i < 240 && !at; i++) {
      stepWorld(world, { ...still, pitch: 0.3 }, DT, (event) => {
        if (event.type === "strike") {
          const { x, y, z } = event.hit;
          at = { x, y, z };
        }
      });
    }
    expect(at).not.toBeNull();
    expect(path.hit!.z).toBeCloseTo(at!.z, 1);
    expect(path.hit!.y).toBeCloseTo(at!.y, 1);
  });
});
