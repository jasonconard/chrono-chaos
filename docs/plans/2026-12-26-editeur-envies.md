# Éditeur de cartes, étape 7 : défis, démontage, pancartes, figurants

**But :** poser un défi sur sa carte et y laisser un score à battre ; ouvrir un bâtiment de la ville pour le modifier ; écrire sur des pancartes ; peupler la carte de gens et de bêtes.

**Cadrage :** [l'éditeur de cartes](../editeur-de-cartes.md), « Décidé pour la suite ». Maquette : 15 « Démonter ». Les autres écrans n'en ont pas : ils reprennent ceux de l'onglet « Jeu » et de la fin d'une épreuve.

## Le format

```ts
// craft/blueprint.ts
interface Blueprint {
  readonly quest?: Quest;
  /** Les anneaux dans l'ordre, ou les cartons ; rien pour les autres */
  readonly marks?: readonly Place[];
}
/** Course, stand de tir, casse-tout, survie */
const QUESTS = ["race", "range", "smash", "siege"] as const;
interface Quest {
  readonly kind: (typeof QUESTS)[number];
  /** Le temps du casse-tout (s) */
  readonly time?: number;
}
interface Thing { readonly text?: string } // ce qui est écrit sur une pancarte
```

- **Un défi par carte.** Pour en faire deux, on duplique la carte.
- **Un figurant est un objet** : `piece: "vie/corbeau"`, `piece: "vie/lucienne"`. Il se pose, se tourne, se copie et se vise comme un meuble.
- Tout se vérifie à la lecture (`craft/read.ts`). `VERSION` passe à 57.

## Défis

| Défi | Ce qu'on pose | Score à battre |
| --- | --- | --- |
| Course | 2 à 30 anneaux, dans l'ordre | Le temps |
| Tir aux cibles | 6 à 24 cartons, vus depuis le départ, à 25 m au plus | Les points, en 1 minute |
| Casse-tout | Rien : tout ce qui se casse sur la carte, 3 objets au moins | Les points, en 1 à 5 minutes |
| Survie | Rien : la horde, une seule vie | Le temps tenu |

- On part de **« Votre départ »**, le premier de l'onglet « Jeu », tourné vers le premier anneau ou vers les cartons.
- Tout est imposé sauf le personnage : les armes conseillées par la carte, des bots de niveau normal. Un score vaut le même pour tous.
- Moteur : celui de la Ligue (`sim/drill.ts`), sans rien y changer d'autre que ses points.
- **Le score** est gardé à côté de la carte, avec l'empreinte du plan : modifier la carte l'efface. Le fichier l'emporte : « Battez Max : 0:42 ». En ligne, il voyage mais ne se joue pas.
- La course et la survie n'ont pas de temps limite : le chrono monte.
- **Médailles**, d'après le score reçu : or en le battant, argent à moins de 25 %, bronze en finissant la course ou à la moitié du score ailleurs. Sur sa propre carte, pas de médaille : on fait le score.
- **Où** : un septième onglet, « Défi » ; un bouton « Défi » dans « Mes cartes », « Carte reçue » et l'éditeur ; le score à battre dans « Partager ».
- **Contrôle** : anneau hors d'atteinte, cartons qu'on ne voit pas, rien à casser.

## Démonter

- Barre d'un bâtiment choisi : « Démonter », avec l'icône du marteau. On voit d'abord les salles qu'il deviendrait et ce qui change (« La fausse façade devient un muret »), puis « Démonter » ou « Annuler ». Défaire ramène le bâtiment.
- Les huit bâtiments de la ville sont décrits en salles et en escaliers dans `craft/dismantle.ts`, dans leur emprise, avec les mêmes portes. Leurs meubles gardent leur place ; ce qui n'y tient plus glisse à côté, ou s'en va avec un avertissement.

## Pancartes

- Une pancarte plantée et une plaque à accrocher, par univers. 40 caractères, sur trois lignes au plus. 24 par carte.
- Le texte se peint dans une seule image pour toute la carte : un appel de dessin de plus, et aucun sans pancarte.

## Figurants

- **Bêtes** : poule, corbeau, pigeon, chat, chien, rat. **Gens** : ceux du jeu qui ne sont pas à débloquer, chacun avec son geste.
- Sur place, sans se battre. Un tir proche les fait réagir : on s'envole, on se baisse.
- Les balles les traversent. On ne marche pas à travers les gens.
- 8 personnes et 24 bêtes au plus ; la jauge les compte.
- Fait : `craft/extras.ts`, `craft/startle.ts`, `craft/flyway.ts`, `render/extras/`, `game/extras-show.ts`, `design/kit/vie.py` ; carte d'essai `vie`.
- Pas dans les cartes au hasard.

## Contraintes

- `src/app/craft/` et `sim/` restent purs et déterministes. Une carte sans rien de neuf garde son image, son poids et son empreinte.
- 100 appels de dessin, 400 000 triangles.
- 827 × 374 et 1440 × 810 ; doigt, souris, clavier, manette ; cibles de 48 px.
- Une carte d'une version plus récente, ou abîmée, ne fait rien planter.

## À surveiller

1. Une carte dont on efface le premier départ, ou tous les anneaux, après avoir fait un score.
2. Un score reçu impossible (0:00, un milliard de points, un texte) : ignoré, la carte s'ouvre quand même.
3. Un défi lancé en ligne, ou sur une carte jamais enregistrée.
4. Démonter à côté d'une autre salle, sur un plateau, ou quand la jauge est presque pleine.
5. Un texte de pancarte avec des retours à la ligne, des émojis, un mot trop long.
6. Un tir en rafale près de huit figurants : ni saccade, ni animation qui repart sans cesse.

## Tâches

- [x] **1. Le format et les défis, sans écran** : `blueprint.ts`, `read.ts`, `craft/quests.ts` (`questOf(plan) → DrillPlan | null`, défauts), `game/map-quests.ts` (règles, buts, médailles, score gardé), `parcel.ts`, `map-shelf.ts`.
- [x] **2. Les défis à l'écran** : onglet, repères numérotés, contrôle, partie, fin de partie, « Mes cartes », « Partager », « Carte reçue ».
- [x] **3. Démonter** : `craft/dismantle.ts`, `craft/house-plans.ts`, `craft/refurnish.ts`.
- [x] **4. Pancartes** : `craft/placards.ts`, `render/signs-view.ts`, `design/kit/pancartes.py`.
- [x] **5. Figurants.**
- [x] **6. Ensemble** : carte d'essai `vie`, suite complète, lint, build, docs, APK. Les cartes à défi d'essai ne sont pas dans le jeu.
