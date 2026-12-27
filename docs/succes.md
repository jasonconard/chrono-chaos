# Les succès

À la fin de chaque partie, chacun reçoit un ou deux succès selon sa façon de jouer, bots compris. Il y en a 33, plus « Figurant ». Le nom s'affiche dans le classement ; le bouton « Succès » montre les phrases.

Voir aussi : [armes](armes.md) · [personnages](personnages.md) · [maps](maps.md)

## Comment ils sont donnés

1. Pour chaque succès, on cherche le meilleur de la partie. En dessous du minimum, personne ne l'a.
2. Chacun garde ses deux succès les plus marquants, c'est-à-dire les plus loin au-dessus du minimum.
3. Qui n'est le meilleur en rien prend un succès qu'il mérite aussi : un que personne n'affiche, ou le second d'un autre.
4. S'il n'a toujours rien, il est « Figurant » : « Était là, d'après plusieurs témoins ».

Un succès n'est donc jamais donné à deux personnes, sauf « Figurant ». Les compteurs repartent de zéro à chaque partie. En ligne, l'hôte décide pour tous. À l'entraînement, il n'y en a pas.

## Tir

| Succès | Ce qui compte | Minimum | Exemple |
| --- | --- | --- | --- |
| **Œil de lynx** | Le coup au but le plus lointain | 20 m | « A fait mouche à 31 m » |
| **Sniper** | La plus grande distance moyenne de ses victimes | 12 m, avec 3 victimes | « Ses victimes tombent à 18 m en moyenne » |
| **Chapelier fou** | Le plus de coups à la tête | 3 | « 4 coups en pleine tête » |
| **Chirurgien** | La meilleure précision | 50 %, avec 10 tirs | « 62 % de tirs au but » |
| **Arrosoir** | Le plus de tirs ratés | 40, avec moins de 30 % au but | « 111 tirs, 30 touches » |
| **À sec** | Le plus de pressions sur la détente, chargeur vide | 20 | « 24 fois « clic » au lieu de « pan » » |
| **Fidèle** | Le plus de tirs avec une seule et même arme | 60 | « 83 tirs, toujours avec la même arme » |
| **Touche-à-tout** | Le plus d'armes différentes | 5 | « 6 armes différentes essayées » |

## Combat

| Succès | Ce qui compte | Minimum | Exemple |
| --- | --- | --- | --- |
| **Sanguinaire** | La plus longue série sans tomber | 3 victimes | « 5 victimes d'affilée sans tomber » |
| **Bagarreur** | Le plus de victimes au corps à corps | 2 | « 4 victimes au corps à corps » |
| **Feu d'artifice** | Le plus de victimes à l'explosif | 2 | « 3 victimes à l'explosif » |
| **Décorateur d'intérieur** | Le plus de victimes sous le lustre du château | 1 | « 2 victimes sous le lustre » |
| **Vautour** | Le plus de victimes qu'un autre venait de blesser | 2 | « A achevé 3 blessés d'un autre » |
| **Le mot de la fin** | Le coup qui donne la victoire | Partie gagnée à 10 points | « A porté le dernier coup » |
| **Rancunier** | Abattre le dernier qui l'a eu, une fois par chute | 2 | « A rendu la monnaie de sa pièce 3 fois » |
| **Miraculé** | Le plus de victimes avec moins de 10 de santé | 1 | « 2 victimes en tenant à peine debout » |
| **Tueur de roi** | Abattre qui mène seul au nombre de victimes | 2 | « A fait tomber 3 fois la tête du classement » |
| **Toréador** | Le plus de victimes dans la seconde et demie qui suit une roulade | 2 | « 3 victimes juste après une roulade » |

## Malchance

| Succès | Ce qui compte | Minimum | Exemple |
| --- | --- | --- | --- |
| **Passoire** | Le plus de coups reçus | 20 | « 41 coups encaissés » |
| **Tête de Turc** | Le plus de fois abattu par la même personne | 3 | « Abattu 4 fois par Rosa » |
| **Artificier maladroit** | Le plus de blessures par sa propre explosion | 1 | « Soufflé 2 fois par sa propre explosion » |
| **Gravité 1, moi 0** | Le plus de chutes dans le vide | 2 | « 3 chutes dans le vide, sans parachute » |
| **Feu de paille** | La vie la plus courte après un retour | 5 s au plus | « Retombé 2 s après son retour » |
| **Ami des chats** | Le plus de griffures | 1 | « 3 griffures, et pas une caresse » |

## Comportement

| Succès | Ce qui compte | Minimum | Exemple |
| --- | --- | --- | --- |
| **Peureux** | Le plus de temps à couvert (bouton « Couvert ») | 25 s | « 58 s planqué derrière un abri » |
| **Pilier de comptoir** | Le plus de temps dans le saloon, étage compris ; au château, dans la cuisine | 30 s | « 44 s passées au saloon » |
| **Perché** | Le plus de temps en hauteur : étages, balcons, toit de l'épicerie, remparts | 25 s | « 67 s à regarder les autres d'en haut » |
| **Pique-assiette** | Le plus d'armes ramassées sur des vaincus | 3 | « 5 armes prises sur des vaincus » |
| **Acrobate** | Le plus de roulades, glissades et obstacles enjambés | 8 | « 17 roulades, glissades et sauts » |
| **Marathonien** | La plus grande distance parcourue | 500 m | « 620 m parcourus » |
| **Statue** | Le moins de déplacements | Moins de 1 m par seconde en moyenne, avec 45 s en vie | « 35 m parcourus en tout et pour tout » |
| **Vandale** | Le plus d'objets et de vitres cassés | 8 | « 14 objets en miettes » |
| **Glouton** | Le plus de soins, d'armures et de bonus | 6 | « 7 soins, armures et bonus avalés » |

Les minimums ont été réglés sur des parties entre bots : à revoir après de vraies parties.

## Ajouter un succès

Dans `src/app/sim/feats.ts`, une entrée de `FEATS` donne :

- `id` et `name` : le nom ;
- `least` : le minimum ;
- `score` : ce qui compte, puis les nombres à raconter ;
- `line` : la phrase.

Si le jeu ne compte pas encore ce qu'il faut, l'ajouter à `Deeds`, puis dans `Tally` : `hear` pour un événement (tir, blessure, arme ramassée), `step` pour une durée ou une distance. Un test dans `feats.spec.ts`, puis augmenter `VERSION` dans `src/app/net/config.ts`.
