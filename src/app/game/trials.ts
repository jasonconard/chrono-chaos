import type { CastId } from "../sim/cast";
import type { DrillId } from "../sim/drills";
import type { Level } from "../sim/level";
import type { MapId } from "../sim/maps";
import type { Twists } from "../sim/twists";
import type { WeaponId } from "../sim/weapon";
import { MatchRules, advised } from "./match-rules";
import type { Goals } from "./medals";

/** Trois ligues de matchs, puis quatre familles de défis */
export const LEAGUES = ["amateur", "pro", "elite"] as const;
export const FAMILIES = [
  ...LEAGUES,
  ...(["range", "smash", "race", "twist"] as const),
] as const;
/** L'infiltration n'a pas encore d'entrée dans les Défis */
export type Family = (typeof FAMILIES)[number] | "stealth";

export const FAMILY_NAMES: Readonly<Record<Family, string>> = {
  ...{ amateur: "Amateur", pro: "Pro", elite: "Élite" },
  ...{ range: "Stand de tir", smash: "Casse-tout" },
  ...{ race: "Course", twist: "Contraintes" },
  stealth: "Infiltration",
};

/** Ce qu'on gagne avec l'argent : un personnage, ou une pièce du créateur */
export type Reward =
  { readonly cast: CastId } | { readonly piece: string; readonly name: string };

/** Un match ou un défi aux règles imposées ; on n'y choisit que son personnage */
export interface Trial extends Goals {
  readonly id: string;
  readonly family: Family;
  readonly name: string;
  /** Ce qui le rend drôle */
  readonly line: string;
  readonly map: MapId;
  readonly rules: MatchRules;
  readonly level: Level;
  /** La première pour tous au départ, les autres à trouver ; pas forcément cinq */
  readonly set: readonly WeaponId[];
  /** Les adversaires, tirés là-dedans ; et mes équipiers, s'il en faut d'autres */
  readonly foes?: readonly CastId[];
  readonly mates?: readonly CastId[];
  /** Ou chacun à sa place, et autant qu'il en faut du même */
  readonly lineup?: readonly CastId[];
  readonly twists?: Twists;
  /** Un défi, seul sur la carte (sim/drills.ts) */
  readonly drill?: DrillId;
  readonly reward: Reward;
}

const cast = (id: CastId): Reward => ({ cast: id });
const piece = (id: string, name: string): Reward => ({ piece: id, name });
const win = (
  measure: Goals["measure"],
  ...steps: Goals["steps"]
): Omit<Goals, "lines"> => ({ measure, win: true, steps });
const WEST = ["cowboy", "ada", "rascasse", "piquant", "alba"] as const;
const COURT = ["gontran", "melisande", "sigrun", "malo", "rosa"] as const;
const OFFICE = [
  ...(["bruno", "victoria", "kevin", "katya", "lenny"] as const),
  ...(["nyx", "toner", "johnny"] as const),
];
const MOB = ["vinnie", "dahlia", "marlow", "donato", "eddie"] as const;
const CREW = [
  ...(["vrac", "grabuge", "broutille", "xzirr", "comete"] as const),
  ...(["rouille", "brutus", "juno", "planton"] as const),
];
const NIGHT = [
  ...(["jun", "reiko", "wasabi", "ponpon", "goro"] as const),
  ...(["nyx", "toner", "lenny", "kevin"] as const),
];
const FARM = [
  ...(["barbotin", "cabriole", "thermidor", "piquant"] as const),
  ...(["ramier", "cagouille", "hortense", "coprin"] as const),
];
const GRAVES = [
  ...(["suaire", "compost", "canape", "rogaton"] as const),
  ...(["demesure", "girolle"] as const),
];

const SPACE = ["raygun", "beam", "laser", "launcher", "ricochet"] as const;
const ALLEY = ["revolver", "colt", "tommy", "pump", "molotov"] as const;
const TOWER = ["nine", "ninepair", "uzi", "sniper", "launcher"] as const;
const MANOR = ["revolver", "pump", "crossbow", "axe", "molotov"] as const;
const KARAOKE = ["nine", "mic", "plush", "uzi", "katana"] as const;

/** Sans bonus : les médailles sont réglées sans */
const imposed = (mode: MatchRules["mode"]) => ({
  ...advised(mode),
  boosts: false,
});

