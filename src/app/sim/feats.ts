import type { Mode } from "./stance";
import type { Room } from "./room";
import { settled } from "./score";
import type { WeaponId } from "./weapon";
import type { World, WorldEvent } from "./world";
import type { Fighter } from "./fighter";

/** Ce que quelqu'un a fait pendant la partie */
interface Deeds {
  shots: number;
  hits: number;
  heads: number;
  /** Coups reçus des autres, et de soi-même */
  taken: number;
  selfHurt: number;
  /** Le coup au but le plus lointain, et la somme pour les victimes (m) */
  farthest: number;
  killRange: number;
  kills: number;
  streak: number;
  best: number;
  melee: number;
  crushed: number;
  blasts: number;
  /** Victimes déjà blessées par un autre */
  stolen: number;
  loot: number;
  stunts: number;
  last: number;
  /** Qui l'a abattu en dernier, et combien de fois il s'est vengé */
  grudge: Fighter | null;
  revenge: number;
  /** Victimes à moins de `FAINT` de santé, en tête du classement, après une roulade */
  faint: number;
  kings: number;
  matador: number;
  /** Détente pressée sans une balle dans le chargeur */
  clicks: number;
  falls: number;
  /** Secondes debout depuis son dernier retour, et le plus court de ses retours */
  life: number;
  back: boolean;
  shortest: number;
  /** Secondes depuis sa dernière roulade */
  rolled: number;
  readonly used: Set<WeaponId>;
  broken: number;
  scratched: number;
  eaten: number;
  /** Par numéro : combien de fois chacun l'a abattu */
  readonly killers: Map<number, number>;
  /** Temps (s) et distance (m) */
  alive: number;
  covered: number;
  bar: number;
  high: number;
  walked: number;
}

const blank = (): Deeds => ({
  ...{ grudge: null, revenge: 0, faint: 0, kings: 0, matador: 0 },
  ...{ clicks: 0, falls: 0, life: 0, back: false, shortest: Infinity },
  ...{ rolled: Infinity, used: new Set(), broken: 0, scratched: 0, eaten: 0 },
  ...{ shots: 0, hits: 0, heads: 0, taken: 0, selfHurt: 0, farthest: 0 },
  ...{
    killRange: 0,
    kills: 0,
    streak: 0,
    best: 0,
    melee: 0,
    crushed: 0,
    blasts: 0,
  },
  ...{ stolen: 0, loot: 0, stunts: 0, last: 0, killers: new Map() },
  ...{ alive: 0, covered: 0, bar: 0, high: 0, walked: 0 },
});

type Score = readonly [score: number, a: number, b?: number];

interface Feat {
  readonly id: string;
  readonly name: string;
  /** En dessous, personne ne le mérite */
  readonly least: number;
  /** Ce qui compte, puis les nombres à raconter */
  readonly score: (deeds: Deeds) => Score;
  readonly line: (a: number, b: number, world: World) => string;
}

const accuracy = ({ hits, shots }: Deeds) => hits / Math.max(1, shots);
const times = (n: number, word: string) => `${n} ${word}${n > 1 ? "s" : ""}`;
const plain = (n: number): Score => [n, n];

