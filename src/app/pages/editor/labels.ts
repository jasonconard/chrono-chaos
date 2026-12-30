import {
  type Blueprint,
  type Choice,
  type Era,
  type Gadget,
  type GadgetKind,
  type Joint,
  MOST_WORKS,
  type Rim,
  type Side,
} from "../../craft/blueprint";
import type { Report } from "../../craft/check";
import type { GadgetRefusal, Trouble } from "../../craft/gadgets";
import type { PointChoice } from "../../craft/points";
import {
  SEEN,
  type WireRefusal,
  camerasOf,
  seenBy,
  servedBy,
} from "../../craft/wires";
import { isSwitch } from "../../craft/works";
import { MODE_NAMES } from "../../game/match-rules";
import type { IconName } from "../../shared/icon.component";

/** Ce qui se met sur un côté de mur, dans l'ordre du panneau */
export const JOINTS: readonly {
  readonly kind: Joint;
  readonly name: string;
  readonly icon: IconName;
}[] = [
  { kind: "wall", name: "Mur plein", icon: "wall" },
  { kind: "door", name: "Porte", icon: "door" },
  { kind: "swing", name: "Battants", icon: "swing" },
  { kind: "arch", name: "Arche", icon: "arch" },
  { kind: "window", name: "Fenêtre", icon: "window" },
  { kind: "glass", name: "Vitre", icon: "glass" },
  { kind: "curtain", name: "Baie", icon: "curtain" },
  { kind: "rail", name: "Balustrade", icon: "rail" },
  { kind: "battlement", name: "Créneaux", icon: "battlement" },
  { kind: "bars", name: "Barreaux", icon: "bars" },
  { kind: "none", name: "Rien", icon: "gap" },
];

/** (le garde-corps d'une terrasse se met tout seul) */
export const jointOf = (kind: Joint) =>
  JOINTS.find((one) => one.kind === (kind === "parapet" ? "rail" : kind))!;

export const SIDE_NAMES: Readonly<Record<Side, string>> = {
  ...{ n: "Côté nord", s: "Côté sud", w: "Côté ouest", e: "Côté est" },
};

/** Ce qui ferme un côté du terrain, dans l'ordre du panneau */
export const RIM_KINDS: readonly {
  readonly kind: Rim;
  readonly name: string;
  readonly icon: IconName;
}[] = [
  { kind: "fence", name: "Clôture", icon: "rail" },
  { kind: "wall", name: "Mur", icon: "wall" },
  { kind: "rocks", name: "Rochers", icon: "rocks" },
  { kind: "void", name: "Vide", icon: "cliff" },
];

/** Un sol, et ses deux tons (soils.ts) */
export interface Soil {
  readonly name: string;
  readonly tones: readonly [string, string];
}

export const SOILS: Readonly<Record<Era, Soil>> = {
  town: { name: "Sable", tones: ["#d9a86a", "#c08f55"] },
  castle: { name: "Neige", tones: ["#dfe6f2", "#c3cfe3"] },
  tower: { name: "Béton", tones: ["#a2a6ae", "#7e828b"] },
  alley: { name: "Bitume", tones: ["#5a5d69", "#454752"] },
  planet: { name: "Terre rouge", tones: ["#ce7850", "#aa5a40"] },
  manor: { name: "Mousse", tones: ["#6a7e44", "#4f6337"] },
  karaoke: { name: "Asphalte", tones: ["#343a52", "#e0609a"] },
};

export const levelName = (level: number): string =>
  level === 0 ? "RDC" : `${level}`;

/** L'allure d'un point de jeu : une icône, ou un numéro */
export interface PointLook {
  readonly name: string;
  readonly tone: string;
  readonly icon: IconName | null;
  readonly text: string;
  /** À quoi il sert */
  readonly about: string;
}

const ARMS = "#ffb02a";
const CARE = "#5dff9b";

