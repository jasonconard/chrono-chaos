/**
 * Une valeur par case, écrite en longueurs : « 12a3b », douze cases à 0 puis trois à 1.
 * Court à enregistrer, et vérifiable d'un coup d'œil.
 */
export function packed(cells: Uint8Array): string {
  let text = "";
  for (let from = 0; from < cells.length;) {
    let to = from + 1;
    while (to < cells.length && cells[to] === cells[from]) {
      to++;
    }
    text += `${to - from}${String.fromCharCode(97 + cells[from]!)}`;
    from = to;
  }
  return text;
}

/** L'inverse ; abîmé, d'une autre taille ou au-delà de `most` : tout à zéro */
export function unpacked(
  text: string | undefined,
  size: number,
  most = 1,
): Uint8Array {
  const cells = new Uint8Array(size);
  let [at, read] = [0, 0];
  for (const [part, count, letter] of (text ?? "").matchAll(/(\d+)([a-z])/g)) {
    const value = letter!.charCodeAt(0) - 97;
    if (value > most || at + Number(count) > size) {
      return new Uint8Array(size);
    }
    cells.fill(value, at, (at += Number(count)));
    read += part.length;
  }
  return at === size && read === text!.length ? cells : new Uint8Array(size);
}
