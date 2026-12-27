import type { Fighter } from "./fighter";
import type { MoveInput, Player } from "./player";
import { standUp } from "./stance";
import { Weapon, WeaponDef, createWeapon } from "./weapon";
import type { World } from "./world";

/** Où s'assoit le servant, et vers où regarde le canon au repos */
export interface TurretSpot {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly yaw: number;
  /** Le pivot du canon, pour l'image */
  readonly gun: readonly [x: number, y: number, z: number];
}

/** Une mitrailleuse fixe. Une seule place, et un canon qui chauffe. */
export interface Turret extends TurretSpot, Gun {
  /** Allumée : sans fil, ou quand son déclencheur la commande */
  live: boolean;
}

/** L'arme d'un poste où l'on s'assoit : une tourelle, ou les caméras d'un ordinateur */
export interface Gun {
  by: Fighter | null;
  /** Ses balles comptent ce qu'elle peut encore tirer avant de surchauffer */
  readonly weapon: Weapon;
  /** L'arme du servant, le temps qu'il est assis */
  own: Weapon | null;
  /** Temps depuis le dernier tir (s), et fraction de tir déjà refroidie */
  rest: number;
  cooled: number;
}

export const TURRET = {
  /** De chaque côté, puis vers le bas et vers le haut (rad) */
  arc: Math.PI / 3,
  down: 0.6,
  up: 0.35,
  /** D'où on l'atteint (m) */
  reach: 1.3,
  /** Elle refroidit après ce repos (s), de tant de tirs par seconde */
  calm: 0.5,
  cool: 14,
} as const;

/** Assez de balles pour ne jamais manquer : seule la chaleur l'arrête */
const PLENTY = 999;

/** Elle se voit et s'entend comme la mitrailleuse à canons rotatifs */
export const TURRET_GUN: WeaponDef = {
  ...{ id: "minigun", hold: "rifle", damage: 20, interval: 0.08 },
  ...{ magazine: 55, spare: PLENTY, reload: 3, range: 90 },
  ...{ fades: [28, 70], kick: 0.004 },
};

export const createTurret = (spot: TurretSpot | undefined): Turret | null =>
  spot
    ? {
        ...{ ...spot, by: null, own: null, rest: 0, cooled: 0, live: true },
        weapon: createWeapon(TURRET_GUN),
      }
    : null;

type Post = Pick<World, "turret">;

export const manning = ({ turret }: Post, who: Fighter): boolean =>
  turret !== null && turret.by === who;

/** Il peut s'y installer d'ici */
export const turretNear = ({ turret }: Post, who: Fighter): boolean =>
  turret !== null &&
  turret.live &&
  turret.by === null &&
  who.alive &&
  !who.sick &&
  !who.feral &&
  Math.abs(who.body.y - turret.y) < 0.6 &&
  Math.hypot(who.body.x - turret.x, who.body.z - turret.z) < TURRET.reach;

/** Il passe son arme pour celle du poste */
export function take(gun: Gun, who: Fighter): void {
  gun.by = who;
  gun.own = who.weapon;
  // (l'arme rangée se détend)
  who.weapon.drawn = who.weapon.reloading = 0;
  gun.weapon.wait = Math.max(gun.weapon.wait, 0.35);
  who.weapon = gun.weapon;
  standUp(who.body.stance);
}

/** Rend son arme à celui qui tenait ce poste */
export function release(gun: Gun): void {
  if (gun.by?.weapon === gun.weapon && gun.own) {
    gun.by.weapon = gun.own;
  }
  gun.by = gun.own = null;
}

export function mount(turret: Turret, who: Fighter): void {
  take(turret, who);
  sit(turret, who.body);
}

/** Rend son arme au servant ; vrai s'il y en avait un */
export function dismount(turret: Turret | null, who?: Fighter): boolean {
  if (!turret?.by || (who && turret.by !== who)) {
    return false;
  }
  release(turret);
  return true;
}

/** Son servant est tombé : la place se libère */
export function vacate(turret: Turret | null): void {
  if (turret?.by && !turret.by.alive) {
    release(turret);
  }
}

/** Retient le regard dans son arc, sur place : la main ne force pas la butée */
export function holdAim(
  { yaw }: Pick<Turret, "yaw">,
  input: Pick<MoveInput, "yaw" | "pitch">,
  { arc, up, down }: Record<"arc" | "up" | "down", number> = TURRET,
): void {
  const off = input.yaw - yaw;
  const turned = off - Math.PI * 2 * Math.round(off / (Math.PI * 2));
  input.yaw -= turned - Math.min(arc, Math.max(-arc, turned));
  input.pitch = Math.min(up, Math.max(-down, input.pitch));
}

/** Assis : il ne fait plus que viser et tirer */
export function pinInput(turret: Turret, input: MoveInput): void {
  input.moveX = input.moveY = 0;
  input.jump = input.crouch = input.cover = false;
  input.roll = 0;
  holdAim(turret, input);
}

export function sit(
  { x, y, z }: Pick<TurretSpot, "x" | "y" | "z">,
  body: Player,
): void {
  Object.assign(body, { x, y, z, vx: 0, vy: 0, vz: 0 });
  body.grounded = true;
  body.flung = false;
}

export function stepTurret(turret: Gun | null, dt: number): void {
  if (!turret) {
    return;
  }
  const { weapon, by } = turret;
  weapon.spare = PLENTY;
  turret.rest = weapon.wait > 0 ? 0 : turret.rest + dt;
  if (!by) {
    // (personne : ce qui était bloqué finit de refroidir)
    weapon.wait = Math.max(0, weapon.wait - dt);
    if (weapon.reloading > 0 && (weapon.reloading -= dt) <= 0) {
      weapon.reloading = 0;
      weapon.ammo = weapon.def.magazine;
    }
  }
  if (turret.rest > TURRET.calm && weapon.reloading === 0) {
    turret.cooled += TURRET.cool * dt;
    const whole = Math.floor(turret.cooled);
    turret.cooled -= whole;
    weapon.ammo = Math.min(weapon.def.magazine, weapon.ammo + whole);
  }
}

/** De 0, froide, à 1 : elle se bloque */
export const heatOf = ({ weapon: { ammo, def, reloading } }: Gun): number =>
  reloading > 0 ? 1 : 1 - ammo / def.magazine;
