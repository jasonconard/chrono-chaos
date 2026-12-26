import type { Fighter } from "../sim/fighter";
import type { Block } from "../sim/room";
import type { World, WorldEvent } from "../sim/world";
import { type Spot, holdOut } from "./camera-arm";
import type { Sight, Trail } from "./trail";

/**
 * Les façons de montrer sa propre mort. Les yeux qui se ferment, la coulée de sang et la
 * vieille télé gardent la chute vue par ses yeux ; les autres déplacent la caméra.
 */
export type DeathScene =
  "eyes" | "blood" | "third" | "head" | "rewind" | "soul" | "tv";

/** Sa mort, telle que l'écran la montre. Un nouvel objet à chaque fois. */
export interface Death {
  readonly scene: DeathScene;
  /** La couleur de ce qui coule de lui */
  readonly blood: string;
}

/** Ce qui l'a tué, et ce qu'on peut montrer */
export interface Fate {
  readonly headless: boolean;
  /** Tombé dans le vide */
  readonly fell: boolean;
  /** Noyé */
  readonly wet: boolean;
  /** Soufflé par une explosion, ou écrasé */
  readonly blown: boolean;
  /** Son chrono est à zéro */
  readonly spent: boolean;
  readonly gore: boolean;
  /** Son corps est prêt à être montré */
  readonly body: boolean;
  /** Assez de place au-dessus de lui pour s'envoler */
  readonly sky: boolean;
  /** L'appareil demande moins de mouvement */
  readonly calm: boolean;
}

/** La mort qui va avec ce coup ; sinon au hasard, jamais deux fois la même de suite */
export function castDeath(
  fate: Fate,
  last: DeathScene | null,
  random: () => number,
): DeathScene {
  const { headless, fell, wet, blown, spent, gore, body, sky, calm } = fate;
  if (calm) {
    return "eyes";
  }
  if (spent) {
    return "rewind";
  }
  if (body && headless) {
    return "head";
  }
  if (body && (fell || blown)) {
    return "third";
  }
  const all: DeathScene[] = ["eyes", "rewind", "tv"];
  if (!fell && !wet) {
    all.push(
      ...(gore ? (["blood"] as const) : []),
      ...(body ? (["third"] as const) : []),
      ...(body && sky ? (["soul"] as const) : []),
    );
  }
  const left = all.filter((scene) => scene !== last);
  return left[Math.min(left.length - 1, Math.floor(random() * left.length))]!;
}

/** Ce qui vient de tuer ce combattant, s'il vient de mourir */
export function fateOf(
  news: readonly WorldEvent[],
  who: Fighter,
): Pick<Fate, "headless" | "fell" | "wet" | "blown" | "spent"> | null {
  for (const event of news) {
    const none = { fell: false, wet: false, blown: false, spent: false };
    const fate = { ...none, headless: who.headless };
    if (event.type === "hurt" && event.who === who && event.dead) {
      const boom = news.some(({ type }) => type === "boom");
      return { ...fate, blown: event.crush === true || boom };
    }
    if (event.type === "plunge" && event.who === who) {
      return { ...fate, fell: !event.wet, wet: event.wet === true };
    }
    if (event.type === "expire" && event.who === who) {
      return { ...fate, spent: true };
    }
  }
  return null;
}

export const DEATH = {
  /** La caméra sort de sa tête en ce temps (s) */
  out: 0.45,
  /** Où elle se tient pour le voir tomber (m) */
  far: 3.1,
  up: 0.32,
  /** Elle tourne lentement autour de lui (rad/s) */
  drift: 0.16,
  /** L'âme monte jusque-là (m), en ce temps (s) */
  rise: 6,
  climb: 3,
  /** Il faut au moins cette place au-dessus de la tête (m) */
  headroom: 2.6,
  /** L'image s'arrête, puis recule de `past` secondes en `rewind` secondes */
  freeze: 0.55,
  rewind: 2.3,
  past: 4,
} as const;

