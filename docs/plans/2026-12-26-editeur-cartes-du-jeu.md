# Éditeur de cartes, étape 9 : copier une carte du jeu

**But :** partir de Trou-les-Mouches, de Froidecuisse ou d'une des quatre autres, dans l'éditeur, et la changer à son goût.

**Cadrage :** [l'éditeur de cartes](../editeur-de-cartes.md), « Départ : … ou copie d'une carte du jeu ».

**Ne commence qu'une fois la Planète K finie, vérifiée et poussée** : il faut que tout existe en modules.

## Comment

Les cartes du jeu sont des blocs taillés au centimètre et un décor Blender : rien n'en fait des salles automatiquement. Chacune est donc **refaite avec les modules**, une bonne fois, en suivant son plan : ce sont des cartes comme les autres, écrites en code, relues par `readBlueprint` et contrôlées par `inspect`.

Ce qui est promis : **les mêmes lieux, les mêmes chemins, les mêmes armes aux mêmes endroits, la même ambiance**. Ce qui ne l'est pas : le détail des façades, les escaliers en colimaçon, les mesures au centimètre. Tout tombe sur la grille d'un mètre, l'étage fait 3,80 m, une salle a un seul habillage.

```ts
// src/app/craft/copies/index.ts
/** Les cartes du jeu refaites en modules ; chacune ne se charge que si on la demande */
export const COPIES: Readonly<Record<MapId, () => Promise<Blueprint>>>;
```

| Carte | Vraie taille | Copie | Ce qu'il ne faut pas perdre |
| --- | --- | --- | --- |
| Trou-les-Mouches | 60 × 40 m | pareil | la grande rue et son portique, neuf bâtiments, les balcons, la planche des voleurs |
| Froidecuisse | 44 × 34 m | pareil | la cour, la galerie de la grande salle, le lustre qui tombe, les remparts presque tout autour, trois descentes aux cachots |
| Tour Kurosaki | 40 × 30 m | pareil | trois étages, l'ascenseur, la salle des serveurs, le tunnel, la chute par les fenêtres |
| Bourbon Alley | 64 × 46 m | pareil | le carrefour et son horloge, quatre ruelles, la banque et son coffre, le bar derrière un mur, les toits |
| Planète K | 90 × 55 m | 80 × 54 m | le vaisseau à l'ouest, le bunker à l'est, le plateau, le canyon et le ravin ; relief simplifié, et la sortie du ravin devient un tunnel du sous-sol |
| Villa Sépulcre | 60 × 52 m | pareil | le grand hall, deux ailes, la salle du fusil, trois descentes au labo, le cimetière |

**L'écran.** Pas de tuile en plus : « Copier une carte » propose les six cartes du jeu d'abord, puis les siennes. Elle n'est donc plus jamais grisée. La carte créée s'appelle comme l'originale, suivie de « bis ».

## Contraintes

- Celles de l'étape 8A, mot pour mot.
- 0 défaut au « Contrôle », les cinq modes jouables. Au plus **240 000 triangles de carte**, soit 100 % de la jauge. J'en visais 200 000 ; la tour, la villa et Bourbon Alley les dépassent (210 000 à 237 000), faute d'enlever des salles : on pourra les changer, peu les agrandir.
- Autant d'armes, de soins et de départs que l'originale, à deux mètres près.
- Les robots visitent au moins 75 % de la carte et ne restent coincés nulle part.
- Le menu ne grossit pas : une copie ne se télécharge que si on la choisit.

## À surveiller

1. Une copie jouée en ligne : elle s'envoie comme une carte créée (3 à 11 Ko), pas comme une carte du jeu.
2. Les défis et la Ligue ne comptent que sur les vraies cartes.
3. Les zones et les bases : les mêmes noms de lieux n'existent pas, `fill` peut les replacer.
4. La copie d'une copie garde un seul « bis ».

## Tâches

- [x] **1. L'écran** : `COPIES`, la liste de « Copier une carte », le nom, les photos, et une première copie (Trou-les-Mouches).
- [x] **2. Froidecuisse et la Villa Sépulcre.**
- [x] **3. La Tour Kurosaki et Bourbon Alley.**
- [x] **4. La Planète K.**
- [x] **5. Ensemble** : chacune regardée à côté de l'originale, en WebGPU et WebGL 2, parties de robots, suite complète, lint, build, docs, APK.
