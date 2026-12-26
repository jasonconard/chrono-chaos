import type { Fighter } from "../sim/fighter";
import type { Block } from "../sim/room";
import type { World, WorldEvent } from "../sim/world";
import { type Spot, holdOut } from "./camera-arm";

/**
 * Les façons de montrer sa propre mort. Les yeux qui se ferment, la coulée de sang et la
 * vieille télé gardent la chute vue par ses yeux ; les autres déplacent la caméra.
 */
export type DeathScene =
  | "eyes"
  | "blood"
  | "tv"
  | "third"
  | "head"
  | "soul"
  | "iris"
  | "photo"
  | "foe";

export interface Sight extends Spot {
  yaw: number;
  pitch: number;
}

/** Le vainqueur à l'image : sa tête, son regard, sa taille */
export interface Foe {
  readonly at: Readonly<Spot>;
  readonly yaw: number;
  readonly size: number;
}

/** Ceux que la caméra peut suivre, là où l'image les montre */
export interface Actors {
  /** Ses pieds */
  readonly body: Readonly<Spot>;
  readonly face: Readonly<Spot> | null;
  /** Sa tête perdue */
  readonly lost: Readonly<Spot> | null;
  readonly foe: Foe | null;
}

/** Sa mort, telle que l'écran la montre. Un nouvel objet à chaque fois. */
export interface Death {
  readonly scene: DeathScene;
  /** La couleur de ce qui coule de lui */
  readonly blood: string;
  /** Au bas de la photo : la carte, et celui qui l'a eu */
  readonly caption?: string;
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
  /** Quelqu'un d'autre l'a eu, et se tient encore debout */
  readonly foe: boolean;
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
  const { foe } = fate;
  if (calm) {
    return "eyes";
  }
  if (spent) {
    return body ? "iris" : "tv";
  }
  if (body && headless) {
    return "head";
  }
  if (body && (fell || blown)) {
    return "third";
  }
  const all: DeathScene[] = ["eyes", "tv"];
  if (!fell && !wet) {
    all.push(
      ...(gore ? (["blood"] as const) : []),
      ...(body ? (["third", "iris", "photo"] as const) : []),
      ...(foe ? (["foe"] as const) : []),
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
  /** La photo est prise à ce moment de la chute (s) */
  snap: 0.8,
  /** Le vol jusqu'au vainqueur : départ et durée (s), puis à cette distance de lui (m) */
  leave: 0.3,
  flight: 0.75,
  face: 1.9,
} as const;

/** Les scènes où l'on voit son propre corps */
export const showsBody = (scene: DeathScene): boolean =>
  ["third", "head", "soul", "iris", "photo"].includes(scene);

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

/** Du côté du vide : à l'opposé d'où il vient, loin des murs qu'il longe */
function outward({ x, z, yaw }: Readonly<Sight>, from: Readonly<Spot>): number {
  const far = Math.hypot(x - from.x, z - from.z);
  return far > 0.1 ? Math.atan2(x - from.x, z - from.z) : yaw;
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
    private readonly world: World,
    readonly death: Death,
    from: Readonly<Sight>,
    /**
     * Tombé dans le vide, depuis ce bord : la caméra le suit, et se laisse distancer
     */
    private readonly fell: Readonly<Spot> | null = null,
  ) {
    const { x, y, z, yaw, pitch } = from;
    Object.assign(this.start, { x, y, z, yaw, pitch });
    Object.assign(this.eye, this.start);
    this.around = around(world, world.me.body);
    if (showsBody(death.scene)) {
      const { body } = world.me;
      this.side = fell ? outward(body, fell) : this.clearest(body);
    }
  }

  get scene(): DeathScene {
    return this.death.scene;
  }

  /** Tournée vers `aim`, ou la chute vue par ses yeux, comme d'habitude */
  get camera(): "player" | "watch" {
    return showsBody(this.scene) || this.scene === "foe" ? "watch" : "player";
  }

  /** La photo est prise : inutile de dessiner une autre image */
  get frozen(): boolean {
    return this.scene === "photo" && this.time > DEATH.snap;
  }

  step(dt: number, { body, face, lost, foe }: Actors): void {
    this.time += dt;
    const { scene } = this;
    if (scene === "third" || scene === "photo") {
      this.watchFall(body);
    } else if (scene === "iris") {
      this.watchFall(body, face);
    } else if (scene === "soul") {
      this.fly(body);
    } else if (scene === "head" && lost) {
      this.tumble(dt, body, lost);
    } else if (scene === "foe" && foe) {
      this.visit(dt, foe);
    }
  }

  /** Le vainqueur, de face */
  private visit(dt: number, { at, yaw, size }: Foe): void {
    const { aim, eye, start, goal, out, time } = this;
    if (time <= dt) {
      this.side = yaw;
    }
    const turn = yaw - this.side;
    const left = turn - Math.PI * 2 * Math.round(turn / (Math.PI * 2));
    this.side += left * (1 - Math.exp(-5 * dt));
    out.x = -Math.sin(this.side) * 0.98;
    out.y = 0.2;
    out.z = -Math.cos(this.side) * 0.98;
    holdOut(this.world.room.blocks, at, out, DEATH.face * size, goal);
    const k = smooth((time - DEATH.leave) / DEATH.flight);
    eye.x = start.x + (goal.x - start.x) * k;
    eye.y = start.y + (goal.y - start.y) * k;
    eye.z = start.z + (goal.z - start.z) * k;
    // (il regarde d'abord où il regardait, puis se tourne vers lui)
    const look = smooth(time / DEATH.leave / 1.6);
    const ahead = { x: start.x - Math.sin(start.yaw) * 6, y: start.y };
    aim.x = ahead.x + (at.x - ahead.x) * look;
    aim.y = ahead.y + (at.y - ahead.y) * look;
    const z = start.z - Math.cos(start.yaw) * 6;
    aim.z = z + (at.z - z) * look;
  }

  /** `face` : fini par viser sa tête */
  private watchFall(
    { x, y, z }: Readonly<Spot>,
    face: Readonly<Spot> | null = null,
  ): void {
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
    if (face) {
      const near = smooth(time / 0.7);
      aim.x += (face.x - aim.x) * near;
      aim.y += (face.y - aim.y) * near;
      aim.z += (face.z - aim.z) * near;
    }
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
