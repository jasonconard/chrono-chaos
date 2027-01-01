import type { Actions } from "../input/actions";
import { type Player, clampPitch, eyeOf } from "../sim/player";
import { vaulting } from "../sim/stance";
import type { Ray } from "../sim/ray";
import { createRng } from "../sim/rng";
import { PlayerInput, World, WorldEvent, stepWorld } from "../sim/world";
import { SCREEN, lensOf, screenOf } from "../sim/screens";
import { holdAim } from "../sim/turret";
import { FIGHT } from "../sim/fighter";
import { AimKick } from "./aim-kick";
import { Breath } from "./breath";
import { Scoping } from "./scoping";

const HOLDS = ["crouch", "cover", "fire"] as const;

/** Le regard tourne plus vite que cela : c'est la main, pas un tremblement (rad/s) */
const TREMBLE = 0.05;

/** Touché en tendant une arme : de combien le viseur bouge (rad) */
const JOLT = { up: 0.03, side: 0.022 } as const;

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
  /** De combien sa posture baisse ses yeux (m) */
  drop: number;
}

/**
 * Le joueur de cet écran. Le corps avance à pas fixe et s'affiche interpolé ; le
 * regard suit la main à chaque image, sans ce retard.
 */
export class LocalPlayer {
  private readonly before = { x: 0, y: 0, z: 0, drop: 0 };
  private readonly out: View = {
    ...{ x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, drop: 0 },
  };
  private readonly input: PlayerInput;
  private readonly kick = new AimKick();
  private readonly breath = new Breath();
  private readonly scoping = new Scoping();
  private readonly rng = createRng(7);
  private readonly eye = { x: 0, y: 0, z: 0 };
  /** Devant un ordinateur, il garde ses yeux : au casque, la caméra a son propre écran */
  stays = false;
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
    const { yaw, pitch } = world.me.body;
    this.input = {
      ...{ moveX: 0, moveY: 0, yaw, pitch },
      ...{ jump: false, fire: false, reload: false, swap: false, use: false },
    };
    this.remember();
  }

  /** À chaque image, de durée `dt`. `slow` : aide à la visée, 1 pour aucune */
  look(actions: Readonly<Actions>, slow = 1, dt = 0): void {
    const { input } = this;
    // (à terre, le regard ne bouge plus)
    if (!this.world.me.alive) {
      input.jump = input.reload = input.swap = input.use = false;
      for (const key of HOLDS) {
        input[key] = this.held[key] = this.pressed[key] = false;
      }
      return;
    }
    input.moveX = actions.moveX;
    input.moveY = actions.moveY;
    const yaw = actions.yaw * slow;
    const pitch = actions.pitch * slow;
    const { weapon, body } = this.world.me;
    const low = body.stance.mode === "crouch" || body.stance.hidden;
    const aimed = weapon.def.scope ? weapon.drawn : 0;
    const drift = this.scoping.step(dt, aimed, low);
    input.yaw += yaw + this.kick.yaw.step(dt, yaw) + drift.yaw;
    input.pitch = clampPitch(
      input.pitch +
        pitch +
        this.kick.pitch.step(dt, pitch) +
        this.sway(actions, dt) +
        drift.pitch,
    );
    const { turret } = this.world;
    if (turret?.by === this.world.me) {
      holdAim(turret, input);
    }
    const screen = screenOf(this.world, this.world.me);
    if (screen) {
      const { cameras } = this.world.works!;
      holdAim(cameras[screen.cam]!.spot, input, SCREEN);
    }
    // (retenus jusqu'au prochain pas de simulation)
    for (const key of HOLDS) {
      this.held[key] = actions[key];
      this.pressed[key] ||= actions[key];
      input[key] = this.pressed[key];
    }
    input.jump ||= actions.jump;
    input.reload ||= actions.reload;
    input.swap ||= actions.switchWeapon;
    input.use ||= actions.use;
  }

  /** Son cap (rad) ; un téléporteur ou un retour en jeu a pu le changer */
  heading(): number {
    return this.input.yaw;
  }

  /** Il regarde là, sans tremblement : c'est sa tête, dans un casque */
  face(yaw: number, pitch: number): void {
    this.input.yaw = yaw;
    this.input.pitch = clampPitch(pitch);
  }

  /** Son arme pointe là, où qu'il regarde ; nul : elle suit ses yeux. `pull` : la corde */
  point(aim: Ray | null, pull: number | null = null): void {
    this.input.aim = aim;
    this.input.pull = pull;
  }

  /** Déplace son corps entre deux pas de simulation, sans que l'image le rattrape */
  shift(move: (body: Player) => void): void {
    const { body } = this.world.me;
    const { x, z } = body;
    move(body);
    this.before.x += body.x - x;
    this.before.z += body.z - z;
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
    const { alive, body } = me;
    this.advance(input, step, this.feel);
    // (relevé, ou replacé pour une nouvelle manche)
    if ((!alive && me.alive) || me.body !== body) {
      this.wake();
    }
    input.jump = input.reload = input.swap = input.use = false;
    for (const key of HOLDS) {
      this.pressed[key] = false;
      input[key] = this.held[key];
    }
  }

  /** L'œil, à la fraction `alpha` du pas en cours. L'objet rendu est réutilisé. */
  view(alpha: number): Readonly<View> {
    const { before, out, input } = this;
    const { body } = this.world.me;
    const eye = this.lens() ?? eyeOf(body, this.eye);
    out.x = before.x + (eye.x - before.x) * alpha;
    out.y = before.y + (eye.y - before.y) * alpha;
    out.z = before.z + (eye.z - before.z) * alpha;
    out.drop = before.drop + (body.stance.drop - before.drop) * alpha;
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
    this.kick.clear();
    this.remember();
  }

  /** Rien en cours : le viseur suit sa respiration */
  private sway(actions: Readonly<Actions>, dt: number): number {
    const { moveX, moveY, yaw, pitch, fire } = actions;
    const { health, body } = this.world.me;
    const busy =
      fire ||
      Math.hypot(moveX, moveY) > 0.05 ||
      Math.hypot(yaw, pitch) > TREMBLE * dt ||
      !body.grounded;
    return this.breath.step(dt, busy, health <= FIGHT.low);
  }

  /** Son tir ou un coup reçu bouge le viseur, puis l'événement suit son chemin */
  private readonly feel = (event: WorldEvent): void => {
    const { me } = this.world;
    const { def, drawn } = me.weapon;
    if (event.type === "shot" && event.by === me) {
      this.kick.pitch.push(def.kick ?? 0);
    } else if (event.type === "hurt" && event.who === me) {
      // (ce qu'il tend reste tendu : il perd seulement un peu sa visée)
      if (!event.dead && (def.charge || def.scope) && drawn > 0) {
        this.kick.pitch.push(JOLT.up);
        this.kick.yaw.push(this.rng() < 0.5 ? -JOLT.side : JOLT.side);
      }
    }
    if (event.type === "watch" && event.who === me) {
      // (à l'écran d'une caméra, ou de retour devant l'ordinateur)
      const screen = screenOf(this.world, me);
      this.input.yaw = screen?.yaw ?? me.body.yaw;
      this.input.pitch = screen?.pitch ?? 0;
      this.kick.clear();
      this.remember();
    }
    if (event.type === "warp" && event.who === me) {
      // (il regarde vers la sortie, et la vue y est d'un coup)
      this.input.yaw = me.body.yaw;
      this.remember();
    }
    this.emit(event);
  };

  private lens(): Ray | null {
    return this.stays ? null : lensOf(this.world, this.world.me);
  }

  private remember(): void {
    const { me } = this.world;
    const { x, y, z } = this.lens() ?? eyeOf(me.body, this.before);
    const { drop } = me.body.stance;
    Object.assign(this.before, { x, y, z, drop });
  }
}
