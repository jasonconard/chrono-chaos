import {
  Color,
  Group,
  type Mesh,
  type MeshBasicMaterial,
  MeshBasicNodeMaterial,
  type MeshLambertMaterial,
  type Node,
  type Object3D,
  Vector3,
} from "three/webgpu";
import { attribute, color, mix, uniform } from "three/tsl";
import type { Mood as Setting } from "../craft/blueprint";
import type { Block } from "../sim/room";
import { stormOf } from "../sim/storm";
import type { World } from "../sim/world";
import { type Edges, desert, mesas } from "./desert";
import { type Stop, dome } from "./dome";
import { StormSky } from "./manor-sky";
import { type Hour, type Weather, craftMood } from "./moods";
import { night } from "./night";
import { Rain, SOAKED } from "./rain";
import { coverOf } from "./rain-cover";
import { Sandstorm } from "./sandstorm";

/** Le ciel, de l'horizon au zénith ; une nuit de pluie a ses nuages (manor-sky.ts) */
const SKIES = {
  clear: {
    day: [
      ...([
        [-1, "#cbdadb"],
        [0, "#e2ecea"],
        [0.1, "#bfe0ef"],
        [0.36, "#7fbde9"],
      ] as const),
      [1, "#3d82cc"],
    ],
    // Le soleil touche l'horizon : l'heure où les lampes comptent
    dusk: [
      ...([
        [-1, "#c9805a"],
        [0, "#ffc07a"],
        [0.12, "#f5a06e"],
        [0.34, "#c47f8e"],
        [0.62, "#7f6f9e"],
      ] as const),
      [1, "#4c5688"],
    ],
    night: undefined,
  },
  rain: {
    day: [
      ...([
        [-1, "#8f9ca6"],
        [0, "#a9b5bd"],
        [0.2, "#94a2ad"],
      ] as const),
      [1, "#6d7c8a"],
    ],
    dusk: [
      ...([
        [-1, "#86707c"],
        [0, "#b08f92"],
        [0.15, "#947988"],
        [0.5, "#6e617d"],
      ] as const),
      [1, "#4c4967"],
    ],
    night: undefined,
  },
  sand: {
    day: [
      ...([
        [-1, "#cfac77"],
        [0, "#e4c794"],
        [0.15, "#dcc69a"],
        [0.5, "#b7bfb0"],
      ] as const),
      [1, "#7ea2bc"],
    ],
    dusk: [
      ...([
        [-1, "#c98a4c"],
        [0, "#e2a262"],
        [0.12, "#dc8f58"],
        [0.4, "#b26a55"],
      ] as const),
      [1, "#5f4a6a"],
    ],
    night: [
      ...([
        [-1, "#40353c"],
        [0, "#58494c"],
        [0.15, "#413949"],
        [0.5, "#262641"],
      ] as const),
      [1, "#131631"],
    ],
  },
} as const satisfies Record<Weather, Record<Hour, readonly Stop[] | undefined>>;

/** Vers quelle couleur les plateaux du lointain s'effacent, et de combien */
const FAR: Record<Weather, Record<Hour, readonly [string, number] | null>> = {
  clear: {
    ...{ day: ["#cfdadb", 0.3], dusk: null, night: ["#222b55", 0.965] },
  },
  rain: {
    day: ["#93a1ab", 0.9],
    ...{ dusk: ["#8f7485", 0.88], night: ["#1a2136", 0.97] },
  },
  sand: {
    day: ["#dcb983", 0.55],
    ...{ dusk: ["#d48f55", 0.5], night: ["#403640", 0.95] },
  },
};

/** La couleur des gouttes, et celle des grains de sable */
const DROPS: Record<Hour, string> = {
  ...{ day: "#dfeaf2", dusk: "#f0d8d4", night: "#9fb2dc" },
};
const GRAINS: Record<Hour, string> = {
  ...{ day: "#fff0c8", dusk: "#ffe0a6", night: "#9a8a80" },
};

/**
 * Tout ce qui entoure une carte faite de modules, selon son heure et son temps : le ciel,
 * le désert, les plateaux au loin, la pluie ou le sable. Un soir clair est celui des
 * premières cartes, à l'identique.
 */
export class CraftSky {
  readonly root = new Group();
  private readonly rain: Rain | null = null;
  private readonly sand: Sandstorm | null = null;
  /** La force de la tempête de sable : elle avale aussi le lointain */
  private readonly veil = uniform(0);

  constructor(setting: Setting = {}, edges: Edges, blocks: readonly Block[]) {
    const { hour = "dusk", weather = "clear" } = setting;
    const mood = craftMood(setting);
    const ground = desert(edges);
    const far = mesas(0);
    this.root.add(ground, this.sky(hour, weather, mood.from), far);
    const fade = FAR[weather][hour];
    if (fade) {
      this.fade(far, fade, mood.haze![0]);
    }
    if (weather === "rain") {
      this.rain = new Rain(coverOf(blocks), DROPS[hour]);
      this.root.add(this.rain.mesh);
      // (le désert est mouillé comme le terrain, qui le continue)
      const { material } = ground as Mesh<never, MeshLambertMaterial>;
      material.color = new Color(...SOAKED);
    }
    if (weather === "sand") {
      this.sand = new Sandstorm(mood.haze![0], GRAINS[hour]);
      this.root.add(this.sand.root);
    }
  }

  /** Une matière de la carte, mouillée s'il pleut ; par temps sec, la même */
  soak(paint: Node<"vec3">): Node<"vec3"> {
    return this.rain?.soak(paint) ?? paint;
  }

  update(dt: number, world: World, eye: Object3D): void {
    this.rain?.update(dt, eye);
    if (this.sand) {
      const { force } = stormOf(world);
      this.veil.value = force;
      this.sand.update(dt, force, eye);
    }
  }

  private sky(
    hour: Hour,
    weather: Weather,
    from: readonly [number, number, number],
  ): Object3D {
    const stops = SKIES[weather][hour];
    const light = new Vector3(...from);
    if (hour !== "night") {
      return dome(stops!);
    }
    if (weather === "rain") {
      const clouds = new StormSky(light);
      // (il pleut sans orage : aucun éclair)
      clouds.update(0, 0);
      return clouds.root;
    }
    return night(light, stops);
  }

  /** Repeint les plateaux du lointain : la nuit les noie, une tempête les efface */
  private fade(
    far: Mesh,
    [toward, share]: readonly [string, number],
    haze: string,
  ): void {
    (far.material as MeshBasicMaterial).dispose();
    const material = new MeshBasicNodeMaterial({ fog: false });
    const kept = attribute<"vec3">("color", "vec3");
    material.colorNode = mix(
      mix(kept, color(toward), share),
      color(haze),
      this.veil,
    );
    far.material = material;
  }
}
