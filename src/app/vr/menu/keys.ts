import { button, text } from "./parts";
import { BODY, type Button, type Sheet, cell } from "./sheet";

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

/** Des touches à viser ; `line` : ce qui est déjà tapé */
export function keysSheet(
  title: string,
  line: string,
  letters: string,
  type: (letter: string) => void,
  last: readonly Button[],
): Sheet {
  const board = { ...BODY, y: BODY.y + 110, h: BODY.h - 230 };
  const foot = { ...BODY, y: BODY.y + BODY.h - 100, h: 100 };
  const columns = 9;
  const rows = Math.ceil(letters.length / columns);
  return {
    title,
    items: [
      text({ ...BODY, h: 90 }, line, {
        ...{ size: 64, tone: "gold", align: "center" },
      }),
      ...[...letters].map((letter, i) =>
        button(cell(board, [columns, rows], i, 12), letter, () => type(letter)),
      ),
      ...last.map((button, i) => ({
        ...button,
        at: cell(foot, [last.length, 1], i),
      })),
    ],
  };
}

/** Un nom à taper, de `most` lettres au plus */
export function nameSheet(
  title: string,
  typed: string,
  most: number,
  {
    type,
    done,
    leave,
  }: { type(name: string): void; done(): void; leave: Button },
): Sheet {
  // (une majuscule, puis des minuscules : plus doux au-dessus d'une tête)
  const add = (letter: string) => {
    const next = /^$| $/.test(typed) ? letter : letter.toLowerCase();
    type((typed + next).slice(0, most));
  };
  return keysSheet(title, `${typed}_`, ALPHABET, add, [
    leave,
    button(BODY, "Espace", () => type(`${typed} `.slice(0, most))),
    button(BODY, "Effacer", () => type(typed.slice(0, -1))),
    button(BODY, "Valider", done, { tone: "main" }),
  ]);
}
