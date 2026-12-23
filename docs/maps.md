# Les maps

Deux lieux : une ville de western pour les parties, une salle pour l'entraînement.

Voir aussi : [armes](armes.md) · [personnages](personnages.md) · [succès](succes.md)

## La ville de western

![La ville vue du ciel](images/ville.webp)

- **Taille :** 56 × 36 m, pour 8 combattants.
- **Partie :** chacun pour soi, premier à 10 points, ou le meilleur au bout de 3 minutes.
- **Nom :** « Trou-les-Mouches » sur le portique, encore à confirmer.
- **Code :** `src/app/sim/town.ts`.

![Plan de la ville](images/plan-ville.svg)

Une large rue d'ouest en est, une rangée de bâtiments de chaque côté, et une ruelle derrière chaque rangée pour contourner.

### Où sont les armes

Les numéros sont ceux du plan. « 2ᵉ du set » : la deuxième des cinq armes choisies.

| N° | Endroit | Arme | Avec le set de départ |
| --- | --- | --- | --- |
| 1 | Saloon, derrière le comptoir | 2ᵉ du set | Revolvers |
| 2 | Plateforme du château d'eau | 3ᵉ | Arc |
| 3 | Barbier | 4ᵉ | Lance-pierre |
| 4 | Toit de l'épicerie | 5ᵉ | Fusil à pompe |
| 5 | Banque, dans la chambre forte | 2ᵉ | Revolvers |
| 6 | Shérif, dans la cellule | 3ᵉ | Arc |
| 7 | Hôtel, chambre à l'étage, près du balcon | 4ᵉ | Lance-pierre |

### Où sont les soins et les armures

Sur le plan : croix vertes et carrés bleus. Chacun revient 20 s après avoir été pris. Qui n'en a pas besoin le laisse sur place.

| Kit | Effet | Endroits |
| --- | --- | --- |
| Soin | +50 de santé | Milieu de la rue, grange, église, hôtel (en bas), ruelle au nord-est |
| Armure | Encaisse 50 points, sauf à la tête ; perdue en mourant | Forge, ruelle entre le saloon et la banque, bout de la rue à l'est |

### Côté nord

| | Bâtiment | À savoir |
| --- | --- | --- |
| <img src="images/epicerie.webp" width="260" alt="Épicerie"> | **Épicerie** | En adobe, et pleine : on n'y entre pas. Une rampe mène au toit-terrasse, d'où l'on voit la rue. |
| <img src="images/saloon.webp" width="260" alt="Saloon"> | **Saloon « Au Cactus Borgne »** | Le cœur de la ville. Quatre entrées et deux fenêtres en bas ; salle de jeu, chambre et balcon en haut. On monte par la salle ou par la ruelle. |
| <img src="images/banque.webp" width="260" alt="Banque"> | **Banque** | Trois portes, un guichet pour s'abriter, la chambre forte au fond. |
| <img src="images/eglise.webp" width="260" alt="Église"> | **Église** | Une allée entre les bancs, trois portes. À côté, le cimetière et ses tombes pour s'accroupir. |
| <img src="images/barbier.webp" width="260" alt="Barbier"> | **Barbier** | « Dents arrachées sans supplément ». Petit, trois portes. |

### Côté sud

| | Bâtiment | À savoir |
| --- | --- | --- |
| <img src="images/grange.webp" width="260" alt="Grange"> | **Grange** | Un grand portail, deux portes, des bottes de foin pour se cacher. |
| <img src="images/sherif.webp" width="260" alt="Shérif"> | **Shérif** | En moellons, trois portes, une cellule au fond. |
| <img src="images/forge.webp" width="260" alt="Forge"> | **Forge** | Ouverte sur la rue, avec son foyer et son enclume. |
| <img src="images/hotel.webp" width="260" alt="Hôtel"> | **Hôtel des Punaises** | Réception en bas, deux chambres et un balcon en haut. On monte par l'escalier du fond ou par la ruelle. |
| | **Château d'eau** | Une plateforme à 2 m, à laquelle on accède par une rampe. |

### Dans la rue

D'ouest en est : le wagon (on y grimpe par le sud), le puits et l'abreuvoir, la diligence, le kiosque où l'on monte, la charrette et des caisses. Tonneaux et cactus servent aussi d'abris.

### Autour

Une clôture ferme l'arène : elle arrête les joueurs, pas les balles. Au-delà, un désert, la voie ferrée, une ferme, une mine et un village, seulement pour le décor.

Sons d'ambiance : vent, piano du saloon, rafales, portes, bois qui craque, cloche, train, cheval à la ferme, corbeau, brouhaha du saloon, enseigne de l'épicerie.

## La salle d'entraînement

![Plan de la salle d'entraînement](images/plan-entrainement.svg)

- **Taille :** 24 × 18 m, sans adversaire.
- **Cibles :** cinq, dont deux qui se déplacent. La mouche compte double. Une cible abattue se relève après 2,5 s.
- **Munitions :** la réserve ne baisse pas.
- **Code :** `src/app/sim/room.ts`.

| N° | Endroit | Arme |
| --- | --- | --- |
| 1 | Au milieu, à découvert | 2ᵉ du set |
| 2 | En haut des caisses, en sautant | 3ᵉ |
| 3 | Sur la plateforme, en haut de la rampe | 4ᵉ |
| 4 | Derrière la caisse, à droite du départ | 5ᵉ |

## Modifier ou ajouter une map

- Une map est une liste de blocs : le décor et les collisions lisent les mêmes.
- Murs de 35 cm au moins, passages de 1,5 m au moins, sinon les bots s'y coincent.
- Dans la ville, `design/town/buildings.py` a les mêmes mesures : changer une porte se fait dans les deux, puis `node tools/town-blocks.mjs`.
- `src/app/sim/town.spec.ts` vérifie que tout est relié et que les départs ne se voient pas.
- Augmenter `VERSION` dans `src/app/net/config.ts`.
