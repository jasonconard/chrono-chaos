import {
  CircleGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  RingGeometry,
} from "three/webgpu";
import { createRng } from "../sim/rng";
import type { Block } from "../sim/room";
import { stormOf } from "../sim/storm";
import type { World } from "../sim/world";
import type { Decor } from "./decor";
import { Stop, dome } from "./dome";
import { buildRoom } from "./room-view";
import { Sandstorm } from "./sandstorm";
import { MOODS } from "./moods";

/** Le ciel, de l'horizon au zénith */
const DUSK: readonly Stop[] = [
  ...([
    [-1, "#c98a4c"],
    [0, "#e2a865"],
    [0.12, "#e0965a"],
    [0.4, "#b5654e"],
    [1, "#5c3a58"],
  ] as const),
];

/**
 * La Planète K, en attendant son décor : les blocs eux-mêmes, avec une texture par
 * matière, des collines au loin et une planète à anneaux dans le ciel.
 */
export class PlanetView implements Decor {
  readonly root = new Group();
  onNoise: Decor["onNoise"] = null;
  private readonly sky = new Group();
  private readonly sand = new Sandstorm(MOODS.planet.haze![0]);

  constructor(blocks: readonly Block[]) {
    const bare = blocks
      .filter(({ edge }) => edge !== "fence")
      .map(({ min, max, look, rise }): Block => ({ min, max, look, rise }));
    this.sky.add(dome(DUSK), giant());
    this.root.add(buildRoom([...bare, ...hills()]), this.sky, this.sand.root);
  }

  update(dt: number, world: World, eye: Object3D): void {
    this.sky.position.copy(eye.position);
    this.sand.update(dt, stormOf(world).force, eye);
  }
}

/** Des buttes de roche hors du canyon, en gradins */
function hills(): Block[] {
  const rng = createRng(11);
  return Array.from({ length: 26 }, (_, i): Block[] => {
    const turn = ((i + rng() * 0.6) / 26) * Math.PI * 2;
    const [x, z] = [Math.cos(turn) * 78, Math.sin(turn) * 62];
    const [w, d] = [5 + rng() * 9, 4 + rng() * 6];
    const high = 5 + rng() * 14;
    const tier = (k: number, from: number, to: number): Block => ({
      ...{ look: "rock", min: [x - w * k, from, z - d * k] },
      max: [x + w * k, to, z + d * k],
    });
    return [tier(1, 0, high * 0.6), tier(0.7, high * 0.6, high)];
  }).flat();
}

/** Une planète à anneaux, basse sur l'horizon, et sa petite lune */
function giant(): Group {
  const flat = (hex: string, opacity = 1) =>
    new MeshBasicMaterial({
      ...{ color: hex, fog: false, depthWrite: false, side: 2 },
      ...{ transparent: true, opacity },
    });
  const group = new Group();
  const ring = new Mesh(new RingGeometry(22, 30, 40), flat("#f0c890", 0.4));
  ring.rotation.set(1.25, 0.35, 0);
  const moon = new Mesh(new CircleGeometry(4, 20), flat("#f6dcae", 0.8));
  moon.position.set(48, 30, 0);
  group.add(new Mesh(new CircleGeometry(17, 32), flat("#d98a5e", 0.75)), ring);
  group.add(moon);
  group.position.set(-44, 32, -122);
  group.lookAt(0, 0, 0);
  return group;
}