const AMATEUR: readonly Trial[] = [
  {
    ...{ id: "bienvenue", family: "amateur", map: "town", level: "easy" },
    name: "Bienvenue à Trou-les-Mouches",
    line: "Trois as de la gâchette, et rien que des revolvers.",
    rules: { ...imposed("solo"), bots: 3, goal: 10, time: 240 },
    ...{ set: ["revolver", "pair"], foes: WEST },
    ...win("lead", 0, 3, 6, 9),
    reward: cast("barnabe"),
  },
  {
    ...{ id: "portes-ouvertes", family: "amateur", map: "castle" },
    name: "Portes ouvertes au château",
    line: "Visite gratuite. Arcs et lance-pierres fournis à l’entrée.",
    rules: { ...imposed("teams"), bots: 5, goal: 12, time: 300 },
    ...{ level: "easy", set: ["bow", "sling"], foes: COURT },
    ...win("lead", 0, 3, 6, 9),
    reward: cast("itzel"),
  },
  {
    ...{ id: "pot-de-depart", family: "amateur", map: "tower", level: "easy" },
    name: "Pot de départ",
    line: "On fête un départ. Le vôtre, si tout se passe bien pour eux.",
    rules: { ...imposed("survival"), bots: 4, lives: 3, time: 300 },
    ...{ set: ["extinguisher", "nine", "umbrella", "bat"], foes: OFFICE },
    ...win("kills", 0, 5, 8, 11),
    reward: cast("gaston"),
  },
  {
    ...{ id: "tournee", family: "amateur", map: "alley", level: "easy" },
    name: "Tournée du patron",
    line: "Trois coins de rue à tenir. La famille n’est pas d’accord.",
    rules: { ...imposed("zones"), bots: 5, points: 100, time: 300 },
    ...{ set: ALLEY, foes: MOB, mates: ["ada", "otto", "lucienne", "lenny"] },
    ...win("lead", 0, 25, 50, 80),
    reward: piece("tenue-detective", "Imper de détective"),
  },
  {
    ...{ id: "premier-contact", family: "amateur", map: "planet" },
    name: "Premier contact",
    line: "Ici on saute trois fois plus haut. Eux aussi.",
    rules: { ...imposed("solo"), bots: 4, goal: 10, time: 240 },
    ...{ level: "easy", set: SPACE, foes: CREW },
    ...win("lead", 0, 3, 5, 8),
    reward: cast("comete"),
  },
  {
    ...{ id: "visite-guidee", family: "amateur", map: "manor", level: "easy" },
    name: "Visite guidée",
    line: "Merci de ne pas toucher les autres visiteurs.",
    rules: { ...imposed("virus"), bots: 5, time: 120 },
    ...{ set: MANOR, foes: GRAVES, twists: { healthy: true } },
    ...{ measure: "sane", win: false, steps: [40, 75, 120, 124] },
    lines: { gold: "Rester sain jusqu’au bout" },
    reward: piece("tenue-gouvernante", "Robe de service"),
  },
  {
    ...{ id: "scene-ouverte", family: "amateur", map: "karaoke" },
    name: "Scène ouverte",
    line: "Tout le monde a un micro. Personne n’a répété.",
    rules: { ...imposed("solo"), bots: 4, goal: 10, time: 240 },
    ...{ level: "easy", set: ["mic", "plush", "nine"], foes: NIGHT },
    ...win("lead", 0, 3, 5, 8),
    reward: cast("jun"),
  },
];

