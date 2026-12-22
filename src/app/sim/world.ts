import {
  MoveInput,
  Player,
  createPlayer,
  eyeHeight,
  stepPlayer,
} from "./player";
import { Hit, castRay } from "./ray";
import type { Room } from "./room";
import { TARGET, Target, createTarget, hitTarget, stepTarget } from "./targets";
import { REVOLVER, Weapon, createWeapon, stepWeapon } from "./weapon";

/** Tout ce qu'un joueur peut demander pour un pas */
export interface PlayerInput extends MoveInput {
  fire: boolean;
  reload: boolean;
}

export interface World {
  readonly room: Room;
  readonly player: Player;
  readonly weapon: Weapon;
  readonly targets: readonly Target[];
  /** Cibles abattues */
  downs: number;
}

/** Ce qui se voit ou s'entend. Le rendu et le son écoutent, sans rien décider. */
export type WorldEvent =
  | { type: "shot"; hit: Hit | null; down: boolean }
  | { type: "reload" }
  | { type: "loaded" };

export const createWorld = (room: Room): World => ({
  room,
  player: createPlayer(room.spawn),
  weapon: createWeapon(REVOLVER),
  targets: room.targets.map(createTarget),
  downs: 0,
});

export function stepWorld(
  world: World,
  input: PlayerInput,
  dt: number,
  emit: (event: WorldEvent) => void,
): void {
  const { room, player, weapon, targets } = world;
  for (const target of targets) {
    stepTarget(target, dt);
  }
  stepPlayer(player, input, room.blocks, dt);
  for (const target of targets) {
    keepOut(player, target);
  }
  const event = stepWeapon(weapon, input.fire, input.reload, dt);
  if (event === "shot") {
    emit(shoot(world));
  } else if (event) {
    emit({ type: event });
  }
}

function shoot(world: World): WorldEvent {
  const { room, player, weapon, targets } = world;
  const { yaw, pitch } = player;
  const ray = {
    x: player.x,
    y: eyeHeight(player),
    z: player.z,
    dx: -Math.sin(yaw) * Math.cos(pitch),
    dy: Math.sin(pitch),
    dz: -Math.cos(yaw) * Math.cos(pitch),
  };
  const { range, damage } = weapon.def;
  const hit = castRay(ray, room.blocks, targets, range);
  const down = hit?.target != null && hitTarget(hit.target, damage, hit.bull);
  world.downs += down ? 1 : 0;
  return { type: "shot", hit, down };
}

/** Une cible repousse le joueur, même quand elle avance sur lui */
function keepOut(player: Player, target: Target): void {
  const dx = player.x - target.x;
  const dz = player.z - target.z;
  const gap = Math.hypot(dx, dz);
  const reach = TARGET.body + 0.35;
  const level = Math.abs(player.y - target.y) < TARGET.center;
  if (target.up && level && gap < reach && gap > 1e-6) {
    player.x = target.x + (dx / gap) * reach;
    player.z = target.z + (dz / gap) * reach;
  }
}
