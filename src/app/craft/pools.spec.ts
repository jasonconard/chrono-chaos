import { WATER, depthAt } from "../sim/water";
import { type PlayerInput, createWorld, stepWorld } from "../sim/world";
import type { Blueprint } from "./blueprint";
import { buildRoom } from "./build-room";
import { packed } from "./mask";

const still: PlayerInput = {
  ...{ moveX: 0, moveY: 0, yaw: 0, pitch: 0 },
  ...{ jump: false, fire: false, reload: false },
};
const [W, D] = [36, 28];
/** Les berges de l'est et du sud, au pinceau ; à l'ouest et au nord, on tombe à pic */
const soft = packed(
  Uint8Array.from({ length: W * D }, (_, k) => {
    const [x, z] = [(k % W) + 0.5, Math.floor(k / W) + 0.5];
    const inside = x > 10 && x < 27 && z > 8 && z < 22;
    return inside && (x > 20 || z > 16) ? 1 : 0;
  }),
);
/** Un lac au milieu, qui ne laisse que des bandes étroites autour, et un ruisseau */
export const LAKE: Blueprint = {
  ...{ version: 1, name: "La mare", halls: [], soft },
  ground: { x: 0, z: 0, w: W, d: D },
  pools: [
    { x: 11, z: 9, w: 13, d: 10, deep: true },
    { x: 28, z: 1, w: 3, d: 26 },
  ],
  things: [
    { piece: "tonneau", x: 8.5, z: 12 },
    { piece: "caisse", x: 17, z: 5.5 },
  ],
  spawns: [
    ...[
      { x: 4, z: 4 },
      { x: 33, z: 24 },
      { x: 4, z: 24 },
      { x: 33, z: 4 },
    ],
    ...[
      { x: 17, z: 3 },
      { x: 17, z: 25 },
      { x: 4, z: 14 },
      { x: 26, z: 14 },
    ],
  ],
  arms: [
    { x: 9, z: 7, slot: 2 },
    { x: 26, z: 24, slot: 3 },
  ],
};
const TROUPE = ["cowboy", "rosa", "rascasse", "noel", "alba", "juno"] as const;

describe("cinq parties autour d'un lac", () => {
  it("ne noient aucun bot de lui-même, et le ruisseau se traverse", () => {
    const room = buildRoom(LAKE);
    const lost: string[] = [];
    let [shots, waded] = [0, 0];
    const modes = ["solo", "virus", "teams", "solo", "virus"] as const;
    for (const [seed, mode] of modes.entries()) {
      const rules = { mode, time: Infinity, goal: Infinity };
      const world = createWorld(room, { bots: [...TROUPE], seed, rules });
      world.me.safe = Infinity;
      for (let i = 0; i < 90 * 60; i++) {
        stepWorld(world, still, 1 / 60, (event) => {
          shots += event.type === "shot" ? 1 : 0;
          if (event.type === "plunge" && !event.by) {
            lost.push(`${mode} : ${event.who.name} à ${Math.round(i / 60)} s`);
          }
        });
        for (const { body, alive } of world.fighters) {
          const deep = alive ? depthAt(room, body.x, body.y, body.z) : 0;
          waded += deep > WATER.wade ? 1 : 0;
        }
      }
    }
    expect(shots).toBeGreaterThan(200);
    expect(waded).toBeGreaterThan(600);
    expect(lost).toEqual([]);
  }, 30_000);
});
