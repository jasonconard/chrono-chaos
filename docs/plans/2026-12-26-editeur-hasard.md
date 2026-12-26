# Éditeur de cartes, étape 4B : la carte au hasard

**But :** tirer une carte western meublée et prête à jouer, la relancer jusqu'à ce qu'elle plaise, puis la modifier ou y jouer ; et, dans l'Arcade, une carte neuve à chaque partie.

**Cadrage :** [l'éditeur de cartes](../editeur-de-cartes.md), « Décidé pour la suite ». Maquette 13, « Nouvelle carte ».

## Comment

`invent(vœu, graine)` rend un plan ordinaire : la même graine redonne la même carte. Il compose avec ce que l'éditeur sait déjà faire (salles, bâtiments de la ville, relief, `furnish`, `fill`), puis se contrôle avec `inspect` : une carte qui a un défaut est refaite avec la graine suivante, jamais montrée. Le calcul tourne dans l'ouvrier qui fait déjà les maquettes.

```ts
// src/app/craft/invent.ts
export const SHAPES = ["duel", "arena", "street", "building", "valley"] as const;
export type Shape = (typeof SHAPES)[number];
export const EXTENTS = [20, 40, 60, 80] as const;
export interface Wish {
  readonly shape: Shape;
  /** Le sol, et ce qu'on voit au loin */
  readonly soil: Era;
  /** Le grand côté du terrain (m) */
  readonly extent: (typeof EXTENTS)[number];
}
/** Une carte neuve, meublée, prête à jouer dans tous les modes ; même graine, même carte */
export function invent(wish: Wish, seed: number): Blueprint;
/** Un vœu au hasard, à la taille d'une partie d'Arcade */
export function anyWish(seed: number): Wish;
```

| Forme | Ce qu'elle est |
| --- | --- |
| Duel | Petite et presque symétrique : deux maisons face à face, des abris entre les deux |
| Arène | Un centre ouvert, des bâtiments et des abris tout autour, au moins trois entrées |
| Rue | Une rue bordée de bâtiments de la ville et de maisons en modules, des ruelles derrière |
| Bâtiment | Une grande bâtisse : dix à trente salles sur un à trois étages, presque pas de dehors |
| Vallée | Du relief : plateaux, rivière, collines douces, deux ou trois bâtiments isolés |

**Une surprise par carte**, d'après la forme : une galerie de mine qui passe dessous, une passerelle entre deux toits, une cour à mare au milieu d'un saloon, une fosse, une mesa avec une maison dessus, un cimetière, un campement, une diligence dévalisée.

## Contraintes

- `src/app/craft/` reste pur et déterministe : ni `Math.random`, ni `Date.now`.
- 85 % de la jauge au plus, pour qu'il reste de quoi ajouter.
- Moins de 2 s sur l'ordinateur pour 60 m, relances comprises.
- Tous les modes hors ligne jouables : 8 départs, 4 armes, soins, 3 zones, 2 bases.
- Chaque action marche au doigt, à la souris, au clavier et à la manette ; 827 × 374 et 1440 × 810.

## À surveiller

1. Des salles où l'on n'entre pas, des portes sur le vide, des fosses sans sortie : aucune carte tirée n'en a.
2. Deux graines voisines donnent deux cartes nettement différentes.
3. On relance dix fois de suite sans attendre : seule la dernière s'affiche.
4. Dans l'Arcade, un mode qui demande des zones ou des bases marche sur une carte inventée.
5. « Garder cette carte » après une partie inventée : elle est à soi, sans « d'après ».

## Tâche 1 : le générateur

`src/app/craft/invent.ts`, `src/app/craft/invent/` (l'esquisse, une forme par fichier, les surprises, le décor du dehors, les noms), `tools/craft-invent.mjs` (tire des centaines de cartes : défauts, poids, durée, parties de bots).

- [x] Tests : déterminisme, chaque forme à chaque taille sans défaut, tous les modes, relue par `readBlueprint` à l'identique, noms de 24 lettres au plus.
- [x] Commit « Une carte western au hasard ».

## Tâche 2 : les écrans

- `Job` gagne `{ type: "invent"; wish; seed }` (`craft/workshop.ts`), `Board` et l'équipe du jeu savent le demander.
- « Nouvelle carte » : une tuile « Au hasard » mène à `#/cartes/hasard`. À gauche la maquette, qu'on fait tourner ; à droite Forme, Sol, Taille, « Relancer », « Modifier », « Jouer ». Rien n'est rangé tant qu'on n'a pas choisi l'un des deux.
- Arcade : une tuile « Carte inventée », hors ligne. Une carte neuve à chaque partie, « Rejouer » compris, tirée pendant le chargement ; « Garder cette carte » à la fin.
- [x] Tests des deux écrans, et de « Garder ».
- [x] Commit « Tirer une carte au hasard, dans l'éditeur et dans l'Arcade ».

## Tâche 3 : l'ensemble

- [x] 40 cartes regardées à l'écran, de chaque forme ; des parties de bots sur 20 d'entre elles.
- [x] Suite complète, lint, build, docs, APK.

## Ce qui a changé en route

- Une carte dont le seul défaut est un meuble qui gêne ou un point mal placé est réparée (`repairAll`) au lieu d'être refaite.
- Le poids est estimé avant de meubler (`invent/weight.ts`) : les salles vont jusqu'à 70 % de la jauge, le dehors jusqu'à 82 %.
- Un départ regarde maintenant vers une vue dégagée (`craft/outlook.ts`), sur toutes les cartes de l'éditeur : avant, il regardait le centre, parfois le nez contre un mur.
- Autour d'une grande bâtisse, sur 60 et 80 m : ses dépendances et des sentiers.

Mesures sur l'ordinateur : plus de 160 tirages finis, aucun défaut ; 0,1 s à 20 m, 1 à 2,4 s à 80 m ; 5 000 à 202 000 triangles. 22 cartes jouées par des bots seuls (2 parties de 3 min chacune) : aucun ne tombe ni ne se noie, 2 restent coincés plus de 6 s.
