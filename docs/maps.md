# Les maps

Trois lieux : une ville de western et un château pour les parties, une salle pour l'entraînement. La carte se choisit dans « Perso, armes, carte », ou au hasard ; en ligne, l'hôte choisit pour tous.

Voir aussi : [armes](armes.md) · [personnages](personnages.md) · [succès](succes.md)

Dans les deux cartes, les balustrades et les rampes à barreaux arrêtent les joueurs, mais pas les balles, les flèches ni les explosions : on ne s'y cache pas. Les parapets en pierre, eux, protègent.

## La ville de western

![La ville vue du ciel](images/ville.webp)

- **Taille :** 56 × 36 m, pour 8 combattants.
- **Partie :** chacun pour soi, premier à 10 points, ou le meilleur au bout de 3 minutes.
- **Nom :** « Trou-les-Mouches », écrit sur le portique.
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
| <img src="images/saloon.webp" width="260" alt="Saloon"> | **Saloon « Au Cactus Borgne »** | Le cœur de la ville. Quatre entrées et deux fenêtres en bas ; salle de jeu, chambre et balcon en haut. On monte par la salle ou par la ruelle. À l'étage, côté est, une porte donne sur la planche des voleurs. |
| <img src="images/banque.webp" width="260" alt="Banque"> | **Banque** | Trois portes, un guichet pour s'abriter, la chambre forte au fond. Sur le toit, on tourne autour du dôme. |
| <img src="images/eglise.webp" width="260" alt="Église"> | **Église** | Une allée entre les bancs, trois portes. À côté, le cimetière et ses tombes pour s'accroupir. |
| <img src="images/barbier.webp" width="260" alt="Barbier"> | **Barbier** | « Dents arrachées sans supplément ». Petit, trois portes. |

### La planche des voleurs

Des planches mal assorties et un volet cloué par-dessus, posés au-dessus de la ruelle : elles relient l'étage du saloon au toit de la banque.

- **Taille :** 1,60 m de large, 3,40 m de vide à franchir. Elle monte de 3,80 m à 4,50 m, en marchant, sans sauter.
- **Dessous :** la ruelle reste libre, avec plus de 3 m de hauteur. Il n'y a pas de rambarde : on peut tomber, sans se blesser.
- **Sur le toit :** on n'y monte que par la planche, mais on en redescend de trois côtés en sautant le parapet. Le fronton cache la rue juste devant, et les fenêtres du saloon donnent sur le toit : pas un bon endroit pour camper.
- **Bots :** ils savent la traverser et sauter le parapet. Ils y vont pour déloger quelqu'un, presque jamais d'eux-mêmes : aucune arme ni aucun soin ne les y attire.

### Côté sud

| | Bâtiment | À savoir |
| --- | --- | --- |
| <img src="images/grange.webp" width="260" alt="Grange"> | **Grange** | Un grand portail, deux portes, des bottes de foin pour se cacher. |
| <img src="images/sherif.webp" width="260" alt="Shérif"> | **Shérif** | En moellons, trois portes, une cellule au fond. |
| <img src="images/forge.webp" width="260" alt="Forge"> | **Forge** | Ouverte sur la rue, avec son foyer et son enclume. |
| <img src="images/hotel.webp" width="260" alt="Hôtel"> | **Hôtel des Punaises** | Réception en bas, deux chambres et un balcon en haut. On monte par l'escalier du fond ou par la ruelle. |
| | **Château d'eau** | Une plateforme à 2 m, à laquelle on accède par une rampe. |

### Les vitres

35 fenêtres ont une vraie vitre : on voit à travers, une balle ou une flèche la traverse sans être arrêtée ni affaiblie, et elle éclate au premier tir, à une explosion proche, ou quand quelqu'un saute par la fenêtre. Elles reviennent à la partie suivante. La grange et la forge restent ouvertes, le shérif garde ses barreaux (les balles passent, pas les joueurs). Les fenêtres de l'épicerie, des lucarnes et de la tourelle sont peintes : il n'y a pas de pièce derrière.

### Dans la rue

D'ouest en est : le wagon (on y grimpe par le sud), le puits et l'abreuvoir, la diligence, le kiosque où l'on monte, la charrette et des caisses. Tonneaux et cactus servent aussi d'abris.

### Autour

Une clôture ferme l'arène : elle arrête les joueurs, pas les balles. Au-delà, un désert, la voie ferrée, une ferme, une mine et un village, seulement pour le décor.

