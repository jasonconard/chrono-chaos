/** Sans O ni 0, ni I ni 1 : un code se dicte sans se tromper */
export const LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const CODE_LENGTH = 5;

export const randomCode = (random: () => number = Math.random): string =>
  Array.from(
    { length: CODE_LENGTH },
    () => LETTERS[Math.floor(random() * LETTERS.length)],
  ).join("");

/** Ce qui est tapé, en majuscules et sans les signes impossibles */
export const cleanCode = (typed: string): string =>
  [...typed.toUpperCase()]
    .filter((letter) => LETTERS.includes(letter))
    .slice(0, CODE_LENGTH)
    .join("");

/** Un nom court et sans surprise, qu'il soit tapé ici ou reçu */
export const cleanName = (typed: unknown, fallback: string): string => {
  const text = typeof typed === "string" ? typed : "";
  const name = text.replace(/[^\p{L}\p{N} '_-]/gu, "").trim();
  return name.slice(0, 14).trim() || fallback;
};
