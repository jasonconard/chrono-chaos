import type { HordeEvent } from "../sim/horde";
import type { Fighter } from "../sim/fighter";
import type { Perk } from "../sim/perks";
import type { WardEvent } from "../sim/wards";

/** Un atout de plus dans la horde */
const WARNING: Readonly<Record<Perk, string>> = {
  rush: "Certaines foncent tout droit",
  howl: "Son cri presse les autres",
  acid: "Ils crachent de l'acide",
  brute: "Leurs griffes projettent",
  wipe: "Tirez avant qu'ils s'essuient le visage",
  leap: "Les parapluies bondissent",
  spout: "Le kappa crache de l'eau",
  stretch: "Visez le cou quand il s'allonge",
  sink: "Tirez dans la flaque de cheveux",
  web: "Levez les yeux, tirez sur son fil",
};

/** Ce qui arrive à un talisman, pour le joueur de cet écran ; nul : rien à dire */
export function wardLine(
  event: WardEvent,
  me: Fighter,
  wave: number,
): string | null {
  switch (event.type) {
    case "offer":
      return `${wave > 0 ? "Vague finie : un" : "Un"} talisman est apparu, suivez le radar`;
    case "charm":
      return event.who === me
        ? "Talisman ! Collez-le sur un cadre, à l'étage"
        : `${event.who.name} a pris le talisman`;
    case "seal":
      return event.by === me ? "Passage fermé aux yōkai" : null;
    case "refuse":
      return event.by === me ? "Pas ici : c'est leur dernier chemin" : null;
    default:
      return null;
  }
}

/** L'annonce d'une vague : par où elle vient, et ce qu'elle a de nouveau */
export const waveLine = ({
  wave,
  line,
  perks,
}: Extract<HordeEvent, { type: "wave" }>): string =>
  [
    `Vague ${wave}`,
    `${line} !`,
    ...perks.map((one) => `${WARNING[one]} !`),
  ].join(" · ");
