# Lecteur de musique

Cadrage demandé le 31 décembre 2026. Cadrage validé le même jour ; **maquettes à valider avant de coder.**

## Ce qu'on veut

Écouter les musiques du jeu quand on veut, et choisir celle qui accompagne les menus et chaque carte.

Aujourd'hui, huit morceaux existent, tous composés par nos soins. Chacun est imposé : un pour les menus, un par carte. Le joueur ne voit jamais leur titre et ne peut que régler le volume.

## Décidé

- **Écouter et choisir.** Sans choix, tout reste comme aujourd'hui.
- **Les huit morceaux du jeu**, pas plus pour l'instant.
- **Tous libres** dès le début.
- **Accueil et pause** : le lecteur complet depuis l'accueil, une version courte en pause.

## Hors sujet

Fichiers du joueur, listes de lecture, paroles, morceaux à gagner, musique commune à un groupe en ligne, lecture quand le jeu est en arrière-plan.

## Les morceaux

| Titre    | D'origine        | Durée |
| -------- | ---------------- | ----- |
| Néon     | Menus            | 2:04  |
| Cow-boy  | Trou-les-Mouches | 1:42  |
| Gothique | Froidecuisse     | 1:44  |
| Kurosaki | Tour Kurosaki    | 1:56  |
| Bourbon  | Bourbon Alley    | 1:24  |
| Mirage   | Planète K        | 1:29  |
| Sépulcre | Villa Sépulcre   | 1:25  |
| Karaoké  | Karaoké-chō      | 2:10  |

Les titres viennent de notre outil de composition ; ils peuvent changer avant d'être montrés. Deux morceaux composés au début, « Horloge » et « Orage », n'ont jamais servi : l'outil sait encore les produire.

## Le lecteur (`#/musique`)

```
 ‹  Musique
 ┌──────────────────────┐   ▶ Néon         Menus          2:04
 │   image de la carte  │     Cow-boy      Trou-les-…     1:42
 │                      │     Gothique     Froidecuisse   1:44
 └──────────────────────┘     Kurosaki     Tour Kurosaki  1:56
  Néon                        Bourbon      Bourbon Alley  1:24
  ━━━━━━●──────  0:52/2:04    Mirage       Planète K      1:29
     ⏮    ⏸    ⏭    🔁        Sépulcre     Villa Sépulcre 1:25
  [ Utiliser pour… ]          Karaoké      Karaoké-chō    2:10
```

- **Ouvrir** : un bouton rond sur l'accueil, à côté des réglages et du profil. Le titre du morceau en cours s'affiche à l'entrée du lecteur, pas sur l'accueil, déjà bien rempli.
- **Jouer** : un appui sur un morceau le lance. Lecture, pause, précédent, suivant, avancer dans le morceau.
- **À la fin** : le morceau suivant. Le bouton boucle le fait tourner sans fin.
- **En quittant la page** : le morceau continue dans les menus. Au lancement d'une partie, la musique de la carte prend sa place. Au retour, celle choisie pour les menus revient.
- **Utiliser pour…** : une feuille avec « Les menus » et les sept cartes ; on coche. Chaque ligne montre la musique actuelle. « Tout remettre d'origine » annule tout.
- **Volume** : la jauge « Musique » des réglages, répétée ici. À zéro, le lecteur le dit et propose de le remonter, au lieu de rester muet sans raison.

## En pause

Une ligne « Musique : Cow-boy », avec précédent et suivant. Le nouveau morceau se fait entendre tout de suite, même en pause. Le choix est gardé pour cette carte.

- **Carte bâtie dans l'éditeur** : la musique voulue par son auteur reste la règle. Un changement en pause vaut pour cette partie seulement.
- **En ligne** : chacun entend la sienne, rien n'est envoyé aux autres.
- **Horde des yōkai** : même choix que la carte ; les sons des yōkai passent toujours devant.

## Comment c'est bâti

- `src/app/audio/tunes.ts` : la liste (titre, fichier, carte, durée) et la règle « quel morceau pour quel endroit », en TypeScript pur, testés. Elle remplace la liste cachée dans `game/shooting.ts`.
- `src/app/audio/music.ts` : apprend à avancer dans le morceau, à dire où il en est, à signaler la fin et à changer de morceau en fondu. Un seul morceau en mémoire à la fois.
- `src/app/shared/menu-music.ts` : joue le morceau demandé au lieu de « Néon » d'office.
- Choix gardés avec les réglages (`game/settings.ts`). Un choix illisible retombe sur l'origine.
- Pages : `src/app/pages/music/`, et une ligne dans `hud/pause-menu.component.ts`.
- Rien ne change en ligne : pas de nouvelle `VERSION`. Rien à télécharger en plus : ce sont les mêmes fichiers, chargés à la demande.

## Contrôles

Tactile (48 px au moins, à vérifier à 827 × 374), clavier et manette. À la manette : la croix parcourt la liste, A joue, B revient ; la jauge se règle comme celles des réglages.

## Étapes

- [x] 1. Maquettes : le lecteur, la feuille « Utiliser pour… », la ligne en pause, le bouton de l'accueil. Dessinées dans `design/mobile-arcade-fps.pen`, page « Chrono Chaos, lecteur de musique ». Validées le 31 décembre 2026.
- [x] 2. Le lecteur et le bouton de l'accueil.
- [x] 3. Choisir pour les menus et chaque carte, puis la ligne en pause.

## À vérifier sur appareil

- Changer de morceau en pleine partie sur le téléphone : pas d'à-coup (décoder un morceau prend un instant).
- iPhone et iPad : le son repart bien après un verrouillage de l'écran.