/** Les scènes où l'on voit son propre corps */
export const showsBody = (scene: DeathScene): boolean =>
  scene === "third" || scene === "head" || scene === "soul";

const smooth = (t: number): number => {
  const k = Math.min(1, Math.max(0, t));
  return k * k * (3 - 2 * k);
};

/** De la place pour l'âme ? */
export function skyAbove({ room }: World, at: Readonly<Spot>): boolean {
  const eye = { x: 0, y: 0, z: 0 };
  const from = { x: at.x, y: at.y + 0.5, z: at.z };
  const up = { x: 0, y: 1, z: 0 };
  const { headroom } = DEATH;
  return holdOut(room.blocks, from, up, headroom, eye) >= headroom;
}

/** Les blocs à portée de caméra, sans trou où regarder au travers */
function around({ room }: World, at: Readonly<Spot>): Block[] {
  const reach = DEATH.far + 1.5;
  return room.blocks
    .filter(
      ({ min, max }) =>
        at.x > min[0] - reach &&
        at.x < max[0] + reach &&
        at.z > min[2] - reach &&
        at.z < max[2] + reach,
    )
    .map((block) => {
      const solid: { -readonly [K in keyof Block]: Block[K] } = { ...block };
      delete solid.open;
      if (solid.edge === "fence") {
        delete solid.edge;
      }
      return solid;
    });
}

