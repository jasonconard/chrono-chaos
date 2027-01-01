import { clock } from "../game/hud-state";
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

/** Au poignet, pendant qu'on joue : sa vie, ses balles, le score, et la fluidité */
export function wristPage(world: World, run: Run | null): Page {
  const { me, match, downs } = world;
  const { weapon } = me;
  const { def, ammo, spare } = weapon;
  const name = WEAPON_NAMES[def.id];
  const load = def.melee
    ? name
    : weapon.reloading > 0
      ? `${name} : on recharge…`
      : `${name} : ${ammo}${match ? `, ${spare} en réserve` : ` sur ${def.magazine}`}`;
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
  const board = scoreboard(world);
  const { score, goal, place, rival, rivalScore, quest } = board;
  const left = board.left ?? match.left;
  const armor = Math.ceil(me.armor);
  return {
    title: `Vie ${vigour(me)}${armor > 0 ? `, armure ${armor}` : ""}`,
    lines: [
      load,
      `Score : ${score} sur ${goal} (${place === 1 ? "1er" : `${place}e`})`,
      `${rival} : ${rivalScore}`,
      ...(quest ? [quest] : []),
      ...(left === Infinity ? [] : [`Reste ${clock(left)}`]),
      ...[speed, "Y : menu"],
    ],
  };
}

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
