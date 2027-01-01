# Menus et jeu en ligne au casque

Demandé le 1er janvier 2027, fait dans la nuit sans maquettes à valider : les choix ci-dessous sont à confirmer.

## Ce qu'on voit

1. **Accueil du jeu**, dans le navigateur d'un casque : « Jouer en VR ».
2. **Antichambre** : un panneau devant soi, à 1,8 m. On vise avec une manette, on presse la gâchette. B revient en arrière.
3. **Jouer** : carte, mode, adversaires, difficulté, armes, personnage. Les choix sont ceux des autres écrans.
4. **En ligne** : créer une partie et donner son code, ou taper celui d'un ami. Au salon, l'hôte règle et lance ; un invité propose une carte ou un mode.
5. **En partie** : Y ouvre le menu. Seul, le jeu s'arrête ; en ligne, il continue.
6. **À la fin** : le classement, rejouer, ou retourner au menu ou au salon.

## Choix faits

- Tous les modes sont proposés, Horde comprise.
- Neuf adversaires par défaut en solo, réglables de un à onze (neuf à Trou-les-Mouches, à Froidecuisse, sur une carte au hasard et dans la Horde), un par point de départ (`packed`, `src/app/sim/maps.ts`) : ce nombre est propre au casque. En ligne, toujours huit combattants.
- Une partie en solo au casque compte dans le profil, comme à l'écran.
- Ses propres gouttes de sang ne s'affichent pas : elles passaient énormes devant les yeux.
- Éliminé pour de bon, on reste sur place, l'image assombrie, au lieu de suivre les autres : une caméra qui bouge seule donne la nausée.
- Casque posé en ligne : les autres sont prévenus quand l'hôte s'absente.

## Pas fait

Les cartes inventées au hasard et le handicap, qui restent aux autres écrans. Le créateur de personnage, la Ligue et les défis, ses propres cartes en solo, le radar, la tourelle et les écrans de surveillance ont suivi le même jour (README, « Casque VR »).

## À vérifier sur le Quest 3

- Lisibilité et taille du panneau, distance, précision du rayon.
- Durée des chargements d'une carte à l'autre, et ce que le casque montre pendant ce temps.
- Fluidité en ligne, à huit.
- Plusieurs parties de suite, sans ralentir.
- Une vraie partie à deux appareils.