/** La liste des succès : pour en ajouter un, une ligne ici suffit */
export const FEATS = [
  {
    ...{ id: "lynx", name: "Œil de lynx", least: 20 },
    score: (d) => plain(d.farthest),
    line: (a) => `A fait mouche à ${a} m`,
  },
  {
    ...{ id: "sniper", name: "Sniper", least: 12 },
    score: (d) => plain(d.kills > 2 ? d.killRange / d.kills : 0),
    line: (a) => `Ses victimes tombent à ${a} m en moyenne`,
  },
  {
    ...{ id: "hatter", name: "Chapelier fou", least: 3 },
    score: (d) => plain(d.heads),
    line: (a) => `${times(a, "coup")} en pleine tête`,
  },
  {
    ...{ id: "surgeon", name: "Chirurgien", least: 0.5 },
    score: (d) => [d.shots > 9 ? accuracy(d) : 0, accuracy(d) * 100],
    line: (a) => `${a} % de tirs au but`,
  },
  {
    ...{ id: "sprinkler", name: "Arrosoir", least: 40 },
    score: (d) => [
      ...([accuracy(d) < 0.3 ? d.shots - d.hits : 0, d.shots, d.hits] as const),
    ],
    line: (a, b) => `${times(a, "tir")}, ${times(b, "touche")}`,
  },
  {
    ...{ id: "sieve", name: "Passoire", least: 20 },
    score: (d) => plain(d.taken),
    line: (a) => `${times(a, "coup")} encaissés`,
  },
  {
    ...{ id: "bloody", name: "Sanguinaire", least: 3 },
    score: (d) => plain(d.best),
    line: (a) => `${times(a, "victime")} d'affilée sans tomber`,
  },
  {
    ...{ id: "coward", name: "Peureux", least: 25 },
    score: (d) => plain(d.covered),
    line: (a) => `${a} s planqué derrière un abri`,
  },
  {
    ...{ id: "pillar", name: "Pilier de comptoir", least: 30 },
    score: (d) => plain(d.bar),
    line: (a, _, { room }) => `${a} s passées ${room.bar?.name ?? "au bar"}`,
  },
  {
    ...{ id: "perched", name: "Perché", least: 25 },
    score: (d) => plain(d.high),
    line: (a) => `${a} s à regarder les autres d'en haut`,
  },
  {
    ...{ id: "scrounger", name: "Pique-assiette", least: 3 },
    score: (d) => plain(d.loot),
    line: (a) => `${times(a, "arme")} prises sur des vaincus`,
  },
  {
    ...{ id: "clumsy", name: "Artificier maladroit", least: 0.5 },
    score: (d) => plain(d.selfHurt),
    line: (a) => `Soufflé ${a} fois par sa propre explosion`,
  },
  {
    ...{ id: "boom", name: "Feu d'artifice", least: 2 },
    score: (d) => plain(d.blasts),
    line: (a) => `${times(a, "victime")} à l'explosif`,
  },
  {
    ...{ id: "decorator", name: "Décorateur d'intérieur", least: 1 },
    score: (d) => plain(d.crushed),
    line: (a) => `${times(a, "victime")} à plat`,
  },
  {
    ...{ id: "brawler", name: "Bagarreur", least: 2 },
    score: (d) => plain(d.melee),
    line: (a) => `${times(a, "victime")} au corps à corps`,
  },
  {
    ...{ id: "vulture", name: "Vautour", least: 2 },
    score: (d) => plain(d.stolen),
    line: (a) => `A achevé ${times(a, "blessé")} d'un autre`,
  },
  {
    ...{ id: "acrobat", name: "Acrobate", least: 8 },
    score: (d) => plain(d.stunts),
    line: (a) => `${a} roulades, glissades et sauts`,
  },
  {
    ...{ id: "marathon", name: "Marathonien", least: 500 },
    score: (d) => plain(d.walked),
    line: (a) => `${a} m parcourus`,
  },
  {
    ...{ id: "statue", name: "Statue", least: 0.5 },
    // (deux fois moins vite qu'un pas tranquille)
    score: (d) => [
      d.alive > 45 ? 1.2 / (0.2 + d.walked / d.alive) - 0.5 : 0,
      d.walked,
    ],
    line: (a) => `${a} m parcourus en tout et pour tout`,
  },
  {
    ...{ id: "scapegoat", name: "Tête de Turc", least: 3 },
    score: ({ killers }) => {
      const [worst] = [...killers].sort((a, b) => b[1] - a[1]);
      return worst ? [worst[1], worst[1], worst[0]] : [0, 0];
    },
    line: (a, b, { fighters }) =>
      `Abattu ${a} fois par ${fighters[b]?.name ?? "la même personne"}`,
  },
  {
    ...{ id: "last", name: "Le mot de la fin", least: 1 },
    score: (d) => plain(d.last),
    line: () => "A porté le dernier coup",
  },
  {
    ...{ id: "grudge", name: "Rancunier", least: 2 },
    score: (d) => plain(d.revenge),
    line: (a) => `A rendu la monnaie de sa pièce ${a} fois`,
  },
  {
    ...{ id: "miracle", name: "Miraculé", least: 1 },
    score: (d) => plain(d.faint),
    line: (a) => `${times(a, "victime")} en tenant à peine debout`,
  },
  {
    ...{ id: "kingslayer", name: "Tueur de roi", least: 2 },
    score: (d) => plain(d.kings),
    line: (a) => `A fait tomber ${a} fois la tête du classement`,
  },
  {
    ...{ id: "dry", name: "À sec", least: 20 },
    score: (d) => plain(d.clicks),
    line: (a) => `${a} fois « clic » au lieu de « pan »`,
  },
  {
    ...{ id: "gravity", name: "Gravité 1, moi 0", least: 2 },
    score: (d) => plain(d.falls),
    line: (a) => `${times(a, "chute")} dans le vide, sans parachute`,
  },
  {
    ...{ id: "flash", name: "Feu de paille", least: 1 },
    // (cinq secondes au plus)
    score: ({ shortest }) => [5 / Math.max(1, shortest), Math.max(1, shortest)],
    line: (a) => `Retombé ${a} s après son retour`,
  },
  {
    ...{ id: "dabbler", name: "Touche-à-tout", least: 5 },
    score: (d) => plain(d.used.size),
    line: (a) => `${a} armes différentes essayées`,
  },
  {
    ...{ id: "faithful", name: "Fidèle", least: 60 },
    score: (d) => plain(d.used.size === 1 ? d.shots : 0),
    line: (a) => `${times(a, "tir")}, toujours avec la même arme`,
  },
  {
    ...{ id: "matador", name: "Toréador", least: 2 },
    score: (d) => plain(d.matador),
    line: (a) => `${times(a, "victime")} juste après une roulade`,
  },
  {
    ...{ id: "vandal", name: "Vandale", least: 8 },
    score: (d) => plain(d.broken),
    line: (a) => `${times(a, "objet")} en miettes`,
  },
  {
    ...{ id: "cats", name: "Ami des chats", least: 1 },
    score: (d) => plain(d.scratched),
    line: (a) => `${times(a, "griffure")}, et pas une caresse`,
  },
  {
    ...{ id: "glutton", name: "Glouton", least: 6 },
    score: (d) => plain(d.eaten),
    line: (a) => `${a} soins, armures et bonus avalés`,
  },
  // Pour qui n'a rien eu d'autre
  {
    ...{ id: "extra", name: "Figurant", least: Infinity },
    score: () => [0, 0],
    line: () => "Était là, d'après plusieurs témoins",
  },
] as const satisfies readonly Feat[];

