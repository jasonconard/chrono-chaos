import type { Actions } from "../input/actions";
import { clampPitch, eyeOf } from "../sim/player";
import { vaulting } from "../sim/stance";
import { PlayerInput, World, WorldEvent, stepWorld } from "../sim/world";

const HOLDS = ["crouch", "cover", "fire"] as const;

type Advance = (
  input: PlayerInput,
  step: number,
  emit: (event: WorldEvent) => void,
) => void;

export interface View {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  roll: number;
}

/**
 * Le joueur de cet écran. Le corps avance à pas fixe et s'affiche interpolé ; le
 * regard suit la main à chaque image, sans ce retard.
 */
export class LocalPlayer {
  private readonly before = { x: 0, y: 0, z: 0 };
  private readonly out: View = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0 };
  private readonly input: PlayerInput;
  private readonly eye = { x: 0, y: 0, z: 0 };
  /** Boutons tenus, et ceux appuyés depuis le dernier pas */
  private readonly held = { crouch: false, cover: false, fire: false };
  private readonly pressed = { crouch: false, cover: false, fire: false };

  constructor(
    private readonly world: World,
    private readonly emit: (event: WorldEvent) => void,
    /** En ligne, la partie remplace le pas de simulation */
    private readonly advance: Advance = (input, step, emit) =>
      stepWorld(world, input, step, emit),
  ) {
    this.input = {
      ...{ moveX: 0, moveY: 0, pitch: 0, yaw: world.me.body.yaw },
      ...{ jump: false, fire: false, reload: false, swap: false },
    };
    this.remember();
  }

  /** À chaque image. `slow` : aide à la visée, 1 pour aucune */
  look(actions: Readonly<Actions>, slow = 1): void {
    const { input } = this;
    // (à terre, le regard ne bouge plus)
    if (!this.world.me.alive) {
      input.jump = input.reload = input.swap = false;
      for (const key of HOLDS) {
        input[key] = this.held[key] = this.pressed[key] = false;
      }
      return;
    }
    input.moveX = actions.moveX;
    input.moveY = actions.moveY;
    input.yaw += actions.yaw * slow;
    input.pitch = clampPitch(input.pitch + actions.pitch * slow);
    // (retenus jusqu'au prochain pas de simulation)
    for (const key of HOLDS) {
      this.held[key] = actions[key];
      this.pressed[key] ||= actions[key];
      input[key] = this.pressed[key];
    }
    input.jump ||= actions.jump;
    input.reload ||= actions.reload;
    input.swap ||= actions.switchWeapon;
  }

  /** Au prochain pas, détend son arme sans tirer */
  lower(): void {
    this.input.reload ||= this.world.me.weapon.drawn > 0;
  }

  /** À chaque pas fixe */
  tick(step: number): void {
    this.remember();
    const { input } = this;
    const { me } = this.world;
    const { alive } = me;
    this.advance(input, step, this.emit);
    if (!alive && me.alive) {
      this.wake();
    }
    input.jump = input.reload = input.swap = false;
    for (const key of HOLDS) {
      this.pressed[key] = false;
      input[key] = this.held[key];
    }
  }

  /** L'œil, à la fraction `alpha` du pas en cours. L'objet rendu est réutilisé. */
  view(alpha: number): Readonly<View> {
    const { before, out, input } = this;
    const { body } = this.world.me;
    const eye = eyeOf(body, this.eye);
    out.x = before.x + (eye.x - before.x) * alpha;
    out.y = before.y + (eye.y - before.y) * alpha;
    out.z = before.z + (eye.z - before.z) * alpha;
    out.yaw = input.yaw;
    out.pitch = input.pitch;
    out.roll = 0.14 * vaulting(body.stance);
    const { alive, since } = this.world.me;
    if (!alive) {
      // On tombe sur le côté, avec un petit rebond
      const t = Math.min(1, since / 0.55);
      const k = t * t - 0.12 * Math.sin(Math.min(1, since / 0.8) * Math.PI) * t;
      out.y += (body.y + 0.3 - out.y) * k;
      out.roll = 1.25 * k;
      out.pitch *= 1 - k;
    }
    return out;
  }

  /** Reprend la place et le regard donnés par la simulation */
  wake(): void {
    this.input.yaw = this.world.me.body.yaw;
    this.input.pitch = 0;
    this.remember();
  }

  private remember(): void {
    eyeOf(this.world.me.body, this.before);
  }
}
