import type { Fighter } from "../sim/fighter";
import { CHIME } from "../sim/karaoke-fittings";

/** Deux clients à la fois : la porte ne joue son air qu'une fois (s) */
const REST = 1.2;

/** La porte de la supérette joue son air pour chacun qui entre ou sort : elle trahit tout le monde */
export class Chimes {
  private readonly inside = new Set<number>();
  private rest = 0;
  private started = false;

  constructor(private readonly ring: (at: { x: number; z: number }) => void) {}

  update(dt: number, fighters: readonly Fighter[]): void {
    this.rest -= dt;
    let passed = false;
    for (const { id, alive, body, since } of fighters) {
      const { min, max } = CHIME;
      const here =
        alive &&
        body.x > min[0] &&
        body.x < max[0] &&
        body.y > min[1] &&
        body.y < max[1] &&
        body.z > min[2] &&
        body.z < max[2];
      if (here === this.inside.has(id)) {
        continue;
      }
      // (vaincu dedans, ou réapparu dedans : personne n'a passé la porte)
      passed ||= alive && since > 0.5;
      if (here) {
        this.inside.add(id);
      } else {
        this.inside.delete(id);
      }
    }
    if (passed && this.started && this.rest <= 0) {
      this.rest = REST;
      const [x, , z] = CHIME.at;
      this.ring({ x, z });
    }
    this.started = true;
  }
}