const PRO: readonly Trial[] = [
  {
    ...{ id: "comptes", family: "pro", map: "town", level: "normal" },
    name: "L’heure des comptes",
    line: "Quarante-cinq secondes au départ. Le reste se gagne.",
    rules: { ...imposed("countdown"), bots: 5, clock: 45, bonus: 20 },
    ...{ set: ["revolver", "pair", "sawed", "bow", "dynamite"], foes: WEST },
    ...win("kills", 0, 2, 4, 7),
    reward: cast("piquant"),
  },
  {
    ...{ id: "roi", family: "pro", map: "castle", level: "normal" },
    name: "Le roi est tombé",
    line: "La succession se règle à la hache, ou à la dynamite.",
    rules: { ...imposed("hourglass"), bots: 5, points: 60, time: 300 },
    set: ["axe", "dynamite", "hammer", "potion", "trident"],
    ...{ foes: COURT, ...win("sand", 0, 15, 35, 52) },
    reward: cast("coprin"),
  },
  {
    ...{ id: "heures-sup", family: "pro", map: "tower", level: "normal" },
    name: "Heures sup",
    line: "Trois contre cinq. Le service est en sous-effectif, comme toujours.",
    rules: { ...imposed("teams"), bots: 7, goal: 15, time: 300 },
    ...{ set: TOWER, foes: OFFICE, twists: { allies: 3 } },
    ...win("lead", 0, 3, 6, 10),
    reward: cast("toner"),
  },
  {
    ...{ id: "nuit", family: "pro", map: "alley", level: "normal" },
    name: "La nuit est à nous",
    line: "Un coup au but suffit. À eux aussi.",
    rules: { ...imposed("solo"), bots: 7, goal: 15, time: 300, lethal: true },
    ...{ set: ALLEY, foes: MOB, ...win("lead", 0, 3, 6, 9) },
    reward: cast("ramier"),
  },
  {
    ...{ id: "tempete", family: "pro", map: "planet", level: "normal" },
    name: "Tempête annoncée",
    line: "Avis de sable. Puis avis de sable. Puis re-avis de sable.",
    rules: { ...imposed("zones"), bots: 7, points: 150, time: 300 },
    ...{ set: SPACE, foes: CREW, twists: { stormy: true } },
    ...win("lead", 0, 30, 60, 100),
    reward: cast("juno"),
  },
  {
    ...{ id: "veillee", family: "pro", map: "manor", level: "normal" },
    name: "Veillée funèbre",
    line: "Les défunts sont en avance. Trois vies, pas une de plus.",
    rules: { ...imposed("horde"), lives: 3 },
    set: MANOR,
    ...{ measure: "wave", win: false, steps: [5, 6, 8, 11] },
    reward: piece("tenue-cuisiniere", "Robe à pois et saucisses"),
  },
  {
    ...{ id: "tete-affiche", family: "pro", map: "karaoke", level: "normal" },
    name: "Tête d’affiche",
    line: "Il n’y a qu’une vedette. Elle est grande, et elle fait des jaloux.",
    rules: { ...imposed("colossus"), bots: 7, points: 60, time: 300 },
    ...{ set: KARAOKE, foes: NIGHT, ...win("sand", 0, 10, 25, 45) },
    reward: piece("coiffure-brushing", "Brushing immense"),
  },
  {
    ...{ id: "dernier-rappel", family: "pro", map: "karaoke" },
    name: "Dernier rappel",
    line: "La salle est comble, et Personne n’a réservé. Trois vies.",
    rules: { ...imposed("horde"), lives: 3 },
    ...{ level: "normal", set: KARAOKE },
    ...{ measure: "wave", win: false, steps: [5, 7, 9, 12] },
    reward: cast("rancune"),
  },
];

