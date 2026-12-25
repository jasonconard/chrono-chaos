# Éditeur de cartes, étape 3 : dehors

> **Pour les agents :** SKILL OBLIGATOIRE : superpowers:test-driven-development. Lire aussi le skill `fps-regles`. Les cases (`- [ ]`) servent au suivi. Chaque agent ne touche que les fichiers de son bloc.

**But :** poser les bâtiments de Trou-les-Mouches dans sa carte, choisir ce qu'on voit au loin et ce qui ferme chaque côté (3A), puis sculpter le terrain (3B).

**Architecture :** comme en 2. Toute modification est une fonction pure `Blueprint → Blueprint` dans `src/app/craft/`, testée sans écran. Un bâtiment est un gros objet du kit : il passe par la même soudure, la même lumière et la même jauge que le reste. L'horizon est un décor à part, chargé seulement s'il est choisi.

**Cadrage :** `docs/editeur-de-cartes.md`. **Maquettes :** `design/mobile-arcade-fps.pen`, page « Éditeur de cartes », écrans 11 (réglages), 15 et 16 (bâtiments), 17 (terrain).

## Choix de l'utilisateur (25 décembre 2026)

- **Deux livraisons** : 3A, bâtiments, horizons et bords ; 3B, le terrain.
- **Un bâtiment arrive meublé.** Ses murs, escaliers et balcons sont d'un bloc ; chaque meuble reste un objet qu'on déplace ou supprime.
- **Sans points de jeu** : ni armes ni soins. On les place soi-même, ou « Réparer » s'en charge.
- **Bords côté par côté**, avec un bouton « Partout ».
- **Relief : les deux**, plateaux et rampes nets, plus un pinceau qui adoucit en pente.
- **On construit** au sol et sur un plateau d'un étage (3,8 m), pas sur ceux de 1, 2 ou 3 m.
- **Eau à deux profondeurs** : peu profonde, elle ralentit et éclabousse ; profonde, on s'y noie, et les bots l'évitent.

## Décisions de ce plan

- **Huit bâtiments** : Saloon, Hôtel, Banque, Église, Grange, Forge, Shérif, Barbier. L'épicerie est pleine et n'a pas d'intérieur ; le château d'eau est déjà un objet.
- **La planche des voleurs** relie deux bâtiments précis : elle ne suit pas. La porte de l'étage du saloon qui y menait redevient une fenêtre.
- **Une emprise en cases entières**, porche, balcon et escalier de ruelle compris, avec 18 cm libres au moins tout autour : un bâtiment peut toucher une salle ou un autre bâtiment sans que leurs murs se mêlent. Il ne se raccorde pas à une salle : on passe de l'un à l'autre par le dehors.
- **Au rez-de-chaussée seulement** en 3A. Une carte sans terrain n'en accepte pas.
- **« Démonter » et « Toit »** (maquette 15) restent cachés : l'un vient à l'étape 7, l'autre n'a de sens qu'une fois démonté. Pour voir dedans, on change d'étage, comme pour les salles.
- **Onglet « Bâtiments »** montré, sans la rangée des cinq ensembles tant qu'il n'y en a qu'un. « Mécanismes » et « Terrain » restent cachés.
- **Noms des horizons** : Désert (celui d'aujourd'hui, sans changement), Montagnes (château), Gratte-ciel (tour), Avenue (Bourbon Alley), Canyons (Planète K), Forêt (villa). Chacun marche avec les trois moments et les trois météos.
- **Le sol suit l'horizon** (sable, neige, dalles de toit, bitume, sable rouge, herbe) jusqu'au pinceau de la 3B.

## Règles valables partout

- TypeScript strict, versions figées, aucune dépendance ajoutée. `package.json` n'est jamais modifié ni commité.
- `src/app/craft/` ne dépend que de `src/app/sim/` : ni Angular, ni Three.js, ni DOM, ni `Math.random`, ni `Date.now`.
- `version` reste 1, tout ce qui est nouveau est facultatif, `readBlueprint` vérifie chaque champ nouveau. Une carte de la 2C se lit, se dessine et se joue à l'identique.
- **Trou-les-Mouches ne change pas** : mêmes blocs, mêmes vitres, mêmes objets à casser.
- Jauge : 100 % = 240 000 triangles de carte. En jeu : 400 000 triangles et 100 appels de dessin, horizon compris.
- Chaque action marche au doigt, à la souris, au clavier et à la manette. Cibles tactiles d'au moins 48 px. Téléphone 827 × 374, ordinateur 1440 × 810.
- Blender : en arrière-plan seulement, jamais celui de l'utilisateur, jamais un `.blend` existant. Aucun crédit PixelLab ni ElevenLabs.
- Textes en français simple. Prettier sur ts, html, scss et mjs, jamais sur les `.md`. Un commit par tâche, jamais poussé.
- Vérifications d'une tâche : son fichier de test, `npx ngc -p tsconfig.app.json --noEmit`, `npm run lint`. Suite entière à la fin du bloc, en trois lots parallèles.

