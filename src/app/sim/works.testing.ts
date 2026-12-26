import type { Block, Room } from "./room";
import type {
  MoverSpot,
  PortalSpot,
  SpringSpot,
  SwitchSpot,
  WorksSpec,
} from "./works";
import {
  type PlayerInput,
  type WorldEvent,
  type WorldOptions,
  createWorld,
  stepWorld,
} from "./world";

export const DT = 1 / 60;
export const still: PlayerInput = {
  ...{ moveX: 0, moveY: 0, yaw: 0, pitch: 0 },
  ...{ jump: false, fire: false, reload: false },
};

/** Une salle de 24 × 24 m sans rien d'autre que ces mécanismes, et ces blocs */
export const roomOf = (
  works: Partial<WorksSpec>,
  blocks: readonly Block[] = [],
  more: Partial<Room> = {},
): Room => ({
  ...{ id: "hall", targets: [], pickups: [] },
  spawn: { x: 0, y: 0, z: 9, yaw: 0 },
  spawns: [
    { x: 0, y: 0, z: 9, yaw: 0 },
    { x: 0, y: 0, z: -9, yaw: Math.PI },
    { x: 9, y: 0, z: 9, yaw: 0 },
  ],
  blocks: [
    { look: "floor", min: [-12, -0.5, -12], max: [12, 0, 12] },
    ...blocks,
  ],
  works: {
    ...{ switches: [], movers: [], portals: [], springs: [] },
    ...{ lamps: [[], [], []], ...works },
  },
  ...more,
});

/** Un bouton, sur un mur imaginaire en z = 0, qui regarde le sud (+z) */
export const button = (more: Partial<SwitchSpot> = {}): SwitchSpot => ({
  ...{ kind: "button", style: "town", x: 0, y: 1.25, z: 0, yaw: Math.PI },
  ...more,
});
export const target = (more: Partial<SwitchSpot> = {}): SwitchSpot =>
  button({ kind: "target", y: 2.1, ...more });
export const plate = (more: Partial<SwitchSpot> = {}): SwitchSpot =>
  button({ kind: "plate", y: 0, ...more });

/** Une porte en travers d'un mur le long de x, au milieu en (0, 0) */
export const leaf = (more: Partial<MoverSpot> = {}): MoverSpot => ({
  ...{ kind: "door", style: "town", along: "x", way: [0, 0, 0], by: [] },
  ...{ min: [-0.82, 0, -0.07], max: [0.82, 2.5, 0.07] },
  ...more,
});
/** Le mur autour d'elle */
export const jambs: readonly Block[] = [
  { look: "wall", min: [-12, 0, -0.18], max: [-0.82, 3.4, 0.18] },
  { look: "wall", min: [0.82, 0, -0.18], max: [12, 3.4, 0.18] },
  { look: "wall", min: [-0.82, 2.5, -0.18], max: [0.82, 3.4, 0.18] },
];

/** Une plateforme de 2 × 2 m, posée au milieu, qui va 6 m plus à l'est */
export const deck = (more: Partial<MoverSpot> = {}): MoverSpot => ({
  ...{ kind: "platform", style: "town", way: [6, 0, 0], by: [] },
  ...{ min: [-1, 0, -1], max: [1, 0.18, 1] },
  ...more,
});

export const portal = (more: Partial<PortalSpot> = {}): PortalSpot => ({
  ...{ style: "town", by: [] },
  ends: [
    { x: 0, y: 0, z: 0, yaw: Math.PI },
    { x: 8, y: 0, z: -8, yaw: Math.PI / 2 },
  ],
  ...more,
});
export const spring = (more: Partial<SpringSpot> = {}): SpringSpot => ({
  ...{ style: "town", x: 0, y: 0, z: 0, to: { x: 6, y: 0, z: -4 }, by: [] },
  ...more,
});

/** Une partie dans cette salle, et de quoi la faire avancer */
export function playIn(room: Room, options: WorldOptions = {}) {
  const world = createWorld(room, options);
  const events: WorldEvent[] = [];
  const run = (seconds: number, input: Partial<PlayerInput> = {}) => {
    for (let i = 0; i < Math.round(seconds / DT); i++) {
      stepWorld(world, { ...still, ...input }, DT, (e) => events.push(e));
    }
  };
  const put = (
    at: Partial<{ x: number; y: number; z: number; yaw: number }>,
    who = world.me,
  ) =>
    Object.assign(who.body, {
      ...{ vx: 0, vy: 0, vz: 0, grounded: true, ...at },
    });
  const heard = (type: WorldEvent["type"]) =>
    events.filter((event) => event.type === type);
  return { world, works: world.works!, body: world.me.body, run, put, heard };
}
