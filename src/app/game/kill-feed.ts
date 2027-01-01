import type { Fighter } from "../sim/fighter";
import { CAR } from "../sim/cars";
import { sided } from "../sim/quests";
import { allied } from "../sim/score";
import { seated } from "../sim/screens";
import type { World, WorldEvent } from "../sim/world";
import type { Line, Part } from "./hud-state";
import { ALONE, type Alone, HITS, KINDS, type Kind } from "./jokes";

/** Le temps d'une ligne (s) : celui de son fondu (weapon-hud.component.scss) */
export const TOLD = 4;

/** Qui y est passé, et de quelle façon */
type Tale =
  | { who: Fighter; by: Fighter; kind: Kind }
  | { who: Fighter; by: null; kind: Alone };

type Hurt = Extract<WorldEvent, { type: "hurt" }>;

/** Raconte qui a eu qui, avec un peu d'humour */
export class KillFeed {
  /** Une seule à la fois : la dernière chasse l'autre */
  line: Line | null = null;
  private age = 0;
  private count = 0;
  private last = "";
  /** Ce qui vient d'exploser, le temps d'en compter les victimes */
  private boom: Extract<WorldEvent, { type: "boom" | "burst" }> | null = null;

  constructor(
    private readonly world: World,
    private readonly random: () => number = Math.random,
  ) {}

  hear(event: WorldEvent): void {
    // (une voiture : rien ne l'a lancée)
    if (
      event.type === "boom" ||
      (event.type === "burst" && event.def === CAR.def)
    ) {
      this.boom = event;
    }
    const tale = this.taleOf(event);
    if (!tale) {
      return;
    }
    const { me } = this.world;
    const { who, by } = tale;
    // (ce qui le concerne s'écrit en grand ; et une horde remplirait l'écran)
    if (who !== me && by !== me && !who.feral) {
      this.line = { id: ++this.count, parts: this.tell(tale) };
      this.age = 0;
    }
  }

  /** La phrase d'un coup qui concerne le joueur */
  joke(event: WorldEvent): readonly Part[] {
    const tale = this.taleOf(event);
    return tale ? this.tell(tale) : [];
  }

  /** Une phrase toute faite, ses prénoms à part */
  spot(text: string): readonly Part[] {
    // (le plus long d'abord : un nom peut en contenir un autre)
    const who = this.world.fighters
      .filter(({ name }) => name && text.includes(name))
      .sort((a, b) => b.name.length - a.name.length)[0];
    if (!who) {
      return text ? [{ text }] : [];
    }
    const at = text.indexOf(who.name);
    return [
      ...this.spot(text.slice(0, at)),
      this.name(who),
      ...this.spot(text.slice(at + who.name.length)),
    ];
  }

  update(dt: number): void {
    this.boom = null;
    if (this.line && (this.age += dt) >= TOLD) {
      this.line = null;
    }
  }

  clear(): void {
    this.line = null;
  }

  private taleOf(event: WorldEvent): Tale | null {
    if (event.type === "plunge") {
      const { who, by, wet } = event;
      return by && by !== who
        ? { who, by, kind: wet ? "dunk" : "push" }
        : { who, by: null, kind: wet ? "water" : "void" };
    }
    return event.type === "hurt" && event.dead ? this.strike(event) : null;
  }

  private strike(event: Hurt): Tale {
    const { who, by, zone, crush, burn, cat, fall } = event;
    if (cat) {
      return { who, by: null, kind: "cat" };
    }
    if (fall) {
      return by === who
        ? { who, by: null, kind: "fall" }
        : { who, by, kind: "trip" };
    }
    const boom = this.boom?.by === by ? this.boom.def : null;
    if (by === who) {
      const car = boom === CAR.def;
      const kind = burn ? "flames" : car ? "car" : boom ? "bomb" : "self";
      return { who, by: null, kind };
    }
    const kind = allied(by, who)
      ? "ally"
      : crush
        ? "crush"
        : burn
          ? this.world.kettle?.mode === "blow" && this.world.kettle.by === by
            ? "steam"
            : "fire"
          : boom
            ? boom === CAR.def
              ? "car"
              : KINDS[boom.id]
            : by.feral || by.sick
              ? "claw"
              : seated(this.world, by)
                ? "turret"
                : KINDS[by.weapon.def.id];
    // (une balle en pleine tête se remarque)
    const neat = kind === "gun" || kind === "auto" || kind === "sniper";
    const head = zone === "head" && neat && this.random() < 0.5;
    return { who, by, kind: head ? "head" : kind };
  }

  private tell({ who, by, kind }: Tale): readonly Part[] {
    const { me } = this.world;
    if (!by) {
      const how = this.pick(ALONE[kind], (one) => one);
      return who === me
        ? [{ text: `Vous avez ${how}` }]
        : [this.name(who), { text: ` a ${how}` }];
    }
    const [past, rest] = this.pick(HITS[kind], (one) => one.join());
    if (who === me) {
      return [this.name(by), { text: ` vous a ${past}${rest}` }];
    }
    const lead = by === me ? [] : [this.name(by)];
    const verb = by === me ? "Vous avez" : " a";
    return [
      ...lead,
      { text: `${verb} ${past} ` },
      this.name(who),
      { text: rest },
    ];
  }

  /** En équipe, un nom porte la couleur de son camp */
  private name(who: Fighter): Part {
    const { me, rules } = this.world;
    const side = who === me || allied(who, me) ? "us" : "them";
    return sided(rules.mode)
      ? { text: who.name, side }
      : { text: who.name, side: null };
  }

  /** Au hasard, mais jamais deux fois la même phrase de suite */
  private pick<T>(all: readonly T[], key: (one: T) => string): T {
    const left = all.filter((one) => key(one) !== this.last);
    const from = left.length > 0 ? left : all;
    const at = Math.floor(this.random() * from.length);
    const one = from[Math.min(from.length - 1, at)]!;
    this.last = key(one);
    return one;
  }
}

export const plain = (parts: readonly Part[]): string =>
  parts.map(({ text }) => text).join("");