## À surveiller

1. **Bâtiment déplacé ou supprimé** : ses meubles, enseignes et objets à casser le suivent ; ce qu'on y a ajouté aussi. → tâche 2
2. **Bots dans un bâtiment** : ils y entrent, montent à l'étage du saloon et de l'hôtel, et en ressortent. → tâches 1 et 7
3. **Bâtiment au ras d'un vide mortel** : une porte ne doit pas s'ouvrir dans le vide sans qu'on le voie. Le contrôle le signale. → tâche 4
4. **Horizon introuvable** (hors ligne, fichier absent) : la carte s'ouvre avec le désert, sans planter. → tâche 5
5. **Huit bâtiments meublés sur une carte de 80 m** : la jauge le permet ou l'arrête, et la lumière se calcule en un temps raisonnable. → tâches 1 et 7

---

# 3A : bâtiments, horizons et bords

## Tâche 0 : le socle (moi, avant les agents)

**Produit**, dans `src/app/craft/blueprint.ts` :

```ts
// dans Blueprint
/** Les bâtiments connus, posés d'un bloc ; leurs meubles sont dans `things` */
readonly houses?: readonly House[];
/** Ce qui ferme chaque côté du terrain ; sans réglage, une clôture */
readonly edges?: Readonly<Partial<Record<Side, Rim>>>;
// dans Mood
/** Ce qu'on voit au loin, et la matière du sol ; sans : le désert */
readonly horizon?: Era;

export type Rim = "fence" | "wall" | "rocks" | "void";
/** `turn` : quarts de tour dans le sens des aiguilles ; x et z : le coin nord-ouest de l'emprise */
export interface House extends Place { readonly id: string; readonly turn?: 1 | 2 | 3 }
// Choice accepte aussi { kind: "house"; at }
```

- `src/app/sim/town-houses.ts` : les huit bâtiments sortis de `town.ts`, chacun `{ shell: Block[]; furniture: Block[]; panes: PaneSpot[]; props: PropSpot[] }`. `town.ts` les rassemble. Le trottoir commun du saloon et de la banque est coupé en deux, sans rien changer pour la ville.
- `lattice.ts` : une case couverte par un bâtiment a un plancher et `hall` vaut `houseHome(k) = -2 - k` (`GROUND` reste -1). Sur ses deux niveaux si le bâtiment a un étage. Tout code qui lit `lattice.halls[cell.hall]` est revu.
- `contents.ts`, `read.ts` : ce qui est dans un bâtiment lui appartient, comme pour une salle ; au plus 24 bâtiments ; un `id` inconnu fait partir ce bâtiment sans refuser la carte.

- [ ] Tests : `TOWN` a exactement les mêmes blocs, vitres et objets qu'avant (comparés triés) ; une carte de la 2C se relit à l'identique ; un meuble au milieu d'un bâtiment lui appartient, un cactus à côté non ; un bord inconnu redevient une clôture.
- [ ] Commit « Éditeur : le socle de l'étape 3A ».

## Bloc A : les bâtiments (agent 1)

Fichiers à lui : `design/town/buildings.py`, `design/kit/`, `src/assets/kit/`, `src/assets/editor/batiments/`, `tools/`, `src/app/craft/{houses,house-list,settle-thing,obstacles}.ts` et leurs tests.

### Tâche 1 : huit bâtiments dans le kit

**Produit**, dans `src/app/craft/house-list.ts` :