const ELITE: readonly Trial[] = [
  {
    ...{ id: "reglement", family: "elite", map: "town", level: "hard" },
    name: "Règlement de comptes",
    line: "Une vie, un coup. On ne se relève pas pour discuter.",
    rules: {
      ...{ ...imposed("survival"), bots: 5, lives: 1, time: 300 },
      lethal: true,
    },
    set: ["revolver", "pair", "sawed", "bow", "musket"],
    ...{ foes: WEST, ...win("kills", 0, 1, 2, 4) },
    reward: cast("soupape"),
  },
  {
    ...{ id: "tetes", family: "elite", map: "castle", level: "hard" },
    name: "Dîner de têtes",
    line: "Seuls les tirs à la tête comptent. Visez les chapeaux.",
    rules: { ...imposed("solo"), bots: 7, goal: 10, time: 300 },
    set: ["revolver", "bow", "crossbow", "musket", "flintlock"],
    ...{ foes: COURT, twists: { headOnly: true } },
    ...win("lead", 0, 2, 5, 8),
    reward: cast("thermidor"),
  },
  {
    ...{ id: "plan-social", family: "elite", map: "tower", level: "hard" },
    name: "Plan social",
    line: "Le sablier tourne, et l’infirmerie a fermé.",
    rules: {
      ...{ ...imposed("hourglass"), bots: 7, points: 60, time: 300 },
      kits: false,
    },
    ...{ set: TOWER, foes: OFFICE, ...win("sand", 0, 10, 25, 45) },
    reward: cast("brutus"),
  },
  {
    ...{ id: "dernier-service", family: "elite", map: "alley", level: "hard" },
    name: "Dernier service",
    line: "Deux contre six. Oui, nous avons bien compté.",
    rules: { ...imposed("teams"), bots: 7, goal: 15, time: 300 },
    ...{ set: ALLEY, foes: MOB, twists: { allies: 2 } },
    ...win("lead", 0, 3, 6, 9),
    reward: cast("cabriole"),
  },
  {
    ...{ id: "controle", family: "elite", map: "planet", level: "hard" },
    name: "Contrôle fiscal",
    line: "Basse-cour et Cie n’a rien déclaré. Votre temps est compté.",
    rules: { ...imposed("countdown"), bots: 7, clock: 60, bonus: 15 },
    ...{ set: SPACE, foes: FARM, ...win("kills", 0, 3, 5, 8) },
    reward: cast("planton"),
  },
  {
    ...{ id: "reveil", family: "elite", map: "manor", level: "hard" },
    name: "Réveil de la Villa",
    line: "Une seule vie. Ne la prêtez à personne.",
    rules: { ...imposed("horde"), lives: 1 },
    set: MANOR,
    ...{ measure: "wave", win: false, steps: [3, 5, 7, 10] },
    reward: cast("noel"),
  },
  {
    ...{ id: "heure-de-pointe", family: "elite", map: "karaoke" },
    name: "Heure de pointe",
    line: "Un colis à voler, quatre immeubles, et tout le quartier debout.",
    rules: { ...imposed("heist"), bots: 7, bags: 4, time: 300 },
    ...{ level: "hard", set: KARAOKE, foes: NIGHT },
    ...win("lead", 0, 2, 3, 4),
    reward: cast("wasabi"),
  },
  {
    ...{ id: "bout-du-fil", family: "elite", map: "karaoke", level: "hard" },
    name: "Au bout du fil",
    line: "Une seule vie, qui ne tient qu’à un fil. Méfiez-vous du plafond.",
    rules: { ...imposed("horde"), lives: 1 },
    set: KARAOKE,
    ...{ measure: "wave", win: false, steps: [3, 6, 8, 11] },
    reward: cast("filandre"),
  },
];

const TWIST: readonly Trial[] = [
  {
    ...{ id: "poele", family: "twist", map: "town", level: "easy" },
    name: "À la poêle",
    line: "Ils ont des fusils. Vous avez une poêle. Et du cran.",
    rules: { ...imposed("solo"), bots: 3, goal: 10, time: 240 },
    ...{ set: ["musket", "sawed", "steam"], foes: WEST },
    ...{ twists: { only: "pan" }, ...win("lead", 0, 3, 6, 9) },
    reward: piece("tenue-jardin", "Robe de jardin et tablier"),
  },
  {
    ...{ id: "une-balle", family: "twist", map: "tower", level: "normal" },
    name: "Une balle, et une seule",
    line: "La comptabilité a revu votre budget munitions.",
    rules: { ...imposed("solo"), bots: 4, goal: 10, time: 300 },
    set: ["colt", "nine", "sniper", "pump"],
    ...{ foes: OFFICE, twists: { single: true } },
    ...win("lead", 0, 2, 4, 7),
    reward: cast("firmin"),
  },
  {
    ...{ id: "fourmis", family: "twist", map: "alley", level: "normal" },
    name: "Des fourmis dans les jambes",
    line: "Qui s’arrête perd de la santé. Le trottoir est très animé.",
    rules: { ...imposed("solo"), bots: 5, goal: 10, time: 300 },
    ...{ set: ALLEY, foes: MOB, twists: { restless: true } },
    ...win("lead", 0, 2, 5, 8),
    reward: piece("tenue-labo", "Blouse de laboratoire"),
  },
  {
    ...{ id: "mains-moites", family: "twist", map: "castle", level: "normal" },
    name: "Les mains moites",
    line: "Une victime, et l’arme vous échappe. Trouvez-en une autre.",
    rules: { ...imposed("solo"), bots: 5, goal: 10, time: 300 },
    set: ["revolver", "bow", "crossbow", "sawed", "katana"],
    ...{ foes: COURT, twists: { disarm: true } },
    ...win("lead", 0, 2, 5, 8),
    reward: cast("barbotin"),
  },
  {
    ...{ id: "tout-doux", family: "twist", map: "karaoke", level: "normal" },
    name: "Tout doux",
    line: "Ils ont des fusils. Vous avez des peluches.",
    rules: { ...imposed("solo"), bots: 5, goal: 10, time: 300 },
    ...{ set: ["nine", "uzi", "katana"], foes: NIGHT },
    ...{ twists: { only: "plush" }, ...win("lead", 0, 2, 4, 7) },
    reward: piece("tenue-peluche", "Costume de mascotte"),
  },
];

