# Éditeur de cartes, étape 2A : bâtir et jouer

> **Pour les agents :** SKILL OBLIGATOIRE : superpowers:subagent-driven-development ou superpowers:executing-plans, tâche par tâche. Les cases (`- [ ]`) servent au suivi. Lire aussi le skill `fps-regles`.

**But :** construire une carte western en posant et en modifiant des salles, au téléphone comme à l'ordinateur, la garder sur l'appareil, et y jouer contre des bots.

**Architecture :** toute modification est une fonction pure `Blueprint → Blueprint` dans `src/app/craft/`, testée sans écran. À chaque geste, un ouvrier refait la maquette entière (55 ms sur la carte moyenne, 110 ms sur la grande, mesuré sur l'ordinateur) et seule la dernière demande compte. La page Angular ne fait qu'appeler ces fonctions ; Three.js reste dans `src/app/render/`.

**Outils :** Angular 22 (signals, OnPush, sans zone), `three/webgpu` et TSL, Web Worker, IndexedDB. Aucune nouvelle dépendance.

**Cadrage :** `docs/editeur-de-cartes.md`. **Maquettes :** `design/mobile-arcade-fps.pen`, page « Éditeur de cartes », citées ici par leur numéro.

## L'étape 2 en trois livraisons

| | Contenu | Écrans |
| --- | --- | --- |
| **2A, ce plan** | Salles, murs, habillage, hauteurs, toits, escaliers, sauvegarde, jouer. Départs et armes se placent seuls | 1 à 4, 12, 13, 18, 19 |
| 2B | Objets aimantés, lots et « Meubler », lampes et circuits, points de jeu à la main, contrôle et « Réparer », tous les modes, cartes dans l'Arcade | 5 à 8, 11 |
| 2C | Visite à la première personne et retouches, photo prise pendant la visite, pièces manquantes du kit, formes de collision à reprendre | 10, 10 bis |

**Ordre :** la tâche 0 d'abord, puis les blocs A et B peuvent avancer en parallèle (A touche `blueprint.ts` et `dresses.ts`, B touche `place-pieces.ts`, `weld.ts` et `workshop.ts`), puis le bloc C dans l'ordre.

2B et 2C auront leur plan quand la livraison d'avant aura été essayée sur le téléphone. Terrain, partage et mécanismes restent aux étapes 3 à 5.

## Règles valables partout

- TypeScript strict, versions figées, aucune dépendance ajoutée. `package.json` n'est jamais modifié ni commité.
- `src/app/craft/` ne dépend que de `src/app/sim/` : ni Angular, ni Three.js, ni DOM, ni `Math.random`, ni `Date.now` (ESLint le vérifie).
- Grille de 1 m, étages de 3,8 m, niveaux de -1 à 3, terrain de 80 × 80 m au plus. Une salle fait au moins 2 × 2 cases.
- Jauge : 100 % = 240 000 triangles de carte (200 000 au départ : le grand modèle dépassait, et le téléphone le tenait à 144 images par seconde). À 100 %, on n'ajoute plus rien ; on peut encore modifier, supprimer et jouer.
- Chaque action marche au doigt, à la souris et au clavier, et à la manette. Cibles tactiles d'au moins 48 px (une bulle posée sur la maquette compte sa zone de toucher).
- Téléphone : 827 × 374. Ordinateur : 1440 × 810, à partir de `(min-width: 1100px) and (min-height: 560px)`, comme les autres écrans.
- Textes en français simple. Prettier sur ts, html, scss et mjs. Un commit par tâche, jamais poussé sans accord.
- Vérifications d'une tâche : son fichier de test, `npx ngc -p tsconfig.app.json --noEmit`, `npm run lint`. La suite entière à la fin de chaque bloc, en trois lots parallèles.

## À surveiller

1. **Stockage refusé ou plein** (navigation privée) : on le dit, on continue à construire, rien n'est perdu à l'écran. → tâche 5
2. **Appli mise en arrière-plan ou tuée** pendant qu'on construit : on retrouve son dernier geste. → tâche 10
3. **Carte illisible** (abîmée, version inconnue) : elle reste dans la liste, grisée, et n'est jamais effacée toute seule. → tâche 5
4. **Gestes plus rapides que l'ouvrier** : la maquette affichée est toujours celle du dernier plan. → tâche 7
5. **Jouer sur une carte bizarre** (terrain nu, salle fermée, étage sans escalier) : la partie démarre, et personne n'apparaît enfermé. → tâche 6

## Fichiers

| Fichier | Rôle |
| --- | --- |
| `src/app/craft/blueprint.ts` | + `Pick`, `Where`, `Part` et les finitions d'une salle |
| `src/app/craft/stamp.ts` | Décoller, tourner, poser des salles et leur contenu |
| `src/app/craft/tune.ts` | Taille, hauteur, toit, habillage d'une salle |
| `src/app/craft/bays.ts` | Les travées d'un côté de mur, et ce qu'on y met |
| `src/app/craft/modules.ts` | Les modules de la bande, et les passages qu'ils ouvrent |
| `src/app/craft/read.ts` | Vérifier une carte enregistrée ou reçue |
| `src/app/craft/auto.ts` | Placer seuls départs, armes et soins |
| `src/app/craft/model.ts` | Ce que l'ouvrier dessine pour la maquette |
| `src/app/craft/pick.ts` | Ce qu'on touche : salle, escalier, côté |
| `src/app/game/map-shelf.ts` | Les cartes gardées sur l'appareil |
| `src/app/render/orbit.ts`, `scale-model.ts` | La caméra de la maquette, et la maquette |
| `src/app/pages/editor/` | L'éditeur : état, gestes, barres, bande, panneaux |
| `src/app/pages/maps/` | « Mes cartes » et « Nouvelle carte » |
| `src/app/shared/history.ts` | Défaire et refaire (déplacé de `pages/creation/`) |

---

## Bloc A : les gestes, sans écran

### Tâche 0 : le socle

**Fichiers :** déplacer `src/app/pages/creation/history.ts` et son test vers `src/app/shared/` ; modifier `src/app/craft/blueprint.ts` ; créer `src/app/craft/pieces.ts` ; modifier `tools/craft-check.mjs`.

**Produit :**

```ts
/** Ce qu'on a choisi dans la carte : son rang dans `halls` ou `flights` */
export interface Pick { readonly kind: "hall" | "flight"; readonly at: number }
/** Le coin nord-ouest de ce qu'on pose */
export interface Where { readonly x: number; readonly z: number; readonly level: number }
export const LEVELS = { low: -1, high: 3 } as const;
export const FIELD = 80;
/** Les pièces de décor que le kit contient */
export const PIECES: readonly string[];
```

- [x] Déplacer `history.ts`, corriger l'import de la création, vérifier que ses tests passent.
- [x] Ajouter les types. `PIECES` reprend la liste de `design/kit/pieces.mjs`, qui sert à fabriquer le kit ; `tools/craft-check.mjs` échoue si les deux listes diffèrent, ou si une pièce manque dans `western.glb`.
- [x] `node tools/craft-check.mjs` : aucune pièce manquante. Commit « Éditeur : le socle ».

### Tâche 1 : décoller, tourner, poser

**Fichiers :** créer `src/app/craft/stamp.ts`, `stamp.spec.ts`.

**Produit :**

```ts
/** Des salles et leur contenu, décollés : coin nord-ouest en 0, 0, étage le plus bas à 0 */
export interface Stamp extends Omit<Blueprint, "version" | "name" | "ground"> { readonly w: number; readonly d: number }
export type Refusal = "outside" | "occupied" | "stairs";
export type Outcome = { readonly plan: Blueprint; readonly picked: Pick } | { readonly refused: Refusal };
export function lift(plan: Blueprint, pick: Pick): { stamp: Stamp; rest: Blueprint; at: Where };
export function turned(stamp: Stamp): Stamp; // un quart de tour, sens des aiguilles
export function place(plan: Blueprint, stamp: Stamp, at: Where): Outcome;
```

**Règles :**
- Une salle emporte les objets, armes, soins, départs et objets à casser de ses cases, sur tous ses étages et sur sa terrasse libre ; les enseignes à moins de 0,5 m de ses murs ; les escaliers entièrement dedans.
- Quart de tour : `(x, z)` devient `(d - z, x)`. Côtés n → e → s → w. Les ouvertures gardent leur rang de n vers e et de s vers w, et s'inversent (`long - at - taille`) de e vers s et de w vers n. `turn` des objets : -90.
- `outside` : hors du terrain, de 80 m, ou des niveaux -1 à 3. `occupied` : une case déjà prise au même étage.
- Un escalier tient si ses 12 cases sont dans une même salle ou toutes sur le terrain, sans autre escalier, avec 2 cases libres au pied et à l'arrivée. Posé dans une salle sans rien au-dessus, il lui donne `top: "terrace"`. `stairs` : l'escalier posé ne tient pas, ou un autre ne tiendrait plus.
- `rest` ne garde pas les escaliers qui ne tiennent plus sans la salle enlevée.

- [x] Tests, sur `GUSTAVE` (`sample-small.ts`), dont la cuisine est la salle 1 (14, 3, 6 × 6). `kindsOf(résultat, axe, ligne)`, écrite dans le test, rend les raccords de cette ligne au rez-de-chaussée :

```ts
const { stamp, rest, at } = lift(GUSTAVE, { kind: "hall", at: 1 });
expect(at).toEqual({ x: 14, z: 3, level: 0 });
expect([stamp.things?.length, stamp.arms.length, stamp.spawns.length]).toEqual([6, 1, 1]);
expect(rest.halls).toHaveLength(3);
expect(place(rest, stamp, { ...at, x: 13 })).toEqual({ refused: "occupied" });
expect(place(rest, stamp, { ...at, x: 21 })).toEqual({ refused: "outside" });
// éloignée d'un mètre, elle n'est plus reliée au bar
expect(kindsOf(place(rest, stamp, { ...at, x: 15 }), "z", 14)).not.toContain("arch");
expect(turned(stamp).halls[0]!.walls).toEqual({ s: "door", e: [{ at: 2, kind: "window" }] });
expect(turned(turned(turned(turned(stamp))))).toEqual(stamp);
```

  Plus, sur de petits plans écrits dans le test : un escalier dans une salle seule lui fait une terrasse ; un escalier à 1 case d'un mur au pied est refusé (`stairs`) ; poser une salle sur l'arrivée d'un escalier est refusé ; enlever la salle du haut enlève l'escalier qui y monte.
- [x] Les voir échouer, écrire `stamp.ts`, les voir passer. Commit « Éditeur : décoller, tourner et poser une salle ».

### Tâche 2 : taille, hauteur, toit, habillage

**Fichiers :** créer `src/app/craft/tune.ts`, `tune.spec.ts` ; modifier `blueprint.ts`, `dresses.ts`.

**Produit :**

```ts
// blueprint.ts, dans Hall
readonly finish?: Readonly<Partial<Record<Part, string>>>;
export type Part = "walls" | "floor" | "ceiling" | "facade";
// dresses.ts
export interface Finish { readonly name: string; readonly paints: Paints; readonly look?: Block["look"] }
export const FINISHES: Readonly<Record<Part, Readonly<Record<string, Finish>>>>;
// tune.ts
export function resize(plan: Blueprint, at: number, side: Side, by: number): Outcome; // by > 0 : vers l'extérieur
export type Height = "one" | "two" | "open";
export function setHeight(plan: Blueprint, at: number, height: Height): Outcome;
export function setTop(plan: Blueprint, at: number, top: Top | null): Outcome; // null : automatique
export function setDress(plan: Blueprint, at: number, dress: string): Outcome;  // efface `finish`
export function setFinish(plan: Blueprint, at: number, part: Part, id: string): Outcome;
```

**Finitions :** murs : damas rouge, rayures vertes, fleurs, lambris, rondins, planches, plâtre, pierre, brique, adobe. Sols : parquet, carrelage, dalles, terre battue. Plafonds : lattes, plâtre, bois sombre. Façades : rouge, crème, sarcelle, grange, prune, rondins, adobe. `dressOf` les ajoute par-dessus l'habillage et garde le résultat en mémoire : il est appelé pour chaque case.

- [x] Tests :

```ts
const sides = (o: Outcome) => ("plan" in o ? o.plan.halls[0]! : null);
expect(sides(resize(GUSTAVE, 0, "w", 2))).toMatchObject({ x: 2, w: 12, walls: { s: [{ at: 3 }, { at: 6 }, { at: 9 }] } });
// l'ouverture qui n'a plus sa place disparaît
expect(sides(resize(GUSTAVE, 0, "w", -2))!.walls!.s).toEqual([{ at: 2, kind: "door" }, { at: 5, kind: "glass" }]);
expect(resize(GUSTAVE, 0, "e", 1)).toEqual({ refused: "occupied" });
```

  Plus : en dessous de 2 cases, `resize` s'arrête à 2 ; ce qui se retrouve dehors reste sur le terrain, et disparaît s'il n'y a pas de sol ; « deux étages » est refusé (`occupied`) sous une salle ; « ciel ouvert » donne `top: "open"` ; une finition de mur change `paints.high` sans toucher à la façade.
- [x] Échec, code, succès. `npx ng test --include='src/app/craft/*.spec.ts'` reste vert. Commit « Éditeur : régler une salle ».

### Tâche 3 : les côtés de mur

**Fichiers :** créer `src/app/craft/bays.ts`, `bays.spec.ts`.

**Produit :**

```ts
/** Un morceau de côté : une ouverture, ou deux cases de mur où en mettre une */
export interface Bay { readonly at: number; readonly long: number; readonly kind: Joint; readonly auto: boolean }
export function baysOf(plan: Blueprint, lattice: Lattice, at: number, side: Side): readonly Bay[];
export function setBay(plan: Blueprint, lattice: Lattice, at: number, side: Side, bay: number, kind: Joint): Blueprint;
export function setSide(plan: Blueprint, lattice: Lattice, at: number, side: Side, kind: Joint): Blueprint;
```

**Règles :** `baysOf` lit la grille, donc les ouvertures automatiques aussi (`auto`). Les murs se découpent par 2 cases depuis l'ouest ou le nord ; une case seule reste un mur qu'on ne choisit pas. `setBay` écrit le côté en entier dans la salle, et retire l'ouverture que la voisine aurait au même endroit : murer mure vraiment. `setSide` avec une ouverture en met une toutes les 3 cases, centrées ; avec un autre genre, tout le côté.

- [x] Tests : côté sud du bar de `GUSTAVE` = `wall 1, glass 2, wall 1, door 2, wall 1, glass 2, wall 1` ; côté ouest de la cuisine : une arche automatique en `at: 2` ; `setBay(…, 1, "w", …, "wall")` la mure et le côté est du bar est entièrement `wall` ; même chose quand la porte est demandée par la voisine ; `setSide(…, "s", "window")` sur 10 cases donne trois fenêtres.
- [x] Échec, code, succès. Commit « Éditeur : changer un côté de mur ».

### Tâche 4 : les modules et leurs passages

**Fichiers :** créer `src/app/craft/modules.ts`, `modules.spec.ts`.

**Produit :**

```ts
export interface Module { readonly id: string; readonly name: string; readonly stamp: Stamp; readonly sunk?: true }
export const MODULES: readonly Module[];
/** Les portes et arches qui relient cette salle à une autre ou au terrain */
export function passagesOf(plan: Blueprint, at: number): readonly { level: number; axis: Axis; i: number; j: number }[];
```

**Les huit modules**, dans l'ordre de l'écran 1 : `petite` 4 × 4, `grande` 8 × 6, `couloir` 6 × 2, `angle` (5 × 2 et 2 × 3, ouverts entre eux), `escalier` (un escalier seul, 2 × 6), `hall` (7 × 5 sur deux étages, prolongé de 7 × 2 en bas et en mezzanine avec sa balustrade), `cour` 7 × 6 à ciel ouvert avec une entrée au sud, `cave` 5 × 4 (`sunk` : un étage sous celui qu'on regarde). Les bâtiments isolés reçoivent une porte au sud et une fenêtre au nord ; le reste s'ouvre tout seul.

- [x] Tests : chaque module se pose sur un terrain nu de 40 × 40 (la cave à -1, l'escalier dans une `grande`), donne des blocs sans chevauchement et au moins un passage, sauf cave et escalier ; `passagesOf(GUSTAVE, 1)` en compte deux.
- [x] Échec, code, succès. Commit « Éditeur : les huit premiers modules ».

### Tâche 5 : vérifier et garder les cartes

**Fichiers :** créer `src/app/craft/read.ts`, `read.spec.ts`, `src/app/game/map-shelf.ts`, `map-shelf.spec.ts`.

**Produit :**

```ts
export function readBlueprint(value: unknown): Blueprint | null;
export interface SavedMap {
  readonly id: string; readonly name: string;
  /** Nul : illisible ici. `raw` garde alors ce qui était enregistré */
  readonly plan: Blueprint | null; readonly raw?: unknown;
  readonly photo: string; readonly touched: number;
  /** La carte telle qu'à l'ouverture de l'éditeur */
  readonly before: Blueprint | null;
}
export interface Shelf {
  all(): Promise<readonly SavedMap[]>;      // la plus récente d'abord
  find(id: string): Promise<SavedMap | null>;
  put(map: SavedMap): Promise<boolean>;     // faux : l'appareil a refusé
  drop(id: string): Promise<boolean>;
  copy(id: string): Promise<SavedMap | null>; // « Nom 2 »
}
export class MemoryShelf implements Shelf {}
export const SHELF: InjectionToken<Shelf>;  // IndexedDB « chrono-cartes », sinon MemoryShelf
```

**Limites de `readBlueprint` :** version 1, nom de 1 à 24 caractères, 200 salles, 60 escaliers, 2 000 objets, 60 départs, 60 armes, 60 soins, nombres entiers sur la grille et finis ailleurs, tout dans 80 × 80 m et les niveaux -1 à 3. Habillage inconnu : `saloon`. Objet, finition ou enseigne inconnus : retirés. Deux salles au même endroit : `null`.

- [x] Tests de lecture : les trois cartes de `SAMPLES` ressortent identiques d'un aller-retour JSON ; `null` pour `null`, `{}`, `[]`, version 2, 201 salles, `x: 1.5`, `x: NaN` et deux salles superposées ; un objet inconnu disparaît sans refuser la carte.
- [x] Tests d'étagère, avec `MemoryShelf` et un faux stockage qui refuse : ordre, copie nommée « Le Bar 2 » puis « Le Bar 3 », carte illisible rendue avec `plan: null` et son `raw` intact après un `put` d'une autre carte, `put` refusé qui rend `false` sans exception.
- [x] Échec, code, succès. Vérifier IndexedDB à la main dans le navigateur : écrire, recharger, relire. Commit « Éditeur : garder ses cartes sur l'appareil ».

### Tâche 6 : placer les points tout seul, et jouer

**Fichiers :** créer `src/app/craft/auto.ts`, `auto.spec.ts` ; modifier `src/app/game/craft.ts`, `src/app/pages/play/play.component.ts` et `.html`.

**Produit :**

```ts
/** Complète ce qui manque, sans toucher à ce qui est posé ; `lonely` : les salles où l'on n'entre pas */
export function fillPoints(plan: Blueprint): { readonly plan: Blueprint; readonly lonely: readonly number[] };
// game/craft.ts
export function openCraft(id: string, plan: Blueprint): Craft;
```

**Règles :** avec `Nav` sur `buildRoom(plan).blocks`, on garde le plus grand ensemble de cases reliées. Départs : 8, le premier au plus près du milieu, puis chaque fois la case la plus loin des autres. Armes : une par salle atteignable, au plus près de son milieu, emplacements 2 à 5 à tour de rôle, au moins une de chaque et 12 au plus. Soins et armures : dans les salles restantes, puis dehors, de 2 à 6. Les bots vont où il y a quelque chose à prendre : c'est ce qui les fait visiter toute la carte.

`#/jeu?carte=<id>` lit l'étagère, complète la carte sans l'enregistrer, et joue avec les règles de l'Arcade si le mode ne demande ni zones ni bases (`solo`, `teams`, `survival`, `countdown`, `virus`, `colossus`), sinon « Chacun pour soi ». Quitter la partie ramène à `#/editeur?id=<id>`.

- [x] Tests : `GUSTAVE` sans départ, arme ni soin en retrouve au moins 6, 4 et 2, tous reliés aller et retour, départs à 4 m au moins les uns des autres, emplacements 2 à 5 présents ; un terrain nu de 20 × 20 aussi ; une salle fermée est dans `lonely` et ne reçoit rien ; une carte sans terrain faite d'une seule salle fermée y place tout ; les points déjà posés ne bougent pas ; `openCraft` puis 60 s de partie avec 5 bots sans personne sous le sol.
- [x] Échec, code, succès, puis une vraie partie dans le navigateur sur une carte enregistrée. Suite de tests entière. Commit « Éditeur : jouer sur sa carte ».

---

## Bloc B : la maquette

### Tâche 7 : ce que l'ouvrier dessine

**Fichiers :** créer `src/app/craft/model.ts`, `model.spec.ts` ; modifier `place-pieces.ts`, `weld.ts`, `workshop.ts`, `render/craft-crew.ts`.

**Produit :**

```ts
export interface Shown { readonly level: number; readonly roofs: boolean }
export interface Model {
  readonly zones: readonly Zone[]; readonly ground: Zone | null;
  /** Le poids de toute la carte, étages cachés compris */
  readonly triangles: number;
  readonly shift: readonly [number, number];
}
export function modelOf(plan: Blueprint, kit: Kit, shown: Shown): Model;
export const FULL = 240_000;
// render/craft-crew.ts
export class ModelMaker { ask(plan: Blueprint, shown: Shown): Promise<Model | null>; dismiss(): void } // null : dépassé
```

**Règles :** sans `roofs`, on retire ce qui commence au-dessus de l'étage regardé, son plafond et tous les toits ; à -1, le terrain aussi. Chaque pièce de mur porte, dans le quatrième octet de sa normale (libre aujourd'hui), les côtés où se trouve une salle : 1 nord, 2 sud, 4 ouest, 8 est. L'écran s'en sert pour couper à 1,1 m les murs qui cachent une salle. Le poids se lit sur les pièces du kit, plus 2 triangles par case de terrain. L'ouvrier garde le kit lu ; `ModelMaker` n'a qu'une demande en cours et oublie celles d'avant.

- [x] Tests : à l'étage 0 de `SAMPLES.moyenne`, aucun sommet au-dessus de 3,8 m et aucune pièce `plafond` ; le mur sud d'une salle seule porte 1, son mur nord 2, un mur entre deux salles côte à côte 12 ; `triangles` à moins de 5 % du total de `weld` sur les trois cartes ; trois `ask` de suite : les deux premiers rendent `null` ou leur propre résultat, jamais après le troisième.
- [x] Échec, code, succès. Les cartes jouées ne changent pas : `node tools/craft-check.mjs` donne les mêmes nombres qu'avant. Commit « Éditeur : la maquette, étage par étage ».

### Tâche 8 : la maquette à l'écran

**Fichiers :** créer `src/app/render/orbit.ts`, `orbit.spec.ts`, `src/app/render/scale-model.ts`.

**Produit :**

```ts
export class Orbit {
  constructor(bounds: Rect);
  pan(dx: number, dy: number): void;   // pixels : le sol suit le doigt
  zoom(factor: number): void;          // de 8 à 260 m
  turn(radians: number): void;
  /** Les côtés que la caméra a devant elle, comme `Shown` les attend : 1 nord, 2 sud, 4 ouest, 8 est */
  ahead(): number;
  readonly state: { x: number; z: number; far: number; yaw: number };
}
export interface Ghost { readonly rects: readonly (Rect & { level: number; tall: number })[]; readonly ok: boolean; readonly doors: readonly { level: number; axis: Axis; i: number; j: number }[] }
export class ScaleModel {
  static start(canvas: HTMLCanvasElement, orbit: Orbit): Promise<ScaleModel>;
  show(model: Model, level: number): void;
  ghost(ghost: Ghost | null): void;
  picked(rect: (Rect & { level: number; tall: number }) | null, side?: Side): void;
  ray(x: number, y: number): Ray;                         // pixels → repère de la carte
  project(x: number, y: number, z: number): [number, number];
  onView: () => void;                                      // la vue a changé : replacer les poignées
  photo(): Promise<string>;                                // 320 × 200, data:image/webp
  dispose(): void;
}
```

**Règles :** on ne redessine que si quelque chose a changé (batterie). Lumière simple, sans ombre portée ni lampes : la vraie se calcule au moment de jouer. Murs coupés par un masque dans la matière, à partir de `ahead()` et de l'octet de la tâche 7, avec une marge de 0,35 rad pour ne pas clignoter. L'ancienne maquette reste affichée jusqu'à l'arrivée de la nouvelle, puis ses tampons sont libérés. Inclinaison fixe de 48°, plus basse de près. Couleurs des maquettes : cyan pour le choix, vert quand ça se pose, rouge sinon, jaune pour les passages.

- [x] Tests d'`Orbit` : `ahead()` vaut 1 à `yaw` 0, 5 à 45°, 4 à 90° ; `pan` garde le point du sol sous le doigt ; le zoom s’arrête à 8 et 260 (une carte de 80 m tient alors entre les barres) ; la vue ne sort pas de la carte de plus de 5 m.
- [x] Échec, code, succès. Essai dans le navigateur avec les trois cartes de `SAMPLES`, à chaque étage : captures comparées aux écrans 1 et 2, 60 appels de dessin au plus, aucun tampon oublié après 50 `show`. Commit « Éditeur : la maquette à l'écran ».

### Tâche 9 : toucher et glisser

**Fichiers :** créer `src/app/craft/pick.ts`, `pick.spec.ts`, `src/app/pages/editor/gestures.ts`, `gestures.spec.ts`.

**Produit :**

```ts
export interface Ray { readonly from: readonly [number, number, number]; readonly way: readonly [number, number, number] }
export function floorAt(ray: Ray, level: number): { x: number; z: number } | null;
export function pickAt(plan: Blueprint, spot: { x: number; z: number }, level: number): Pick | null; // l'escalier avant la salle
export function sideAt(hall: Hall, spot: { x: number; z: number }): Side | null;                    // à 0,75 m au plus
export interface Moves {
  tap(x: number, y: number): void;
  /** Vrai : ce qui est sous le doigt se laisse traîner */
  grab(x: number, y: number): boolean;
  drag(x: number, y: number): void; drop(): void; hover(x: number, y: number): void;
  pan(dx: number, dy: number): void; zoom(factor: number): void; turn(radians: number): void;
}
export class Gestures { constructor(moves: Moves); down(e: PointerLike): void; move(e: PointerLike): void; up(e: PointerLike): void; cancel(): void; wheel(delta: number): void }
```

**Règles :** un doigt ou clic gauche : traîne ce qui est choisi, sinon déplace la vue. Deux doigts : pincer pour zoomer, pivoter pour tourner. Clic droit : tourner. Molette : zoom. Toucher : moins de 8 px et de 300 ms.

- [x] Tests : un toucher bref appelle `tap` une fois et ni `pan` ni `drag` ; passer d'un à deux doigts abandonne le glissé sans `drop` au mauvais endroit ; un doigt annulé par le système (`cancel`) remet la salle où elle était ; `sideAt` rend `s` au bord sud et `null` au milieu.
- [x] Échec, code, succès. Suite entière. Commit « Éditeur : toucher et glisser ».

---

## Bloc C : les écrans

### Tâche 10 : l'état de l'éditeur

**Fichiers :** créer `src/app/pages/editor/editor-state.ts`, `editor-state.spec.ts`.

**Consomme :** tâches 1 à 5, `History` de `shared/history.ts`, `SHELF`, `ModelMaker` (remplacé dans les tests).

**Produit :** `EditorState`, fourni par la page.

```ts
readonly plan: Signal<Blueprint>; readonly level: WritableSignal<number>; readonly roofs: WritableSignal<boolean>;
readonly picked: Signal<Pick | null>; readonly side: Signal<Side | null>; readonly bay: Signal<number | null>;
readonly ghost: Signal<(Ghost & { at: Where }) | null>;
readonly room: Signal<number>;            // 0 à 1 et plus
readonly saved: Signal<"yes" | "no" | "refused">;
open(id: string): Promise<boolean>; choose(pick: Pick | null): void;
start(module: Module): void; aim(x: number, z: number): void; turnGhost(): void; put(): boolean; cancel(): void;
move(): void; copy(): void; remove(): void;   // « Déplacer » et « Copier » passent par le fantôme
change(edit: (plan: Blueprint) => Outcome | Blueprint, gesture?: string): Refusal | null; settle(): void;
undo(): void; redo(): void; rename(name: string): void; restore(): void; // restore : la version d'ouverture
```

**Règles :** enregistre 600 ms après le dernier changement, et tout de suite quand la page se cache (`visibilitychange`) ou se quitte. Un glissé de poignée compte pour un seul pas en arrière. Défaire un choix qui n'existe plus le lâche. À 100 % de place, `start`, `copy` et `put` refusent. `undo` pendant qu'un fantôme est là annule le fantôme.

- [x] Tests : poser deux modules puis défaire deux fois rend le plan d'origine ; un glissé de cinq cases se défait d'un coup ; page cachée 100 ms après un geste : l'étagère a la dernière version ; étagère qui refuse : `saved` vaut `refused`, le plan reste, et le changement suivant réessaie ; `move` puis `cancel` ne change rien ; à 200 000 triangles, `start` ne crée pas de fantôme.
- [x] Échec, code, succès. Commit « Éditeur : son état, défaire et enregistrer ».

### Tâche 11 : poser et modifier une salle, au téléphone

**Fichiers :** créer `src/app/pages/editor/editor.component.ts`, `.html`, `.scss`, `.spec.ts`, `families.component.ts`, `room-actions.component.ts`, `handles.component.ts` ; modifier `app.routes.ts`, `shared/icon.component.ts` ; copier `design/images/editeur/module-*.webp` vers `src/assets/editor/`.

**Écrans 1 et 2.** Route `editeur`, `?id=`. Barre du haut : fermer, nom (renommer, « Revenir à la version d'ouverture »), défaire, refaire, jauge, JOUER. À gauche : quart de tour de la vue, murs coupés ou toits entiers. À droite : étages. En bas : la bande des salles, qui se replie. « Visiter », la liste à cocher, les réglages et les cinq autres familles n'apparaissent pas tant qu'ils ne sont pas codés.

Choisir une vignette met le fantôme au milieu de la vue, avec « Tourner », « Poser » et « Annuler » ; on le traîne, ou on touche ailleurs. La bulle dit « 3 passages s'ouvriront ici », ou pourquoi ça ne va pas : « La place est prise », « Hors du terrain », « Il faut 2 cases libres au pied et en haut de l'escalier ». Une salle choisie montre ses quatre poignées, sa taille, et Déplacer, Tourner, Murs, Habillage, Hauteur, Copier, Supprimer.

- [x] Tests d'écran (maquette remplacée par un faux) : choisir « Petite » puis « Poser » ajoute une salle ; « Poser » est éteint quand la place est prise, avec sa raison lue par un lecteur d'écran ; la poignée est déplace le côté est ; à 100 %, les vignettes sont éteintes et le disent.
- [x] Échec, code, succès. Captures à 827 × 374 comparées aux écrans 1 et 2 ; toutes les cibles à 48 px. Commit « Éditeur : poser et modifier une salle ».

### Tâche 12 : murs, habillage, hauteur

**Fichiers :** créer `walls-panel.component.ts`, `dress-panel.component.ts`, `height-panel.component.ts` et leurs tests dans `src/app/pages/editor/`.

**Écrans 3 et 4.** « Murs », ou toucher le bord d'une salle choisie, ouvre le côté : une bulle par travée, « Tout le côté » en premier, puis Mur plein, Porte, Arche, Fenêtre, Vitre, Balustrade, Rien. « Habillage » : ambiances toutes faites, puis Murs, Sol, Plafond, Façade. « Hauteur » : un étage, deux étages, ciel ouvert, et le toit (automatique, pentu, terrasse, plat).

- [x] Tests d'écran : changer la travée du milieu en arche change ce côté seulement ; « Rien » sur tout un côté ; un choix refusé dit pourquoi et ne change rien ; fermer le panneau garde la salle choisie.
- [x] Échec, code, succès. Captures comparées. Commit « Éditeur : murs, habillage et hauteur ».

### Tâche 13 : mes cartes, nouvelle carte, accueil

**Fichiers :** créer `src/app/pages/maps/maps.component.ts`, `new-map.component.ts`, leurs html, scss et tests ; modifier `app.routes.ts`, `pages/title/title.component.html` et `.scss`.

**Écrans 12, 13 et 18.** Routes `cartes` et `cartes/nouvelle`. Actions : Jouer, Modifier, Dupliquer, Supprimer (avec la question habituelle) ; « Partager » et « Ouvrir un fichier » viendront à l'étape 4. Nouvelle carte : terrain vide, ou un modèle (les trois cartes d'essai, copiées) ; tailles de 20, 40, 60 et 80 m. « Au hasard » et les autres sols n'apparaissent pas encore. La photo se prend toute seule en quittant l'éditeur. Sur l'accueil, « Éditeur de cartes » prend toute la largeur sous les quatre autres boutons.

- [x] Tests d'écran : liste vide qui invite à créer ; carte illisible grisée, qu'on peut seulement supprimer ; créer ouvre l'éditeur sur une carte déjà enregistrée ; supprimer demande d'abord ; l'accueil a son sixième bouton et rien ne déborde à 827 × 374.
- [x] Échec, code, succès. Captures comparées. Commit « Éditeur : mes cartes et l'accueil ».

### Tâche 14 : ordinateur, clavier et manette

**Fichiers :** modifier `editor.component.*`, les panneaux ; créer `src/app/pages/editor/editor-pad.ts`, `editor-pad.spec.ts`.

**Écran 19**, réduit à ce qui existe : salles à gauche, réglages de la salle choisie à droite (taille au chiffre, murs, habillage, hauteur), étages, rappel des touches en bas.

| Action | Clavier et souris | Manette |
| --- | --- | --- |
| Déplacer la vue | Flèches, clic gauche | Stick gauche |
| Tourner, zoomer | A et E, clic droit ; molette, + et - | Stick droit |
| Choisir, poser | Clic, Entrée | A, sur le viseur au milieu |
| Annuler, revenir | Échap | B |
| Tourner la pièce | R | X |
| Bande et panneaux | Tab | Y pour y entrer, L1 et R1 pour les onglets |
| Étage | Page haut et bas | Croix haut et bas |
| Défaire, refaire | Ctrl ou Cmd + Z, + Maj | Croix gauche et droite |
| Copier, supprimer | Ctrl ou Cmd + D, Suppr | Dans la bande |

Les lettres se lisent avec `event.key` : elles sont écrites à l'écran, et un clavier AZERTY doit suivre. Aucun raccourci pendant qu'on écrit un nom.

- [x] Tests : chaque ligne du tableau, au clavier et à la manette ; aucun raccourci dans le champ du nom ; la manette passe de la maquette à la bande et en revient avec B.
- [x] Échec, code, succès. Captures à 1440 × 810 comparées. Commit « Éditeur : ordinateur, clavier et manette ».

### Tâche 15 : sur le téléphone

- [x] Suite entière, `ngc`, lint, `npm run build`, `node tools/decors.mjs --check`, `node tools/craft-check.mjs`.
- [x] Dans le navigateur : partir d'un terrain vide, construire un bâtiment de deux étages avec cave et escaliers, y jouer trois minutes, revenir, modifier, recharger la page, retrouver la carte.
- [ ] Installer l'app sur le téléphone (`npm run apk`). À lire en vue debug : temps d'un geste à la maquette (250 ms au plus sur la moyenne, 400 ms sur la grande), images par seconde en tournant la vue (60 au moins). Installée le 25 décembre ; mesures à faire téléphone en main. Sur l’ordinateur : 75 à 125 ms sur la moyenne, 110 à 130 ms sur la grande.
- [x] Mettre à jour `README.md`, `docs/editeur-de-cartes.md`, `docs/maps.md` et `backlog.md`. Commit « Éditeur : étape 2A finie, à essayer ».
