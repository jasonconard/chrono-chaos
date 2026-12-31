import { facesDoor } from "../sim/doors";
import { type Guard, suspect } from "../sim/guard";
import { KARAOKE } from "../sim/karaoke";
import { KARAOKE_WATCH } from "../sim/karaoke-watch";
import type { Player } from "../sim/player";
import { NOISES } from "../sim/watch";
import {
  type PlayerInput,
  type World,
  createWorld,
  restart,
  stepWorld,
} from "../sim/world";

/** Vers où l'on veut aller sur le plan, de -1 à 1, et si l'on se baisse */
export interface Wish {
  readonly x: number;
  readonly z: number;
  readonly low: boolean;
}

/** Au fond du passage entre la salle de jeux et les restaurants, hors de vue (m) */
const START = { x: -2.4, y: 0, z: -18 };

/** Deux gardes de la troupe à Karaoké-chō, et vous, qu'ils touchent sans vous vaincre */
export class WatchTrial {
  readonly world: World = createWorld(KARAOKE, {
    bots: ["bruno", "victoria"],
    rules: { time: Infinity, kits: false },
    watch: KARAOKE_WATCH,
  });
  /** Combien de fois on a été touché */
  hits = 0;
  private pressed = false;
  private readonly input: PlayerInput = {
    ...{ moveX: 0, moveY: 0, yaw: Math.PI, pitch: 0, jump: false },
    ...{ fire: false, reload: false, crouch: false, use: false },
  };

  constructor() {
    this.restart();
  }

  get me(): Player {
    return this.world.me.body;
  }

  get guards(): readonly Guard[] {
    return this.world.watch!.guards;
  }

  restart(): void {
    restart(this.world);
    Object.assign(this.me, START);
    this.input.yaw = Math.PI;
    this.hits = 0;
    this.pressed = false;
    this.guards.forEach(({ fighter }) => (fighter.strength = 0));
  }

  step(dt: number, { x, z, low }: Wish): void {
    const { input, me, world } = this;
    const pace = Math.min(1, Math.hypot(x, z));
    if (pace > 0.05) {
      input.yaw = Math.atan2(-x, -z);
    }
    input.moveY = pace > 0.05 ? pace : 0;
    // (un appui bref baisse, un autre relève)
    this.pressed = !this.pressed && low !== (me.stance.mode === "crouch");
    input.crouch = this.pressed;
    input.use = pace > 0.05 && facesDoor(world.doors, me, { x, z });
    stepWorld(world, input, dt, (event) => {
      this.hits += event.type === "hurt" && event.who === world.me ? 1 : 0;
    });
  }

  /** Un objet tombe là, au même étage que vous */
  drop(x: number, z: number): void {
    const { y } = this.me;
    this.world.watch!.noises.push({ x, y, z, reach: NOISES.thrown });
  }

  /** Où ce garde vous croit ; nul s'il ne pense pas à vous */
  ghost(guard: Guard) {
    return suspect(guard, this.world.nav);
  }

  /** De combien il se trompe (m) ; nul s'il ne pense pas à vous */
  error(guard: Guard): number | null {
    const ghost = this.ghost(guard);
    return ghost && Math.hypot(ghost.x - this.me.x, ghost.z - this.me.z);
  }
}
