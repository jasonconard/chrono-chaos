import type { Foothold } from "../craft/landing";
import { fits } from "../craft/landing";
import { levelOf } from "../craft/sight";
import type { Actions } from "../input/actions";
import { FixedLoop } from "../sim/fixed-loop";
import {
  type MoveInput,
  clampPitch,
  createPlayer,
  eyeOf,
  stepPlayer,
} from "../sim/player";
import type { Block, Room } from "../sim/room";
import { vaulting } from "../sim/stance";
import { WATER, hamper, soak } from "../sim/water";

/** Où l'on se tient, et ce qu'on regarde : dans le monde du jeu */
export interface Pose extends Foothold {
  readonly yaw: number;
  readonly pitch: number;
}

/** Ce qui porte et arrête le visiteur */
export interface Ground {
  readonly blocks: readonly Block[];
  readonly waters?: Room["waters"];
  /** Où se tenir au plus près de là ; nul : nulle part */
  refuge(x: number, z: number, level: number): Foothold | null;
}

export interface Eye {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  roll: number;
}

/** Tombé de si bas, il n'y a plus de sol en dessous (m) */
const LOST = 12;

/** Le corps de qui visite sa carte : celui du jeu, sans arme ni partie */
export class Walker {
  private body;
  /** Le dernier endroit où il avait pied */
  private safe: Foothold;
  private readonly input: MoveInput;
  private readonly before = { x: 0, y: 0, z: 0 };
  private readonly now = { x: 0, y: 0, z: 0 };
  private readonly out: Eye;
  private readonly loop = new FixedLoop((step) => this.tick(step));
  /** Demandé depuis le dernier pas : un appui bref ne se perd pas */
  private ducked = false;

  constructor(
    private ground: Ground,
    { x, y, z, yaw, pitch }: Pose,
  ) {
    this.body = createPlayer({ x, y, z, yaw });
    this.safe = { x, y, z };
    this.input = {
      ...{ moveX: 0, moveY: 0, yaw, pitch },
      ...{ jump: false, crouch: false },
    };
    this.out = { x, y, z, yaw, pitch, roll: 0 };
    this.settle(ground);
    this.remember();
  }

  get pose(): Pose {
    const { x, y, z } = this.body;
    const { yaw, pitch } = this.input;
    return { x, y, z, yaw, pitch };
  }

  get grounded(): boolean {
    return this.body.grounded;
  }

  /** À chaque image */
  look(actions: Readonly<Actions>): void {
    const { input } = this;
    input.moveX = actions.moveX;
    input.moveY = actions.moveY;
    input.yaw += actions.yaw;
    input.pitch = clampPitch(input.pitch + actions.pitch);
    input.jump ||= actions.jump;
    this.ducked ||= actions.crouch;
    input.crouch = this.ducked;
  }

  /** Avance d'autant (s) ; rend l'œil. L'objet rendu est réutilisé. */
  advance(elapsed: number): Readonly<Eye> {
    const alpha = this.loop.advance(elapsed);
    const { before, now, out, input } = this;
    eyeOf(this.body, now);
    out.x = before.x + (now.x - before.x) * alpha;
    out.y = before.y + (now.y - before.y) * alpha;
    out.z = before.z + (now.z - before.z) * alpha;
    out.yaw = input.yaw;
    out.pitch = input.pitch;
    out.roll = 0.14 * vaulting(this.body.stance);
    return out;
  }

  /** Toute la carte s'est décalée d'autant dans le monde : lui avec */
  shift(x: number, z: number): void {
    this.body.x += x;
    this.body.z += z;
    this.safe = at(this.body);
    this.remember();
  }

  /** La carte a changé : ce qui vient d'arriver sur lui le pousse à côté */
  settle(ground: Ground): void {
    this.ground = ground;
    if (!fits(ground.blocks, this.body)) {
      this.move(this.body);
    }
  }

  private tick(step: number): void {
    this.remember();
    const { body, input, safe } = this;
    Object.assign(body, { pace: 1, laden: false });
    hamper(body);
    stepPlayer(body, input, this.ground.blocks, step);
    input.jump = this.ducked = false;
    if (soak(this.ground, body) > WATER.drown) {
      this.move(safe);
    } else if (body.grounded) {
      this.safe = body.y === safe.y && !body.vx && !body.vz ? safe : at(body);
    } else if (body.y < safe.y - LOST) {
      this.move(safe);
    }
  }

  /** Au plus près de là, debout, sans élan */
  private move({ x, y, z }: Foothold): void {
    const free = this.ground.refuge(x, z, levelOf(y));
    if (free) {
      this.body = createPlayer({ ...free, yaw: this.input.yaw });
      this.safe = free;
      this.remember();
    }
  }

  private remember(): void {
    eyeOf(this.body, this.before);
  }
}

const at = ({ x, y, z }: Foothold): Foothold => ({ x, y, z });
