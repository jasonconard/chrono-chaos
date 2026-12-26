# Éditeur de cartes, étape 6 : la tour de bureaux

**But :** un deuxième univers dans l'éditeur, les bureaux des années 90, qu'on mélange librement avec le western ; des étages au-dessus du vide, et aussi la rue : hall, parking, immeuble au bord d'une avenue.

**Cadrage :** [l'éditeur de cartes](../editeur-de-cartes.md), « Univers et bâtiments » et « Décidé pour la suite ».

**Ne commence qu'une fois l'étape 5 finie, vérifiée et poussée.**

## Comment

Le kit western est déjà fait d'emplacements (« plinthe », « haut du mur », « bardage »…) que l'habillage de la salle remplit. Un univers, c'est donc :

1. **des habillages** (`DRESSES`), qui disent leur univers ;
2. **une planche** de matières et ses cases ;
3. **un kit** qui ne contient que les pièces dont la forme change ; pour les autres, celles du western servent ;
4. **des objets**, repris de `design/decors/tower.glb`.

Chaque demi-mur garde l'habillage de sa salle : un saloon contre un open space marche sans rien de plus.

### Une seule matière par carte

Un appel de dessin par carré de 16 m, quel que soit le nombre d'univers : les planches utiles à la carte sont réunies en une seule image au chargement, et la soudure écrit ses UV en conséquence. Une carte sans objet de la tour ne charge rien de plus qu'aujourd'hui.

```ts
// src/app/craft/sheets.ts
export interface Sheet {
  readonly high: number; // la largeur est toujours SHEET (1024)
  readonly cells: Readonly<Record<string, readonly [number, number]>>;
  readonly signs: Readonly<Record<string, readonly [number, number, number, number]>>;
}
export const PLANCHES: Readonly<Partial<Record<Era, Sheet>>>;
/** Où va chaque planche dans l'image réunie (pixels), et la taille de celle-ci */
export interface Layout {
  readonly wide: number;
  readonly high: number;
  readonly at: Readonly<Partial<Record<Era, readonly [x: number, y: number]>>>;
}
/** Toujours la même pour les mêmes univers, 4096 px de côté au plus */
export function layoutOf(eras: readonly Era[]): Layout;
/** Les univers dont une carte a besoin ; « town » d'abord, toujours là (bords et clôtures) */
export function erasOf(plan: Blueprint): readonly Era[];
```

### Les noms

- Un objet et un habillage de la tour s'écrivent `tower/…` : `tower/photocopieuse`, `tower/office`. Ceux du western gardent leur nom : les cartes déjà faites ne changent pas.
- Dans le kit, la pièce `mur-porte` d'une salle de la tour est cherchée sous `tower/mur-porte`, puis `mur-porte`.
- `Dress.era` absent : western.

### Ce qui change de forme

Murs lisses à plinthe fine, sans cimaise ; portes à cadre de métal ; grandes fenêtres sans volets ; dalles de faux plafond ; balustrades de verre et de métal ; escalier de béton ; façade en panneaux ; toit plat à acrotère. Un toit pentu demandé sur une salle de la tour reste possible.

**Nouveau raccord `curtain` (« Baie vitrée »)** : du sol au plafond, 2 cases, une vitre qui se casse et par où l'on passe ensuite, donc par où l'on tombe. Proposé dans tous les univers.

### Les modules uniques

| Module | Ce que c'est |
| --- | --- |
| Ascenseur | Une cage de 3 × 3 cases sur deux étages, une plateforme habillée en cabine, un bouton à chaque porte. Rien de neuf dans les règles : ce sont les mécanismes de l'étape 5 |
| Open space | Des cloisons de 1,15 m, des bureaux : on s'y bat accroupi |
| Façade vitrée | Un plateau à baies vitrées sur un côté, et une nacelle : une plateforme dehors, le long de la façade |
| Serveurs | Une salle sombre, des allées de baies qui clignotent et qui bourdonnent |

Et les formes communes : bureau, plateau, couloir, angle, hall d'entrée sur deux étages, parking en sous-sol à piliers, terrasse, immeuble de trois étages.

### Le dehors

- **Étages** : l'horizon « Tour » et des côtés « Vide » existent déjà.
- **Rue** : un horizon « Avenue », fait avec les immeubles du même fichier, posés au niveau du sol et serrés autour de la carte ; sol de bitume.

### Ce qui réagit

Aucun effet sur le jeu, rien en ligne : chaque appareil le joue pour lui quand un tir touche l'objet.

| Objet | Réaction |
| --- | --- |
| Écran (`ecran-karaoke`) | Éclate, étincelles, puis reste noir |
| Fontaine à eau | Fuit par le trou pendant 6 s |
| Photocopieuse | Crache une dizaine de feuilles |
| Téléphone (sur `bureau-patron`) | Sonne trois fois, puis se tait |

`bureau-poste` n'a ni écran ni téléphone dans son modèle. Trois petits objets les remplacent, à poser dessus : `ordinateur` et `ordinateur-panne`, dont l'écran éclate, et `telephone`, qui sonne. « Meubler » et les lots en équipent les bureaux.

## Contraintes

- `src/app/craft/` reste pur et déterministe. `sim/` ne change pas, sauf la vitre de `curtain` si `glass.ts` ne sait pas la faire.
- 100 appels de dessin, 400 000 triangles ; jauge inchangée.
- Une carte uniquement western : même image, même poids, mêmes triangles qu'avant (à comparer sur les cartes d'essai).
- Une carte faite avant cette étape se relit à l'identique ; une carte de la tour ouverte par une version plus ancienne est refusée avec un message clair. En ligne : `VERSION` augmente.
- 827 × 374 et 1440 × 810 ; doigt, souris, clavier, manette ; cibles de 48 px.
- Aucune marque, aucun texte lisible qui ne soit pas à nous : les affiches viennent de la planche de la tour.

