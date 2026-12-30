import { hidden } from "../sim/boosts";
import type { Fighter } from "../sim/fighter";
import { allied } from "../sim/score";
import { WARD } from "../sim/wards";
import type { World, WorldEvent } from "../sim/world";

export const RADAR = {
  /** Ce que montre le cadran, du centre au bord (m) */
  range: 30,
  /** On entend courir jusque-là, et claquer une corde ou siffler une lame (m) */
  ...{ steps: 14, quiet: 12 },
  /** Accroupi, on va moins vite : pas un bruit (m/s) */
  hush: 4,
  /** Un point s'efface en ce temps (s) */
  fade: 1.6,
  /** Au-dessus ou au-dessous : un autre étage (m) */
  floor: 2.2,
} as const;

/** Un point du cadran. Réutilisé d'une image à l'autre. */
export interface Blip {
  kind: "foe" | "ally" | "goal";
  /** De -1 à 1 : à droite, et devant */
  x: number;
  y: number;
  /** De 1, tout frais, à 0 */
  force: number;
  /** Un étage plus haut, le même, ou plus bas */
  level: -1 | 0 | 1;
}

interface Noise {
  x: number;
  y: number;
  z: number;
  /** Depuis quand (s) ; infini : rien entendu */
  age: number;
}

interface Place {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/**
 * Qui l'on entend autour de soi : un adversaire n'apparaît que s'il tire ou court tout
 * près, là où il était à ce moment. Les siens et l'objectif se voient toujours.
 */
export class Radar {
  private readonly noises = new Map<number, Noise>();
  private readonly loud = new Map<number, number>();
  private readonly pool: Blip[] = [];
  private readonly shown: Blip[] = [];

  /** Un bruit : sa portée attend le prochain pas, qui sait où l'on est */
  hear(event: WorldEvent): void {
    switch (event.type) {
      case "shot":
        return this.note(
          event.by,
          event.by.weapon.def.melee ? RADAR.quiet : RADAR.range,
        );
      case "howl":
        return this.note(event.by, RADAR.range);
      case "loose":
      case "claw":
      case "spit":
      case "nip":
        return this.note(event.by, RADAR.quiet);
    }
  }

  clear(): void {
    this.noises.clear();
    this.loud.clear();
  }

  /** Ce que montre le cadran de `me` ; valable jusqu'au prochain appel */
  step(world: World, me: Fighter, dt: number): readonly Blip[] {
    this.shown.length = 0;
    this.goals(world, me);
    for (const who of world.fighters) {
      if (who !== me && who.alive) {
        this.look(world, me, who, dt);
      } else {
        this.noises.delete(who.id);
      }
    }
    this.loud.clear();
    return this.shown;
  }

  private note({ id }: Fighter, reach: number): void {
    this.loud.set(id, Math.max(reach, this.loud.get(id) ?? 0));
  }

  private look(world: World, me: Fighter, who: Fighter, dt: number): void {
    const { body } = who;
    if (who.giant || this.ours(world, me, who)) {
      this.put(who.giant ? "goal" : "ally", me, body, 1, true);
      return;
    }
    const { x, y, z, vx, vz, grounded } = body;
    const pace = Math.hypot(vx, vz);
    // (la horde traîne les pieds)
    const steps =
      !hidden(who) &&
      grounded !== false &&
      pace > (who.feral ? 0.5 : RADAR.hush);
    const reach = Math.max(this.loud.get(who.id) ?? 0, steps ? RADAR.steps : 0);
    let noise = this.noises.get(who.id);
    if (Math.hypot(x - me.body.x, z - me.body.z) < reach) {
      noise ??= { x, y, z, age: 0 };
      Object.assign(noise, { x, y, z, age: 0 });
      this.noises.set(who.id, noise);
    } else if (noise) {
      noise.age += dt;
    }
    if (noise && noise.age < RADAR.fade) {
      this.put("foe", me, noise, 1 - noise.age / RADAR.fade, false);
    }
  }

  /** Au virus, les sains se serrent les coudes, et les malades aussi */
  private ours({ rules }: World, me: Fighter, who: Fighter): boolean {
    return rules.mode === "virus" ? me.sick === who.sick : allied(me, who);
  }

  private goals(world: World, me: Fighter): void {
    const { sand, areas, bags, wards } = world;
    const charm = me.charms < WARD.most && wards?.places[wards.at];
    if (charm) {
      this.put("goal", me, charm, 1, true);
    }
    if (sand && sand.holder !== me) {
      this.put("goal", me, sand, 1, true);
    }
    for (const area of sand ? [] : areas) {
      this.put("goal", me, area, 1, true);
    }
    for (const bag of bags) {
      if (bag.holder !== me) {
        this.put("goal", me, bag, 1, true);
      }
    }
  }

  /** `keep` : trop loin, il reste au bord */
  private put(
    kind: Blip["kind"],
    { body }: Fighter,
    at: Place,
    force: number,
    keep: boolean,
  ): void {
    const dx = (at.x - body.x) / RADAR.range;
    const dz = (at.z - body.z) / RADAR.range;
    const far = Math.hypot(dx, dz);
    if (far > 1 && !keep) {
      return;
    }
    const [sin, cos] = [Math.sin(body.yaw), Math.cos(body.yaw)];
    const k = 1 / Math.max(1, far);
    const n = this.shown.length;
    const blip = (this.pool[n] ??= {
      ...{ kind, x: 0, y: 0, force, level: 0 },
    });
    blip.kind = kind;
    // (0 plutôt que -0)
    blip.x = (dx * cos - dz * sin) * k + 0;
    blip.y = (-dx * sin - dz * cos) * k + 0;
    blip.force = force;
    const up = at.y - body.y;
    blip.level = up > RADAR.floor ? 1 : up < -RADAR.floor ? -1 : 0;
    this.shown.push(blip);
  }
}
