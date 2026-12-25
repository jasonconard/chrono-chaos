# Éditeur de cartes, étape 4A : partager

**But :** jouer en ligne sur sa carte, l'envoyer en fichier, garder celle d'un ami.

**Cadrage :** [l'éditeur de cartes](../editeur-de-cartes.md), « Garder et partager ». Maquettes 12 (« Mes cartes ») et 14 (« Partager »), validées. La carte au hasard est l'étape 4B.

**Réponses de Jason, 25 décembre :** le partage d'abord, le hasard ensuite ; on garde la carte d'un ami par un bouton en fin de partie, et aussi dans le salon ; en ligne, « Chacun pour soi » seulement, les autres modes feront un chantier à part.

## Comment

- **Un colis**, le même en ligne et en fichier : le plan, la photo, l'auteur. Il est relu et vérifié avant de toucher à quoi que ce soit.
- **En ligne**, l'hôte envoie le colis à chacun dès qu'il a choisi sa carte, par la voie sûre et ordonnée : la partie ne peut pas partir avant lui. Chaque appareil bâtit la carte lui-même.
- **En fichier** : `Le Bar du Ravin.chrono`, du JSON compressé. Aucune dépendance de plus : le navigateur sait compresser, et `FeelPlugin.java` passe déjà un texte à une autre app.

## Contraintes

- Rien sur un serveur : ni code court, ni galerie.
- Un colis reçu pèse au plus 512 Ko, et 4 Mo une fois décompressé ; on s'arrête en route au-delà. Le plan passe par `readBlueprint`, la photo par `isPortrait`, les noms par `cleanName`.
- Clavier, tactile et manette ; cibles de 48 px ; 827 × 374 et 1440 × 810.
- `VERSION` (`net/config.ts`) augmente une fois.
- `src/app/craft/` et `src/app/sim/` ne changent pas.

## À surveiller

1. Un fichier d'une autre app, abîmé, trop gros, ou d'une version plus récente : un message clair, rien d'enregistré.
2. La même carte reçue deux fois : une seule dans la liste. Une carte du même auteur qui a changé depuis s'ajoute à côté, sans remplacer.
3. L'hôte change de carte pendant que l'ancienne part encore, ou un invité arrive en retard : chacun joue sur la bonne.
4. L'hôte supprime ou modifie sa carte pendant le salon : la partie part avec une carte entière.
5. Un fichier ouvert pendant une partie : la partie continue, la carte attend « Mes cartes ».

## Tâche 1 : le colis et l'auteur

`src/app/game/parcel.ts`, `src/app/game/my-name.ts`, `src/app/game/map-shelf.ts`, l'enregistrement de l'éditeur.

```ts
/** Une carte telle qu'elle voyage */
export interface Parcel {
  /** Son identité chez son auteur : reconnaît une carte déjà gardée */
  readonly key: string;
  readonly by: string;
  /** L'auteur de la carte dont elle vient */
  readonly after?: string;
  readonly plan: Blueprint;
  readonly photo: string;
}
export const parcelOf: (map: Playable, me: string) => Parcel;
export const readParcel: (value: unknown) => Parcel | null;
export const pack: (parcel: Parcel) => Promise<Uint8Array>;
export const unpack: (bytes: Uint8Array) => Promise<Parcel | null>;
/** La range, ou retrouve celle qu'on a déjà ; nulle si l'appareil refuse */
export const keepParcel: (shelf: Shelf, parcel: Parcel) => Promise<SavedMap | null>;
/** Celle qu'on a déjà parmi celles-ci ; nulle sinon */
export const keptOf: (maps: readonly SavedMap[], parcel: Parcel) => SavedMap | null;
/** « Une carte de Max », « D'après une carte de Max » ; vide pour les siennes */
export const creditOf: (map: SavedMap) => string;

// SavedMap gagne :
readonly origin?: { key: string; by: string; after?: string; changed: boolean };
```

Une carte reçue et jamais touchée repart au nom de son auteur. Modifiée, elle est à moi, « d'après une carte de » lui. « Dupliquer » garde l'origine.

- [x] Tests : aller-retour d'un colis ; chaque refus de la liste « À surveiller » ; une carte modifiée change d'auteur ; reçue deux fois, gardée une fois.
- [x] Commit « Une carte voyage avec le nom de son auteur ».

## Tâche 2 : en ligne

`src/app/net/map-mail.ts` (nouveau), `net/plan.ts`, `net/online.service.ts`, `pages/arcade`, `pages/online`, `pages/play`, `game/game-runtime.ts`, `hud/match-over.component.ts`.

```ts
/** Envoie un colis par morceaux de 16 Ko, une seule fois par invité tant qu'il ne change pas */
export class MapMail {
  constructor(link: Pick<Link, "send">);
  send(stamp: number, parts: readonly string[]): void; // ["map", stamp, rang, total, texte]
}
/** Rassemble les morceaux reçus ; nul tant qu'il en manque, ou si le colis est refusé */
export class MapBox {
  take(message: readonly unknown[]): Promise<Parcel | null>;
  /** Le colis de ce numéro, une fois arrivé et relu */
  find(stamp: number): Promise<Parcel | null>;
}
// Setup, Table et Plan gagnent la carte créée ; Party gagne `parcel: Parcel | null`
```

- L'Arcade du salon montre les cartes de l'appareil, comme hors ligne. Une carte sans aucun sol reste grisée.
- La ligne « Carte » du salon dit « Le Bar du Ravin, de Max », avec sa photo, chez tous.
- L'hôte complète la carte (`fillPoints`) avant de l'envoyer : tous partent du même plan.
- `#/en-ligne?creer=oui` ouvre le salon tout de suite : c'est là que mène « Créer la partie » de l'écran « Partager ».
- « Garder cette carte » : dans le salon et sur l'écran des scores, pour une carte qu'on n'a pas. Puis « Dans vos cartes ».
- Un invité qui n'a pas reçu une carte lisible quitte le salon avec un message, pas la partie des autres.
- [x] Tests, avec `Airwaves` : morceaux mélangés à d'autres messages ; changement de carte en cours d'envoi ; invité tardif ; lancement aussitôt après le choix ; morceaux faux, trop nombreux ou jamais finis ; une partie entière sur une carte créée, portes et eau comprises.
- [x] Commit « En ligne : jouer sur sa carte, et garder celle d'un ami ».

## Tâche 3 : « Partager » et « Mes cartes »

`src/app/pages/maps/share-map.component.ts` (nouveau, `#/cartes/partager?id=…`), `pages/maps/received-map.component.ts` (nouveau, `#/cartes/recue`), `maps.component`, `src/app/shared/share.ts`.

- « Mes cartes » : « Ouvrir un fichier » en haut, « Partager » en bas, et l'auteur sous le nom quand ce n'est pas soi.
- « Partager » : la photo, le nom, les modes, et sa signature, qu'on peut changer. Puis « Créer la partie », « Envoyer », « Photo », et ce que dira une copie.
- « Carte reçue » : la photo, l'auteur, les modes ; « Garder », « Jouer », ou retour. « Jouer » la garde d'abord.
- `shareFile(name, bytes)` : l'app Android, sinon le partage du système s'il accepte ce fichier, sinon un téléchargement.
- [x] Tests : les deux écrans, le nom du fichier (accents gardés, `/` et `:` ôtés), chaque voie de partage.
- [x] Commit « Partager une carte en fichier ».

## Tâche 4 : l'app Android

`FeelPlugin.java`, `AndroidManifest.xml`, `src/app/shared/native-feel.ts`.

- `shareFile(name, base64)` écrit dans le cache, puis ouvre le choix d'une app. Seul le dossier `cartes/` du cache est partagé.
- Toucher un `.chrono` dans WhatsApp, un e-mail ou les fichiers propose « Chrono Chaos ». Le jeu lit au plus 512 Ko, puis ouvre « Carte reçue » ; pendant une partie, il attend le retour au menu.
- [x] Essayé dans un émulateur Android 16 : envoyer, ouvrir un fichier jeu fermé, jeu ouvert et en pleine partie, fichier trop gros.
- [ ] Pareil sur le téléphone, par WhatsApp.
- [x] Commit « Android : envoyer et ouvrir une carte ».

## Tâche 5 : l'ensemble

- [x] Deux pages de navigateur dans le même salon, sur une carte créée avec relief et eau : choix, réception, partie, scores, « Garder », puis rejouer seul (réseau non coupé).
- [x] Suite complète, lint, build, budget du menu (100 Ko) ; cadrage, `README.md` et `backlog.md` ; APK sur le téléphone.
- [ ] À essayer par Jason : entre le téléphone et l'ordinateur, puis par WhatsApp.
