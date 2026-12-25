# Éditeur de cartes, étape 2B : meubler et régler le jeu

> **Pour les agents :** SKILL OBLIGATOIRE : superpowers:test-driven-development. Lire aussi le skill `fps-regles`. Les cases (`- [ ]`) servent au suivi. Chaque agent ne touche que les fichiers de son bloc.

**But :** remplir sa carte d'objets et de lampes, y placer les points de jeu, savoir ce qui manque, régler l'ambiance, et y jouer dans tous les modes depuis l'Arcade.

**Architecture :** comme en 2A. Toute modification est une fonction pure `Blueprint → Blueprint` dans `src/app/craft/`, testée sans écran. La page Angular ne fait qu'appeler ces fonctions. Three.js reste dans `src/app/render/`.

**Cadrage :** `docs/editeur-de-cartes.md`. **Maquettes :** `design/mobile-arcade-fps.pen`, page « Éditeur de cartes », écrans 5 à 8 et 11.

## Décisions de ce plan

- **Circuits de lampes : à l'étape 5**, avec les interrupteurs. Avant, le réglage ne servirait à rien. Une carte qui en a les garde.
- **Horizon et bords** (écran 11) : à l'étape 3, comme prévu au cadrage. Le panneau « Réglages » a donc trois onglets : Ciel, Son, Armes.
- **Enseignes et objets à casser** : ils suivent leur salle ou leur meuble, comme aujourd'hui. On ne les pose pas encore à la main.
- **Jouer reste toujours possible** : ce qui manque pour chacun pour soi se place tout seul le temps d'une partie. La liste « Réparer » l'écrit vraiment dans la carte.
- **Onglets montrés** : Salles, Décor, Jeu. Bâtiments, Mécanismes et Terrain restent cachés tant qu'ils ne sont pas codés.
- **En ligne et Ligue** : pas de cartes créées avant l'étape 4.

Pris en route :