## À surveiller

1. Une salle western collée à une salle de la tour : pas de trou ni de face en double au raccord, à la porte non plus.
2. Une carte de la tour reçue par fichier ou en ligne sur un appareil qui n'a encore chargé que le western.
3. Une baie vitrée cassée au-dessus du vide : les robots n'y passent pas d'eux-mêmes.
4. Changer d'univers au milieu d'une carte ne change rien à ce qui est déjà posé.
5. Un objet de la tour dans une carte dont la planche n'est pas encore arrivée : ni erreur, ni objet noir.

## Tâche 1 : plusieurs univers dans une carte (d'abord, seul)

`craft/sheets.ts`, `craft/cells.ts`, `craft/dresses.ts`, `craft/kit.ts`, `craft/weld.ts`, `craft/workshop.ts`, `render/kit-files.ts`, `render/craft-crew.ts`, `render/craft-view.ts`, `render/scale-model.ts`, `render/craft-doors.ts`, `render/carried-view.ts`, `pages/editor/swatch.component.ts`.

Produit : `Sheet`, `Layout`, `layoutOf`, `erasOf`, `Dress.era`, `readKit(files, era?)`, `fetchKit(eras, houses)`, `fetchSheet(eras): Promise<Texture>`, `weld(placed, kit, layout, zone?)`.

- [x] Tests : une carte western donne les mêmes maillages qu'avant, octet pour octet ; `layoutOf` ne fait se chevaucher aucune planche et reste sous 4096 ; une pièce absente du kit de la tour prend celle du western ; l'ouvrier reçoit un univers de plus sans relire les autres.
- [x] Commit « Plusieurs univers dans une même carte ».

## Tâche 2 : le kit de la tour (Blender)

`design/kit/tower.py` (réutilise la classe `Kit` de `western.py`), `design/kit/tower-pieces.mjs`, `src/assets/kit/tower.glb` et `.webp`, cases et mesures écrites par les outils, vignettes `src/assets/editor/objets/tower/`.

- [x] 70 à 90 objets des 126, sans ceux de plus de 1 500 triangles ; boîtes de collision, dos, hauteurs et tables réglés à l'œil.
- [x] Habillages : bureau, open space, réunion, hall, serveurs, sanitaires, cafétéria, cage d'escalier, parking, chantier, terrasse. Finitions des quatre parties.
- [x] Lampes : plafonnier (blanc froid), projecteur de chantier, guirlande.
- [x] `node tools/craft-check.mjs` passe. Commit « Le kit de la tour de bureaux ».

## Tâche 3 : l'éditeur

- [x] Un bouton « Univers » en tête des onglets Salles et Décor, et dans l'habillage : il montre celui où l'on est, et ouvre la liste. Il ne filtre que ce qu'on propose.
- [x] Modules de la tour, « Meubler » pour chacun de ses habillages, objets rangés dans les cinq familles.
- [x] Horizon « Avenue » dans l'ambiance (`render/avenue/`) : les immeubles de l'horizon « Tour » vus de la rue, pas plus de triangles ni d'appels de dessin que lui. Un vide y est une fosse de chantier.
- [x] Tests au doigt, au clavier et à la manette. Commit « La tour de bureaux dans l'éditeur ».

## Tâche 4 : baies, ascenseur, nacelle, serveurs

- [x] `curtain` : blocs, vitre qui se casse, dessin, contrôle, chemins des robots.
- [x] La plateforme prend l'allure d'une cabine dans une cage, d'une nacelle dehors contre un mur.
- [x] Diodes qui clignotent, écrans qui éclairent, bourdonnement qui s'arrête avec l'objet.
- [x] Commit « Ascenseurs, baies vitrées et serveurs ».

## Tâche 5 : ce qui réagit

- [x] Les quatre réactions du tableau, sur un tir local comme sur celui d'un autre ; objets réutilisés, rien d'alloué par image.
- [x] Commit « Les bureaux réagissent aux balles ».

## Tâche 6 : le hasard et l'ensemble

- [x] Sol « Béton » ou « Bitume » : la carte au hasard se compose avec la tour. Sans défaut, aux quatre tailles.
- [x] Une carte d'essai `tour` (étages et rue), et une qui mélange les deux univers.
- [x] Regardées à l'écran, en WebGPU et en WebGL 2 ; parties de robots.
- [x] Suite complète, lint, build, docs, APK.
