import type { HordeEvent } from "../sim/horde";
import type { Perk } from "../sim/perks";

/** Un atout de plus dans la horde */
const WARNING: Readonly<Record<Perk, string>> = {
  rush: "Certaines foncent tout droit",
  howl: "Son cri presse les autres",
  acid: "Ils crachent de l'acide",
  brute: "Leurs griffes projettent",
  wipe: "Tirez avant qu'ils s'essuient le visage",
  leap: "Les parapluies bondissent",
};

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
