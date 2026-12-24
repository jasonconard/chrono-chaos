import { Group, Object3D, Vector3 } from "three/webgpu";
import { createRng } from "../sim/rng";
import type { Block } from "../sim/room";
import type { World } from "../sim/world";
import type { Decor } from "./decor";
import { MOODS } from "./moods";
import { night } from "./night";
import { buildRoom } from "./room-view";

/**
 * La Villa Sépulcre, en attendant son décor : les blocs eux-mêmes, avec une texture par
 * matière, des arbres morts au loin et la lune entre deux nuages.
 */
export class ManorView implements Decor {
  readonly root = new Group();
  onNoise: Decor["onNoise"] = null;
  private readonly sky = night(new Vector3(...MOODS.manor.from));

  constructor(blocks: readonly Block[]) {
    const bare = blocks
      .filter(({ edge }) => edge !== "fence")
      .map(({ min, max, look, rise }): Block => ({ min, max, look, rise }));
    this.root.add(buildRoom([...bare, ...woods()]), this.sky);
  }

  update(_dt: number, _world: World, eye: Object3D): void {
    this.sky.position.copy(eye.position);
  }
}

/** Le mur du domaine, puis un bois mort : des troncs droits, hors d'atteinte */
function woods(): Block[] {
  const rng = createRng(23);
  const wall = (min: Block["min"], max: Block["max"]): Block => ({
    ...{ look: "stone", min, max },
  });
  const trunks = Array.from({ length: 60 }, (_, i): Block => {
    const turn = ((i + rng() * 0.7) / 60) * Math.PI * 2;
    const far = 1 + rng() * 0.9;
    const [x, z] = [Math.cos(turn) * 40 * far, Math.sin(turn) * 36 * far - 1];
    const wide = 0.25 + rng() * 0.35;
    return {
      ...{ look: "plank", min: [x - wide, 0, z - wide] },
      max: [x + wide, 5 + rng() * 9, z + wide],
    };
  });
  return [
    wall([-31, 0, -28], [31, 2.6, -27.05]),
    wall([-31, 0, 25.05], [31, 2.6, 26]),
    wall([-31, 0, -27.05], [-30.05, 2.6, 25.05]),
    wall([30.05, 0, -27.05], [31, 2.6, 25.05]),
    ...trunks,
  ];
}
