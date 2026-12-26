import { type Part, click, hiss, note, row, wobble } from "./works-sounds";

/** Les objets qui réagissent quand une balle les touche (craft/reactions.ts) */
export const REACTION_SOUNDS = {
  /** Un écran éclate : le tube se vide d'un coup, le verre tombe, et il grésille */
  implode: [
    hiss(1900, 0.09, 0.9, 0, 0.7),
    note(190, 48, 0.24, 0.8),
    hiss(620, 0.3, 0.5, 0.02),
    ...row(6, [0.08, 0.42], (delay, i) =>
      note(1420 - ((i * 5) % 6) * 90, 1300, 0.07, 0.13 - i * 0.014, delay),
    ),
    wobble([210, 80], 0.5, 0.26, [34, 0.4], 0.14),
    ...row(3, [0.3, 0.62], (delay, i) => click(delay, 1500, 0.32 - i * 0.08)),
  ],
  /** Un filet d'eau, et la bonbonne qui fait glouglou ; se rejoue tant qu'elle coule */
  leak: [
    hiss(1300, 0.78, 0.2, 0, 0.7),
    ...row(7, [0, 0.66], (delay, i) =>
      note(
        330 + ((i * 3) % 5) * 55,
        470 + ((i * 2) % 5) * 60,
        0.07,
        0.2,
        delay,
      ),
    ),
    ...row(2, [0.12, 0.5], (delay) => note(120, 210, 0.13, 0.34, delay)),
  ],
  /** Une photocopieuse qui s'emballe : ses rouleaux, et une feuille après l'autre */
  copies: [
    click(0, 760, 0.8),
    note(120, 70, 0.12, 0.5),
    wobble([148, 176], 1.2, 0.3, [22, 0.16], 0.04),
    hiss(700, 1.15, 0.22, 0.05, 0.9),
    ...row(8, [0.08, 1.05], (delay, i) =>
      hiss(1500 + (i % 2) * 260, 0.09, 0.42, delay, 1.1),
    ),
    ...row(8, [0.13, 1.1], (delay) => click(delay, 980, 0.34)),
  ],
  /** Une sonnerie de bureau : deux notes qui se battent ; se rejoue trois fois */
  ring: [
    ...row(16, [0, 0.8], (delay, i) =>
      note(i % 2 ? 1046 : 830, i % 2 ? 1042 : 826, 0.06, 0.3, delay),
    ),
    ...row(16, [0, 0.8], (delay, i) =>
      note(i % 2 ? 2092 : 1660, i % 2 ? 2088 : 1656, 0.04, 0.05, delay),
    ),
  ],
} as const satisfies Record<string, readonly Part[]>;

export type ReactionSound = keyof typeof REACTION_SOUNDS;
