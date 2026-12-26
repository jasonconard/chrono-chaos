# Éditeur de cartes, étape 8A : le château

**But :** un troisième univers, le château fort de Froidecuisse, qu'on mélange librement avec le western et les bureaux.

**Cadrage :** [l'éditeur de cartes](../editeur-de-cartes.md), « Univers et bâtiments ». Le premier des quatre univers de l'étape 8 ; suivront la villa et son laboratoire, Bourbon Alley, puis la Planète K.

**Ne commence qu'une fois l'étape 7 finie, vérifiée et poussée.**

## Comment

Comme les bureaux ([étape 6](2026-12-26-editeur-tour.md)) : des habillages, une planche, un kit qui ne contient que les pièces dont la forme change, des objets repris de `design/decors/castle.glb`. Tout s'écrit `castle/…`. Plusieurs univers par carte, une seule image : rien à changer.

## Habillages

| Habillage | Murs | Sol |
| --- | --- | --- |
| `keep` Donjon | pierre de taille | grandes dalles |
| `hall` Grande salle | lambris bas, enduit clair | damier, tapis au choix |
| `chamber` Chambre royale | matelassé violet | parquet, tapis |
| `chapel` Chapelle | calcaire | damier |
| `kitchen` Cuisine | moellons | tomettes |
| `jail` Cachot | pierre sombre, moussue | pierre humide |
| `cellar` Cellier | moellons | terre |
| `mage` Tour du mage | enduit violet, étoiles | planches |
| `armory` Armurerie | pierre de taille, fer | dalles |
| `stable` Écurie | planches | paille |
| `court` Cour pavée | dehors | pavés |
| `rampart` Chemin de ronde | dehors | dalles |

Façades : pierre claire, pierre sombre, moussue, colombage. Toits : ardoise, tuiles violettes, chaume.

## Ce qui change de forme

- **Murs** : pierre à gros soubassement, chaîne d'angle, sans cimaise ; poutres épaisses au plafond.
- **Portes** en arc, à deux planches et ferrures ; **fenêtres** étroites, à croisillons de plomb ; **« Baie »** : un vitrail, qui se brise comme une baie.
- **Créneaux** : le bord d'une terrasse ou d'un chemin de ronde alterne un merlon (1,60 m) et un creux (0,92 m), un de chaque par mètre. Ils arrêtent les balles et les corps comme on les voit : on se couvre derrière le plein, on tire par le creux.
- **Garde-corps** intérieurs : bois et fer. **Escalier** de pierre, murs pleins sur les côtés.
- **Toit** pentu en ardoise, plus raide n'est pas possible sans changer les blocs : même pente que les autres.

## Modules uniques

| Module | Ce que c'est |
| --- | --- |
| Tour de guet | 5 × 5 cases, deux étages et une terrasse à créneaux |
| Porche et herse | Un passage voûté, une herse et son bouton (étape 5) |
| Grande salle | Un hall sur deux étages, tribune, trône, tables de banquet |
| Chapelle | Un hall sur deux étages, vitraux, bancs, autel |
| Cachots | Un couloir et trois cellules à barreaux |
| Chemin de ronde | Une terrasse longue, créneaux des deux côtés |
| Bibliothèque et son secret | Un passage secret derrière un rayonnage (étape 5) |

Et les formes communes : petite salle, grande salle, couloir, angle, cour, cave.

**Les bâtiments** de Froidecuisse sont taillés d'un seul bloc : on ne les détache pas. Ces modules les remplacent.

## Objets

75 à 85 des 94, sans les blasons et les affiches pris dans la planche, ni ceux de plus de 1 500 triangles (`casier-vin`). Lampes : torche, cierges, bougie, chaudron du mage. Une pancarte et une plaque à écrire (étape 7).

## Ce qui réagit

Pour s'amuser, sans effet sur le jeu, comme dans les bureaux : l'**armure en caleçon** sonne et perd son casque ; le **fantôme** s'évapore et revient ; le **trophée poule** caquette ; le **chaudron du mage** crache des bulles.

## Au hasard

Sol « Neige » (`castle`) : la carte se compose avec le château, comme le béton avec les bureaux. `src/app/craft/invent/offices.ts` sert de modèle.

## Contraintes

Celles de l'étape 6, mot pour mot : pur et déterministe, 100 appels de dessin, 400 000 triangles, une carte sans château identique à l'octet près, `VERSION` augmentée, 827 × 374 et 1440 × 810.

## À surveiller

1. Un créneau : une balle qui passe par le creux et s'arrête sur le plein, au même endroit que ce qu'on voit ; un robot qui se couvre derrière.
2. Une porte en arc collée à une porte carrée d'un autre univers : ni trou, ni coin de pierre qui flotte.
3. Un vitrail brisé au-dessus d'une cour.
4. Trois univers dans une même carte : la planche réunie reste sous 4 096 px, et le téléphone la charge.
5. La nuit et la pluie sur la pierre : on y voit encore.

## Tâches

- [x] **1. Le kit (Blender)** : `design/kit/castle.py`, `castle-pieces.mjs`, `src/assets/kit/castle.glb` et `.webp`, `cells-castle.ts`, habillages, objets, formes et vignettes.
- [x] **2. L'éditeur** : modules, lots, « Meubler », lampes, créneaux dans les blocs, univers « Château » dans le choix.
- [x] **3. Le hasard** : `invent/castle.ts`, sur la neige.
- [x] **4. Ce qui réagit.**
- [x] **5. Ensemble** : cartes d'essai `chateau` et `epoques` (trois univers), regardées en WebGPU et WebGL 2, parties de robots, suite complète, lint, build, docs, APK.