Sons d'ambiance : vent, piano du saloon, rafales, portes, bois qui craque, cloche, train, cheval à la ferme, corbeau, brouhaha du saloon, enseigne de l'épicerie.

## Le château de Froidecuisse

![Le château la nuit](images/chateau.webp)

- **Taille :** 44 × 34 m sur trois niveaux, pour 8 combattants : plus petit et plus nerveux que la ville.
- **Moment :** une nuit de pleine lune, aux torches.
- **Partie :** les mêmes règles que dans la ville.
- **Code :** `src/app/sim/castle.ts`.

![Plan du château](images/plan-chateau.svg)

Une cour au milieu, des salles tout autour, les remparts au-dessus et les cachots en dessous. En doré sur le plan : les escaliers, et le cercle du lustre.

### Le lustre

![La grande salle vue de la galerie](images/grande-salle.webp)

Il pend au milieu de la grande salle, juste devant le trône. **Tirer sur sa chaîne le fait tomber** : il écrase ceux qui sont dessous, d'un coup, et le point va au tireur. Il reste 4 s au sol, puis remonte en 6 s. Se mettre dessous et tirer compte aussi, mais contre soi. Les bots s'en servent de temps en temps.

### Où sont les armes

| N° | Endroit | Arme | Avec le set de départ |
| --- | --- | --- | --- |
| 1 | Grande salle, derrière le trône | 2ᵉ du set | Revolvers |
| 2 | Cachots, dans la cave | 3ᵉ | Arc |
| 3 | Terrasse, au-dessus de la cuisine | 4ᵉ | Lance-pierre |
| 4 | Chapelle, au fond | 5ᵉ | Fusil à pompe |
| 5 | Écurie | 2ᵉ | Revolvers |
| 6 | Laboratoire, en haut de la tour | 3ᵉ | Arc |
| 7 | Salle du treuil, au-dessus de l'entrée | 4ᵉ | Lance-pierre |

### Où sont les soins et les armures

| Kit | Endroits |
| --- | --- |
| Soin | Milieu de la cour, cuisine, bibliothèque, salle des chatouilles, galerie |
| Armure | Cachots (bout du couloir), entrée du château, toit de la chapelle |

### Les lieux

| | Lieu | À savoir |
| --- | --- | --- |
| | **Grande salle** | Trône, banquet, six portraits de famille. Une galerie en fait le tour à l'étage, avec le balcon royal sur la cour. Escalier vers la cave. |
| | **Cuisine** | La cantine : « lundi, soupe ». On en descend aux cachots, et l'escalier de bois dehors mène à sa terrasse. |
| | **Chapelle** | Dédiée à la sainte Cuisse. Quatre bancs pour s'abriter, trois portes. On saute sur son toit depuis les tonneaux du rempart est ; le clocher sert d'abri. |
| | **Écurie** | Ouverte sur la cour, avec du foin pour se cacher. |
| <img src="images/labo.webp" width="260" alt="Laboratoire"> | **Tour du sorcier** | Bibliothèque en bas, laboratoire en haut, relié aux remparts. |
| <img src="images/cachots.webp" width="260" alt="Cachots"> | **Cachots** | Un couloir, une cave et la salle des chatouilles. Trois escaliers : cour, cuisine, grande salle. |
| | **Remparts** | Presque tout le tour, avec vue sur la cour. Passent par la galerie et la salle du treuil. |

### Ce qui bouge, ce qui s'entend

Bannières, torches, herse qui remonte puis retombe, portillons de la cuisine et de l'écurie, chauves-souris, moulin au loin : pour le décor seulement. La herse reste fermée.

Sons d'ambiance : vent, rafales, torches de près, chaudron, hibou, loup, cloche, gouttes aux cachots, bois, et la vache et l'oie de garde quand on est à côté.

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
- Le château est bâti avec `src/app/sim/masonry.ts` (remplir, creuser, escaliers), et ses murs sont dessinés d'après ces mêmes blocs : après un changement, `node tools/castle-blocks.mjs` et `node tools/walkable.mjs`, puis `design/castle/castle.py` avec Blender, puis copier `castle.glb` dans `src/assets/castle/`. `castle.spec.ts` fait les mêmes vérifications que pour la ville.
- Augmenter `VERSION` dans `src/app/net/config.ts`.
