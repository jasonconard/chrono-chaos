# Éditeur de cartes, étape 2C : visiter et retoucher

> **Pour les agents :** cases à cocher (`- [ ]`) pour le suivi. Une tâche = un cycle de test. Lire d'abord `docs/editeur-de-cartes.md`, la compétence `fps-regles`, et le bloc qui vous concerne en entier.

**But :** descendre dans sa carte à la première personne, y déplacer, tourner, remplacer, copier, ajouter ou supprimer ce qu'on vise, y inviter cinq bots, et remonter exactement où l'on était.

**Architecture :** la visite est un écran posé sur l'éditeur, qui reste ouvert dessous : même carte, même historique, même caméra au retour. Elle se dessine avec le vrai rendu du jeu (`CraftView`), pas avec la maquette. Une retouche se voit tout de suite (l'ancien objet est caché, le nouveau dessiné à part) ; la lumière se refait en arrière-plan, puis remplace l'ancienne sans à-coup. « Avec 5 bots » lance le jeu ordinaire au même endroit.

**Cadrage :** [docs/editeur-de-cartes.md](../editeur-de-cartes.md). Maquettes : écrans 10 et 10 bis de `design/mobile-arcade-fps.pen`, et le bouton « Visiter » de l'écran 1.

## Décisions prises ici

- **« Avec 5 bots »** : une partie sans score ni fin, arme en main, au même endroit. Les outils se rangent : le doigt sert à tirer. « Seul » les ramène, là où l'on est.
- **Rien n'est visé** : seul « Ajouter » reste. On vise jusqu'à 8 m, jamais à travers un mur.
- **Pendant la visite, on touche aux objets** (et à ce qui est posé dessus), pas aux murs ni aux points de jeu : ceux-ci se changent sur la maquette.
- **La lumière suit avec un petit retard** : une ou deux secondes après la dernière retouche.
- **Une photo** se prend pendant la visite et devient la vignette de la carte ; ensuite, l'éditeur ne la remplace plus tout seul.
- **Deux pièces de mur de plus** : « Battants » (les portes de saloon, qui s'ouvrent en passant et n'arrêtent rien) et « Barreaux » (arrêtent les gens, pas les balles ni le regard).
- Pas de saut au doigt pendant la visite seule : la maquette n'en a pas, et « Avec 5 bots » a tous les boutons. Au clavier et à la manette, on saute.

## Contraintes

- `src/app/craft/` et `src/app/sim/` : TypeScript pur, ni Angular, ni Three.js, ni DOM, ni `Math.random`, ni `Date.now`.
- Aucune dépendance nouvelle. Aucune allocation par image dans la boucle. Toute ressource Three.js est libérée.
- Cibles tactiles de 48 px au moins, chaque action au doigt, au clavier et à la manette. Téléphone : 827 × 374. Ordinateur : 1440 × 810.
- Une retouche se voit en moins de 100 ms, et aucune image de plus de 16 ms sur l'ordinateur quand la nouvelle lumière arrive.
- Commentaires et textes en français, comme le reste. Commits signés `Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>`. Rien n'est poussé.

## À surveiller

1. **Un meuble posé sur soi, ou là où l'on se tient** : on n'est ni coincé ni projeté. → tâche 5
2. **Défaire, pendant la visite, une salle ajoutée avant** : la carte entière se recharge, sans traverser le sol. → tâches 3 et 6
3. **Retoucher vite, dix fois de suite** : la dernière carte gagne, rien ne clignote ni ne s'accumule. → tâche 4
4. **Une carte sans sol sous le regard, ou vide** : « Visiter » trouve le sol le plus proche, ou reste éteint. → tâche 5
5. **Une vieille carte relue avec les nouvelles pièces**, et l'inverse : rien ne casse. → tâche 1

---

## Tâche 0 : le socle (moi, avant les agents)

- [x] `craft/workshop.ts` : `export interface Baked { readonly plan: Blueprint; readonly made: Assembly; readonly light: Float32Array }`, une carte soudée et éclairée.
- [x] `game/craft.ts` : `Craft.baked?: Baked`. S'il est là, le jeu ne recalcule rien.
- [x] `sim/world.ts` : `nav` ne se calcule qu'à la première demande : une balade seul n'en a pas besoin.
- [x] Commit « Éditeur : le socle de l’étape 2C ».