export type FeatId = (typeof FEATS)[number]["id"];

/** Un succès qu'on gagne vraiment : « Figurant » n'en est pas un */
export const knownFeat = (value: unknown): FeatId | null =>
  FEATS.find(({ id }) => id === value && id !== "extra")?.id ?? null;

export const featName = (feat: FeatId): string =>
  FEATS.find(({ id }) => id === feat)!.name;

export interface Award {
  /** Numéro du combattant */
  readonly who: number;
  readonly feat: FeatId;
  readonly a: number;
  readonly b: number;
}

/** Presque plus de santé */
const FAINT = 10;
/** Une roulade compte encore si longtemps après (s) */
const SPIN = 1.5;
/** Au plus par personne */
const MOST = 2;
/** Le toit de l'épicerie (3,2 m) compte, la plateforme du château d'eau (2 m) non */
const HIGH = 2.3;
const STUNTS = new Set<Mode>(["roll", "slide", "vault"]);
const within = ({ x, y, z }: Fighter["body"], { bar }: Room) =>
  !!bar && [x, y, z].every((v, i) => v >= bar.min[i]! && v <= bar.max[i]!);

/** Regarde la partie, et trouve à la fin de quoi dire sur chacun */
export class Tally {
  private deeds: Deeds[];
  private spots: { x: number; z: number; mode: Mode }[];
  /** Qui a blessé chacun en dernier, depuis sa dernière chute */
  private readonly wounds = new Map<Fighter, Fighter>();
  private finisher: Fighter | null = null;

  constructor(private readonly world: World) {
    this.deeds = world.fighters.map(blank);
    this.spots = this.look();
  }

  clear(): void {
    this.deeds = this.world.fighters.map(blank);
    this.spots = this.look();
    this.wounds.clear();
    this.finisher = null;
  }