/** Seul sur la carte, contre la montre */
const alone = (time: number): Pick<Trial, "rules" | "level"> => ({
  rules: { ...imposed("solo"), bots: 0, time, kits: false },
  level: "easy",
});

const RANGE: readonly Trial[] = [
  {
    ...{ id: "stand-ville", family: "range", map: "town" },
    name: "La foire de Trou-les-Mouches",
    line: "Visez les bandits. La mamie à la tarte n’a rien fait.",
    ...{ ...alone(60), set: ["revolver"], drill: "stand-ville" },
    ...{ measure: "points", win: false, steps: [1200, 4000, 9000, 18000] },
    reward: piece("haut-poncho", "Poncho et pancarte"),
  },
  {
    ...{ id: "stand-chateau", family: "range", map: "castle" },
    name: "Le tournoi des archers",
    line: "Des brigands en carton. Le moine, lui, est là pour le fromage.",
    ...{ ...alone(60), set: ["bow"], drill: "stand-chateau" },
    ...{ measure: "points", win: false, steps: [700, 1800, 4000, 7000] },
    reward: cast("dorian"),
  },
  {
    ...{ id: "stand-alley", family: "range", map: "alley" },
    name: "Tir groupé",
    line: "Cinquante balles, zéro excuse. Épargnez le livreur de lait.",
    ...{ ...alone(60), set: ["tommy"], drill: "stand-alley" },
    ...{ measure: "points", win: false, steps: [1200, 5000, 14000, 28000] },
    reward: cast("roxy"),
  },
  {
    ...{ id: "stand-planete", family: "range", map: "planet" },
    name: "Zone de non-droit d’asile",
    line: "Pirates à éliminer, touriste à photographier. Pas l’inverse.",
    ...{ ...alone(60), set: ["beam"], drill: "stand-planete" },
    ...{ measure: "points", win: false, steps: [500, 1000, 1450, 1850] },
    reward: piece("haut-gardien", "Plastron et barrière"),
  },
  {
    ...{ id: "stand-karaoke", family: "range", map: "karaoke" },
    name: "Un lot à tous les coups",
    line: "Des peluches contre du carton. Le client a toujours raison.",
    ...{ ...alone(60), set: ["plush"], drill: "stand-karaoke" },
    ...{ measure: "points", win: false, steps: [500, 1100, 1900, 2800] },
    reward: piece("chapeau-lunettes-fumees", "Grandes lunettes fumées"),
  },
];

const SMASH: readonly Trial[] = [
  {
    ...{ id: "saloon", family: "smash", map: "town" },
    name: "Dernière tournée",
    line: "Le saloon ferme. Rien ne doit rester debout.",
    ...{ ...alone(75), set: ["pair"], drill: "saloon" },
    ...{ measure: "points", win: true, steps: [0, 1500, 2500, 3300] },
    reward: piece("tenue-sauveteur", "Maître-nageur et bouée"),
  },
  {
    ...{ id: "cuisines", family: "smash", map: "castle" },
    name: "Cauchemar aux cuisines",
    line: "Une poêle, vingt récipients. La recette est simple.",
    ...{ ...alone(75), set: ["pan"], drill: "cuisines" },
    ...{ measure: "points", win: true, steps: [0, 1400, 2100, 2550] },
    reward: piece("haut-chaudiere", "Plastron de chaudière"),
  },
  {
    ...{ id: "bureaux", family: "smash", map: "tower" },
    name: "Mise à jour du parc informatique",
    line: "Les écrans sont obsolètes. Les plantes aussi, par solidarité.",
    ...{ ...alone(90), set: ["uzi"], drill: "bureaux" },
    ...{ measure: "points", win: true, steps: [0, 1700, 3000, 4100] },
    reward: piece("haut-photocopieuse", "Capot de copieur"),
  },
  {
    ...{ id: "salle-a-manger", family: "smash", map: "manor" },
    name: "Service à la japonaise",
    line: "Le dîner est servi. Le sabre aussi.",
    ...{ ...alone(90), set: ["katana"], drill: "salle-a-manger" },
    ...{ measure: "points", win: true, steps: [0, 1400, 2200, 2750] },
    reward: cast("hortense"),
  },
  {
    ...{ id: "comptoir", family: "smash", map: "karaoke" },
    name: "La note de trop",
    line: "Le bar a six places et beaucoup de verres. Chantez fort.",
    ...{ ...alone(90), set: ["mic"], drill: "comptoir" },
    ...{ measure: "points", win: true, steps: [0, 1700, 2600, 3300] },
    reward: piece("haut-sushi", "Veste croisée de chef"),
  },
];

