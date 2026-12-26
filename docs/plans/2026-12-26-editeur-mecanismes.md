# Éditeur de cartes, étape 5 : les mécanismes

**But :** poser des boutons, des portes, des plateformes, des téléporteurs, des tremplins, des ordinateurs et des pièges, les relier d'un fil, et que tout le monde s'en serve : joueurs, robots, invités en ligne.

**Cadrage :** [l'éditeur de cartes](../editeur-de-cartes.md), « Décidé pour la suite ». Maquette 9, « Relier un mécanisme ».

## Règle générale

Un déclencheur (bouton, cible, dalle) et ce qu'il commande sont reliés par un **fil**, sans aucun réglage.

- **Sans fil**, un mécanisme marche tout seul : une porte s'ouvre à la main, une plateforme va et vient, un téléporteur et un tremplin sont allumés.
- **Avec un fil**, il attend son déclencheur : porte fermée, plateforme à quai, téléporteur et tremplin éteints, piège armé. Seules les lampes font l'inverse : allumées au départ, le déclencheur les éteint.
- **Bouton et cible basculent** à chaque fois ; deux boutons sur la même porte font un va-et-vient. **Une dalle** commande tant qu'on est dessus, et 3 s de plus.

| Mécanisme | Où | Ce qu'il fait |
| --- | --- | --- |
| Bouton | Sur un mur, à 1,25 m | Le bouton d'action, à 1,6 m et en face |
| Cible | Sur un mur, à 2,1 m | Un tir, une flèche, un coup de lame |
| Dalle | Au sol, 1 × 1 m | S'enfonce sous n'importe quel combattant |
| Porte | Dans une porte ou une arche | Pleine : arrête les corps, les balles, les regards. Monte dans son linteau |
| Herse | Pareil | Des barreaux : on tire et on voit à travers |
| Passage secret | Pareil | Pareil qu'une porte, déguisée en étagère ; sans fil, il se referme après 5 s |
| Plateforme | Au sol, 2 × 2 m, et son arrivée | Va d'un point à l'autre à 2 m/s, s'arrête 1,5 s ; gênée, elle repart en sens inverse |
| Téléporteur | Deux bouts au sol | On garde son élan ; il faut en sortir pour repartir |
| Tremplin | Au sol, et le point d'arrivée | Un vol dont on ne dévie pas ; l'arc est rouge s'il touche un mur |
| Ordinateur, caméras | Contre un mur ; 1 à 3 caméras reliées | Assis et sans défense, on tire depuis la caméra, puis la suivante |
| Tourelle, lustre, plafond piégé | Un seul de chaque par carte | Ceux de la tour, du château et de la villa |

## Comment

**Données.** `Blueprint.gadgets` et `Blueprint.wires`. Un mécanisme a un `id` que les fils citent : ajouter, retirer, copier ou déplacer une salle ne casse jamais un fil. Les fichiers restent en version 1 : une version plus ancienne du jeu ignore ces deux listes.

**Règles.** `sim/works.ts` tient l'état : `world.works`. Une porte ou une plateforme est un vrai bloc de `room.blocks`, dont `min` et `max` changent ; `Block.sweep` dit tout l'espace qu'il parcourt, et les rangements par carreaux (`nearby`, `tiles`) s'en servent. Corps, balles, flèches, explosions et regards des robots les voient donc sans une ligne de plus. Chaque partie a ses propres blocs mobiles.

**Robots.** `Nav` reçoit des liens (téléporteur, tremplin, plateforme) et des passages gardés (portes), dont l'état est lu au moment de chercher un chemin.

**Réseau.** L'hôte décide des déclencheurs et des départs de plateformes ; l'invité téléporte et propulse son propre corps. `VERSION` 55.

```ts
// src/app/craft/blueprint.ts
export type GadgetKind =
  | "button" | "target" | "plate"
  | "door" | "gate" | "secret" | "platform" | "portal" | "spring"
  | "turret" | "lustre" | "ceiling"
  | "computer" | "camera";
export interface Gadget extends Place {
  readonly id: number;
  readonly kind: GadgetKind;
  readonly to?: Side;
  readonly end?: Place & { readonly to?: Side };
}
export type Wire = { readonly from: number; readonly to: number } | { readonly from: number; readonly lamps: 1 | 2 | 3 };

// src/app/craft/works.ts
export function worksOf(plan: Blueprint, lattice: Lattice): WorksSpec | undefined;
```

## Contraintes

- `src/app/sim/` et `src/app/craft/` : ni Angular, ni Three, ni hasard, ni horloge. Tests d'abord.
- 40 mécanismes et 80 fils au plus. Un seul maillage par sorte de pièce : 12 appels de dessin au plus pour tous les mécanismes d'une carte.
- Chaque geste de l'éditeur marche au doigt, à la souris, au clavier et à la manette ; 827 × 374 et 1440 × 810.
- Sons synthétiques, pas de crédits PixelLab ni ElevenLabs.

## À surveiller

1. Quelqu'un sous une porte qui se ferme, ou entre une plateforme et un plafond : elle repart, personne n'est coincé ni ne traverse un mur.
2. Une salle déplacée, copiée ou supprimée avec ses mécanismes : pas de fil vers rien, pas deux fois le même `id`.
3. Une carte abîmée ou reçue d'un autre : un fil vers un mécanisme inconnu s'en va, la carte reste lisible.
4. Une porte commandée par un bouton hors d'atteinte : les robots ne s'acharnent pas devant.
5. Un invité avec 150 ms de retard sur une plateforme : il ne tombe pas à travers.

## Tâche 1 : les interfaces

`blueprint.ts`, `sim/works.ts` (types), `craft/works.ts` (`worksOf`), `Room.works`, `World.works`.

- [x] Types, et une carte d'essai avec chaque mécanisme (`craft/sample-works.ts`, `essai=ressorts`).

## Tâche 2 : les règles

`sim/works.ts`, `sim/movers.ts`, `sim/leaps.ts` (téléporteurs et tremplins), `sim/world.ts`, `sim/nearby.ts`, `sim/tiles.ts`.

- [x] Bouton, cible et dalle : portée, bascule, 3 s de plus, deux boutons en va-et-vient.
- [x] Porte : arrête corps et balles, se rouvre sur quelqu'un ; herse : laisse passer les balles ; passage secret : se referme.
- [x] Plateforme : porte ses passagers, à plat et en montée ; repart en sens inverse si quelqu'un gêne ; n'écrase personne au plafond.
- [x] Téléporteur : élan et regard tournés, pas d'aller-retour en boucle. Tremplin : on arrive à moins de 30 cm du point, à gravité normale et faible.
- [x] `restart` remet tout au départ.

## Tâche 3 : les robots

`sim/nav.ts`, `sim/bot.ts`.

- [x] Ils prennent téléporteurs, tremplins et plateformes qui vont et viennent ; ouvrent les portes ; vont parfois appuyer sur un bouton, marcher sur une dalle, tirer sur une cible.
- [x] Une porte commandée fermée est un mur pour leurs chemins.

## Tâche 4 : en ligne

`sim/wire.ts`, `net/host-play.ts`, `net/guest-play.ts`, `net/config.ts`.

- [x] Un invité appuie, tire sur une cible, marche sur une dalle : l'hôte le voit, tout le monde aussi. Plateformes au même endroit à 20 cm près avec 150 ms de retard.

## Tâche 5 : les lampes

`craft/lamps.ts`, `craft/bake.ts`, `craft/weld.ts`, `render/craft-view.ts`.

- [x] Trois circuits commandés, en plus des lampes toujours allumées.

## Tâche 6 : les images et les sons

`render/works-view.ts`, `render/works/` (une pièce par fichier), `audio/sounds.ts`, `game/shooting.ts`, `game/game-runtime.ts` (l'invite du bouton d'action).

- [x] Bois de western pour la ville, acier pour la tour, la même lueur cyan partout.
- [x] Dans la maquette de l'éditeur et dans la visite, au repos.

## Tâche 7 : l'éditeur

`craft/gadgets.ts` (poser, déplacer, retirer, relier), `craft/read.ts`, `craft/contents.ts`, `craft/stamp.ts`, `craft/check.ts`, `craft/repair.ts`, `pages/editor/` (l'onglet « Mécanismes », les repères, les fils, le point d'arrivée).

- [x] « Tirez un fil vers… », au doigt, à la souris, au clavier et à la manette.
- [x] Contrôle : un déclencheur sans fil, un arc ou un trajet qui touche un mur, un mécanisme qui a perdu son mur ou sa porte.

## Tâche 8 : les surprises déjà codées

- [x] Tourelle, lustre et plafond piégé, à poser et à relier. (La tempête et la gravité faible sont déjà dans les réglages de la carte.)

## Tâche 9 : l'ordinateur et ses caméras

- [x] S'asseoir, tirer, changer de caméra, surchauffe ; une caméra se casse d'un tir et revient après 30 s ; hors service en ligne.

## Tâche 10 : dans les cartes au hasard

- [x] Un ou deux mécanismes par carte, toujours utiles : raccourci, étage, lumière d'une salle.
- [x] Contrôle complet, docs, essais au doigt et à la souris.

## Ce qui a changé en route

- **Les robots ne s'assoient pas à l'ordinateur** : immobiles et sans défense, ils n'auraient fait que des cibles. Ils ne visent pas non plus les caméras, mais se servent de tout le reste.
- **Un plafond piégé sans issue** s'arrête d'un tir sur sa poulie ; les robots enfermés le savent.
- **Un lustre** tombe d'un tir dans sa chaîne, même sans fil.
- **Au hasard**, un mécanisme n'est gardé que si la carte reste sans défaut avec lui ; une lampe, une porte, un raccourci ou un accès à l'étage, tirés à parts égales.

Mesures sur l'ordinateur : la carte des Ressorts, avec 20 mécanismes, tient en 52 appels de dessin et se charge en une seconde. 70 cartes au hasard de 40 m : aucune sans mécanisme, aucune en défaut ; un tiers du temps de tirage leur est consacré. Cinq d'entre elles et la carte des Ressorts jouées par des robots seuls : aucun coincé plus de 6 s.
