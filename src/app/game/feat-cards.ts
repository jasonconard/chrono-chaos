import type { FeatId } from "../sim/feats";
import type { IconName } from "../shared/icon.component";

/** L'image d'un succès dans le profil, et un indice pour qui ne l'a jamais eu */
export const FEAT_CARDS: Readonly<
  Record<FeatId, { readonly icon: IconName; readonly hint: string }>
> = {
  lynx: { icon: "eye", hint: "Toucher de très loin" },
  sniper: { icon: "target", hint: "Garder ses distances" },
  hatter: { icon: "face", hint: "Viser le chapeau" },
  surgeon: { icon: "scissors", hint: "Ne rien gâcher" },
  sprinkler: { icon: "water", hint: "Tirer, puis viser" },
  sieve: { icon: "shield", hint: "Tout prendre pour soi" },
  bloody: { icon: "bolt", hint: "Enchaîner sans tomber" },
  coward: { icon: "wall", hint: "Rester bien à l’abri" },
  pillar: { icon: "bottle", hint: "Traîner au bar" },
  perched: { icon: "up", hint: "Voir les choses de haut" },
  scrounger: { icon: "sack", hint: "Dépouiller les vaincus" },
  clumsy: { icon: "warn", hint: "Lancer trop près" },
  boom: { icon: "force", hint: "Faire tout sauter" },
  decorator: { icon: "chandelier", hint: "Laisser tomber le décor" },
  brawler: { icon: "swords", hint: "Régler ça de près" },
  vulture: { icon: "skull", hint: "Achever un blessé" },
  acrobat: { icon: "redo", hint: "Rouler, glisser, sauter" },
  marathon: { icon: "run", hint: "Ne jamais s’arrêter" },
  statue: { icon: "body", hint: "Ne presque pas bouger" },
  scapegoat: { icon: "hammers", hint: "Un rival vous en veut" },
  last: { icon: "flag", hint: "Conclure la partie" },
  grudge: { icon: "swap", hint: "Rendre la pareille" },
  miracle: { icon: "heart", hint: "Gagner à bout de forces" },
  kingslayer: { icon: "trophy", hint: "Faire tomber le premier" },
  dry: { icon: "close", hint: "Oublier de recharger" },
  gravity: { icon: "down", hint: "Regarder où l’on marche" },
  flash: { icon: "wait", hint: "Revenir, et repartir" },
  dabbler: { icon: "checklist", hint: "Changer souvent d’arme" },
  faithful: { icon: "thumb", hint: "Garder la même arme" },
  matador: { icon: "curtain", hint: "Rouler, puis tirer" },
  vandal: { icon: "glass", hint: "Casser ce qui casse" },
  cats: { icon: "paw", hint: "Déranger un chat" },
  glutton: { icon: "fork", hint: "Tout ramasser" },
};
