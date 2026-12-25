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

## Décisions de ce plan, à corriger au besoin

- **Deux livraisons**, chacune essayée sur le téléphone : **3B, le relief** ; **3C, l'eau, les sols peints, les herbes et les clôtures**.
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
- **3C** : l'eau tient dans un bassin à fond plat, au ras du sol ; ses berges s'adoucissent au pinceau. On se noie dès que l'eau dépasse 1,2 m. Six sols à peindre, ceux des horizons, à la limite un peu irrégulière. Les herbes décorent : elles ne cachent pas et n'arrêtent rien.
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

---

# 3B : le relief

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
- [ ] Tests : traverser une pente de 40° à 5 m/s ne fait jamais varier la hauteur de plus de 2 cm d'une image à l'autre, hors de la pente elle-même ; on ne monte pas à 60° ; 2 000 tirs au hasard ne passent jamais sous le sol ; `castRay` rangé rend la même chose qu'un parcours complet sur les six cartes ; une mine et une flèche se posent sur la pente ; la lumière d'un point sur une pente n'est pas noire.
- [ ] `VERSION` augmentée. Commit « Un sol en pente dans la simulation ».

## Tâche 2 : le relief dans une carte

**Fichiers :** créer `craft/relief.ts`, `craft/mask.ts` ; modifier `blueprint.ts`, `read.ts`, `lattice.ts`, `build-room.ts`, `things.ts`.

**Produit :**

```ts
// dans Blueprint
/** Plateaux (1, 2, 3, 3.8), fosses (-1, -2, -3) et sol remis à plat (0) ; le dernier posé gagne */
readonly mounds?: readonly Mound[];
readonly ramps?: readonly Ramp[];
/** Les cases adoucies (mask.ts), dans l'ordre du terrain */
readonly soft?: string;

export interface Mound extends Rect { readonly high: -3 | -2 | -1 | 0 | 1 | 2 | 3 | 3.8 }
export interface Ramp extends Rect { readonly to: Side }

// mask.ts : des longueurs, une lettre par valeur ; illisible → tout à zéro
export const packed: (cells: Uint8Array) => string;
export const unpacked: (text: string, size: number) => Uint8Array;

// relief.ts
export class Relief {
  constructor(plan: Pick<Blueprint, "ground" | "mounds" | "ramps" | "soft">);
  /** Nulle part de relief : tout passe par le chemin d'avant */
  readonly flat: boolean;
  heightAt(x: number, z: number): number;
  /** Les coins d'une case, no, ne, so, se */
  cornersOf(i: number, j: number): readonly [number, number, number, number];
  steep(i: number, j: number): boolean;
  blocks(bottom: number): readonly Block[];
}
/** La même carte avec ce nouveau relief : objets et ce qu'ils portent montent ou descendent avec lui */
export function reshape(plan: Blueprint, next: Pick<Blueprint, "mounds" | "ramps" | "soft">): Blueprint;
```

- Les sommets libres des cases adoucies prennent la moyenne de leurs quatre voisins, jusqu'à l'équilibre ; ceux qui touchent une case nette en ont la hauteur. Les cases d'un même plan se réunissent en un bloc.
- `Lattice.stepAt` rend la hauteur du relief. Un plateau de 3,8 m est du sol au premier : `cell(1, i, j)` vaut `{ hall: GROUND, floor: true }`, et rien au rez-de-chaussée.
- [ ] Tests : une carte sans relief donne les mêmes blocs, comparés un à un ; un plateau de 2 m au bord adouci sur 3 m se monte à pied, à l'est comme dans l'angle ; une caisse avec une bouteille dessus suit un plateau qui passe de 1 à 3 m ; une salle du premier contre un plateau de 3,8 m y ouvre sa porte ; un masque coupé en deux se lit à plat.
- [ ] Commit « Éditeur : le relief d'une carte ».

## Tâche 3 : dessiner le sol