```ts
export interface HouseSpec {
  readonly id: "saloon" | "hotel" | "bank" | "church" | "barn" | "forge" | "sheriff" | "barber";
  readonly name: string;
  /** L'emprise à `turn` 0, façade au sud (cases) */
  readonly w: number; readonly d: number;
  readonly levels: 1 | 2;
  /** Tout est en mètres, depuis le coin nord-ouest de l'emprise */
  readonly blocks: readonly Block[];
  readonly panes: readonly PaneSpot[];
  readonly things: readonly Thing[]; readonly signs: readonly Sign[]; readonly props: readonly PropSpot[];
  /** Où l'on passe, au rez-de-chaussée, et vers où l'on sort */
  readonly doors: readonly { readonly x: number; readonly z: number; readonly to: Side }[];
  readonly triangles: number;
}
export const HOUSES: readonly HouseSpec[];
export const houseOf: (id: string) => HouseSpec | undefined;
```

- `src/assets/kit/western-houses.glb`, au format du kit (emplacement `planche`) : trois pièces par bâtiment, `<id>.0`, `<id>.1` et `<id>.top`, coupées à 3,8 m pour que la vue par étage les cache. Faces de 1 m au plus : la lumière est calculée par sommet.
- Les meubles présents dans le kit (`design/town/pieces.json`) deviennent des `things`, retirés du maillage. Ce qui n'y est pas (affiches, fanions, trous de balles, corde de la cloche, trou de taupe) reste peint avec le bâtiment.
- Vignettes de 160 × 90 px dans `src/assets/editor/batiments/`, faites depuis le kit par un outil.
- [ ] Tests : aucun bloc ne sort de l'emprise, ni ne s'approche à moins de 18 cm de son bord ; un bâtiment meublé redonne les collisions de la ville, à 10 cm près ; ses quatre tours n'ont aucun chevauchement ; `Nav` relie chaque porte à chaque étage ; aucun bâtiment ne dépasse 14 000 triangles, meubles compris.
- [ ] `craft-check` passe aussi sur une carte de huit bâtiments. Commit.

### Tâche 2 : poser un bâtiment

**Produit**, dans `src/app/craft/houses.ts` :

```ts
export type HouseRefusal = "outside" | "occupied" | "ground" | "most";
export function settleHouse(lattice: Lattice, id: string, at: Where, turn: 0 | 1 | 2 | 3, own?: number):
  { readonly house: House; readonly refused: HouseRefusal | null };
export function addHouse(plan: Blueprint, house: House): Blueprint;      // avec ses meubles
export function moveHouse(plan: Blueprint, at: number, to: House): Blueprint;
export function copyHouse(plan: Blueprint, at: number, to: House): Blueprint;
export function removeHouse(plan: Blueprint, at: number): Blueprint;
```

- L'aimant colle à la grille, et cherche une place libre à 2 cases autour du doigt.
- `settle-thing.ts` : dans un bâtiment, un objet se pose sur son plancher (20 cm au rez-de-chaussée), s'aimante à ses murs et refuse ses portes et ses escaliers.
- [ ] Tests : déplacer, tourner, copier et supprimer emportent les meubles, ceux d'origine et ceux ajoutés ; une salle posée sur un bâtiment est refusée, et l'inverse ; un meuble supprimé ne revient pas au déplacement suivant ; un cadre s'accroche au mur du saloon, et pas devant sa fenêtre. Commit.

## Bloc B : horizons et bords (agent 2)

Fichiers à lui : `design/horizons/`, `src/assets/horizons/`, `src/app/render/{horizon,craft-sky,desert,moods}.ts`, `src/app/craft/{rims,check,repair}.ts`, et dans `build-room.ts` et `place-pieces.ts` seulement `border` et `fence`. Avec leurs tests.

### Tâche 3 : les bords

