import { type HudState, clock } from "../game/hud-state";
import { MEDAL_NAMES } from "../game/medals";
import { scoreboard } from "../game/standings";
import { WEAPON_NAMES } from "../game/weapon-names";
import { vigour } from "../game/colossus-tale";
import { FIGHT } from "../sim/fighter";
import type { PlayState } from "../net/play";
import { isOut } from "../sim/score";
import type { World } from "../sim/world";
import { type Run, linesOf } from "./measures";

export interface Page {
  readonly title: string;
  readonly lines: readonly string[];
}

/** Ce qu'on lit aussi à l'écran, hors du casque */
type Seen = Pick<HudState, "aim" | "stealth" | "heat" | "camera" | "door">;

const s = (n: number) => (n > 1 ? "s" : "");

/** Ce qu'il a en main : balles, canettes, ou chaleur du poste où il est assis */
function loadLine({ me, match }: World, hud: Partial<Seen> | null): string {
  const { weapon } = me;
  const { def, ammo, spare } = weapon;
  const { heat, stealth } = hud ?? {};
  if (heat != null) {
    return heat >= 100 ? "Surchauffe : attendez" : `Canon chaud à ${heat} %`;
  }
  if (stealth) {
    const { hand, cans, room, gun } = stealth;
    return hand === "can"
      ? `Canettes : ${cans} sur ${room}`
      : hand === "gun"
        ? `Pistolet silencieux : ${gun} balle${s(gun ?? 0)}`
        : `Poings nus, ${cans} canette${s(cans)} en poche`;
  }
  const name = WEAPON_NAMES[def.id];
  return def.melee
    ? name
    : weapon.reloading > 0
      ? `${name} : on recharge…`
      : `${name} : ${ammo}${match ? `, ${spare} en réserve` : ` sur ${def.magazine}`}`;
}

/** Au poignet, pendant qu'on joue : sa vie, ses balles, le score, et la fluidité */
export function wristPage(
  world: World,
  run: Run | null,
  hud: Partial<Seen> | null = null,
): Page {
  const { me, match, downs } = world;
  const load = loadLine(world, hud);
  const [speed = "On mesure…"] = run ? linesOf(run) : [];
  if (!match) {
    return {
      title: `Cibles : ${downs}`,
      lines: [
        ...[load, speed, "B : recharger"],
        ...["Stick droit enfoncé : arme suivante", "Y : menu"],
      ],
    };
  }
  const { aim, stealth } = hud ?? {};
  const wish = aim ? [`${MEDAL_NAMES[aim.medal]} : ${aim.line}`] : [];
  if (stealth) {
    const { place, step, steps } = stealth;
    return {
      title: `${step + 1} sur ${steps} : ${place}`,
      lines: [
        ...[`Vie ${vigour(me)}`, load, "B : changer ce qu’on a en main"],
        ...[`Depuis ${clock(match.played)}`, ...wish, speed, "Y : menu"],
      ],
    };
  }
  const board = scoreboard(world);
  const { score, goal, place, rival, rivalScore, quest, unit } = board;
  const left = board.left ?? match.left;
  const armor = Math.ceil(me.armor);
  const { charms } = me;
  const points = world.siege
    ? `Vague ${score}`
    : unit
      ? `Score : ${score} ${unit}`
      : `Score : ${score} sur ${goal} (${place === 1 ? "1er" : `${place}e`})`;
  const others =
    world.siege || world.drill
      ? `Encore ${rivalScore} ${rival}`
      : `${rival} : ${rivalScore}`;
  return {
    title: [
      `Vie ${vigour(me)}`,
      ...(armor > 0 ? [`armure ${armor}`] : []),
      ...(charms > 0 ? [`${charms} talisman${s(charms)}`] : []),
    ].join(", "),
    lines: [
      ...[load, points],
      // (sept lignes tiennent : la médaille à viser compte plus que le rival)
      ...(wish.length ? wish : rival ? [others] : []),
      ...(quest ? [quest] : []),
      ...(left === Infinity ? [] : [`Reste ${clock(left)}`]),
      ...[speed, "Y : menu"],
    ],
  };
}

/** Ce que ferait la gâchette gauche, quand ça ne se devine pas */
const HINTS: Partial<Record<NonNullable<HudState["door"]>, string>> = {
  Assommer: "Gâchette gauche : l’assommer",
  Talisman: "Gâchette gauche : coller un talisman",
  Tourelle: "Gâchette gauche : prendre la tourelle",
  Caméras: "Gâchette gauche : regarder par les caméras",
};

/** La phrase sous le regard : l'annonce du jeu, puis le geste possible, puis les gardes */
export const toastOf = (
  notice: string | null,
  hud: Partial<Seen> | null,
): string | null =>
  notice ?? (hud?.door && HINTS[hud.door]) ?? hud?.stealth?.news ?? null;

/** Au-dessus de l'écran d'une caméra */
export const cameraPage = ({ camera, heat }: Partial<Seen>): Page => ({
  title: `Caméra ${camera?.at ?? 1} sur ${camera?.of ?? 1}${(heat ?? 0) >= 100 ? " : surchauffe" : ""}`,
  lines: ["Stick droit enfoncé : la suivante. Gâchette gauche : se lever"],
});

/** À terre : par qui, et pour combien de temps. `alone` : sans ami à attendre */
export function fallenPage(
  world: World,
  alone: boolean,
  notice: string | null = null,
): Page {
  const { me } = world;
  const { killer, since } = me;
  const left = Math.max(1, Math.ceil(FIGHT.respawn - since));
  const title =
    killer && killer !== me ? `Eu par ${killer.name}` : "Vous voilà à terre";
  const said = notice ? [notice] : [];
  return isOut(world, me)
    ? {
        title,
        lines: [
          ...said,
          "C’est fini pour vous. Les autres terminent.",
          ...(alone ? ["A : voir le résultat"] : []),
        ],
      }
    : { title, lines: [...said, `Retour dans ${left} s`] };
}

/** En ligne, ce qu'on attend ; nul : rien */
export const waitPage = (state: PlayState | null): Page | null =>
  state === "waiting"
    ? { title: "On attend les autres", lines: ["Ils chargent la carte…"] }
    : state === "away"
      ? { title: "L’hôte ne répond plus", lines: ["On l’attend…"] }
      : null;
