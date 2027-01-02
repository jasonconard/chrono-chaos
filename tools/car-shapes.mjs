/**
 * Les voitures de l'éditeur : quel modèle de design/vehicles est chaque pièce, où est son
 * avant quand elle n'est pas tournée, et ce qui arrête les corps et les balles. Les cartes
 * déjà faites gardent leurs voitures : `berline`, `camion`, `taxi` et `voiture` ont changé
 * de modèle, pas de place ni de sens (src/app/craft/cars.ts dit la même chose).
 */

/** Demi-largeur sans les rétroviseurs, puis chaque tranche, l'avant vers x+ : de, à, hauteur ; le capot d'abord */
const BODIES = {
  sedan: [0.89, [0.55, 2.19, 1.15], [-2, 0.55, 1.75], [-2.17, -2, 1]],
  cab30: [0.89, [0.55, 2.17, 1.13], [-1.9, 0.55, 1.76], [-2.15, -1.9, 1.1]],
  coupe: [0.89, [0.5, 2.21, 1.1], [-1.2, 0.5, 1.55], [-2.17, -1.2, 1.15]],
  truck30: [...[0.98, [1.35, 2.58, 1.27], [-1, 1.35, 1.95]], [-2.62, -1, 1.3]],
  milk: [0.98, [1.35, 2.58, 1.27], [0.3, 1.35, 2], [-2.62, 0.3, 2.42]],
  taxi_jp: [0.89, [1, 2.18, 1.03], [-2.17, 1, 1.76]],
  kei: [0.77, [0.95, 1.71, 1.03], [-1.7, 0.95, 1.8]],
  sport: [0.91, [0.7, 2.24, 0.82], [-2.2, 0.7, 1.18]],
  keitruck: [0.78, [0.35, 1.7, 1.72], [-0.2, 0.35, 1.66], [-1.72, -0.2, 1.2]],
  finned: [0.98, [0.75, 2.42, 1.02], [-1.1, 0.75, 1.38], [-2.49, -1.1, 0.96]],
};
/** La pièce, son modèle, et l'avant à 0° */
export const CARS = {
  "alley/berline": ["sedan", "x+"],
  "alley/camion": ["milk", "x+"],
  "alley/taxi": ["cab30", "x+"],
  "alley/coupe": ["coupe", "x+"],
  "alley/livraison": ["truck30", "x+"],
  "karaoke/taxi": ["taxi_jp", "x-"],
  "karaoke/mini": ["kei", "x+"],
  "karaoke/sportive": ["sport", "x+"],
  "karaoke/camionnette": ["keitruck", "x+"],
  "manor/voiture": ["finned", "z+"],
};

/** Un point du modèle, l'avant tourné de ce côté */
export const faced = (nose, x, z) =>
  ({ "x+": [x, z], "x-": [-x, -z], "z+": [-z, x], "z-": [z, -x] })[nose];

export const carShapes = () =>
  Object.fromEntries(
    Object.entries(CARS).map(([id, [model, nose]]) => {
      const [wide, ...parts] = BODIES[model];
      const boxes = parts.map(([from, to, high]) => {
        const [a, b] = [faced(nose, from, -wide), faced(nose, to, wide)];
        const [low, top] = [0, 1].map((k) => [
          Math.min(a[k], b[k]),
          Math.max(a[k], b[k]),
        ]);
        return [low[0], 0, top[0], low[1], high, top[1]];
      });
      return [id, { boxes }];
    }),
  );
