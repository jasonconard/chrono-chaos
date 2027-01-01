import { MEASURES, type Shape } from "../sim/look";

/** Une silhouette toute prête ; les jauges partent de là */
export interface Figure {
  readonly name: string;
  readonly shape: Shape;
}

export const FIGURES: readonly Figure[] = [
  { name: "Naturelle", shape: {} },
  {
    name: "Fine",
    shape: { corpulence: -4, epaules: -2, bras: -3, cuisses: -2, mollets: -2 },
  },
  {
    name: "Élancée",
    shape: { taille: 5, corpulence: -2, ventre: -2, epaules: 1 },
  },
  {
    name: "Athlétique",
    shape: {
      ...{ epaules: 3, bras: 3, poitrine: 1 },
      ...{ ventre: -2, cuisses: 2, mollets: 2 },
    },
  },
  {
    name: "Costaude",
    shape: {
      ...{ taille: 2, corpulence: 2, tete: -1 },
      ...{ epaules: 5, bras: 5, cuisses: 3, mollets: 3 },
    },
  },
  {
    name: "Voluptueuse",
    shape: { poitrine: 3, hanches: 4, cuisses: 3, bras: 1, mollets: 1 },
  },
  {
    name: "Ronde",
    shape: {
      ...{ corpulence: 4, ventre: 4, hanches: 3 },
      ...{ poitrine: 2, bras: 2, cuisses: 2 },
    },
  },
  {
    name: "Trapue",
    shape: { taille: -5, corpulence: 3, epaules: 3, bras: 2, ventre: 2 },
  },
  {
    name: "Bidon",
    shape: { ventre: 5, corpulence: 1, cuisses: -2, mollets: -3, bras: -2 },
  },
  { name: "Grosse tête", shape: { tete: 5, corpulence: -2, epaules: -1 } },
];

/** Celle qu'il a, si c'est l'une d'elles */
export const figureLike = (now: Shape): Figure | undefined =>
  FIGURES.find(({ shape }) =>
    MEASURES.every((one) => (shape[one] ?? 0) === (now[one] ?? 0)),
  );
