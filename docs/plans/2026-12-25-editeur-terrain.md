# Éditeur de cartes, étape 3B : le terrain

**But :** sculpter le sol d'une carte : plateaux, rampes, fosses, pentes douces, puis eau, sols peints, herbes et clôtures.

**Architecture :** comme en 2 et 3A. Le terrain s'enregistre en rectangles et en masques de cases, jamais en triangles. Une seule fonction pure en tire la hauteur du sol ; collisions, chemins des bots, dessin, lumière, objets et points de jeu la lisent tous. Aucun moteur physique, aucune dépendance.

**Cadrage :** `docs/editeur-de-cartes.md`. **Maquette :** `design/mobile-arcade-fps.pen`, page « Éditeur de cartes », écran 17.

## Ce que l'essai technique a donné

Fait le 25 décembre sur une copie jetable du code, sur l'ordinateur, avec cinq terrains de 80 × 80 m et huit bots. Pas encore mesuré sur le téléphone.

| | Sol plat | Collines au pinceau | Falaises et quelques pentes | Le pire : tout en bosses |
| --- | --- | --- | --- | --- |
| Triangles du sol | 12 800 | 12 800 | 14 668 | 12 846 |
| Lumière, sur un seul cœur | 0,1 s | 0,1 s | 0,1 s | 0,1 s |
| Terrain relié pour les bots | 100 % | 100 % | 100 % | 100 % |
| Sol visité, 4 parties | 91 % | 88 % | 76 % | 90 % |
| Bots coincés | 0 | 0 | 0 | 0 |
| Un pas de simulation | 0,06 ms | 0,06 ms | 0,08 ms | 0,07 ms |

À titre de comparaison, un pas coûte aujourd'hui 0,20 ms sur « Concession 13 ».

- **Le relief ne coûte presque rien** : environ 5 % de la jauge, autant que le sol plat d'aujourd'hui. Seules les falaises en ajoutent.
- **Il faut un sol continu.** Avec les règles actuelles, la vue sursaute de 14 cm à chaque mètre de pente. Porté par son centre, on ne sent plus rien (1 cm).
- **Les tirs deviennent chers** quand le sol compte 2 000 morceaux (46 µs au lieu de 0,2). Ranger les blocs par carreaux de 4 m les ramène à 9 µs, **et accélère aussi les autres cartes** : 34 → 3 µs sur « Concession 13 », 27 → 4 µs à Trou-les-Mouches, avec exactement les mêmes résultats.
- **Au-delà de 45°, on ne monte plus** : un plateau de 3,8 m demande au moins 4 m de pente.

## Choix de l'utilisateur (25 décembre 2026)

- **Relief : les deux**, plateaux et rampes nets, plus un pinceau qui adoucit en pente.
- **On construit** au sol et sur un plateau d'un étage (3,8 m), pas sur ceux de 1, 2 ou 3 m.
- **Eau à deux profondeurs** : peu profonde, elle ralentit et éclabousse ; profonde, on s'y noie, et les bots l'évitent.
- **Une seule livraison** : relief, eau, sols peints, herbes et clôtures ensemble.
- **Les herbes décorent** : elles ne cachent personne.

## Décisions de ce plan, à corriger au besoin