/** Filme la mort du joueur, le temps qu'il revienne */
export class DeathShow {
  readonly eye: Sight = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 };
  readonly aim: Spot = { x: 0, y: 0, z: 0 };
  /** L'image penche, quand sa tête roule (rad) */
  roll = 0;
  private time = 0;
  private side = 0;
  private readonly start: Sight = { ...this.eye };
  private readonly goal: Spot = { x: 0, y: 0, z: 0 };
  private readonly out: Spot = { x: 0, y: 0, z: 0 };
  /** Ce qui l'entoure ; une clôture compte pour un mur, elle cacherait sa chute */
  private readonly around: readonly Block[];

  constructor(
    world: World,
    readonly death: Death,
    private readonly trail: Trail,
    from: Readonly<Sight>,
    /** Tombé dans le vide : la caméra le suit, et se laisse distancer */
    private readonly fell = false,
  ) {
    const { x, y, z, yaw, pitch } = from;
    Object.assign(this.start, { x, y, z, yaw, pitch });
    Object.assign(this.eye, this.start);
    this.around = around(world, world.me.body);
    if (death.scene === "third") {
      this.side = fell
        ? this.outward(world.me.body)
        : this.clearest(world.me.body);
    }
  }

  get scene(): DeathScene {
    return this.death.scene;
  }

  /** Comment tenir la caméra : comme d'habitude, tournée vers `aim`, ou comme `eye` */
  get camera(): "player" | "watch" | "look" {
    const { scene } = this;
    return showsBody(scene) ? "watch" : scene === "rewind" ? "look" : "player";
  }

  /** L'image s'est arrêtée : inutile d'en dessiner une autre */
  get frozen(): boolean {
    return this.scene === "rewind" && this.time < DEATH.freeze;
  }

  /** `body` : ses pieds à l'image ; `head` : sa tête perdue */
  step(dt: number, body: Readonly<Spot>, head: Readonly<Spot> | null): void {
    this.time += dt;
    const { scene } = this;
    if (scene === "third") {
      this.watchFall(body);
    } else if (scene === "soul") {
      this.fly(body);
    } else if (scene === "head" && head) {
      this.tumble(dt, body, head);
    } else if (scene === "rewind") {
      const { freeze, rewind, past } = DEATH;
      const far = Math.min(past, this.trail.length);
      const k = (this.time - freeze) / rewind;
      this.trail.at(far * smooth(k), this.eye);
    }
  }

  private watchFall({ x, y, z }: Readonly<Spot>): void {
    const { aim, eye, start, goal, time } = this;
    const k = smooth(time / DEATH.out);
    if (this.fell) {
      const up = 2.5 + 3 * time * time;
      Object.assign(aim, { x, y: y + 0.8, z });
      eye.x = x + Math.sin(this.side) * up * 0.3;
      eye.y = start.y + (y + up - start.y) * k;
      eye.z = z + Math.cos(this.side) * up * 0.3;
      return;
    }
    // (on suit sa tête jusqu'au sol)
    aim.x = x;
    aim.y = y + 1.25 - 0.8 * smooth(time / 0.9);
    aim.z = z;
    this.toward(this.side + DEATH.drift * time);
    holdOut(this.around, aim, this.out, DEATH.far, goal);
    eye.x = start.x + (goal.x - start.x) * k;
    eye.y = start.y + (goal.y - start.y) * k;
    eye.z = start.z + (goal.z - start.z) * k;
  }

  private fly({ x, y, z }: Readonly<Spot>): void {
    const { aim, eye, start, goal, out, time } = this;
    Object.assign(aim, { x, y: y + 0.2, z });
    const { yaw } = start;
    // (un peu en arrière : tout droit au-dessus, l'image tournerait sur elle-même)
    Object.assign(out, {
      x: Math.sin(yaw) * 0.34,
      y: 0,
      z: Math.cos(yaw) * 0.34,
    });
    out.y = Math.sqrt(1 - 0.34 * 0.34);
    const up = 1.7 + DEATH.rise * smooth(time / DEATH.climb / 1.3);
    holdOut(this.around, aim, out, up, goal);
    const k = smooth(time / DEATH.out);
    eye.x = start.x + (goal.x - start.x) * k + Math.sin(time * 1.7) * 0.12;
    eye.y = start.y + (goal.y - start.y) * k;
    eye.z = start.z + (goal.z - start.z) * k + Math.cos(time * 1.3) * 0.12;
  }

  private tumble(
    dt: number,
    { x, y, z }: Readonly<Spot>,
    head: Readonly<Spot>,
  ): void {
    const { aim, eye } = this;
    const run = Math.hypot(head.x - eye.x, head.z - eye.z);
    if (this.time > dt && run < 1) {
      // (une boule qui roule fait un tour tous les 80 cm)
      this.roll += run / 0.13;
    }
    Object.assign(aim, { x, y: y + 0.9, z });
    eye.x = head.x;
    eye.y = head.y + 0.06;
    eye.z = head.z;
  }

  /** Vers où tendre la caméra : `angle` se compte autour de lui */
  private toward(angle: number): void {
    const { up } = DEATH;
    const flat = Math.sqrt(1 - up * up);
    this.out.x = Math.sin(angle) * flat;
    this.out.y = up;
    this.out.z = Math.cos(angle) * flat;
  }

  /** Du côté du vide : à l'opposé d'où il vient, loin des murs qu'il longe */
  private outward({ x, z, yaw }: Readonly<Sight>): number {
    const { goal } = this;
    const from = { ...goal, yaw: 0, pitch: 0 };
    this.trail.at(this.trail.length, from);
    const far = Math.hypot(x - from.x, z - from.z);
    return far > 0.1 ? Math.atan2(x - from.x, z - from.z) : yaw;
  }

  /** De trois quarts face à lui, du côté où la vue est la plus dégagée */
  private clearest({ x, y, z, yaw }: Readonly<Sight>): number {
    const { aim, goal } = this;
    Object.assign(aim, { x, y: y + 1.2, z });
    let best = 0;
    let room = -1;
    for (const turn of [2.3, -2.3, 1.6, -1.6, 3.1, 0.8, -0.8, 0]) {
      this.toward(yaw + turn);
      const { far } = DEATH;
      const got = holdOut(this.around, aim, this.out, far, goal);
      if (got > room + 0.1) {
        room = got;
        best = yaw + turn;
      }
    }
    return best;
  }
}
