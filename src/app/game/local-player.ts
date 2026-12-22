import type { Actions } from "../input/actions";
import { clampPitch, eyeHeight } from "../sim/player";
import { PlayerInput, World, WorldEvent, stepWorld } from "../sim/world";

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
  private readonly before = { x: 0, y: 0, z: 0 };
  private readonly out: View = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 };
  private readonly input: PlayerInput;

  constructor(
    private readonly world: World,
    private readonly emit: (event: WorldEvent) => void,
  ) {
    this.input = {
      ...{ moveX: 0, moveY: 0, pitch: 0, yaw: world.player.yaw },
      ...{ jump: false, fire: false, reload: false },
    };
    this.remember();
  }

  /** À chaque image. `slow` : aide à la visée, 1 pour aucune */
  look(actions: Readonly<Actions>, slow = 1): void {
    const { input } = this;
    input.moveX = actions.moveX;
    input.moveY = actions.moveY;
    input.yaw += actions.yaw * slow;
    input.pitch = clampPitch(input.pitch + actions.pitch * slow);
    // (retenus jusqu'au prochain pas de simulation)
    input.jump ||= actions.jump;
    input.fire ||= actions.fire;
    input.reload ||= actions.reload;
  }

  /** À chaque pas fixe */
  tick(step: number): void {
    this.remember();
    const { input } = this;
    stepWorld(this.world, input, step, this.emit);
    input.jump = input.fire = input.reload = false;
  }

  /** L'œil, à la fraction `alpha` du pas en cours. L'objet rendu est réutilisé. */
  view(alpha: number): Readonly<View> {
    const { before, out, input } = this;
    const body = this.world.player;
    out.x = before.x + (body.x - before.x) * alpha;
    out.y = before.y + (eyeHeight(body) - before.y) * alpha;
    out.z = before.z + (body.z - before.z) * alpha;
    out.yaw = input.yaw;
    out.pitch = input.pitch;
    return out;
  }

  private remember(): void {
    const { player } = this.world;
    this.before.x = player.x;
    this.before.y = eyeHeight(player);
    this.before.z = player.z;
  }
}