- `rims.ts` : `rimOf(plan, side): Rim`, et les pièces de chaque bord, écrites en code comme celles de `caps.ts` (le fichier du kit est au bloc A). **Clôture** : comme aujourd'hui, les balles passent. **Mur** : 3 m, les arrête. **Rochers** : irréguliers, de 2,5 à 4 m, les arrêtent. **Vide** : le sol s'arrête net, falaise visible, on tombe et on meurt.
- Aucun bord ne se franchit, même en grimpant sur un bâtiment ou un meuble voisin (6 m d'arrêt invisible, comme la clôture actuelle), sauf le vide.
- `build-room.ts` : le sol `beyond` disparaît du côté du vide, `abyss` est posé ; les coins entre deux bords différents se ferment.
- [ ] Tests, sur les quatre côtés : on ne sort pas par un bord fermé ; une balle passe la clôture, pas le mur ; on tombe du côté du vide et nulle part ailleurs ; les bots n'y tombent pas pendant une partie de deux minutes ; sans `edges`, la carte est identique à avant. Commit.

### Tâche 4 : le contrôle et le vide

- `check.ts` et `repair.ts` : nouvel avertissement quand la porte d'une salle ou d'un bâtiment donne à moins de 1 m d'un vide. Pas de réparation automatique : « Voir » y mène.
- [ ] Tests : signalé, puis plus signalé quand le bord devient une clôture. Commit.

### Tâche 5 : cinq horizons de plus

**Produit**, dans `src/app/render/horizon.ts` :

```ts
/** Le lointain d'une carte, et la matière de son sol ; le désert si le fichier manque */
export function horizonOf(era: Era | undefined, edges: Edges, open: readonly Side[]): Promise<Horizon>;
export interface Horizon { readonly root: Group; readonly ground: Texture; dispose(): void }
```

- `design/horizons/` : un script qui tire le lointain de chaque carte vers `src/assets/horizons/<era>.glb`, 15 000 triangles, 700 Ko et 2 appels de dessin au plus. Ce qui était calé sur la carte d'origine s'écarte pour laisser 80 × 80 m libres, sans se déformer.
- Du côté d'un vide, le sol du lointain commence en contrebas. Gratte-ciel : la carte est un toit, la ville est dessous de tous les côtés.
- Moment et météo : les matières du lointain suivent `craftMood`, comme les plateaux du désert aujourd'hui.
- [ ] Tests : rien du lointain dans les 80 × 80 m ; tout est libéré par `dispose()` ; fichier absent : le désert. Les 54 combinaisons regardées une par une, sur une planche d'images. Commit.

## Bloc C : l'éditeur (agent 3)

Fichiers à lui : `src/app/pages/editor/`. Il part des signatures ci-dessus, et du vrai code dès qu'il est fusionné.

### Tâche 6 : les écrans

- **Onglet « Bâtiments »** (maquette 16) entre Salles et Décor : huit vignettes. On touche, on glisse, l'emprise se montre en bleu, ou en rouge avec la raison.
- **Bâtiment choisi** (maquette 15) : nom et « De Trou-les-Mouches », Déplacer, Tourner, Copier, Supprimer. Dans « Décor », on touche ses meubles ; ailleurs, le bâtiment.
- **Réglages** (maquette 11) : ligne « Horizon » dans Ciel, défilant sur six choix ; nouvel onglet « Bords », avec un plan de la carte dont on touche les côtés, les quatre bords, et « Partout ». Grisé sans terrain, avec la raison.
- Balade : viser un meuble d'un bâtiment, le déplacer, le supprimer, et en ajouter un.
- [ ] Tests d'état : poser, annuler, refaire ; changer un bord ou l'horizon s'annule aussi. Captures à 827 × 374 et 1440 × 810. Commit.

## Tâche 7 : intégration et vérifications (moi)

- [ ] Fusion, puis une carte d'essai de huit bâtiments sur 80 × 80 m : jauge, temps de lumière, appels de dessin.
- [ ] Dix parties simulées à 5 bots : aucun bot coincé, chaque bâtiment visité, les deux étages aussi.
- [ ] Au navigateur, WebGPU et WebGL 2 : poser, meubler, changer les bords et l'horizon, visiter, jouer. Au doigt simulé, clavier et manette simulée.
- [ ] Suite complète, lint, build, `decors --check`, `craft-check`.
- [ ] `docs/editeur-de-cartes.md`, `README.md`, `backlog.md`. APK installé sur le téléphone.

---

# 3B : le terrain (plan détaillé après la 3A)

Ce qui est déjà décidé, à détailler après un essai technique du relief :

- **Outils de la maquette 17** : Plateau, Rampe, Creuser, Eau, Peindre, Herbes, Aplanir. « Clôture » pose une clôture libre, en plus de celles des bords.
- **Plateaux** de 1, 2, 3 ou 3,8 m et fosses, sur la grille de 1 m, aux bords de roche. **Pinceau** qui adoucit ces bords en pente.
- **Construire** au sol et à 3,8 m, où les salles du haut et du bas se relient.
- **Eau** : 30 cm, on ralentit et ça éclabousse ; profonde, on s'y noie.
- **À essayer d'abord** : les pentes du pinceau pour les collisions et les chemins des bots, et leur coût en triangles et en lumière sur 80 × 80 m.