---

## Bloc A : battants, barreaux et formes (agent 1)

Fichiers à lui : `design/kit/`, `src/assets/kit/`, `tools/decor-shapes.mjs`, `tools/kit-sizes.mjs`, `tools/craft-check.mjs`, `src/app/craft/` sauf `weld.ts`, `workshop.ts`, `bake.ts`, `retouch.ts`, `sight.ts` et `landing.ts`, `src/app/pages/editor/{labels,walls-panel.component,wall-mark.component,handles.component}.ts`, `src/app/shared/icon.component.ts` (deux icônes). Dans `src/app/render/craft-view.ts`, seulement de quoi montrer les battants : l'agent 2 y travaille aussi.

### Tâche 1 : deux pièces de mur

`Joint` gagne `"swing"` et `"bars"`.

- `swing` est une ouverture (`OPENINGS.swing = { low: 0, high: 2.5 }`), comme `door` partout où l'on passe : chemins, contrôle, réparation, obstacles, lumière, modules. Ses deux battants de saloon, à mi-hauteur, s'ouvrent quand quelqu'un passe : `render/swing-doors.ts` le fait déjà pour la ville (`render/decor-view.ts`, `sim/town.ts`), avec le bruit `doors` par `onNoise`. Le battant vient du kit (pièce peinte comme les autres, dans `western.py`).
- `bars` : une cloison de barreaux, de la longueur qu'on veut, du sol au plafond (3 m sans rien au-dessus). Elle arrête les corps, laisse passer balles, regards et lumière (`Block.open`, comme `rail`). Une porte de cellule s'y découpe comme dans un mur.
- `doorsOf(lattice): Doorway[]` dans `craft/`, pur et testé, donne la place des battants dans le repère de la carte ; `CraftView` les décale avec `shiftOf`.
- Chercher **tous** les endroits qui lisent un `Joint` (`grep` sur `"door"`, `"rail"`, `isOpening`, `walled`) : `lattice`, `build-room`, `place-pieces`, `caps`, `glow`, `lanes`, `obstacles`, `clutter`, `check`, `repair`, `modules`, `magnet`, `read`.
- Le panneau « Murs » montre neuf choix à 827 px sans rien couper, avec leurs icônes : « Battants » après « Porte », « Barreaux » après « Balustrade ».
- La carte modèle « À la Dernière Soif » reçoit des battants à l'entrée de son saloon, et une cellule fermée par des barreaux là où elle en a une (sinon, seulement les battants).
- [x] Tests : battants entre deux salles → les chemins passent, aucun bloc en travers ; barreaux → un corps est arrêté, un tir non, la salle derrière est signalée fermée ; tourner ou déplacer une salle les emporte ; une carte 2B se relit à l'identique ; une pièce inconnue ne fait pas refuser la carte autrement qu'aujourd'hui.
- [x] `craft-check` : 0 chevauchement ; les cases visitées des trois modèles ne baissent pas. Une capture de chaque pièce, dehors et dedans, regardée. Commit.

### Tâche 2 : les formes de collision

- Comparer, pour les 37 objets solides du kit, ce qu'on voit et ce qui arrête : `design/decors/shapes.json` note déjà chaque objet (tirs qui se trompent). Regarder chaque objet mal noté sur une image, boîtes dessinées par-dessus.
- Corriger ce qui se remarque en jeu : un corps qui traverse un pied de château d'eau, une balle arrêtée en l'air, un grillage de guichet qu'on enjambe, un puits qu'on ne peut pas longer. Les corrections à la main vivent dans l'outil (`tools/decor-shapes.mjs`, une table `BY_HAND`), pour survivre à une relance ; `shapes.ts` reste écrit par l'outil.
- [x] Test : chaque solide arrête un corps qui marche dessus depuis les quatre côtés, et un tir tiré en son milieu ; aucun ne dépasse sa `box` de plus de 5 cm.
- [x] `craft-check` et les tests de `craft/` passent. Commit avec la liste des objets corrigés.