  hear(event: WorldEvent): void {
    switch (event.type) {
      case "shot":
        this.fire(event.by);
        return this.reach(event.by, event.hit);
      case "loose":
        return this.fire(event.by);
      case "click":
        this.of(event.by).clicks++;
        return;
      case "smash":
      case "shatter":
        if (event.by) {
          this.of(event.by).broken++;
        }
        return;
      case "kit":
      case "boost":
        this.of(event.who).eaten++;
        return;
      case "respawn":
        Object.assign(this.of(event.who), { life: 0, back: true });
        return;
      case "strike":
        return this.reach(event.by, event.hit);
      case "hurt":
        return this.wound(event);
      case "pick":
        this.of(event.who).loot += this.world.pickups[event.at]?.loot ? 1 : 0;
        return;
      case "plunge":
        this.of(event.who).falls += event.wet ? 0 : 1;
        return this.lose(event.who);
      case "expire":
        return this.lose(event.who);
      case "over":
        if (this.finisher) {
          this.of(this.finisher).last = settled(this.world) ? 1 : 0;
        }
    }
  }

  step(dt: number): void {
    this.world.fighters.forEach((fighter, i) => {
      const { alive, body } = fighter;
      const deeds = this.deeds[i]!;
      const spot = this.spots[i]!;
      const { mode } = body.stance;
      if (alive) {
        const moved = Math.hypot(body.x - spot.x, body.z - spot.z);
        // (une réapparition n'est pas une course)
        deeds.walked += moved < 1 ? moved : 0;
        deeds.alive += dt;
        deeds.life += dt;
        deeds.rolled = mode === "roll" ? 0 : deeds.rolled + dt;
        deeds.covered += mode === "cover" ? dt : 0;
        deeds.bar += within(body, this.world.room) ? dt : 0;
        deeds.high += body.y > HIGH ? dt : 0;
        deeds.stunts += mode !== spot.mode && STUNTS.has(mode) ? 1 : 0;
      }
      Object.assign(spot, { x: body.x, z: body.z, mode });
    });
  }

  /** Le meilleur en chaque chose, s'il le mérite */
  leaders(): readonly Award[] {
    const seen = new Set<FeatId>();
    return this.claims()
      .filter(({ feat }) => !seen.has(feat) && seen.add(feat))
      .map(({ who, feat, a, b }) => ({ who, feat, a, b }));
  }

  /**
   * Un ou deux par personne, les plus marquants. Qui n'est le meilleur en rien prend
   * un succès qu'il mérite aussi : un que personne n'affiche, ou le second d'un autre.
   */
  awards(): readonly Award[] {
    const { fighters } = this.world;
    const claims = this.claims();
    const given = new Map<FeatId, Award>();
    const count = (who: number) =>
      [...given.values()].filter((award) => award.who === who).length;
    for (const award of this.leaders()) {
      if (count(award.who) < MOST) {
        given.set(award.feat, award);
      }
    }
    for (const { id } of fighters) {
      const next =
        count(id) === 0 &&
        claims.find(({ who, feat }) => {
          const owner = given.get(feat);
          return who === id && (!owner || count(owner.who) > 1);
        });
      if (next) {
        given.set(next.feat, next);
      }
    }
    const list = [...given.values()].map(({ who, feat, a, b }) => ({
      ...{ who, feat, a, b },
    }));
    return fighters.flatMap(({ id }): readonly Award[] => {
      const mine = list.filter(({ who }) => who === id);
      return mine.length > 0 ? mine : [{ who: id, feat: "extra", a: 0, b: 0 }];
    });
  }

  /** Tout ce que chacun mérite, du plus marquant au moins marquant */
  private claims(): (Award & { worth: number })[] {
    return FEATS.flatMap(({ id, least, score }: Feat) =>
      this.deeds.flatMap((deeds, who) => {
        // (la horde ne reçoit rien)
        if (this.world.fighters[who]?.feral) {
          return [];
        }
        const [value, a, b = 0] = score(deeds);
        const feat = id as FeatId;
        const numbers = { a: Math.round(a), b: Math.round(b) };
        return value >= least
          ? [{ who, feat, ...numbers, worth: value / least }]
          : [];
      }),
    ).sort((a, b) => b.worth - a.worth);
  }

