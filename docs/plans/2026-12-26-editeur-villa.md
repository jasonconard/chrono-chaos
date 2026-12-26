# Éditeur de cartes, étape 8B : la villa et son laboratoire

**But :** un quatrième univers, la Villa Sépulcre et ce qu'elle cache dessous, à mélanger librement avec le western, les bureaux et le château.

**Cadrage :** [l'éditeur de cartes](../editeur-de-cartes.md), « Univers et bâtiments ». Le deuxième des quatre univers de l'étape 8 ; suivront Bourbon Alley, puis la Planète K.

**Ne commence qu'une fois le château fini, vérifié et poussé.**

## Comment

Comme le château ([étape 8A](2026-12-26-editeur-chateau.md)). Tout s'écrit `manor/…`. La planche est celle de `design/manor/atlas.png` ; les objets viennent de `design/decors/manor.glb`.

### La recette d'un univers de plus

| Quoi | Où |
| --- | --- |
| La planche et ses matières | `design/kit/planche-<univers>.py` → `src/assets/kit/<univers>.webp`, `cells-<univers>.ts` |
| Les habillages et leurs finitions | `dresses-<univers>.ts` |
| Les objets | `objects-<univers>.ts`, `design/kit/<univers>-pieces.mjs`, formes à la main dans `tools/decor-shapes.mjs` |
| Les pièces de murs, portes, toits | `design/kit/<univers>.py`, `pieces-<univers>.ts` ; une pièce absente vient du western |
| Les salles et les ensembles | `modules-<univers>.ts`, `lots-<univers>.ts`, `furnish.ts` |
| La lumière et le son | `lamps.ts`, `wall-tint.ts`, `audio/craft-scenery.ts`, `reactions.ts` |
| Le hasard | `invent/<univers>.ts` |
| Les raccords | `sheets.ts`, `kit-files.ts`, `dresses.ts`, `objects.ts`, `pieces.ts`, `pancartes.py`, `kit-sizes.mjs`, `craft-check.mjs`, `craft-holes.mjs`, `craft-invent.mjs`, `module-vignettes.mjs`, `kit-on-disk.ts` |

## Habillages

| Habillage | Murs | Sol |
| --- | --- | --- |
| `hall` Grand hall | lambris sombre, damas | damier de marbre |
| `salon` Salon | lambris, papier rayé | parquet, tapis |
| `library` Bibliothèque | livres et lambris | parquet |
| `bedroom` Chambre | papier à roses ; feuilles, chauves-souris, écossais, ronds 1960 au choix | moquette |
| `kitchen` Cuisine | carreaux avocat | damier rouge |
| `bath` Salle de bains | carreaux blancs | carreaux avocat |
| `attic` Grenier | planches | planches |
| `lab` Laboratoire | carreaux de labo | dalles de labo |
| `crypt` Crypte | pierre sombre | pierre |
| `mine` Galerie | terre et étais | terre, gravier |
| `glasshouse` Serre | soubassement de brique | terreau |
| `garden` Jardin | dehors | herbe |
| `yard` Cour | dehors | gravier |

Façades : brique, brique sombre, calcaire, panneaux 1960. Toits : ardoise, cuivre vert.

## Ce qui change de forme

- **Murs** : lambris bas et cimaise, corniche au plafond ; au labo, une plinthe et des tuyaux.
- **Portes** à panneaux et imposte ; au labo, une porte de fer à hublot.
- **Fenêtres** hautes à petits carreaux. **« Baie »** : une verrière à cadre de fer, celle de la serre ; elle se brise comme une baie.
- **Balustrade** de bois tourné ; **parapet** de pierre ; **escalier** à limon sculpté.
- **Toit** d'ardoise, faîtière de cuivre.

## Modules uniques

| Module | Ce que c'est |
| --- | --- |
| Grand hall | Un hall sur deux étages, l'escalier, la galerie, le grand lustre qui tombe (étape 5) |
| Bibliothèque et son secret | Un rayonnage qui s'ouvre (étape 5) |
| Salle du fusil | Le plafond descend quand on y prend l'arme ; la poulie l'arrête (étape 5) |
| Laboratoire | Cuves, paillasses, machine, à poser en cave |
| Serre | Des baies de tous les côtés, les grands pots |
| Cimetière | Un ensemble dehors : tombes, crypte, grille |
| Galerie de mine | Un tunnel de 20 m avec une niche et son wagonnet |

Et les formes communes : petite salle, grande salle, couloir, angle, cour, cave.

## Objets

85 à 95 des 157, sans les affiches prises dans la planche ni les pièces de plus de 1 500 triangles, sauf la **grande horloge** (1 824) et le **grand lustre** (2 214), qui font la villa. Le train, les gros rayonnages et la table de banquet n'y sont pas. Lampes : applique, chandelle murale, lustre, tube, lampe grillagée, suspension 1960, lampadaire. Une pancarte et une plaque à écrire.

**Pas de zombies ici** : ils viennent avec leur mode, pas avec le décor.

## Ce qui réagit

Pour s'amuser, sans effet sur le jeu : les **horloges** sonnent, le **piano** plaque un accord, le **canard** couine, la **télévision** et l'**ordinateur** éclatent, l'**armure** tinte, les **cuves** bouillonnent, la **plante carnivore** crache des feuilles.

## Au hasard

Sol « Herbe » (l'horizon de forêt) : la carte se compose avec la villa. Une ou deux surprises, dont la bibliothèque secrète et la salle du fusil.

## Contraintes

Celles de l'étape 8A, mot pour mot, `VERSION` augmentée comprise.

## À surveiller

1. La serre : quatre murs de verre brisés, on n'y passe ni ne tire à travers le soubassement.
2. Un labo en cave sous une salle du western : ses portes et l'escalier.
3. Un papier peint coupé à un angle ou au-dessus d'une porte.
4. Quatre univers dans une même carte : la planche réunie reste sous 4 096 px.
5. La nuit, sans lampe : on y voit encore assez pour jouer.

## Tâches

- [x] **1. Le socle** : planche, habillages, objets, formes, vignettes, raccords.
- [x] **2. Les pièces 3D** des murs, portes, fenêtres et toits.
- [x] **3. L'éditeur** : modules, ensembles, « Meubler », lampes, bruits, réactions.
- [x] **4. Le hasard** : `invent/villa.ts`, sur l'herbe.
- [x] **5. Ensemble** : cartes d'essai `villa` et `epoques` à quatre univers, regardées en WebGPU et WebGL 2, parties de robots, suite complète, lint, build, docs, APK.
