import type { Medal } from "../../game/medals";
import type { Box, Button, MedalSign, Picture, Text } from "./sheet";

/** De quoi écrire une page : les mêmes pièces pour tous les menus du casque */
export const button = (
  at: Box,
  label: string,
  press: () => void,
  more: Partial<Button> = {},
): Button => ({ kind: "button", at, label, press, ...more });

export const picture = (at: Box, image: string): Picture => ({
  ...{ kind: "image", at, image },
});

export const text = (
  at: Box,
  words: string,
  more: Partial<Text> = {},
): Text => ({ kind: "text", at, text: words, ...more });

/** Une médaille, ronde, au milieu de sa case ; nulle : sa place, vide */
export const medalAt = (at: Box, medal: Medal | null): MedalSign => ({
  ...{ kind: "medal", at, medal },
});

export const turn = <T>(list: readonly T[], from: T, by: 1 | -1): T =>
  list[(list.indexOf(from) + by + list.length) % list.length] ?? list[0]!;