  private reach(
    by: Fighter,
    hit: { fighter: Fighter | null; x: number; y: number; z: number } | null,
  ): void {
    if (hit?.fighter && hit.fighter !== by) {
      const deeds = this.of(by);
      deeds.hits++;
      deeds.farthest = Math.max(deeds.farthest, gap(by, hit.fighter));
    }
  }

  private wound(event: Extract<WorldEvent, { type: "hurt" }>): void {
    const { by, who, zone, dead, crush, fall } = event;
    const [mine, theirs] = [this.of(by), this.of(who)];
    if (event.cat) {
      mine.scratched++;
    } else if (fall) {
      // (le sol ne compte ni pour l'un ni pour l'autre)
    } else if (by === who) {
      mine.selfHurt++;
    } else {
      theirs.taken++;
      mine.heads += zone === "head" && !crush ? 1 : 0;
    }
    const before = this.wounds.get(who);
    if (!dead) {
      this.wounds.set(who, by);
      return;
    }
    this.wounds.delete(who);
    end(theirs);
    if (by !== who) {
      const { def } = by.weapon;
      this.finisher = by;
      mine.kills++;
      mine.best = Math.max(mine.best, ++mine.streak);
      mine.killRange += gap(by, who);
      mine.crushed += crush ? 1 : 0;
      mine.melee += def.melee && !crush && !fall ? 1 : 0;
      mine.blasts += def.blast && !crush && !fall ? 1 : 0;
      mine.stolen += before && before !== by && before !== who ? 1 : 0;
      mine.faint += by.alive && by.health < FAINT ? 1 : 0;
      mine.kings += this.reigned(who, by) ? 1 : 0;
      mine.matador += mine.rolled < SPIN ? 1 : 0;
      if (mine.grudge === who) {
        mine.revenge++;
        mine.grudge = null;
      }
      theirs.grudge = by;
      theirs.killers.set(by.id, (theirs.killers.get(by.id) ?? 0) + 1);
    }
  }

  /** Tombé tout seul */
  private lose(who: Fighter): void {
    this.finisher = null;
    end(this.of(who));
  }

  private fire(by: Fighter): void {
    const deeds = this.of(by);
    deeds.shots++;
    deeds.used.add(by.weapon.def.id);
  }

  /** Menait-il seul, juste avant ce coup ? (la victime vient d'être comptée) */
  private reigned(who: Fighter, by: Fighter): boolean {
    return (
      who.kills > 0 &&
      !who.feral &&
      this.world.fighters.every(
        (f) => f === who || f.feral || f.kills - (f === by ? 1 : 0) < who.kills,
      )
    );
  }

  private of({ id }: Fighter): Deeds {
    return this.deeds[id]!;
  }

  private look() {
    return this.world.fighters.map(({ body: { x, z, stance } }) => ({
      ...{ x, z, mode: stance.mode },
    }));
  }
}

/** Une vie s'achève */
function end(deeds: Deeds): void {
  deeds.streak = 0;
  if (deeds.back) {
    deeds.shortest = Math.min(deeds.shortest, deeds.life);
    deeds.back = false;
  }
}

const gap = (a: Fighter, b: Fighter) =>
  Math.hypot(a.body.x - b.body.x, a.body.y - b.body.y, a.body.z - b.body.z);

/** Son nom, et la phrase qui l'explique */
export function tell({ feat, a, b }: Award, world: World) {
  const { name, line }: Feat = FEATS.find(({ id }) => id === feat)!;
  return { name, line: line(a, b, world) };
}

export const packAwards = (awards: readonly Award[]) =>
  awards.map(({ who, feat, a, b }) => [
    ...[who, FEATS.findIndex(({ id }) => id === feat), a, b],
  ]);

/** Ce que l'hôte a décidé ; rien de ce qui n'a pas de sens */
export function readAwards(value: unknown, world: World): readonly Award[] {
  if (!Array.isArray(value) || value.length > world.fighters.length * MOST) {
    return [];
  }
  return value.flatMap((line: unknown) => {
    if (!Array.isArray(line) || line.length !== 4) {
      return [];
    }
    const [who, at, a, b] = line as unknown[];
    const good = [who, at, a, b].every((v) => Number.isFinite(v));
    const feat = good ? FEATS[at as number] : undefined;
    return feat && world.fighters[who as number]
      ? [{ who, feat: feat.id, a, b } as Award]
      : [];
  });
}
