/** 40 Ko au plus, texte compris : dix portraits doivent tenir dans le stockage */
export const MOST_PORTRAIT = 40 * 1024;

/** La plus belle image qui ne dépasse pas ce poids ; vide si aucune n'y tient */
export function squeeze(
  encode: (scale: number, quality: number) => string,
): string {
  for (const scale of [1, 0.75, 0.5, 0.35]) {
    for (const quality of [0.86, 0.7, 0.5]) {
      const image = encode(scale, quality);
      if (image.length <= MOST_PORTRAIT) {
        return image;
      }
    }
  }
  return "";
}
