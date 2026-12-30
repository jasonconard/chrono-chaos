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
  /** Une armure vide : un coup de gong, et ses boulons qui roulent */
  clang: [
    hiss(2200, 0.05, 0.6, 0, 1.2),
    ...[392, 587, 911, 1240].map((tone, i) =>
      note(tone, tone * 0.985, 0.85 - i * 0.14, 0.36 - i * 0.07),
    ),
    wobble([196, 190], 0.9, 0.3, [11, 0.03]),
    ...row(6, [0.3, 0.95], (delay, i) => click(delay, 1900, 0.34 - i * 0.05)),
  ],
  /** Une poule vexée : trois petits, un grand */
  cluck: [
    ...row(3, [0, 0.34], (delay, i) =>
      note(520 + i * 40, 380, 0.07, 0.42, delay),
    ),
    ...row(3, [0, 0.34], (delay) => hiss(1300, 0.05, 0.22, delay, 1.6)),
    note(460, 860, 0.12, 0.44, 0.52),
    wobble([860, 540], 0.3, 0.36, [26, 0.08], 0.63),
    hiss(1700, 0.26, 0.14, 0.62, 1.2),
  ],
  /** Une potion qui bout : de grosses bulles, de plus en plus petites */
  brew: [
    hiss(420, 1, 0.24, 0, 0.8),
    ...row(9, [0, 0.95], (delay, i) =>
      note(
        140 + ((i * 5) % 7) * 34,
        300 + ((i * 3) % 7) * 60,
        0.09,
        0.4,
        delay,
      ),
    ),
  ],
  /** Hou, hou */
  ghost: [
    wobble([300, 520], 0.5, 0.34, [6, 0.04]),
    wobble([520, 280], 0.7, 0.34, [6, 0.05], 0.48),
    wobble([600, 1040], 0.5, 0.05, [6, 0.04]),
    hiss(800, 1.1, 0.14, 0.05, 0.9),
  ],
  /** Une horloge vexée : quatre coups de travers, et un ressort qui lâche */
  chime: [
    ...[659, 523, 587, 392].flatMap((tone, i) => [
      note(tone, tone * 0.992, 0.5, 0.36, i * 0.17),
      note(tone * 2, tone * 1.985, 0.3, 0.09, i * 0.17),
    ]),
    wobble([260, 620], 0.42, 0.24, [30, 0.12], 0.74),
    ...row(4, [0.8, 1.1], (delay, i) => click(delay, 1700, 0.26 - i * 0.05)),
  ],
  /** Un accord de travers, tout le poids du coude sur le clavier */
  chord: [
    hiss(300, 0.06, 0.5),
    ...[131, 185, 262, 277, 370, 494].map((tone, i) =>
      note(tone, tone * 0.995, 1.05 - i * 0.1, 0.3 - i * 0.025, i * 0.012),
    ),
    ...[523, 740, 988].map((tone, i) =>
      note(tone, tone * 0.996, 0.5, 0.08, 0.02 + i * 0.015),
    ),
  ],
  /** Un canard de bain qu'on écrase, et qui reprend son souffle */
  quack: [
    wobble([620, 980], 0.16, 0.42, [38, 0.05]),
    hiss(1500, 0.14, 0.16, 0, 1.4),
    wobble([1000, 540], 0.3, 0.38, [32, 0.07], 0.17),
    hiss(1100, 0.3, 0.12, 0.17, 1.2),
    note(480, 720, 0.12, 0.2, 0.56),
  ],
  /** Des feuilles froissées, un claquement de mâchoire, un rot */
  leaves: [
    ...row(5, [0, 0.24], (delay, i) =>
      hiss(1500 + ((i * 3) % 4) * 240, 0.08, 0.34, delay, 0.9),
    ),
    click(0.3, 900, 0.7),
    note(240, 120, 0.06, 0.4, 0.3),
    wobble([130, 88], 0.4, 0.42, [27, 0.18], 0.44),
  ],
  /** Le gros lot : le bras, une clochette, et les pièces dans le bac */
  coins: [
    click(0, 700, 0.8),
    note(180, 90, 0.1, 0.5),
    ...row(3, [0.08, 0.32], (delay) => note(1320, 1310, 0.16, 0.2, delay)),
    ...row(12, [0.22, 1.05], (delay, i) =>
      note(1180 + ((i * 5) % 7) * 55, 1160, 0.06, 0.2, delay),
    ),
    ...row(12, [0.22, 1.05], (delay, i) =>
      note(2500 + ((i * 5) % 7) * 90, 2480, 0.05, 0.05, delay),
    ),
    ...row(9, [0.26, 1.1], (delay) => hiss(2300, 0.04, 0.2, delay, 1.6)),
  ],
  /** De la mousse qui déborde : beaucoup de petites bulles */
  suds: [
    hiss(1700, 0.9, 0.12, 0, 0.8),
    ...row(12, [0, 0.85], (delay, i) =>
      note(
        420 + ((i * 5) % 7) * 70,
        760 + ((i * 3) % 7) * 80,
        0.05,
        0.22,
        delay,
      ),
    ),
  ],
  /** Ba-dam, tss : comme après une mauvaise blague */
  drum: [
    note(210, 120, 0.14, 0.8),
    click(0, 1100, 0.4),
    note(150, 76, 0.2, 0.9, 0.17),
    click(0.17, 800, 0.4),
    hiss(2400, 0.6, 0.5, 0.42, 0.6),
    note(3100, 3050, 0.4, 0.04, 0.42),
  ],
  /** Un couvercle de fer-blanc qui tourne sur lui-même avant de se coucher */
  trash: [
    hiss(1500, 0.06, 0.7, 0, 1),
    ...[311, 466, 698].map((tone, i) =>
      note(tone, tone * 0.98, 0.4 - i * 0.08, 0.34 - i * 0.08),
    ),
    ...[0.3, 0.48, 0.62, 0.73, 0.81, 0.87, 0.92].flatMap((delay, i) => [
      note(440 + (i % 2) * 40, 420, 0.07, 0.3 - i * 0.03, delay),
      click(delay, 1500, 0.3 - i * 0.03),
    ]),
  ],
  /** Mi-aou, d'un chat qu'on dérange */
  meow: [
    wobble([560, 940], 0.2, 0.34, [7, 0.03]),
    wobble([960, 420], 0.5, 0.38, [9, 0.05], 0.18),
    wobble([1900, 860], 0.45, 0.06, [9, 0.05], 0.18),
    hiss(1900, 0.2, 0.12, 0.62, 1),
  ],
  /** Un chat dérangé : il crache, les oreilles en arrière */
  spat: [
    hiss(2300, 0.34, 0.6, 0, 0.6),
    hiss(1500, 0.26, 0.3, 0.02, 0.8),
    wobble([210, 150], 0.4, 0.22, [38, 0.2], 0.04),
  ],
  /** Il vous tient : un miaulement de bagarre, de plus en plus haut */
  yowl: [
    wobble([430, 1080], 0.45, 0.4, [19, 0.09]),
    wobble([1100, 620], 0.6, 0.42, [27, 0.14], 0.4),
    wobble([1550, 930], 0.6, 0.1, [27, 0.14], 0.4),
    hiss(2300, 0.5, 0.3, 0.45, 0.7),
  ],
  /** Rou-rou, et des ailes */
  coo: [
    wobble([330, 390], 0.24, 0.36, [24, 0.07]),
    wobble([400, 320], 0.34, 0.36, [24, 0.08], 0.27),
    ...row(6, [0.5, 0.9], (delay) => hiss(900, 0.05, 0.3, delay, 0.8)),
  ],
  /** Du sable qui coule, et ce qui restait debout s'affaisse */
  sand: [
    hiss(700, 0.1, 0.5),
    hiss(1800, 1.05, 0.34, 0.04, 0.6),
    hiss(1100, 0.8, 0.2, 0.15, 0.7),
    note(130, 62, 0.22, 0.4, 0.2),
  ],
  /** Le vaisseau n'aime pas : une plainte ronde, et des gouttes */
  goo: [
    wobble([220, 460], 0.4, 0.36, [8, 0.1]),
    wobble([460, 170], 0.55, 0.34, [11, 0.12], 0.3),
    wobble([900, 1500], 0.6, 0.05, [14, 0.1], 0.1),
    ...row(5, [0.35, 1], (delay, i) =>
      note(620 - i * 60, 980 - i * 70, 0.07, 0.2, delay),
    ),
  ],
  /** Un gros œuf qui se retourne */
  gloop: [
    note(150, 320, 0.16, 0.6),
    note(260, 120, 0.2, 0.5, 0.14),
    wobble([340, 520], 0.24, 0.26, [18, 0.12], 0.38),
    hiss(500, 0.3, 0.2, 0.05, 0.9),
  ],
  /** Pouf : un nuage de spores, et un petit éternuement */
  spores: [
    hiss(420, 0.34, 0.6, 0, 0.7),
    hiss(1300, 0.7, 0.16, 0.08, 0.6),
    note(180, 90, 0.18, 0.4),
    note(560, 820, 0.09, 0.2, 0.62),
    hiss(1900, 0.12, 0.3, 0.72, 1),
  ],
  /** Une radio qui perd sa station : du souffle, un sifflet qui glisse, une voix de nez */
  static: [
    click(0, 1200, 0.7),
    hiss(1700, 1, 0.3, 0, 0.5),
    ...row(7, [0.05, 0.95], (delay, i) => click(delay, 900 + i * 90, 0.36)),
    wobble([1300, 480], 0.5, 0.1, [5, 0.04], 0.08),
    wobble([260, 310], 0.4, 0.24, [21, 0.16], 0.55),
  ],
  /** Une porte automatique s'écarte : un moteur feutré, le rail, et la butée */
  "slide-open": [
    click(0, 520, 0.3),
    wobble([92, 148], 0.36, 0.3, [31, 0.05], 0.01),
    hiss(620, 0.34, 0.34, 0.02, 0.8),
    hiss(1500, 0.24, 0.14, 0.05, 0.7),
    note(104, 62, 0.1, 0.42, 0.34),
    hiss(480, 0.07, 0.26, 0.34),
  ],
  /** Elle se referme : le même rail à rebours, et deux joints qui se touchent */
  "slide-shut": [
    wobble([142, 84], 0.38, 0.28, [29, 0.05]),
    hiss(1350, 0.22, 0.12, 0.02, 0.7),
    hiss(560, 0.36, 0.34, 0.02, 0.8),
    note(88, 46, 0.14, 0.55, 0.35),
    hiss(340, 0.09, 0.4, 0.35),
  ],
  /** Des faux plats qui dégringolent : de la dînette, pas de la porcelaine */
  dishes: [
    hiss(2400, 0.06, 0.5, 0, 1.1),
    ...row(8, [0, 0.55], (delay, i) =>
      note(720 + ((i * 5) % 8) * 95, 680, 0.09, 0.3 - i * 0.025, delay),
    ),
    ...row(7, [0.05, 0.62], (delay, i) => click(delay, 1500, 0.4 - i * 0.045)),
    wobble([240, 200], 0.4, 0.14, [17, 0.06], 0.3),
  ],
  /** Le chat porte-bonheur : deux clochettes, et un miaulement ravi */
  lucky: [
    note(1047, 1042, 0.5, 0.26),
    note(1397, 1390, 0.6, 0.24, 0.1),
    wobble([560, 940], 0.18, 0.34, [9, 0.04], 0.26),
    wobble([940, 620], 0.34, 0.32, [9, 0.05], 0.43),
    hiss(1900, 0.4, 0.06, 0.28, 1.4),
  ],
  /** Un taxi pas libre, et qui le dit : deux coups de klaxon */
  honk: [
    ...[0, 0.24].flatMap((delay, i) => [
      wobble([415, 410], 0.14 + i * 0.32, 0.36, [64, 0.03], delay),
      wobble([523, 517], 0.14 + i * 0.32, 0.3, [64, 0.03], delay),
      wobble([1046, 1034], 0.12 + i * 0.3, 0.07, [64, 0.03], delay),
    ]),
  ],
  /** Une borne d'arcade s'affole : elle monte, elle monte, et c'est perdu */
  arcade: [
    ...row(7, [0, 0.36], (delay, i) =>
      note(
        440 + ((i * 3) % 5) * 165,
        660 + ((i * 3) % 5) * 165,
        0.05,
        0.26,
        delay,
      ),
    ),
    wobble([880, 165], 0.55, 0.3, [15, 0.09], 0.42),
    click(0.98, 700, 0.3),
  ],
  /** Un talisman ramassé : le papier se froisse, un grelot répond */
  charm: [
    ...row(3, [0, 0.12], (delay) => hiss(2100, 0.05, 0.4, delay, 1.4)),
    ...row(3, [0.1, 0.34], (delay, i) =>
      note(1180 + (i % 2) * 210, 1170 + (i % 2) * 210, 0.3, 0.16, delay),
    ),
  ],
  /** Collé d'une claque : le souffle qui prend, puis une cloche de temple */
  seal: [
    hiss(1500, 0.05, 0.9, 0, 0.9),
    note(210, 90, 0.12, 0.7),
    hiss(520, 0.5, 0.4, 0.06, 0.7),
    ...[196, 293, 523].map((tone, i) =>
      note(tone, tone * 0.99, 1.05 - i * 0.2, 0.34 - i * 0.08, 0.1),
    ),
  ],
  /** Le papier ne prend pas : deux coups sourds */
  refuse: [
    hiss(1300, 0.05, 0.5),
    note(170, 120, 0.12, 0.5, 0.04),
    note(140, 96, 0.16, 0.5, 0.2),
  ],
  /** Il finit de brûler : un dernier grésillement, et la corde tombe */
  lapse: [
    hiss(1900, 0.45, 0.36, 0, 0.8),
    ...row(6, [0.05, 0.42], (delay) => click(delay, 1700, 0.3)),
    note(420, 150, 0.4, 0.26, 0.28),
    hiss(420, 0.14, 0.6, 0.62),
  ],
} as const satisfies Record<string, readonly Part[]>;

export type ReactionSound = keyof typeof REACTION_SOUNDS;