- **Réparer se fait en arrière-plan**, comme le contrôle : sur la plus grande carte, l'écran se serait figé deux secondes.
- **Après un objet neuf**, la bande revient pour en prendre un autre. Un objet déplacé reste choisi.
- **Ce qu'on touche dépend de l'onglet** : les objets dans « Décor », les repères dans « Jeu », les salles dans « Salles » (et dans « Décor » quand il n'y a pas d'objet sous le doigt).
- **La pluie et le sable** ne se voient pas dans la maquette, seulement en jeu. Elle suit l'heure et les lampes.
- **Bruits d'ambiance** : ils suivent les objets posés. Les cartes d'essai perdent donc leur cloche et leur train, entendus par accident.
- **« Meubler »** ne remplit que l'étage du bas d'un grand hall, et pas les terrasses.
- **Des objets déjà en place** dans les modèles ne respectent pas les nouvelles règles (le piano de Chez Gustave, trop près d'une porte) : ils y restent, mais l'aimant refuse de les reposer au même endroit.

## Règles valables partout

- TypeScript strict, versions figées, aucune dépendance ajoutée. `package.json` n'est jamais modifié ni commité.
- `src/app/craft/` ne dépend que de `src/app/sim/` : ni Angular, ni Three.js, ni DOM, ni `Math.random`, ni `Date.now` (ESLint le vérifie). Un tirage passe par `createRng(seed)`.
- Unités : cases de 1 m, étages de 3,8 m. Les objets et les points de jeu sont en mètres, avec des décimales.
- Une carte de la version 2A se lit et se joue à l'identique : `version` reste 1, tout ce qui est nouveau est facultatif, et `readBlueprint` vérifie chaque champ nouveau.
- Jauge : 100 % = 240 000 triangles de carte. À 100 %, on n'ajoute plus rien.
- Budgets en jeu : 400 000 triangles, 100 appels de dessin.
- Chaque action marche au doigt, à la souris, au clavier et à la manette. Cibles tactiles d'au moins 48 px. Téléphone : 827 × 374. Ordinateur : 1440 × 810.
- Textes en français simple. Prettier sur ts, html, scss et mjs, jamais sur les `.md`. Un commit par tâche, jamais poussé.
- Vérifications d'une tâche : son fichier de test, `npx ngc -p tsconfig.app.json --noEmit`, `npm run lint`. Suite entière à la fin du bloc, en trois lots parallèles.

## À surveiller

1. **Meuble retiré avec des choses dessus** : ce qui est posé dessus le suit, rien ne flotte. → tâche 2
2. **Objet solide devant une porte ou un escalier** : refusé, avec la raison. → tâche 2
3. **Carte meublée à fond** : « Meubler » s'arrête avant 100 % de la jauge. → tâches 4 et 13
4. **Point de jeu sous un meuble, ou là où personne n'arrive** : signalé, et réparable. → tâche 6
5. **Carte de l'Arcade supprimée ou devenue illisible** : l'Arcade revient à la carte officielle d'avant, sans planter. → tâche 8

---

## Tâche 0 : le socle (moi, avant les agents)

**Produit**, dans `src/app/craft/blueprint.ts` :

```ts
// dans Blueprint
/** Les zones à tenir : 0 pour A, 1 pour B, 2 pour C ; le sablier est en A */
readonly areas?: readonly (Place & { readonly rank: 0 | 1 | 2 })[];
/** Les deux bases du magot */
readonly bases?: readonly (Place & { readonly camp: 0 | 1 })[];
/** Par où arrive la horde ; sans elles, par les départs */
readonly gates?: readonly Place[];
readonly mood?: Mood;

/** L'heure, le temps qu'il fait, la gravité, la musique, les bruits et les armes conseillées */
export interface Mood {
  readonly hour?: "day" | "dusk" | "night";       // sans : dusk
  readonly weather?: "clear" | "rain" | "sand";    // sans : clear
  readonly gravity?: "low" | "normal";             // sans : normal
  /** Une carte officielle, dont on reprend la musique, les bruits ou le set ; "none" : le silence */
  readonly tune?: Era | "none";                    // sans : town
  readonly air?: Era | "none";                     // sans : town
  readonly arms?: Era;                             // sans : le set du joueur
}
export type Era = "town" | "castle" | "tower" | "alley" | "planet" | "manor";

/** `Pick` reste une salle ou un escalier ; `Choice` : tout ce qu'on peut choisir */
export type Choice = Pick | { readonly kind: "thing" | PointKind; readonly at: number };
export type PointKind = "spawn" | "arm" | "kit" | "area" | "base" | "gate";
/** Où chaque sorte de point est rangée dans la carte */
export const POINTS: Readonly<Record<PointKind, { readonly list: "spawns" | "arms" | "kits" | "areas" | "bases" | "gates"; readonly most: number }>>;
```

`most` : départs 16, armes 24, soins 24, zones 3, bases 2, entrées 8. `contents.ts` les emporte avec leur salle comme les armes ; `read.ts` les vérifie.

- [x] Tests : une salle déplacée, tournée ou retirée emporte ses zones, bases et entrées ; une carte 2A se relit à l'identique ; deux zones de même lettre : la carte est refusée ; une heure ou une musique inconnues s'en vont sans la refuser. Copier une salle ne copie ni zone ni base.
- [x] Commit « Éditeur : le socle de l’étape 2B ».

---

## Bloc A : les objets (agent 1)

Fichiers à lui : `design/kit/`, `src/assets/kit/`, `src/assets/editor/objets/`, `tools/decor-shapes.mjs`, `tools/craft-check.mjs`, `src/app/craft/{pieces,shapes,lamps,objects,settle-thing,things,lots,furnish}.ts` et leurs tests.

### Tâche 1 : tout le décor western dans le kit

**Produit**, dans `src/app/craft/objects.ts` :

```ts
export type Family = "furniture" | "walls" | "lights" | "outside"; // Meubles, Aux murs, Lumières, Dehors
/** Où il tient : au sol, contre ou sur un mur, dans un coin, au plafond, sur un meuble */
export type Hold = "floor" | "wall" | "corner" | "ceiling" | "top";
export interface ObjectSpec {
  readonly id: string;           // la pièce du kit
  readonly name: string;         // français, court : « Comptoir », 14 lettres au plus
  readonly family: Family;
  readonly hold: Hold;
  /** Au sol, il préfère quand même un mur : son dos s'y colle */
  readonly leans?: true;
  /** Le côté qui touche le mur quand `turn` vaut 0 */
  readonly back?: Side;
  /** Sa boîte à `turn` 0 : x0, y0, z0, x1, y1, z1 autour de son origine (m) */
  readonly box: Box;
  /** La hauteur de départ de ce qui s'accroche (m) */
  readonly up?: number;
  /** On peut poser quelque chose dessus, à cette hauteur (m) */
  readonly table?: number;
  readonly triangles: number;
}
export const OBJECTS: readonly ObjectSpec[];
export const objectOf: (id: string) => ObjectSpec | undefined;
```

- Ajouter au kit les objets de `design/decors/catalogue.json` (`carte: "town"`), sauf : `tete-cheval`, `vautour-vol`, `panneau-image`, `ornieres`, `empreintes`, `trous-de-balles`, `fosse`, `trou-taupe`, `corde-cloche`, `kiosque`, `fanions`, `wagon`. Mettre à jour `design/kit/pieces.mjs` et `pieces.ts`, relancer `design/kit/western.py` avec Blender en arrière-plan (jamais le Blender ouvert de l'utilisateur, jamais un `.blend` existant), puis `tools/decor-shapes.mjs`.
- `box` et `triangles` viennent du kit, pas de la main : un outil les écrit, `craft-check` vérifie qu'ils sont à jour. `back`, `up`, `table` et `leans` se règlent à la main, en regardant les images de `docs/images/decors/town/`.
- Vignettes : copier `docs/images/decors/town/<id>.webp` dans `src/assets/editor/objets/`, réduites à 128 px.
- [x] Tests : chaque objet du kit a sa fiche et sa vignette ; ce qui tient au mur a un `back` et un `up` ; `box` d'un solide contient ses formes de `shapes.ts`.
- [x] `craft-check` : 0 chevauchement, mêmes cases qu'avant sur les trois modèles. Commit.

### Tâche 2 : poser un objet

**Produit** :

```ts
// settle-thing.ts
export type Snap = "wall" | "middle" | "corner" | "ceiling" | "top" | "grid" | null;
export type ThingRefusal = "outside" | "wall" | "taken" | "door" | "stairs" | "full";
export interface Settled {
  readonly thing: Thing;            // place, hauteur et degrés à enregistrer
  readonly snap: Snap;              // ce qui l'a attiré, pour la bulle
  /** Le mur qui l'attire, en mètres : le trait jaune de l'écran 6 */
  readonly guide: { readonly from: Spot; readonly to: Spot } | null;
  readonly refused: ThingRefusal | null;
}
/** `magnet` : faux, il reste où est le doigt ; `turn` : nul, l'aimant choisit */
export function settleThing(lattice: Lattice, piece: string, at: Where, options: { magnet: boolean; turn: number | null; lift: number; scale?: number }): Settled;

// things.ts
/** Ce qui est posé dessus : objets et choses à casser, pour les emporter avec lui */
export function ridersOf(plan: Blueprint, at: number): { things: readonly number[]; props: readonly number[] };
export function addThing(plan: Blueprint, thing: Thing): { plan: Blueprint; picked: Choice };
export function moveThing(plan: Blueprint, at: number, to: Thing): Blueprint;    // emporte ce qui est dessus, tourné avec lui
export function removeThing(plan: Blueprint, at: number): Blueprint;             // retire aussi ce qui est dessus
export function swapThing(plan: Blueprint, lattice: Lattice, at: number, piece: string): Settled;
/** L'objet touché par ce regard, à cet étage ; le plus proche */
export function thingAt(plan: Blueprint, ray: Ray, level: number): number | null;
```

**Règles de l'aimant**, dans l'ordre : ce qui tient au mur va au mur le plus proche à moins de 1,5 m, dos collé, centré s'il est à moins de 30 cm du milieu du pan (« middle ») ; ce qui `leans` y va à moins de 80 cm ; un coin quand deux murs sont à portée ; un objet `top` va sur la `table` sous le doigt ; au plafond : sous le plafond de la salle, ou d'un hall de deux étages ; sinon, la demi-case. Un pan s'arrête aux ouvertures. Dehors, les murs se touchent aussi de l'extérieur.
**Refus :** un solide qui touche un mur, un solide, une marche, les 90 cm devant une porte ou une arche, ou les 2 cases au pied et à l'arrivée d'un escalier ; tout objet sans sol ; un objet mural sans mur, ou devant une fenêtre. Un objet qui n'arrête personne peut toucher les autres.
**Quarts de tour** pour les solides ; pas de 15° pour les autres.

- [x] Tests sur `GUSTAVE` et de petits plans : comptoir près du mur nord du bar → dos au mur, « middle », guide sur tout le pan ; même objet `magnet: false` → reste sous le doigt ; tonneau devant la porte → `door` ; sur une marche → `stairs` ; bougie sur la table de jeu → `top` à la hauteur de `table` ; lustre dans un hall de deux étages ; lanterne loin de tout mur → `wall` ; déplacer un comptoir emporte ce qui est dessus et les verres, tourner aussi ; les retirer ensemble ; `thingAt` prend la bougie avant la table.
- [x] `settleThing` prend moins de 4 ms sur `CONCESSION`. Commit.

### Tâche 3 : les lots

**Produit**, dans `lots.ts` :

```ts
export interface Lot {
  readonly id: string; readonly name: string;
  readonly w: number; readonly d: number;           // cases, dos au nord
  readonly things: readonly Thing[]; readonly props?: readonly PropSpot[];
  /** Les habillages où « Meubler » le choisit */
  readonly suits: readonly string[];
  readonly outside?: true;
}
export const LOTS: readonly Lot[];
export function settleLot(lattice: Lattice, lot: Lot, at: Where, quarters: number | null): { things: readonly Thing[]; props: readonly PropSpot[]; refused: ThingRefusal | null; rect: Rect };
```

Quatorze lots au moins : Coin bar, Table de jeu, Coin salon, Chambre, Bureau du shérif, Cellule, Guichet, Réserve, Écurie, Forge, Barbier, Chapelle, Campement, Cimetière. Les verres et bouteilles à casser en font partie. Une vignette par lot, faite avec le kit.
- [x] Tests : chaque lot se pose sans refus dans une salle nue assez grande, à ses quatre orientations, sans que deux solides se touchent ; on circule encore autour. Commit.

### Tâche 4 : « Meubler »

```ts
/** Remplit cette salle d'après son habillage ; `budget` : les triangles qui restent */
export function furnish(plan: Blueprint, at: number, seed: number, budget: number): Blueprint;
```

Règles : garde ce qui est là ; un lot principal, puis de petits lots et des objets seuls ; de quoi éclairer chaque salle sans lampe ; toujours 1,5 m libres d'une porte à l'autre ; mêmes entrées, même résultat ; ne dépasse pas `budget` ; une cour ou un porche reçoit des choses de dehors.
- [x] Tests, sur les huit modules et les salles des trois modèles vidées : aucun chevauchement, tous les passages restent reliés à pied (`Nav`), au moins une lampe par salle couverte, deux graines donnent deux résultats, `budget: 0` ne change rien. Commit.

---

## Bloc B : le jeu (agent 2)

Fichiers à lui : `src/app/craft/{points,check,repair,auto,build-room}.ts` et leurs tests, `src/app/render/{craft-crew,craft.worker}.ts` (la seule demande `inspect`), `src/app/game/{craft,loadout,solo,troops}.ts`, `src/app/pages/{arcade,title,play}/`, `src/app/hud/pause-menu.component.ts`.

### Tâche 5 : les points de jeu

```ts
// points.ts
export type PointChoice =
  | { readonly kind: "spawn" | "area" | "base" | "gate" }
  | { readonly kind: "arm"; readonly slot: 2 | 3 | 4 | 5 }
  | { readonly kind: "kit"; readonly gives: KitKind };
export type PointRefusal = "outside" | "taken" | "most";
export function addPoint(plan: Blueprint, lattice: Lattice, choice: PointChoice, at: Where): { plan: Blueprint; picked: Choice } | { refused: PointRefusal };
export function movePoint(plan: Blueprint, lattice: Lattice, pick: Choice, at: Where): { plan: Blueprint; picked: Choice } | { refused: PointRefusal };
export function removePoint(plan: Blueprint, pick: Choice): Blueprint;
```

`outside` : pas de sol, ou un escalier. `taken` : dans un objet solide, ou à moins de 50 cm d'un point de la même sorte. Les points se posent au quart de case. Dans un meuble, on cherche d'abord une place libre à moins de 1 m.
`buildRoom` donne `areas`, `bases` et `hordes` à la `Room` : `areas` dans l'ordre A, B, C, seulement si A existe ; `bases` seulement s'il y en a deux ; `hordes` seulement s'il y a des entrées.

- [x] Tests : ajouter, déplacer, retirer ; la quatrième zone est refusée (`most`) ; la zone suivante prend la première lettre libre ; la `Room` les a au bon endroit, à l'étage aussi. Commit.

### Tâche 6 : le contrôle et « Réparer »

```ts
// check.ts
export type Fault =
  | { readonly kind: "spawns" | "arms" | "kits" | "areas" | "bases"; readonly have: number; readonly want: number }
  | { readonly kind: "lonely" | "cramped"; readonly hall: number }  // on n'y entre pas ; plus de la moitié est bouchée
  | { readonly kind: "lost"; readonly pick: Choice };                 // un point où l'on n'arrive pas
export interface Report {
  /** Du plus grave au plus léger ; huit au plus */
  readonly faults: readonly (Fault & { readonly blocks: readonly GameMode[]; readonly at: Place | null })[];
  readonly modes: readonly GameMode[];
}
export function inspect(plan: Blueprint): Report;
export function modesOf(plan: Blueprint): readonly GameMode[];      // sans calcul de chemins, pour l'Arcade
// repair.ts
export function repair(plan: Blueprint, fault: Fault): Blueprint;
```

Demandés : 8 départs (4 au moins sur une petite carte, selon la place), une arme de chaque emplacement, un soin et une armure, 3 zones, 2 bases. Zones manquantes : bloque « Zones » ; « Le sablier » demande la première seulement. Bases : bloque « Le Magot ». Le reste ne bloque rien. « Réparer » : place ce qui manque avec les règles d'`auto.ts` ; `lonely` : ouvre une porte vers une voisine ou dehors, sinon pose un escalier s'il tient ; `cramped` : retire l'objet qui bouche ; `lost` : déplace le point au plus près d'un endroit où l'on arrive. Les zones sont loin les unes des autres, A au centre ; les bases aux deux bouts, à distance égale des départs.
`inspect` tourne dans l'ouvrier de la maquette : `ModelMaker.inspect(plan): Promise<Report | null>`, nul si une autre demande l'a remplacée.

- [x] Tests : terrain nu → 5 manques ; réparés un à un → plus aucun, tous les modes ; une salle fermée dans le terrain → `lonely`, réparée par une porte ; un comptoir en travers d'un couloir → `cramped` ; un départ dans une cave sans issue → `lost` ; les trois modèles : aucun `lonely` ni `lost`. `inspect` sous 300 ms sur `CONCESSION`. Commit.

### Tâche 7 : tous les modes

`craftRules` accepte ce que `modesOf` permet, et dit pourquoi sinon. La Horde passe par les entrées, sinon par les départs. Partie simulée de 60 s dans chaque mode sur `RELAIS` et `CONCESSION`, avec huit bots : personne coincé hors de la carte, des zones prises, un butin volé.
- [x] Tests, puis commit.

### Tâche 8 : les cartes créées dans l'Arcade

`Loadout` gagne `mine: string | null`, l'identifiant d'une carte de l'appareil, jouée à la place de `map`. L'étape « Carte » les montre après les cartes officielles, avec leur photo dans l'horloge et leur nom ; un mode qu'elles ne permettent pas les grise, avec la raison (« Il manque une base »). « Jouer » va à `/jeu?carte=…`, en gardant le mode, les règles, la troupe et le personnage ; la pause y propose « Quitter » vers l'Arcade, et « Revenir à ma carte » seulement si on vient de l'éditeur (`&retour=editeur`). Le titre montre son nom. Bots : 9 au plus à partir de 1 000 m² de sol, 7 sinon.
- [x] Tests, puis essai dans le navigateur à 827 × 374 et 1440 × 810. Commit.

---

## Bloc C : l'ambiance (agent 3)

Fichiers à lui : `src/app/render/{craft-view,craft-sky,moods,stage}.ts`, `src/app/craft/glow.ts`, `src/app/audio/scenery.ts`, `src/app/game/shooting.ts` (musique, bruits et temps seulement). Il n'écrit pas dans `build-room.ts` : l'agent 2 y ajoute `gravity` et `storms` d'après `mood`.

### Tâche 9 : jour, soir et nuit, pluie et sable

`MOODS.craft` devient une ambiance par heure. Le soleil du calcul de lumière suit. Jour : ciel bleu, soleil haut. Soir : l'actuel, inchangé. Nuit : lune, étoiles, les lampes ressortent, et on distingue toujours un adversaire à 25 m dehors. Pluie : gouttes et sol assombri dehors seulement, jamais sous un toit, un seul appel de dessin, bruit discret. Sable : les tempêtes de la Planète K, à la couleur du désert.
- [x] Tests des fonctions pures. Neuf captures (3 heures × 3 temps) sur `RELAIS`. Budgets tenus. Commit.

### Tâche 10 : la musique et les bruits

`tune` et `air` choisissent parmi les six cartes, ou rien. Les bruits placés à un endroit précis d'une carte officielle ne jouent pas : seulement ceux de partout (`when`), plus le piano, la foule, le feu et la forge près des objets qui en font (`piano`, `harmonium`, `comptoir`, `soufflet`, `enclume`, `cheval`, `poule`).
- [x] Tests, puis commit.

### Tâche 11 : voir ses lampes dans l'éditeur

```ts
// glow.ts : la lumière des lampes de la maquette, sans ombres, salle par salle
export function glowOf(zones: readonly Zone[], lattice: Lattice): readonly Uint8Array[]; // rvb par sommet
```

Une lampe n'éclaire que sa salle et ses ouvertures voisines. `Model.glow`, facultatif, est dessiné par `ScaleModel` (matière de la maquette : fichier du bloc D, l'agent donne le code à y mettre). Moins de 15 ms sur `CONCESSION`, sinon on ne montre que l'étage regardé.
- [x] Tests : une lampe éclaire sa salle, pas celle derrière le mur. Commit.

---

## Bloc D : les écrans (moi)

### Tâche 12 : les onglets, et les points de jeu

Bande à onglets Salles, Décor, Jeu (écrans 5 et 7) ; à l'ordinateur, les mêmes dans le panneau de gauche. Repères flottants sur la maquette (`markers.component.ts`) pour l'étage regardé, dessinés en HTML comme les poignées. Toucher un genre puis la maquette le pose ; on en pose plusieurs de suite. Toucher un repère le choisit : le traîner, « Supprimer ».

### Tâche 13 : les objets et les lots

Familles Lots, Meubles, Aux murs, Lumières, Dehors. Barre de l'objet tenu ou choisi (écran 6) : Tourner, Aimant, Hauteur, Copier, Remplacer, Supprimer, Poser. Bulle « Centré sur le mur », « Dans le coin », « Sur la table », ou la raison du refus. L'objet tenu est vraiment dans la maquette. « Meubler » dans la barre d'une salle ; un second appui propose un autre arrangement.

### Tâche 14 : contrôle et réglages

Bouton Contrôle avec le nombre de manques (écran 8) : chaque ligne emmène sur place, « Réparer », « Tout réparer », et les modes déjà jouables. Bouton Réglages (écran 11) : Ciel, Son, Armes ; la maquette suit l'heure.

### Tâche 15 : au téléphone

- [x] Suite entière, `lint`, `build`, `craft-check`, `decors --check`.
- [x] Dans le navigateur, aux deux tailles : meubler une carte vide, y poser tous les points, la réparer, la jouer dans trois modes depuis l'Arcade.
- [x] Installer l'app sur le téléphone.
- [x] Mettre à jour `docs/editeur-de-cartes.md`, `docs/maps.md`, `README.md`, `backlog.md`. Commit « Éditeur : étape 2B finie, à essayer ».
