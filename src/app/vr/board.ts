import { clock } from "../game/hud-state";
import { type Rank, scoreboard } from "../game/standings";
import { WEAPON_NAMES } from "../game/weapon-names";
import { vigour } from "../game/colossus-tale";
import { FIGHT } from "../sim/fighter";
import type { World } from "../sim/world";
import { type Run, linesOf } from "./measures";

export interface Page {
  readonly title: string;
  readonly lines: readonly string[];
}

/** Au classement, les premiers ; soi en plus, si l'on est plus loin */
const TOP = 5;

const plural = (count: number, word: string) =>
  `${count} ${word}${count > 1 ? "s" : ""}`;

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
        ...["Stick droit enfoncé : arme suivante", "Y tenu : sortir"],
      ],
    };
  }
  const { score, goal, place, rival, rivalScore } = scoreboard(world);
  const armor = Math.ceil(me.armor);
  return {
    title: `Vie ${vigour(me)}${armor > 0 ? `, armure ${armor}` : ""}`,
    lines: [
      load,
      `Score : ${score} sur ${goal} (${place === 1 ? "1er" : `${place}e`})`,
      `${rival} : ${rivalScore}`,
      ...(match.left === Infinity ? [] : [`Reste ${clock(match.left)}`]),
      ...[speed, "Y tenu : sortir"],
    ],
  };
}

/** À terre : par qui, et pour combien de temps */
export function fallenPage({ me }: World): Page {
  const { killer, since } = me;
  const left = Math.max(1, Math.ceil(FIGHT.respawn - since));
  return {
    title:
      killer && killer !== me ? `Eu par ${killer.name}` : "Vous voilà à terre",
    lines: [`Retour dans ${left} s`],
  };
}

/** La partie finie : le classement, et quoi faire ensuite */
export function endPage(ranks: readonly Rank[]): Page {
  const mine = ranks.findIndex(({ me }) => me);
  const row = ({ name, kills, deaths }: Rank, i: number) =>
    `${i + 1}. ${name} : ${plural(kills, "victime")}, ${plural(deaths, "mort")}`;
  const rows = ranks.map(row);
  return {
    title: mine === 0 ? "Victoire !" : `Partie finie : ${mine + 1}e`,
    lines: [
      ...rows.slice(0, TOP),
      ...(mine >= TOP ? [rows[mine]!] : []),
      "A : rejouer. Y tenu : sortir",
    ],
  };
}