---

## Bloc B : la retouche à l'écran (agent 2)

Fichiers à lui : `src/app/craft/{weld,workshop,bake,retouch}.ts`, `src/app/render/{craft-view,craft-crew,relight,carried-view}.ts` et leurs tests. Dans `place-pieces.ts`, seulement le rang de l'objet sur sa pièce posée.

### Tâche 3 : cacher et montrer sans tout refaire

**Produit** :

```ts
// craft/retouch.ts (pur)
/** Mêmes salles, terrain, escaliers, enseignes et ciel : seuls les objets ont pu changer */
export function sameShell(a: Blueprint, b: Blueprint): boolean; // par référence : les cartes partagent ce qui ne change pas
/** Ce qui disparaît (rangs dans `from.things`) et ce qui est neuf (objets de `to`) */
export function changesOf(from: Blueprint, to: Blueprint): { readonly gone: readonly number[]; readonly fresh: readonly Thing[] };

// craft/weld.ts, dans Zone
/** Où sont les coins de chaque objet dans `index` : son rang, le premier, et combien ; trois nombres par morceau */
readonly spans: Uint32Array;

// render/craft-view.ts
class CraftView {
  /** `craft.baked` déjà là : ni ouvrier, ni calcul */
  static load(craft: Craft): Promise<CraftView>;
  /** La carte affichée et sa lumière, à garder pour une autre vue */
  get baked(): Baked;
  /**
   * Montre cette carte tout de suite, sans refaire sa lumière : ce qui n'y est plus disparaît,
   * ce qui est neuf se dessine à part, avec `held`, ce qu'on tient. Faux si autre chose que des
   * objets a changé : rien ne bouge, il faut recharger.
   */
  retouch(plan: Blueprint, held?: readonly Thing[]): boolean;
  /** Remplace les maillages par ceux-ci, un carré par image, et refait la dernière retouche */
  renew(baked: Baked): void;
  dispose(): void;
}
```

- Cacher : écraser les coins de l'objet dans l'index (tous sur le même sommet), n'envoyer que ce morceau (`addUpdateRange`), les remettre si l'objet revient (défaire). Pareil pour son ombre (`shade`, qui a donc aussi ses `spans`).
- Montrer : une seule soudure sans carré (`weld(…, Infinity)`), même matière, ombre comprise. Sa lumière vient des points voisins déjà calculés (`made.samples`, `light`), une par objet : un objet dans une pièce sombre ne doit pas briller. La flamme d'une lampe brille.
- `held` change à chaque image pendant qu'on vise : ne pas ressouder si l'objet a seulement bougé ou tourné, déplacer le maillage.
- `renew` pendant un autre `renew` : le dernier gagne, rien ne reste en mémoire. Les objets neufs disparaissent au moment où leur carré arrive, pas avant.
- [x] Tests : `changesOf` sur ajouter, déplacer (avec ce qui est dessus), tourner, remplacer, supprimer, défaire ; `spans` : cacher un objet retire exactement ses triangles, sur les trois modèles ; `retouch` puis retour à la carte d'origine rend l'index d'origine à l'octet près ; `sameShell` faux dès qu'une salle, le terrain ou l'heure change.
- [x] Mesure sur « Concession 13 », notée dans le commit : `retouch` sous 5 ms, pire image de `renew` sous 16 ms. Commit.

### Tâche 4 : refaire la lumière en arrière-plan

```ts
// render/relight.ts
/** Refait la carte et sa lumière pendant qu'on visite : une demande en cours, et la dernière seulement attend */
export class Relight {
  constructor(make?: () => CraftCrew, load?: () => Promise<ArrayBuffer>); // remplacés dans les tests
  /** Nul : une demande plus récente l'a remplacée, ou on a tout arrêté */
  ask(plan: Blueprint): Promise<Baked | null>;
  dismiss(): void;
}
```

