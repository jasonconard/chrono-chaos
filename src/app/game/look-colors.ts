import type { Hex, Slot, Tint } from "../sim/look";
import type { Dyed } from "./look-draft";

/** Une couleur proposée, et son nom */
export type Swatch = readonly [hex: Hex, name: string];
export type PaletteId = Tint | "tissu";

/** Les couleurs proposées pour chaque usage ; les jauges font toutes les autres */
export const PALETTES: Readonly<Record<PaletteId, readonly Swatch[]>> = {
  peau: [
    ...([
      ["#fbe3d3", "Porcelaine"],
      ["#f6d6c2", "Rosée"],
      ["#f2c9a8", "Claire"],
      ["#e8b58e", "Pêche"],
      ["#dca077", "Dorée"],
      ["#c98a5e", "Hâlée"],
      ["#b5764a", "Caramel"],
      ["#9a5f3a", "Ambrée"],
      ["#7d4a2c", "Noisette"],
      ["#633820", "Brune"],
      ["#4a2a1a", "Ébène"],
      ["#36201a", "Nuit"],
    ] as const),
    ...([
      ["#c9ccd1", "Argent"],
      ["#8fbf7a", "Verte"],
      ["#7fb0d8", "Bleue"],
      ["#b79ad6", "Lilas"],
      ["#e07a6a", "Rouge"],
    ] as const),
    // Les morts-vivants
    ...([
      ["#a3ad8c", "Verdâtre"],
      ["#77875f", "Moisie"],
      ["#b9b89c", "Cireuse"],
      ["#a4a9a5", "Cendreuse"],
      ["#7b8088", "Tombale"],
    ] as const),
  ],
  cheveux: [
    ["#1c1a1e", "Noir"],
    ["#3a2318", "Brun foncé"],
    ["#5a3621", "Brun"],
    ["#7a4a2a", "Châtain"],
    ["#8a3a1c", "Auburn"],
    ["#b5451f", "Roux"],
    ["#d9743a", "Cuivré"],
    ["#c89a5a", "Blond foncé"],
    ["#e3c27a", "Blond"],
    ["#f2e2b0", "Platine"],
    ["#a9a6a5", "Gris"],
    ["#f2efea", "Blanc"],
    ["#e86fa0", "Rose"],
    ["#7a3fa0", "Violet"],
    ["#2f62c4", "Bleu"],
    ["#1fa39a", "Turquoise"],
    ["#3f9a4a", "Vert"],
  ],
  iris: [
    ["#4a2e1c", "Brun"],
    ["#7a4a22", "Noisette"],
    ["#b5762a", "Ambre"],
    ["#e0a52a", "Or"],
    ["#8fa84a", "Olive"],
    ["#4f9a5a", "Vert"],
    ["#2f7d6a", "Émeraude"],
    ["#35c9d0", "Turquoise"],
    ["#7fb6e0", "Bleu clair"],
    ["#4a7fc4", "Bleu"],
    ["#8a8f99", "Gris"],
    ["#8a5ab8", "Violet"],
    ["#e86fa0", "Rose"],
    ["#c43a3a", "Rouge"],
  ],
  levres: [
    ["#e0a08c", "Pêche"],
    ["#c98472", "Naturel"],
    ["#b8695c", "Terre rose"],
    ["#8a5240", "Brun doux"],
    ["#6a3a2c", "Cacao"],
    ["#d9744a", "Corail"],
    ["#d8362f", "Rouge vif"],
    ["#b8443f", "Rouge doux"],
    ["#a01f2c", "Cerise"],
    ["#7a1f33", "Bordeaux"],
    ["#e0607a", "Rose"],
    ["#f0829a", "Rose clair"],
    ["#d6408a", "Fuchsia"],
    ["#8a3f7a", "Prune"],
    ["#5a2440", "Mûre"],
    ["#2a1a20", "Noir"],
    ["#3f7fb0", "Bleu"],
    ["#8c8478", "Exsangue"],
  ],
  paupieres: [
    ["#f0cdb4", "Nu clair"],
    ["#c99a78", "Nu doré"],
    ["#8a5a40", "Nu brun"],
    ["#5a3a2a", "Chocolat"],
    ["#b98a5a", "Bronze"],
    ["#d9a83a", "Or"],
    ["#d98a9a", "Rose"],
    ["#b0506a", "Framboise"],
    ["#8a6a9a", "Mauve"],
    ["#5f3f8a", "Violet"],
    ["#4a6fb0", "Bleu"],
    ["#3aa0a8", "Turquoise"],
    ["#4f8a5a", "Vert"],
    ["#8a8f99", "Gris"],
    ["#3a3a42", "Charbon"],
    ["#1c1a1e", "Noir"],
  ],
  tissu: [
    ["#f4efe6", "Blanc"],
    ["#cdbfa6", "Beige"],
    ["#8a8f99", "Gris"],
    ["#17181d", "Noir"],
    ["#6b4a30", "Cuir"],
    ["#b5713a", "Camel"],
    ["#c4262e", "Rouge"],
    ["#7a1f33", "Bordeaux"],
    ["#e86fa0", "Rose"],
    ["#e8762c", "Orange"],
    ["#f0b92a", "Jaune"],
    ["#4f5a32", "Kaki"],
    ["#3f8a4a", "Vert"],
    ["#1f8a8f", "Canard"],
    ["#2f62c4", "Bleu"],
    ["#1f2f57", "Marine"],
    ["#7a4fa8", "Violet"],
  ],
};

/** Ce qu'on propose pour cette couleur ; les mèches d'une coiffure sont des cheveux */
export function paletteOf(id: Dyed, slot: Slot): readonly Swatch[] {
  const cloth = id === "tissu1" || id === "tissu2";
  const strands = id === "tissu1" && slot === "coiffure";
  return PALETTES[strands ? "cheveux" : cloth ? "tissu" : id];
}

/** Une couleur libre, rangée sur les crans de trois jauges */
export interface Notches {
  /** Teinte, de 0 à 350 par 10 */
  readonly hue: number;
  /** Éclat : 0, gris ; 100, vif */
  readonly vivid: number;
  /** Clarté, de 5 à 95 par 5 */
  readonly light: number;
}

export function hexOf({ hue, vivid, light }: Notches): Hex {
  const l = light / 100;
  const reach = (vivid / 100) * Math.min(l, 1 - l);
  const part = (shift: number) => {
    const at = (shift + hue / 30) % 12;
    const value = l - reach * Math.max(-1, Math.min(at - 3, 9 - at, 1));
    return Math.round(value * 255)
      .toString(16)
      .padStart(2, "0");
  };
  return `#${part(0)}${part(8)}${part(4)}`;
}

/** Les crans les plus proches d'une couleur */
export function notchesOf(hex: Hex): Notches {
  const [r, g, b] = [1, 3, 5].map(
    (at) => parseInt(hex.slice(at, at + 2), 16) / 255,
  ) as [number, number, number];
  const most = Math.max(r, g, b);
  const gap = most - Math.min(r, g, b);
  const light = most - gap / 2;
  let hue = 0;
  if (gap > 0) {
    hue =
      most === r
        ? (g - b) / gap + 6
        : most === g
          ? (b - r) / gap + 2
          : (r - g) / gap + 4;
  }
  const vivid = gap > 0 ? gap / (1 - Math.abs(2 * light - 1)) : 0;
  return {
    hue: (Math.round(hue * 6) * 10) % 360,
    vivid: Math.round(vivid * 20) * 5,
    light: Math.min(95, Math.max(5, Math.round(light * 20) * 5)),
  };
}