- **Un outil de plus que la maquette : « Adoucir »**, le pinceau à pentes, en trois tailles (1, 2 ou 3 m). La bande défile, avec neuf outils.
- **Un plateau se reprend** : on le touche, et on le déplace, l'agrandit par ses poignées, change sa hauteur, le copie ou le supprime. Posé sur un autre, il gagne : c'est ainsi qu'on fait des formes et des étages.
- **Hauteurs** : plateaux de 1, 2, 3 ou 3,8 m ; fosses de 1, 2 ou 3 m.
- **Une rampe se règle seule** : elle va du sol de son pied au sol de son bout, même si on change le plateau ensuite.
- **Le pinceau est un masque.** Il ne déforme pas à chaque passage : les cases peintes relient en pente les hauteurs voisines, toujours pareil. « Aplanir » efface ses pentes et remet le sol à zéro.
- **Trop raide se voit** : une pente de plus de 45° prend la matière de la roche, et la bulle dit qu'on n'y monte pas.
- **Roche** : celle de l'escarpement de l'horizon choisi, déjà dessinée en 3A.
- **Un mètre plat au bord** du terrain : les clôtures, murs, rochers et vides de la 3A ne changent pas.
- **Refusé, avec la raison** : un relief sous une salle, un bâtiment ou un escalier ; une fosse au-dessus d'une cave.
- **Les objets et les points suivent le sol** quand il monte ou descend, avec ce qui est posé dessus. En pente, un objet s'enfonce un peu plutôt que de flotter.
- **L'eau** tient dans un bassin à fond plat, sa surface 5 cm sous le sol où il est creusé ; ses berges s'adoucissent au pinceau, et l'eau les suit. On se noie dès qu'elle dépasse 1,2 m.
- **Six sols à peindre**, ceux des horizons, à la limite un peu irrégulière.
- **Une clôture** arrête les corps, pas les balles ; on la chevauche.
- **Pendant la visite**, pas d'outil de terrain : il se sculpte sur la maquette.

## Règles valables partout

- Celles de l'étape 3A ([plan](2026-12-25-editeur-dehors.md)) : code pur dans `craft/`, `version` à 1, champs nouveaux facultatifs et vérifiés, `package.json` jamais touché, aucun crédit dépensé, un commit par tâche, rien poussé sans accord.
- **Une carte sans relief donne exactement les mêmes blocs et les mêmes maillages qu'avant.** Les six cartes officielles aussi.
- Jauge : 100 % = 240 000 triangles. En jeu : 400 000 triangles et 100 appels de dessin.
- Chaque outil marche au doigt, à la souris, au clavier et à la manette ; cibles d'au moins 48 px ; 827 × 374 et 1440 × 810.

## À surveiller

1. **Un départ, un coffre ou une salle là où l'on sculpte** : il suit, ou l'outil refuse en disant pourquoi ; jamais enterré ni flottant. → tâches 2 et 4
2. **Un plateau sans accès** : le contrôle dit que ses points sont hors d'atteinte. → tâche 4
3. **Une fosse sans sortie** : on y tombe et on y reste. Le contrôle la signale ; « Réparer » y met une rampe. → tâche 4
4. **Une carte enregistrée avant, ou un masque abîmé** : elle s'ouvre, à plat au pire. → tâche 2
5. **Des grenades, mines, flèches et impacts sur une pente** : ils s'y posent, sans passer dessous. → tâche 1

6. **Se noyer** : le point va à celui qui a touché en dernier, comme pour une chute ; un bot ne meurt pas noyé de lui-même. → tâche 7

---

## Tâche 1 : un sol en pente dans la simulation

**Fichiers :** `sim/room.ts`, `sim/collide.ts`, `sim/ray.ts`, `sim/nearby.ts`, `craft/tracer.ts`, `render/rain-cover.ts`, et leurs tests.

**Produit :**

```ts
// dans Block
/** Du terrain : on y est porté par son centre, sans marche d'une case à l'autre */
readonly soil?: true;
/** Du terrain en pente : la hauteur de ses coins no, ne, so, se ; deux triangles, coupés du ne au so */
readonly corners?: readonly [nw: number, ne: number, sw: number, se: number];
```

- `surfaceAt`, `rayBlock` et `Tracer` connaissent `corners`. `castRay` range les blocs par carreaux de 4 m, comme `nearby`, au-delà de 40 blocs.
- [x] Tests : traverser une pente de 40° à 5 m/s ne fait jamais varier la hauteur de plus de 2 cm d'une image à l'autre, hors de la pente elle-même ; on ne monte pas à 60° ; 2 000 tirs au hasard ne passent jamais sous le sol ; `castRay` rangé rend la même chose qu'un parcours complet sur les six cartes ; une mine et une flèche se posent sur la pente ; la lumière d'un point sur une pente n'est pas noire.
- [x] `VERSION` augmentée. Commit « Un sol en pente dans la simulation ».