- `CraftCrew` gagne `bake(plan, kit): Promise<Baked>` (souder, puis éclairer), que `CraftView.load` utilise aussi. Les ouvriers restent embauchés pendant toute la visite.
- Un ouvrier qui échoue est remplacé, et la demande suivante marche.
- [x] Tests : dix demandes de suite → deux calculs, le dernier rendu est celui de la dernière carte ; `dismiss` au milieu → nul, plus aucun ouvrier ; une erreur puis une réussite. Commit.

---

## Bloc C : la visite (moi)

### Tâche 5 : le corps, le regard, et où l'on arrive

```ts
// craft/landing.ts
/** Où se tenir : le plus près de ce point, sur un sol de cet étage, sans rien dans le corps ; nul : aucun sol */
export function landing(lattice: Lattice, blocks: readonly Block[], at: Spot, level: number): { x: number; y: number; z: number } | null;
// craft/sight.ts
/** L'objet visé et sa distance, à travers rien ; le plus proche, à 8 m au plus */
export function sightOf(plan: Blueprint, blocks: readonly Block[], ray: Ray, shift): { at: number; far: number } | null;
/** Où se poserait ce qu'on tient : le dessus d'un meuble ou le sol visé, de 1 à 6 m, jamais derrière un mur */
export function reachOf(…): Spot;
```

- [x] Tests : au milieu d'une salle, dans un mur, sur un comptoir, étage sans sol à cet endroit, carte vide ; viser à travers un mur → rien, à travers une porte ou des barreaux → oui ; viser le ciel → l'objet reste à 6 m.

### Tâche 6 : la visite en marche

`game/visit.ts` : `Visit.start(options)`, `show(plan, held, marks)`, `pose()`, `photo()`, `dispose()`. Mêmes commandes, scène et corps que le jeu ; vitres, choses à casser, armes et soins montrés ; ambiance et pas entendus. `retouch` d'abord, `Relight` ensuite ; si `retouch` dit non, la carte se recharge entière et l'on reste où l'on est, reposé sur le sol le plus proche.

- [x] Tests : ce qu'on demande au clavier et à la manette (`visit-pad`), un meuble posé sur soi, une salle défaite sous ses pieds.

### Tâche 7 : l'écran de visite

`pages/editor/visit.component.ts` : écrans 10 et 10 bis. En haut : « Au plan », « Seul / Avec 5 bots », défaire, refaire, photo, « Jouer ». À droite, ce qu'on vise et ses six actions ; on tient quelque chose : « Tourner », « Aimant », « Annuler », « Poser ». « Ajouter » et « Remplacer » ouvrent la bande de décor. À l'ordinateur et à la manette, la touche est écrite sur chaque bouton.

| | Doigt | Clavier et souris | Manette |
| --- | --- | --- | --- |
| Prendre, poser | boutons | clic | RT |
| Tourner | bouton | R, molette en tenant | X |
| Remplacer | bouton | A (Q en QWERTY) | Y |
| Copier | bouton | E | LT |
| Ajouter | bouton | F | RB |
| Supprimer | bouton | Suppr | croix bas |
| Défaire, refaire | boutons | Ctrl + Z, Ctrl + Y | croix gauche, droite |
| Lâcher, remonter au plan | boutons | P ; Échap libère la souris | Start |

- [x] Tests d'écran : rien de visé → seul « Ajouter » ; viser → six actions ; prendre, poser, défaire ; remonter → la caméra et l'étage d'avant.

### Tâche 8 : cinq bots, la photo, le retour

- `/jeu` libre, sans score ni fin, au même endroit, avec la lumière déjà calculée ; la pause et la barre du haut ramènent à la visite.
- `SavedMap.posed?: true` : la vignette a été prise à la main.
- [x] Tests : une partie libre ne s'arrête jamais ; la photo prise n'est pas remplacée en quittant ; une copie la garde.

## Fin

- [x] Suite entière, lint, build, `craft-check`, `decors --check`.
- [x] Essai dans Chrome aux deux tailles, au doigt simulé, au clavier et à la souris ; mode de secours WebGL.
- [x] `docs/editeur-de-cartes.md`, `README.md`, `backlog.md`. App installée sur le téléphone.

Reste à essayer sur de vrais appareils : la visite au doigt sur le téléphone, une vraie manette, et les sons.
