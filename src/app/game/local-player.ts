import type { Actions } from "../input/actions";
import {
  PlayerInput,
  clampPitch,
  createPlayer,
  eyeHeight,
  stepPlayer,
} from "../sim/player";
import type { Room } from "../sim/room";

export interface View {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
}

/**
 * Le joueur de cet écran. Le corps avance à pas fixe et s'affiche interpolé ; le
 * regard suit la main à chaque image, sans ce retard.
 */
export class LocalPlayer {
  private readonly body;
  private readonly before = { x: 0, y: 0, z: 0 };
  private readonly out: View = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 };
  private readonly input: PlayerInput;

  constructor(private readonly room: Room) {
    this.body = createPlayer(room.spawn);
    this.input = {
      ...{ moveX: 0, moveY: 0, pitch: 0, jump: false },
      yaw: room.spawn.yaw,
    };
    this.remember();
  }

  /** À chaque image */
  look(actions: Readonly<Actions>): void {
    const { input } = this;
    input.moveX = actions.moveX;
    input.moveY = actions.moveY;
    input.yaw += actions.yaw;
    input.pitch = clampPitch(input.pitch + actions.pitch);
    input.jump ||= actions.jump;
  }

  /** À chaque pas fixe */
  tick(step: number): void {
    this.remember();
    stepPlayer(this.body, this.input, this.room.blocks, step);
    this.input.jump = false;
  }

  /** L'œil, à la fraction `alpha` du pas en cours. L'objet rendu est réutilisé. */
  view(alpha: number): Readonly<View> {
    const { body, before, out, input } = this;
    out.x = before.x + (body.x - before.x) * alpha;
    out.y = before.y + (eyeHeight(body) - before.y) * alpha;
    out.z = before.z + (body.z - before.z) * alpha;
    out.yaw = input.yaw;
    out.pitch = input.pitch;
    return out;
  }

  private remember(): void {
    this.before.x = this.body.x;
    this.before.y = eyeHeight(this.body);
    this.before.z = this.body.z;
  }
}