const RACE: readonly Trial[] = [
  {
    ...{ id: "toits", family: "race", map: "town" },
    name: "Livraison par les toits",
    line: "Le courrier passe toujours. Les tuiles, moins.",
    ...{ ...alone(120), set: ["revolver"], drill: "toits" },
    ...{ measure: "time", win: true, steps: [75, 50, 36, 29] },
    reward: piece("tenue-livreur", "Coursier à coquille"),
  },
  {
    ...{ id: "remparts", family: "race", map: "castle" },
    name: "Le tour du propriétaire",
    line: "Tous les remparts, au pas de course. Vue imprenable, pas le temps.",
    ...{ ...alone(120), set: ["sling"], drill: "remparts" },
    ...{ measure: "time", win: true, steps: [75, 52, 39, 31] },
    reward: cast("goro"),
  },
  {
    ...{ id: "ravin", family: "race", map: "planet" },
    name: "La ruée vers le ravin",
    line: "Faible gravité, forte pente. Gardez les pieds sur Terre, ou pas.",
    ...{ ...alone(120), set: ["raygun"], drill: "ravin" },
    ...{ measure: "time", win: true, steps: [75, 50, 38, 29] },
    reward: piece("haut-frigo", "Torse de frigo"),
  },
  {
    ...{ id: "cave-au-grenier", family: "race", map: "manor" },
    name: "De la cave au grenier",
    line: "Visite express. Les bibliothèques s’ouvrent, si on insiste.",
    ...{ ...alone(120), set: ["crossbow"], drill: "cave-au-grenier" },
    ...{ measure: "time", win: true, steps: [75, 50, 38, 31] },
    reward: cast("cagouille"),
  },
  {
    ...{ id: "dernier-metro", family: "race", map: "karaoke" },
    name: "Le dernier métro",
    line: "Il part dans une minute. L’escalator est en panne depuis mars.",
    ...{ ...alone(120), set: ["nine"], drill: "dernier-metro" },
    ...{ measure: "time", win: true, steps: [70, 48, 36, 28] },
    reward: piece("chaussures-geta", "Sandales de bois"),
  },
];

/** Toutes les épreuves, dans l'ordre où elles s'ouvrent */
export const TRIALS: readonly Trial[] = [
  ...[...AMATEUR, ...PRO, ...ELITE],
  ...[...RANGE, ...SMASH, ...RACE, ...TWIST],
];

export const trialsOf = (family: Family): readonly Trial[] =>
  TRIALS.filter((trial) => trial.family === family);

/**
 * À l'essai, ouvert par son adresse (#/jeu?epreuve=coffre-du-patron) ; sa récompense reste
 * à choisir.
 */
export const HEIST: Trial = {
  ...{ id: "coffre-du-patron", family: "stealth", map: "karaoke" },
  name: "Le coffre du patron",
  line: "De la ruelle au bureau, sans réveiller tout le quartier.",
  rules: {
    ...{ ...imposed("solo"), bots: 7, goal: 99, time: Infinity },
    kits: false,
  },
  ...{ level: "normal", set: ["nine"] },
  // (dans l'ordre des rondes, karaoke-stealth.ts : le chef garde le coffre)
  lineup: ["kenji", "mika", "kenji", "mika", "kenji", "mika", "ronfle"],
  ...{ measure: "points", win: true, steps: [0, 600, 900, 1000] },
  lines: {
    bronze: "Arriver au coffre",
    silver: "Arriver au coffre avec 600 points",
    gold: "Arriver au coffre avec 900 points",
  },
  reward: piece("", ""),
  drill: "coffre-du-patron",
};

export const ALL_TRIALS: readonly Trial[] = [...TRIALS, HEIST];

export const findTrial = (id: unknown): Trial | null =>
  ALL_TRIALS.find((trial) => trial.id === id) ?? null;

export const isLeague = (family: Family): boolean =>
  LEAGUES.some((one) => one === family);