## Tâche 2 : le relief dans une carte

**Fichiers :** créer `craft/relief.ts`, `craft/mask.ts`, `craft/reshape.ts`, `craft/conflicts.ts` ; modifier `blueprint.ts`, `read.ts`, `lattice.ts`, `build-room.ts`, `things.ts`.

**Produit :**

```ts
// dans Blueprint
/** Plateaux (1, 2, 3, 3.8), fosses (-1, -2, -3) et sol remis à plat (0) ; le dernier posé gagne */
readonly mounds?: readonly Mound[];
readonly ramps?: readonly Ramp[];
/** Les cases adoucies (mask.ts), dans l'ordre du terrain */
readonly soft?: string;
/** Des bassins : 30 cm d'eau, ou 2,5 m */
readonly pools?: readonly Pool[];
/** Le sol de chaque case : 0, celui de l'horizon ; sinon 1 + son rang dans `ERAS` */
readonly paint?: string;
/** Où poussent les herbes */
readonly grass?: string;
readonly fences?: readonly Fence[];

export interface Mound extends Rect { readonly high: -3 | -2 | -1 | 0 | 1 | 2 | 3 | 3.8 }
export interface Ramp extends Rect { readonly to: Side }
export interface Pool extends Rect { readonly deep?: true }
/** Une clôture sur une ligne de la grille, depuis son bout ouest ou nord */
export interface Fence { readonly x: number; readonly z: number; readonly along: Axis; readonly long: number }

// mask.ts : des longueurs, une lettre par valeur ; illisible → tout à zéro
export const packed: (cells: Uint8Array) => string;
export const unpacked: (text: string | undefined, size: number, most?: number) => Uint8Array;

// relief.ts
export class Relief {
  /** Nulle part de relief : tout passe par le chemin d'avant */
  readonly flat: boolean;
  /** Le sol le plus bas et le plus haut (m) */
  readonly low: number;
  readonly high: number;
  /** Les nappes d'eau : des rectangles, et la hauteur de leur surface */
  readonly waters: readonly Water[];
  heightAt(x: number, z: number): number;
  /** Les coins d'une case : no, ne, so, se ; deux triangles, coupés du ne au so */
  cornersOf(i: number, j: number): readonly [number, number, number, number];
  steep(i: number, j: number): boolean;
  /** Combien d'eau au milieu de cette case (m) */
  depth(i: number, j: number): number;
  /** Trop raide, ou l'on s'y noie */
  hostile(i: number, j: number): boolean;
  range(x0: number, z0: number, x1: number, z1: number): [low: number, high: number];
  blocks(bottom: number, base?: (i: number, j: number) => number | null): readonly Block[];
}
/** Gardé en mémoire tant que terrain, plateaux, rampes, masque et bassins sont les mêmes */
export function reliefOf(plan: Shape): Relief;
export const isUpper: (relief: Relief, i: number, j: number) => boolean; // un plateau d'un étage

// reshape.ts : objets, ce qu'ils portent et points de jeu suivent le sol, étage compris
export function reshape(plan: Blueprint, change: Partial<Omit<Shape, "ground">>, before?: Lattice): Blueprint;
/** Le sol sous cet objet, au plus bas */
export function footing(relief: Relief, thing: Thing): number;

// conflicts.ts : ce qui empêche ce relief d'être là ; nul si tout tient
export type Conflict = "hall" | "house" | "flight" | "cellar";
export function conflictOf(plan: Blueprint): Conflict | null;
```

- Les sommets libres des cases adoucies prennent la moyenne de leurs quatre voisins, jusqu'à l'équilibre ; ceux qui touchent une case nette en ont la hauteur. Les cases d'un même plan se réunissent en un bloc.
- `Lattice.relief`, `Lattice.earth(i, j)` (du terrain sans salle) et `Lattice.levelAt(x, y, z)` servent à tous. `Lattice.stepAt` rend la hauteur du relief. Un plateau de 3,8 m est du sol au premier : `cell(1, i, j)` vaut `{ hall: GROUND, floor: true }`, et rien au rez-de-chaussée.
- [x] Tests : une carte sans relief donne les mêmes blocs, comparés un à un ; un plateau de 2 m au bord adouci sur 3 m se monte à pied, à l'est comme dans l'angle ; une caisse avec une bouteille dessus suit un plateau qui passe de 1 à 3 m ; une salle du premier contre un plateau de 3,8 m y ouvre sa porte ; un masque coupé en deux se lit à plat.
- [x] Commit « Éditeur : le relief d'une carte ».

