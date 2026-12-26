# Éditeur de cartes, étape 8C : Bourbon Alley

**But :** un cinquième univers, les années trente de Bourbon Alley : rues de briques, bar clandestin, banque, hôtel fané, et des toits où l'on se bat. À mélanger librement avec les quatre autres.

**Cadrage :** [l'éditeur de cartes](../editeur-de-cartes.md), « Univers et bâtiments ». Le troisième des quatre univers de l'étape 8 ; suivra la Planète K.

**Ne commence qu'une fois la villa finie, vérifiée et poussée.**

## Comment

[La recette d'un univers de plus](2026-12-26-editeur-villa.md). Tout s'écrit `alley/…`. Les objets viennent de `design/decors/alley.glb`.

**La planche** : l'originale fait 2 560 pixels de haut, surtout des affiches. Celle du kit en fait 1 280 : les 96 matières à leur place, 13 matières de plus pour les murs (étain pressé, panneaux peints, carreaux métro, éventails dorés…), et les 47 images qui servent. `moved()` dit où chaque image est passée : `ruelle.py` corrige les objets au passage.

## Habillages

| Habillage | Murs | Sol |
| --- | --- | --- |
| `flat` Appartement | lambris, rayures vertes | parquet mosaïque |
| `hotel` Hôtel fané | lambris, losanges grenat | tapis bordé d'or |
| `speakeasy` Bar clandestin | lambris, éventails dorés | parquet sombre |
| `bank` Banque | marbre, pierre, cuivre | marbre ancien |
| `office` Bureau de privé | lambris, fleurettes | parquet |
| `kitchen` Arrière-cuisine | carreaux métro, plâtre | lino vert |
| `laundry` Blanchisserie | carreaux blancs | petits hexagones |
| `garage` Garage | brique bleue et peinte | béton |
| `cinema` Cinéma | velours rouge | tapis |
| `store` Entrepôt | brique brune | planches |
| `cellar` Sous-sol | plâtre moisi | béton |
| `street`, `lane`, `roof` | dehors | bitume, pavés, goudron |

Façades : brique rouge, brune, bleue, crème, pierre de banque, devanture verte. **Le toit est plat**, en goudron, comme dans les bureaux : on y monte et on s'y bat.

## Ce qui change de forme

- **Dehors** : soubassement de pierre, bandeau à chaque étage, **corniche** à denticules sous le toit.
- **Portes** à panneaux, vitre en haut, imposte ; **fenêtres** à guillotine, linteau et appui de pierre.
- **« Baie »** : une devanture, vitre sur un soubassement de panneaux peints, bandeau d'enseigne. Elle se brise comme une baie.
- **Parapet** de brique à couvertine de pierre ; **garde-corps** de fer.
- **Escalier de secours** : dehors, l'escalier est de fer, à marches ajourées à l'œil et pleines aux balles ; dedans, de bois.

## Modules uniques

| Module | Ce que c'est |
| --- | --- |
| Bar clandestin | Comptoir, scène, tables ; on y entre par un passage secret (étape 5) |
| Banque | Un hall sur deux étages, les guichets, la salle du coffre et sa porte ronde |
| Hôtel | Un couloir, trois chambres, l'escalier |
| Garage | La grande salle, sa mezzanine, l'établi |
| Cinéma | Une salle en longueur, une scène, le balcon |
| Ruelle | Dehors, 6 m de large, l'escalier de secours jusqu'au toit |
| Toit | Une terrasse à verrière, mitrons et château d'eau, un repli à chaque bout |

Et les formes communes : petite salle, grande salle, couloir, angle, cour, cave.

## Objets

Une centaine des 213 : ni les affiches (elles sont des images), ni ce qui dépasse 1 600 triangles, ni les pièces de plus de 7 m (corniche, garde-corps, guirlande). Le **chat** et le **pigeon** retrouvent leur tête, que la carte officielle anime à part. Lampes : lampe de ruelle, abat-jour, lustre de la banque, bec de gaz.

**Personne aux fenêtres**, ni fausse fenêtre habitée.

## Ce qui réagit

La **bouche d'incendie** fuit, la **cabine** et son téléphone sonnent, les **bandits manchots** crachent leurs pièces, les **classeurs** et le **kiosque** leurs papiers, la **cuve** ses bulles, le **piano** et la **contrebasse** leurs notes, les **poubelles** tintent, le **pigeon** perd ses plumes, le **chat** miaule et boude.

## Au hasard

Sol « Bitume » (`alley`, horizon de ville) : un quartier de briques, une rue, des toits plats reliés par une planche. Une ou deux surprises, dont le bar derrière un mur et le coffre de la banque.

## Contraintes

Celles de l'étape 8A, mot pour mot, `VERSION` augmentée comprise.

## À surveiller

1. Une devanture brisée : on tire par-dessus son soubassement, on ne le traverse pas.
2. Les toits : jamais de cul-de-sac, un parapet qui protège sans enfermer, et des robots qui n'y montent pas (déjà connu).
3. Cinq univers dans une même carte : la planche réunie reste sous 4 096 px.
4. L'escalier de fer, vu de dessous.
5. La nuit sous la pluie, sans lampe.

## Tâches

Finies le 26 décembre 2026. Changé en route : le bar caché du modèle est derrière un mur de caisses, et l'escalier de fer s'habille comme le palier où il mène, dans tous les univers.

- [x] **1. Le socle** : planche, habillages, objets, formes, vignettes, raccords.
- [x] **2. Les pièces 3D** des murs, portes, fenêtres et toits.
- [x] **3. L'éditeur** : modules, ensembles, « Meubler », lampes, bruits, réactions.
- [x] **4. Le hasard** : `invent/ruelle.ts`, sur le bitume.
- [x] **5. Ensemble** : carte d'essai `ruelle`, regardée en WebGPU et WebGL 2, parties de robots, suite complète, lint, build, docs, APK.
