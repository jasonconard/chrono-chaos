import { type Quaternion, Vector3 } from "three/webgpu";
import type { LocalPlayer } from "../game/local-player";
import { eyeOf } from "../sim/player";
import type { Ray } from "../sim/ray";
import { SCREEN, lensOf, screenOf } from "../sim/screens";
import { holdAim, manning } from "../sim/turret";
import type { World } from "../sim/world";
import { headingOf } from "./footing";

/** Ce que la main tourne, la caméra le tourne un peu plus : on balaie sans se tordre le bras */
const GAIN = 1.4;
/** Du pivot au bout du canon (m) */
const BARREL = 1.45;
/** Il regardait ailleurs en s'asseyant : la pièce se tourne vers son poste (rad) */
export const ASIDE = 1;

const wrap = (a: number) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

export type Post = "turret" | "screen";

/**
 * Assis à un poste, au casque : la main droite vise, et la tête regarde où elle veut. À la
 * tourelle, le canon suit la manette ; devant l'ordinateur, la caméra suit ses mouvements.
 */
export class Seat {
  /** Où il est assis ; nul : debout */
  post: Post | null = null;
  /** D'où part le tir de la tourelle, et vers où ; nul ailleurs */
  ray: Ray | null = null;
  /** Le bout du canon : la traînée des balles en part */
  readonly mouth = new Vector3();
  private cam: number | null = null;
  private readonly aim = { yaw: 0, pitch: 0 };
  private readonly last = { yaw: 0, pitch: 0 };
  private readonly way = new Vector3();
  private readonly eye = { x: 0, y: 0, z: 0 };

  constructor(
    private readonly world: World,
    private readonly player: Pick<LocalPlayer, "face">,
  ) {}

  /** Là où regarde son poste (rad) */
  get front(): number {
    const { world } = this;
    return this.post === "turret"
      ? world.turret!.yaw
      : (screenOf(world, world.me)?.spot.yaw ?? 0);
  }

  /** S'est-il assis, ou levé ? À relire avant chaque image */
  find(): Post | null {
    const { world } = this;
    const { me } = world;
    this.post = manning(world, me)
      ? "turret"
      : screenOf(world, me)
        ? "screen"
        : null;
    if (!this.post) {
      this.ray = this.cam = null;
    }
    return this.post;
  }

  /** La main droite pointe là, dans une pièce tournée de `turned` */
  point(hand: Quaternion, turned: number, held: boolean): void {
    const { yaw, pitch } = headingOf(hand);
    if (this.post === "turret") {
      this.gun(held ? null : { yaw: yaw + turned, pitch });
    } else if (this.post === "screen") {
      this.camera({ yaw, pitch }, held);
    }
    this.player.face(this.aim.yaw, this.aim.pitch);
  }

  /** `to` nul : un menu est ouvert, le canon ne bouge plus */
  private gun(to: { yaw: number; pitch: number } | null): void {
    const { aim, world, way, eye, mouth } = this;
    const turret = world.turret!;
    if (to) {
      Object.assign(aim, to);
    } else if (!this.ray) {
      Object.assign(aim, { yaw: turret.yaw, pitch: 0 });
    }
    holdAim(turret, aim);
    const flat = Math.cos(aim.pitch);
    way.set(
      ...([-Math.sin(aim.yaw) * flat, Math.sin(aim.pitch)] as const),
      -Math.cos(aim.yaw) * flat,
    );
    mouth.set(...turret.gun).addScaledVector(way, BARREL);
    // (des yeux, comme hors du casque : du canon, le muret d'en face arrêterait tout)
    const { x, y, z } = eyeOf(world.me.body, eye);
    this.ray = { x, y, z, dx: way.x, dy: way.y, dz: way.z };
  }

  private camera(hand: { yaw: number; pitch: number }, held: boolean): void {
    const { aim, last, world } = this;
    const screen = screenOf(world, world.me)!;
    if (this.cam !== screen.cam) {
      // (une autre caméra : elle commence droit devant elle)
      this.cam = screen.cam;
      Object.assign(aim, { yaw: screen.yaw, pitch: screen.pitch });
    } else if (!held) {
      aim.yaw += wrap(hand.yaw - last.yaw) * GAIN;
      aim.pitch += (hand.pitch - last.pitch) * GAIN;
    }
    Object.assign(last, hand);
    holdAim(world.works!.cameras[screen.cam]!.spot, aim, SCREEN);
  }

  /** Ce que voit sa caméra ; nul s'il n'en regarde aucune */
  lens(): Ray | null {
    return this.post === "screen" ? lensOf(this.world, this.world.me) : null;
  }
}