## Tâche 3 : dessiner le sol

**Fichiers :** `craft/weld.ts` (`terrain`), créer `craft/cliffs.ts` ; `render/craft-view.ts`, `render/scale-model.ts`, `render/soils.ts`.

- Le maillage du sol suit `Relief` ; ses flancs vont dans un second maillage, à la matière de `CLIFFS`, en rangées d'un mètre, au tracé un peu irrégulier sans quitter les blocs de plus de 8 cm. Deux appels de dessin en tout.
- Les falaises et les pentes portent une ombre.
- [x] Tests : aucun trou entre deux cases voisines ; chaque flanc regarde vers le côté bas ; le maillage d'une carte plate ne change pas ; la carte « collines » de l'essai reste sous 16 000 triangles de sol.
- [x] Vu en jeu avec les six horizons, chacun à une heure (jour, crépuscule ou nuit). Commit « Éditeur : le sol sculpté, dessiné et éclairé ».

## Tâche 4 : poser, refuser, contrôler

**Fichiers :** créer `craft/sculpt.ts` ; modifier `settle-thing.ts`, `points.ts`, `auto.ts`, `check.ts`, `repair.ts`, `houses.ts`, `modules.ts`.

**Produit :**

```ts
/** Le rectangle où ce plateau se posera, ou pourquoi il ne peut pas */
export function settleMound(plan: Blueprint, want: Mound, but?: number): { mound: Mound; refusal: Refusal | null };
export function settleRamp(plan: Blueprint, want: Ramp, but?: number): { ramp: Ramp; refusal: Refusal | null };
export function soften(plan: Blueprint, from: Place, to: Place, radius: 1 | 2 | 3): Blueprint;
export function flatten(plan: Blueprint, area: Rect): Blueprint;
export type Refusal = "edge" | "hall" | "house" | "flight" | "cellar" | "narrow";
```

- Une rampe s'aimante au bord d'un plateau, et propose d'elle-même deux fois sa hauteur en longueur.
- Une salle ou un bâtiment se pose sur un plateau de 3,8 m ; refusé sur une pente ou un plateau d'une autre hauteur.
- [x] Tests : chaque refus, avec sa raison ; un bâtiment sur un plateau de 3,8 m, ses meubles avec lui ; une fosse sans sortie est signalée, puis réparée par une rampe ; un départ sur un plateau sans accès est « hors d'atteinte ».
- [x] Commit « Éditeur : poser un plateau, une rampe, une fosse ».

## Tâche 5 : l'onglet « Terrain »

**Fichiers :** créer `pages/editor/terrain-state.ts`, `terrain-band.component.ts`, `terrain-bar.component.ts` ; `terrain-handles.component.ts` ; modifier `editor.component.*`, `hand-state.ts`, `gestures.ts`, `labels.ts`.

- Neuf outils : Plateau, Rampe, Creuser, Adoucir, Eau, Peindre, Herbes, Clôture, Aplanir.
- **Plateau, Creuser, Rampe, Eau** : on trace un rectangle au doigt ; une poignée ↕ règle la hauteur, et l'étiquette la dit (« Plateau, 2 m »). On touche un relief pour le reprendre.
- **Clôture** : on tire un trait, qui suit la grille.
- **Adoucir, Peindre, Herbes, Aplanir** : on passe le doigt, en trois tailles ; deux doigts déplacent toujours la vue. Un trait = un seul « défaire ». « Herbes » a une gomme.
- Le doigt vise le relief, pas le sol à zéro.
- Clavier et manette : le viseur est au milieu ; Entrée ou A commence le trait, la vue qui bouge le mène, Entrée ou A le finit, comme pour poser une salle.
- [x] Tests d'état : tracer, reprendre, annuler, refaire ; un trait de pinceau se défait d'un coup ; changer d'outil en plein trait l'arrête.
- [x] Captures aux deux tailles. Commit « Éditeur : l'onglet Terrain ».