**Fichiers :** `craft/weld.ts` (`terrain`), créer `craft/cliffs.ts` ; `render/craft-view.ts`, `render/scale-model.ts`, `render/soils.ts`.

- Le maillage du sol suit `Relief` ; ses flancs vont dans un second maillage, à la matière de `CLIFFS`, en rangées d'un mètre, au tracé un peu irrégulier sans quitter les blocs de plus de 8 cm. Deux appels de dessin en tout.
- Les falaises et les pentes portent une ombre.
- [ ] Tests : aucun trou entre deux cases voisines ; chaque flanc regarde vers le côté bas ; le maillage d'une carte plate ne change pas ; la carte « collines » de l'essai reste sous 16 000 triangles de sol.
- [ ] Vu en jeu avec les six horizons, de jour et de nuit. Commit « Éditeur : le sol sculpté, dessiné et éclairé ».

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
- [ ] Tests : chaque refus, avec sa raison ; un bâtiment sur un plateau de 3,8 m, ses meubles avec lui ; une fosse sans sortie est signalée, puis réparée par une rampe ; un départ sur un plateau sans accès est « hors d'atteinte ».
- [ ] Commit « Éditeur : poser un plateau, une rampe, une fosse ».

## Tâche 5 : l'onglet « Terrain »

**Fichiers :** créer `pages/editor/terrain-state.ts`, `terrain-band.component.ts`, `terrain-bar.component.ts` ; modifier `board.ts`, `editor.component.*`, `editor-pad.ts`, `labels.ts`.

- Cinq outils visibles en 3B : Plateau, Rampe, Creuser, Adoucir, Aplanir. Les autres restent cachés jusqu'à la 3C.
- **Plateau, Creuser** : on trace un rectangle au doigt, une poignée ↕ règle la hauteur, et l'étiquette la dit (« Plateau, 2 m »).
- **Adoucir, Aplanir** : on passe le doigt ; deux doigts déplacent toujours la vue. Un trait = un seul « défaire ».
- Le doigt vise le relief, pas le sol à zéro.
- Clavier et manette : le viseur est au milieu ; Entrée ou A maintenu trace ou peint pendant que la vue bouge.
- [ ] Tests d'état : tracer, reprendre, annuler, refaire ; un trait de pinceau se défait d'un coup ; changer d'outil en plein trait l'arrête.
- [ ] Captures aux deux tailles. Commit « Éditeur : l'onglet Terrain ».

## Tâche 6 : intégration

- [ ] Carte d'essai `#/jeu?essai=vallons` : collines, falaises, fosse, bâtiment et salles sur un plateau de 3,8 m.
- [ ] `craft-check` et `craft-bots` : aucun chevauchement, aucun bot coincé sur cinq parties.
- [ ] Au navigateur, WebGPU et WebGL 2 : sculpter, meubler, visiter, jouer.
- [ ] Suite complète, lint, build ; docs et backlog ; APK sur le téléphone, avec la fluidité à y mesurer.

---

# 3C : l'eau, les sols, les herbes, les clôtures (détaillée après la 3B)

```ts
// dans Blueprint
readonly pools?: readonly (Rect & { readonly deep?: true })[];
/** Le sol de chaque case, et où poussent les herbes (mask.ts) */
readonly paint?: string;
readonly grass?: string;
readonly fences?: readonly (Place & { readonly along: "x" | "z"; readonly long: number })[];
```

- **Eau** : 30 cm ou 2,5 m, surface animée ; pas ralentis, éclaboussures et bruits de pas, faits en code. Noyade comptée comme une chute dans le vide : le point va à celui qui a touché en dernier. Les bots contournent l'eau profonde.
- **Sols peints** : une seule matière pour tout le terrain, donc aucun appel de dessin de plus.
- **Herbes** : touffes soudées au décor, à la couleur du sol ; leur poids compte dans la jauge.
- **Clôture** : par tronçons de 2 m, qui suivent le relief ; elle arrête les corps, pas les balles.
