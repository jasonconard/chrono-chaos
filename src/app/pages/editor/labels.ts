import type { Choice, Era, Joint, Rim, Side } from "../../craft/blueprint";
import type { Report } from "../../craft/check";
import type { PointChoice } from "../../craft/points";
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
  { kind: "rail", name: "Balustrade", icon: "rail" },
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

const THINGS_LOST: Readonly<Record<Choice["kind"], string>> = {
  ...{ hall: "Salle", flight: "Escalier", house: "Bâtiment", thing: "Objet" },
  ...{ spawn: "Départ", arm: "Arme", kit: "Soin", area: "Zone" },
  ...{ base: "Base", gate: "Entrée", mound: "Plateau", ramp: "Rampe" },
  ...{ pool: "Bassin", fence: "Clôture", gadget: "Mécanisme" },
};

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
    case "ledge":
      return {
        title: "Porte au bord du vide",
        about: "On risque de tomber en sortant",
      };
  }
}