/** Les points de jeu, dans l'ordre de la bande (écran 7) */
export const POINT_KINDS: readonly (PointLook & {
  readonly choice: PointChoice;
})[] = [
  {
    ...{ choice: { kind: "spawn" }, name: "Départ", tone: "#35e0ff" },
    ...{ icon: "person", text: "", about: "On y commence, on y revient" },
  },
  ...([2, 3, 4, 5] as const).map((slot) => ({
    ...{ choice: { kind: "arm", slot } as const, name: `Arme ${slot}` },
    ...{ tone: ARMS, icon: null, text: `${slot}` },
    about: `La ${slot}ᵉ arme du set`,
  })),
  {
    ...{ choice: { kind: "kit", gives: "health" }, name: "Soin", tone: CARE },
    ...{ icon: "heart", text: "", about: "Rend des points de vie" },
  },
  {
    ...{ choice: { kind: "kit", gives: "armor" }, name: "Armure", tone: CARE },
    ...{ icon: "shield", text: "", about: "Encaisse à votre place" },
  },
  {
    ...{ choice: { kind: "area" }, name: "Zone", tone: "#b89bff" },
    ...{ icon: "flag", text: "", about: "À tenir. Le sablier est en A" },
  },
  {
    ...{ choice: { kind: "base" }, name: "Base", tone: "#ff9ad5" },
    ...{ icon: "sack", text: "", about: "Le butin d’un camp, au Magot" },
  },
  {
    ...{ choice: { kind: "gate" }, name: "Horde", tone: "#ff7a6a" },
    ...{ icon: "skull", text: "", about: "Les morts-vivants arrivent par là" },
  },
];

export const lookOf = (choice: PointChoice): PointLook =>
  POINT_KINDS.find(
    ({ choice: one }) => JSON.stringify(one) === JSON.stringify(choice),
  )!;

/** Un anneau à franchir, à son rang, ou un carton à toucher */
export const markLook = ({ quest }: Blueprint, at: number): PointLook =>
  quest?.kind === "range"
    ? {
        ...{ name: "Carton", tone: "#ffd42a", icon: "target", text: "" },
        about: "À toucher depuis « Votre départ »",
      }
    : {
        ...{ name: `Anneau ${at + 1}`, tone: "#ffd42a", icon: null },
        ...{ text: `${at + 1}`, about: "On les passe dans l’ordre" },
      };

const THINGS_LOST: Readonly<Record<Choice["kind"], string>> = {
  ...{ hall: "Salle", flight: "Escalier", house: "Bâtiment", thing: "Objet" },
  ...{ spawn: "Départ", arm: "Arme", kit: "Soin", area: "Zone" },
  ...{ base: "Base", gate: "Entrée", mound: "Plateau", ramp: "Rampe" },
  ...{ pool: "Bassin", fence: "Clôture", gadget: "Mécanisme" },
  mark: "Anneau",
};

/** Ce qui se pose dans l'onglet « Mécanismes » */
export interface GadgetLook {
  readonly kind: GadgetKind;
  readonly name: string;
  readonly icon: IconName;
  /** Ce qu'il fait, en une phrase */
  readonly about: string;
}

/** Les mécanismes, dans l'ordre de la bande : ce qui déclenche, puis ce qui obéit */
export const GADGET_KINDS: readonly GadgetLook[] = [
  {
    ...{ kind: "button", name: "Bouton", icon: "button" },
    about: "On appuie dessus, puis encore pour revenir en arrière",
  },
  {
    ...{ kind: "target", name: "Cible", icon: "target" },
    about: "On tire dessus, même de loin",
  },
  {
    ...{ kind: "plate", name: "Dalle", icon: "plate" },
    about: "On marche dessus : ça marche tant qu’on y reste",
  },
  {
    ...{ kind: "door", name: "Porte", icon: "leaves" },
    about: "Ferme un passage. Sans fil, elle s’ouvre à la main",
  },
  {
    ...{ kind: "gate", name: "Herse", icon: "portcullis" },
    about: "Ferme un passage, mais on voit et on tire au travers",
  },
  {
    ...{ kind: "secret", name: "Passage secret", icon: "bookcase" },
    about: "Une bibliothèque qui cache un passage",
  },
  {
    ...{ kind: "platform", name: "Plateforme", icon: "platform" },
    about: "Porte les joueurs d’un endroit à l’autre, ou d’un étage à l’autre",
  },
  {
    ...{ kind: "portal", name: "Téléporteur", icon: "portal" },
    about: "Deux bouts : on entre par l’un, on sort par l’autre",
  },
  {
    ...{ kind: "spring", name: "Tremplin", icon: "spring" },
    about: "Propulse jusqu’à son arrivée, même à l’étage",
  },
  {
    ...{ kind: "turret", name: "Tourelle", icon: "turret" },
    about: "Une mitrailleuse où l’on s’installe. Une seule par carte",
  },
  {
    ...{ kind: "lustre", name: "Lustre qui tombe", icon: "chandelier" },
    about: "On tire sur sa chaîne : il écrase qui est dessous",
  },
  {
    ...{ kind: "ceiling", name: "Plafond piégé", icon: "crusher" },
    about: "Ferme une pièce, puis descend. Il s’accroche par sa poulie",
  },
  {
    ...{ kind: "computer", name: "Ordinateur", icon: "computer" },
    about: "On y voit et on y tire par les caméras armées, trois au plus",
  },
  {
    ...{ kind: "camera", name: "Caméra armée", icon: "cctv" },
    about: "Au mur, en hauteur : elle tire depuis un ordinateur",
  },
];