## Tâche 6 : les sols peints, les herbes et les clôtures, dessinés

**Fichiers :** `craft/weld.ts`, `craft/place-pieces.ts`, créer `craft/grass.ts` et `craft/fences.ts` ; `render/soils.ts`.

- **Sols peints** : une seule matière pour tout le terrain, donc aucun appel de dessin de plus. Les six textures vont dans une texture à couches ; chaque sommet porte ses deux sols et leur mélange, et la limite suit le grain des pixels.
- **Herbes** : trois touffes par case au plus, soudées au décor, de la couleur du sol peint ; rien sur la roche, sous l'eau ou sous un bâtiment. Leur poids compte dans la jauge.
- **Clôture** : le dessin de celle du bord, mètre par mètre, posés à la hauteur du sol ; blocs `open`.
- [x] Tests : une carte sans peinture garde ses appels de dessin ; 1 000 m² d'herbes pèsent moins de 8 % de la jauge ; une clôture suit une pente ; une balle la traverse, un corps la chevauche.
- [x] Commit « Éditeur : sols peints, herbes et clôtures ».

## Tâche 7 : l'eau

**Fichiers :** créer `sim/water.ts`, `render/pools-view.ts` ; modifier `sim/room.ts`, `sim/world.ts`, `sim/player.ts`, `sim/abyss.ts`, `audio/sounds.ts`, `game/shooting.ts`.

**Produit :**

```ts
// sim/room.ts, dans Room
readonly waters?: readonly Water[];
export interface Water { readonly x0: number; readonly z0: number; readonly x1: number; readonly z1: number; readonly y: number }

// sim/water.ts
export const WATER = { wade: 0.08, pace: 0.7, drown: 1.2 } as const;
/** Combien d'eau il y a au-dessus de ces pieds (m) ; 0 hors de l'eau */
export function depthAt(room: Pick<Room, "waters">, x: number, y: number, z: number): number;
export function watchWater(world: World, emit: (event: WorldEvent) => void): void;
// deux événements : { type: "splash"; who; hard: boolean } et { type: "plunge"; who; by; wet: true }
```

- Dans l'eau, on marche à 70 % ; ni glissade ni roulade. Les pas éclaboussent, et y tomber fait un grand plouf. Sons faits en code.
- Le fond d'une eau de plus d'un mètre porte `brink` : les chemins des bots l'évitent d'eux-mêmes.
- La surface reprend `render/water.ts`, en un seul maillage par carte.
- [x] Tests : 70 % de la vitesse dans 30 cm d'eau, 100 % au bord ; noyé à 1,2 m, le point à celui qui l'a touché il y a moins de 6 s, sinon un de moins ; cinq parties autour d'un lac sans un seul bot noyé de lui-même ; un invité ne se noie que chez l'hôte.
- [x] Commit « L'eau : on y patauge ou on s'y noie ».

## Tâche 8 : intégration

- [x] Carte d'essai `#/jeu?essai=vallons` : collines, falaises, fosse, lac et ruisseau, sols peints, herbes, clôtures, bâtiment et salles sur un plateau de 3,8 m.
- [x] `craft-check` et `craft-bots` : aucun chevauchement, aucun bot coincé ni noyé de lui-même sur cinq parties.
- [x] Au navigateur, WebGPU et WebGL 2 : sculpter, meubler, visiter, jouer.
- [x] Suite complète, lint, build ; docs et backlog ; APK prêt (la fluidité sur le téléphone reste à mesurer).

## Qui fait quoi

Les tâches 1 et 2 d'abord, par moi : tout en dépend. Puis trois chantiers en parallèle, chacun dans sa copie : le dessin (3 puis 6), la pose et le contrôle (4), l'eau (7). L'onglet (5) et l'intégration (8) par moi.
