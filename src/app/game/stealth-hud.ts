import { type Title, STEALTH, lateOf, pocketOf, titleOf } from "../sim/stealth";
import type { Mood } from "../sim/guard";
import type { World } from "../sim/world";
import { clock } from "./hud-state";

/** Le pire de ce que pensent les gardes ; `calm` : rien à dire */
export type Worry = "calm" | "curious" | "search" | "camera" | "alert";

/** L'infiltration, telle qu'on la lit en haut de l'écran */
export interface StealthHud {
  readonly worry: Worry;
  /** Une phrase, quand quelqu'un se doute de quelque chose ; au départ, un conseil */
  readonly news: string | null;
  /** Le bout du trajet où l'on est, et son rang */
  readonly place: string;
  readonly step: number;
  readonly steps: number;
  /** Ce qu'on a à lancer, sur ce qu'on peut porter */
  readonly cans: number;
  readonly room: number;
  /** Les balles du pistolet silencieux, s'il est en main ; nul sinon */
  readonly gun: number | null;
  /** Ce qu'il a en main */
  readonly hand: "fists" | "can" | "gun";
}

const COUNT = ["Aucun", "Un", "Deux", "Trois", "Quatre", "Cinq", "Six", "Sept"];

const WHY = {
  heard: "Un garde a entendu quelque chose",
  seen: "Un garde a cru voir quelqu’un",
  door: "Un garde a remarqué une porte ouverte",
  woke: "Un garde vient de se réveiller",
} as const;

const LESSON = "Approchez-le par derrière, puis bondissez pour l’assommer";

const several = (n: number, one: string, many: string) =>
  `${COUNT[n] ?? n} garde${n > 1 ? `s ${many}` : ` ${one}`}`;

export function stealthHud({ stealth, watch, me }: World): StealthHud | null {
  if (!stealth || !watch) {
    return null;
  }
  const awake = watch.guards.filter(({ fighter }) => fighter.alive);
  const count = (mood: Mood) =>
    awake.filter((guard) => guard.mood === mood).length;
  const { lenses, run } = stealth;
  const down = run.knocks + run.kills;
  const caught = lenses.some(({ red }) => red > 0);
  const filmed = lenses.some(({ sees, blind }) => sees && blind === 0);
  const worry =
    count("alert") > 0
      ? "alert"
      : caught || filmed
        ? "camera"
        : ((["search", "curious"] as const).find((mood) => count(mood) > 0) ??
          "calm");
  const calling = awake.every(
    ({ mood, radio }) => mood !== "alert" || radio > 0,
  );
  const news = {
    // (dans la première ruelle, on apprend le geste)
    calm: stealth.stage === 0 && down === 0 ? LESSON : null,
    curious: WHY[stealth.why],
    search: several(count("search"), "vous cherche", "vous cherchent"),
    camera: caught
      ? "La caméra a prévenu un garde"
      : "La caméra vous voit : reculez",
    alert: calling ? "Il va donner l’alerte !" : "ALERTE ! Tous arrivent",
  }[worry];
  const { stages } = stealth.plan;
  const { weapon } = me;
  return {
    ...{ worry, news },
    place: stages[stealth.stage]!.name,
    step: stealth.stage,
    steps: stages.length,
    cans: pocketOf(me),
    room: STEALTH.cans,
    gun: weapon.def.hush ? weapon.ammo : null,
    hand: weapon.def.hush ? "gun" : weapon.def.lure ? "can" : "fists",
  };
}

/** Une ligne du décompte : combien de fois, et ce que ça a coûté */
export interface Cost {
  readonly name: string;
  readonly count: string;
  readonly lost: number;
}

/** L'écran de fin d'une infiltration ; `title` nul : la médaille suffit */
export interface StealthTale {
  readonly title: string | null;
  readonly line: string | null;
  readonly costs: readonly Cost[];
}

const TITLES: Readonly<Record<Title, readonly [string, string]>> = {
  ghost: ["Fantôme", "Personne ne vous a soupçonné."],
  sandman: ["Marchand de sable", "Tout le monde dort. Bonne nuit."],
  truck: ["Discret comme un camion", "Tout le quartier vous a entendu passer."],
};

export function stealthTale({
  stealth,
  watch,
  match,
}: World): StealthTale | null {
  if (!stealth || !watch) {
    return null;
  }
  const { run } = stealth;
  const played = match?.played ?? 0;
  const title = titleOf(run, watch.guards.length);
  const cost = (name: string, count: number, price: number): Cost => ({
    ...{ name, count: `${count}`, lost: count * price },
  });
  return {
    title: title && TITLES[title][0],
    line: title && TITLES[title][1],
    costs: [
      cost("Alertes générales", run.alarms, STEALTH.alarm),
      cost("Gardes en recherche", run.searches, STEALTH.search),
      cost("Caméras au rouge", run.lenses, STEALTH.lens),
      // (sans effet sur le score : on aime le savoir)
      cost("Gardes hors d’état de nuire", run.knocks + run.kills, 0),
      { name: "Temps", count: clock(played), lost: lateOf(played) },
    ],
  };
}