export const gadgetLook = (kind: GadgetKind): GadgetLook =>
  GADGET_KINDS.find((one) => one.kind === kind)!;

/** Ce que commande un déclencheur : le verbe, puis une chose, puis plusieurs */
const ORDERS: readonly (readonly [
  ...[kind: GadgetKind | "lamp", verb: string, one: string, many: string],
])[] = [
  ["door", "ouvre", "porte", "portes"],
  ["gate", "lève", "herse", "herses"],
  ["secret", "ouvre", "passage secret", "passages secrets"],
  ["platform", "envoie", "plateforme", "plateformes"],
  ["portal", "allume", "téléporteur", "téléporteurs"],
  ["spring", "arme", "tremplin", "tremplins"],
  ["turret", "allume", "tourelle", "tourelles"],
  ["lustre", "décroche", "lustre", "lustres"],
  ["ceiling", "lâche", "plafond piégé", "plafonds piégés"],
  ["lamp", "éteint", "lampe", "lampes"],
];
/** Sans fil, il marche tout seul */
const ALONE: Partial<Record<GadgetKind, string>> = {
  ...{
    door: "Sans fil : s’ouvre à la main",
    gate: "Sans fil : s’ouvre à la main",
  },
  ...{ secret: "Sans fil : s’ouvre à la main" },
  platform: "Sans fil : va et vient",
  ...{
    portal: "Sans fil : toujours allumé",
    spring: "Sans fil : toujours prêt",
  },
  turret: "Sans fil : toujours allumée",
  lustre: "Sans fil : tombe si l’on tire sur sa chaîne",
};
const FEMININE: readonly GadgetKind[] = [
  ...(["door", "gate", "platform", "turret"] as const),
];
const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** Ce que fait ce mécanisme dans cette carte, en une phrase */
export function workOf(
  plan: Blueprint,
  gadget: Gadget,
  trouble: Trouble | null,
): string {
  const { id, kind } = gadget;
  if (trouble) {
    return trouble in BLOCKED
      ? BLOCKED[trouble as keyof typeof BLOCKED].about
      : capital(BROKEN[trouble as keyof typeof BROKEN]);
  }
  if (isSwitch(kind)) {
    const { gadgets, lamps } = servedBy(plan, id);
    const orders = ORDERS.flatMap(([sort, verb, one, many]) => {
      const count =
        sort === "lamp"
          ? lamps
          : gadgets.filter((gadget) => gadget.kind === sort).length;
      return count ? `${verb} ${count} ${count > 1 ? many : one}` : [];
    });
    return orders.length > 0
      ? capital(orders.join(", "))
      : "Ne commande rien encore";
  }
  if (kind === "computer") {
    return watching(plan, gadget);
  }
  if (kind === "camera") {
    const { length } = seenBy(plan, gadget);
    return length > 0
      ? `Visible sur ${length} ordinateur${length > 1 ? "s" : ""}`
      : IDLE.camera!.about;
  }
  const { length } = (plan.wires ?? []).filter(
    (wire) => "to" in wire && wire.to === id,
  );
  return length > 0
    ? `Commandé${FEMININE.includes(kind) ? "e" : ""} par ${length} déclencheur${length > 1 ? "s" : ""}`
    : kind === "ceiling"
      ? "Sans fil : l’arme posée dans la pièce le déclenche"
      : ALONE[kind]!;
}

/** Ce que montre un ordinateur */
function watching(plan: Blueprint, gadget: Gadget): string {
  const { length } = camerasOf(plan, gadget);
  const wired = plan.wires?.some(({ from }) => from === gadget.id);
  const cameras = `${length} caméra${length > 1 ? "s" : ""}`;
  return length === 0
    ? "Aucune caméra sur la carte"
    : wired
      ? `Montre ${cameras}`
      : `Sans fil : montre ${length < SEEN ? cameras : `les ${SEEN} premières caméras`}`;
}

/** Pourquoi un mécanisme, ou un fil, ne va pas là */
export const GADGET_REFUSED: Readonly<
  Record<GadgetRefusal | WireRefusal, string>
