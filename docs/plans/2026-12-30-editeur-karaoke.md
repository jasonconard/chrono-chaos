# Éditeur de cartes : l'univers Karaoké-chō

**But :** un septième univers à mélanger librement avec les six autres : un quartier de nuit de Tokyo, ses néons, ses petites échoppes, ses étages empilés. Et la copie de la carte officielle.

**Cadrage :** [Karaoké-chō](2026-12-30-karaoke-cho.md). La recette d'un univers est dans [l'étape 8B](2026-12-26-editeur-villa.md), l'exemple le plus proche est [Bourbon Alley](2026-12-26-editeur-ruelle.md).

Tout s'écrit `karaoke/…`. La planche vient de `design/karaoke/atlas.py`, les objets de `design/decors/karaoke.glb`. **Enseignes et affiches restent en japonais** ; les noms dans l'éditeur sont en français.

## Habillages

| Habillage | Murs | Sol |
| --- | --- | --- |
| `arcade` Salle de jeux | violet et bleu nuit | moquette à éclats |
| `dance` Piste de danse | carreaux noirs, rose | damier |
| `ramen` Ramen | bois rouge, plâtre | carreaux verts |
| `sushi` Sushis | bois clair, plâtre | plancher |
| `bar` Bar de poche | bois sombre, brique | parquet |
| `konbini` Supérette | carreaux blancs | carreaux blancs |
| `karaoke` Karaoké | lambris, velours rouge ou violet | moquette grenat |
| `capsule` Hôtel capsule | panneaux clairs | moquette bleue |
| `baths` Bains | carreaux bleus et blancs | carreaux bleus |
| `tatami` Chambre à tatamis | bois, plâtre | tatami |
| `backroom` Réserve, cuisine | carreaux, béton | damier, béton |
| `street`, `lane`, `roof` | dehors | asphalte mouillé, pavés, goudron |

Façades : carrelage sombre, carrelage clair, brique bleue, brique rouge, panneaux, béton. Toit plat, comme à Bourbon Alley.

## Ce qui change de forme

- **Dehors** : soubassement de pierre, un liseré de néon sous le toit, une gouttière.
- **Portes** coulissantes à cadre de métal ; **fenêtres** à cadre fin et barre au milieu ; **« Baie »** : une devanture vitrée jusqu'au sol, bandeau lumineux.
- **Parapet** de béton ; **garde-corps** de fer ; **escalier de secours** ajouré dehors, de métal dedans.

## Objets

Presque toutes les pièces de la carte de moins de 1 600 triangles : pinces, bornes, danse, tambour, comptoirs, tapis à sushis, frigos, rayons, caisse, cabines, consignes, taxi, distributeurs, kiosque, échoppe, casiers, benne, climatiseurs, citerne, antenne, lanternes, scène. Les enseignes lumineuses se posent au mur ou en drapeau : c'est la richesse de cet univers. Lampes : plafonnier, lanterne, néon rose, bleu et vert.

La pieuvre-bouilloire est un décor sans effet, si elle tient dans le budget.

## Modules et ensembles

Salle de jeux, ramen et sa cuisine, sushis, bar de six places, supérette et réserve, petites salles de karaoké, grande salle et sa scène, couloir de cabines, bains, ruelle aux lanternes, toit à climatiseurs ; et les formes communes. Des ensembles pour chacun, et « Meubler » qui sait remplir chaque habillage.

## Ce qui réagit

Les **pinces** crachent un lot, les **bornes** et l'**écran de danse** s'affolent, le **tambour** résonne, les **distributeurs** lâchent une canette, la **caisse** tinte, le **taxi** klaxonne, le **chat** boude. Sans effet sur le jeu.

## Au hasard

Sur l'asphalte (horizon « Avenue ») : une avenue, des immeubles à deux ou trois étages, des toits reliés. Jamais de cul-de-sac.

## La copie de la carte officielle

`src/app/craft/copies/karaoke.ts` remplace le renvoi provisoire vers Bourbon Alley. Aussi fidèle que l'éditeur le permet : avenue, quatre immeubles, trois étages, toits reliés, armes et soins à leur place, mêmes zones.

## Contraintes

- Les cartes déjà enregistrées par les joueurs s'ouvrent comme avant. `VERSION` augmentée.
- 400 000 triangles et 80 appels de dessin au plus par vue. Les sept planches réunies restent sous 4 096 px.
- Meubles et murs : on ne traverse rien de mince, on ne voit pas à travers un mur, passages de 1,50 m.
- Aucune personne aux fenêtres, aucune marque, aucun lieu réel, rien pour adultes.

## Tâches

- [x] **1. Le socle** : planche, habillages, objets, formes, vignettes, raccords.
- [x] **2. Les pièces 3D** : murs, portes, fenêtres, toits, escaliers.
- [x] **3. L'éditeur** : modules, ensembles, « Meubler », lampes, bruits, réactions.
- [x] **4. La copie** de la carte officielle.
- [x] **5. Le hasard**.
- [x] **6. Ensemble** : carte d'essai, regard dans le navigateur, parties de robots, tests, docs.

## Ce qui a changé en route

- **Les immeubles fermés** de la carte du jeu sont, dans la copie, de petites boutiques où l'on entre : l'éditeur ne fait pas de bloc plein.
- **Les étages** font 3,80 m, comme partout dans l'éditeur, et les cages d'escalier n'ont pas de cabanon sur le toit.
- **La copie est allégée** : trois bornes au lieu de six (une borne pèse quatre pinces), moins de casiers, de bacs et de chats. Elle dépassait de peu 400 000 triangles depuis un coin.
- **Les enseignes peintes** s'accrochent au mur d'une salle ; dans la rue, ce sont les enseignes en drapeau.
