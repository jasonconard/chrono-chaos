import { click, hiss, note, wobble } from "./works-sounds";

/** L'infiltration : doux tant qu'on se doute, franc quand on est vu */
export const STEALTH_SOUNDS = {
  /** « Hm ? » : deux notes rondes qui montent, comme une question */
  doubt: [note(196, 190, 0.14, 0.4), note(233, 294, 0.22, 0.42, 0.15)],
  /** Il vous cherche : la même question, plus basse et plus pressée */
  seek: [
    note(165, 160, 0.1, 0.45),
    note(165, 160, 0.1, 0.45, 0.13),
    note(220, 262, 0.2, 0.46, 0.26),
  ],
  /** Rien, finalement : la question redescend */
  relief: [note(262, 233, 0.14, 0.24), note(196, 174, 0.24, 0.24, 0.14)],
  /** Il vous a vu : un coup net, deux notes serrées qui restent */
  spotted: [
    click(0, 900, 0.8),
    note(392, 388, 0.3, 0.42),
    note(415, 411, 0.34, 0.36, 0.02),
    note(98, 90, 0.36, 0.6),
  ],
  /** Le talkie-walkie : on appuie, ça crachote, on relâche */
  squelch: [
    click(0, 1500, 0.6),
    hiss(1700, 0.09, 0.5, 0.02, 1.2),
    wobble([210, 170], 0.16, 0.2, [38, 0.5], 0.12),
    wobble([180, 240], 0.2, 0.2, [31, 0.5], 0.31),
    hiss(1500, 0.12, 0.45, 0.54, 1.2),
    click(0.67, 1100, 0.5),
  ],
  /** L'alerte générale : trois appels graves */
  alarm: [
    note(294, 288, 0.2, 0.5),
    note(220, 216, 0.2, 0.5, 0.24),
    note(294, 288, 0.2, 0.5, 0.52),
    note(220, 216, 0.2, 0.5, 0.76),
    note(294, 288, 0.2, 0.44, 1.04),
    note(220, 214, 0.34, 0.44, 1.28),
  ],
  /** Une caméra vous a dans son faisceau : deux bips étouffés */
  spying: [note(660, 655, 0.07, 0.34), note(660, 655, 0.07, 0.34, 0.16)],
  /** Elle appelle : le même bip, plus bas, trois fois serrées */
  tattle: [
    note(520, 512, 0.1, 0.5),
    note(520, 512, 0.1, 0.5, 0.15),
    note(440, 430, 0.26, 0.5, 0.3),
  ],
  /** Elle s'éteint : un choc, et le moteur qui retombe */
  dazed: [
    click(0, 1000, 0.9),
    hiss(1300, 0.12, 0.35, 0.02, 1.2),
    note(300, 90, 0.4, 0.4, 0.05),
  ],
  /** Elle repart */
  awake: [note(180, 330, 0.3, 0.26), note(660, 655, 0.05, 0.22, 0.32)],
  /** Une balle emporte un casque : un coup de cloche fêlée */
  clonk: [
    click(0, 2600, 0.9),
    note(1180, 1120, 0.34, 0.42),
    note(1730, 1690, 0.22, 0.26, 0.004),
    note(420, 300, 0.16, 0.4),
  ],
  /** Une canette vide qui tombe, rebondit et roule */
  tin: [
    click(0, 1300, 0.9),
    note(830, 800, 0.09, 0.3),
    note(1180, 1140, 0.06, 0.16),
    click(0.16, 1150, 0.6),
    note(760, 735, 0.07, 0.2, 0.16),
    click(0.28, 1250, 0.4),
    note(800, 775, 0.05, 0.13, 0.28),
    hiss(900, 0.3, 0.14, 0.34, 1.4),
  ],
} as const;

export type StealthSound = keyof typeof STEALTH_SOUNDS;