> = {
  wall: "Il faut un mur",
  doorway: "Il faut une porte ou une arche",
  closed: "Ce passage est déjà fermé",
  outside: "Il faut un sol où tenir debout",
  taken: "La place est prise",
  most: `${MOST_WORKS.gadgets} mécanismes au plus`,
  edge: "Il faut un sol plat, ou le bord d’un sol",
  flight: "Quelque chose gêne le vol",
  ride: "Quelque chose gêne la plateforme",
  hook: "Il faut un plafond, à 1 m des murs",
  chamber: "Il faut une pièce fermée, couverte, d’un seul étage, sans escalier",
  seat: "Il faut 1,30 m de mur libre, et de la place devant",
  only: "Un seul exemplaire par carte",
  eyes: "Trois caméras au plus par ordinateur",
  sort: "Ces deux-là ne se relient pas",
  circuits: "Trois groupes de lampes au plus",
  wires: `${MOST_WORKS.wires} fils au plus`,
};

/** Ce qui ne sert à rien, et ce qu'il lui manque */
const ORDERLESS = "Tirez un fil vers ce qui doit obéir";
const IDLE: Partial<
  Record<GadgetKind, { readonly title: string; readonly about: string }>
> = {
  button: { title: "Ce bouton ne commande rien", about: ORDERLESS },
  target: { title: "Cette cible ne commande rien", about: ORDERLESS },
  plate: { title: "Cette dalle ne commande rien", about: ORDERLESS },
  ceiling: {
    title: "Ce plafond ne sert à rien",
    about: "Reliez-le à un bouton, ou posez une arme dans sa pièce",
  },
  computer: {
    title: "Ordinateur sans caméra",
    about: "Posez une caméra armée quelque part sur la carte",
  },
  camera: {
    title: "Caméra que personne ne voit",
    about: "Aucun ordinateur ne la montre",
  },
};
/** Ce qu'un mécanisme en panne a perdu */
const BROKEN = {
  wall: "n’a plus de mur",
  doorway: "n’a plus de passage à fermer",
  floor: "n’a plus de place au sol",
  hook: "n’a plus de plafond où pendre",
  chamber: "n’a plus de pièce fermée",
  seat: "n’a plus de place pour son bureau",
} as const;
const BLOCKED = {
  flight: { title: "Vol gêné", about: GADGET_REFUSED.flight },
  ride: { title: "Trajet gêné", about: GADGET_REFUSED.ride },
  end: { title: "Arrivée sans sol", about: "Il ne mène plus nulle part" },
} as const;

/** Une ligne du contrôle : ce qui cloche, et pour quoi c'est gênant */
export function faultName(fault: Report["faults"][number]): {
  readonly title: string;
  readonly about: string;
} {
  const { blocks } = fault;
  const modes = blocks.map((mode) => MODE_NAMES[mode]).join(" et ");
  const about = modes ? `Pour ${modes}` : "";
  switch (fault.kind) {
    case "spawns":
      return {
        title: `Départs : ${fault.have} sur ${fault.want}`,
        about: "Pour ne pas réapparaître au même endroit",
      };
    case "arms":
      return {
        title: `Armes : ${fault.have} sur ${fault.want}`,
        about: "Une de chaque numéro, de 2 à 5",
      };
    case "kits":
      return {
        title: "Soin ou armure",
        about: "De quoi se refaire une santé",
      };
    case "areas":
      return { title: `Zones : ${fault.have} sur ${fault.want}`, about };
    case "bases":
      return { title: `Bases : ${fault.have} sur ${fault.want}`, about };
    case "lonely":
      return { title: "Salle isolée", about: "Personne ne peut y entrer" };
    case "cramped":
      return { title: "Salle encombrée", about: "On y circule mal" };
    case "pit":
      return {
        title: "Fosse sans issue",
        about: "On y tombe, et on n’en ressort pas",
      };
    case "lost":
      return {
        title: `${THINGS_LOST[fault.pick.kind]} hors d’atteinte`,
        about: "Personne ne peut y aller",
      };
    case "unseen":
      return {
        title: "Carton invisible",
        about: "On ne le voit pas depuis « Votre départ »",
      };
    case "marks":
      return {
        title: `Défi : ${fault.have} sur ${fault.want}`,
        about: "Posez-en d’autres dans l’onglet « Défi »",
      };
    case "props":
      return {
        title: "Défi : trop peu à casser",
        about: `${fault.want} objets au moins, dans « Décor », « À casser »`,
      };
    case "ledge":
      return {
        title: "Porte au bord du vide",
        about: "On risque de tomber en sortant",
      };
    case "idle":
      return IDLE[fault.what]!;
    case "broken":
      return {
        title: `${gadgetLook(fault.what).name} à retirer`,
        about: `Ce mécanisme ${BROKEN[fault.why]}`,
      };
    case "blocked": {
      const { title, about } = BLOCKED[fault.why];
      return { title: `${gadgetLook(fault.what).name} : ${title}`, about };
    }
  }
}
