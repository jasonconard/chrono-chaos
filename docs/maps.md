# Les maps

Huit lieux : une ville de western, un château, une tour de bureaux, un quartier des années 30, une planète lointaine, un manoir et un quartier de Tokyo la nuit pour les parties, une salle pour l'entraînement. La carte se choisit dans le menu Arcade, ou au hasard ; en ligne, l'hôte choisit pour tous.

Voir aussi : [armes](armes.md) · [personnages](personnages.md) · [succès](succes.md) · [décors](decors.md)

Dans toutes les cartes, les balustrades et les rampes à barreaux arrêtent les joueurs, mais pas les balles, les flèches ni les explosions : on ne s'y cache pas. Les parapets en pierre, eux, protègent.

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
| 1 | Saloon, sur la petite scène, à découvert | 2ᵉ du set | Revolvers |
| 2 | Plateforme du château d'eau | 3ᵉ | Arc |
| 3 | Barbier | 4ᵉ | Lance-pierre |
| 4 | Toit de l'épicerie | 5ᵉ | Canon scié |
| 5 | Banque, dans la chambre forte | 2ᵉ | Revolvers |
| 6 | Shérif, dans la cellule | 3ᵉ | Arc |
| 7 | Hôtel, chambre à l'étage, près du balcon | 4ᵉ | Lance-pierre |

### Où sont les soins et les armures

Sur le plan : croix vertes et carrés bleus. Chacun revient 20 s après avoir été pris. Qui n'en a pas besoin le laisse sur place.

| Kit | Effet | Endroits |
| --- | --- | --- |
| Soin | +50 de santé | Milieu de la rue, grange, église, hôtel (en bas), ruelle au nord-est, épicerie |
| Armure | Encaisse 50 points, sauf à la tête ; perdue en mourant | Forge, ruelle entre le saloon et la banque, bout de la rue à l'est |

### Côté nord

| | Bâtiment | À savoir |
| --- | --- | --- |
| <img src="images/epicerie.webp" width="260" alt="Épicerie"> | **Épicerie** | En adobe. Deux portes : l'une face au saloon, l'autre sur la ruelle du nord. Dedans, un comptoir pour s'accroupir et un soin, en vue des deux portes et de la vitrine. Une rampe mène au toit-terrasse, à 3,2 m, d'où l'on voit la rue. |
| <img src="images/saloon.webp" width="260" alt="Saloon"> | **Saloon « Au Cactus Borgne »** | Le cœur de la ville. Quatre entrées, deux fenêtres et une petite scène en bas ; salle de jeu, chambre et balcon en haut. On monte par la salle ou par la ruelle. À l'étage, côté est, une porte donne sur la planche des voleurs. |
| <img src="images/banque.webp" width="260" alt="Banque"> | **Banque** | Trois portes, un guichet pour s'abriter, la chambre forte au fond. Sur le toit, on tourne autour du dôme. |
| <img src="images/eglise.webp" width="260" alt="Église"> | **Église** | Une allée entre les bancs, trois portes. À côté, le cimetière et ses tombes pour s'accroupir. |
| <img src="images/barbier.webp" width="260" alt="Barbier"> | **Barbier** | « Dents arrachées sans supplément ». Petit, trois portes. |

### La planche des voleurs

Des planches mal assorties et un volet cloué par-dessus, posés au-dessus de la ruelle : elles relient l'étage du saloon au toit de la banque.

- **Taille :** 1,60 m de large, 3,40 m de vide à franchir. Elle monte de 3,80 m à 4,50 m, en marchant, sans sauter.
- **Dessous :** la ruelle reste libre, avec plus de 3 m de hauteur. Il n'y a pas de rambarde : on peut tomber, sans se blesser à moins de sauter de haut ([dégâts de chute](../README.md)).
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

37 fenêtres ont une vraie vitre : on voit à travers, une balle ou une flèche la traverse sans être arrêtée ni affaiblie, et elle éclate au premier tir, à une explosion proche, ou quand quelqu'un saute par la fenêtre. Elles reviennent à la partie suivante. La grange et la forge restent ouvertes, le shérif garde ses barreaux (les balles passent, pas les joueurs). Les fenêtres des lucarnes et de la tourelle sont peintes : il n'y a pas de pièce derrière.

### Dans la rue

D'ouest en est : le wagon (on y grimpe par le sud), le puits et l'abreuvoir, la diligence, le kiosque où l'on monte, la charrette et des caisses. Tonneaux et cactus servent aussi d'abris.

### Les bêtes, et ce qui se casse

Un cheval boit à l'abreuvoir, l'âne Rosalie garde la grange, des vautours tournent au-dessus de la rue. Les poules picorent et s'écartent quand on approche. Aucune bête n'arrête les balles, sauf le corps du cheval et de l'âne.

Bouteilles, cruches, pastèques, vases et lampes se cassent, d'une balle ou d'une explosion. Cela ne rapporte rien, et tout revient à la partie suivante.

### Autour

Une clôture ferme l'arène : elle arrête les joueurs, pas les balles. Au-delà, un désert, la voie ferrée, une ferme, une mine et un village, seulement pour le décor.

Sons d'ambiance : vent, piano du saloon, rafales, portes, bois qui craque, cloche, train, cheval à la ferme, corbeau, brouhaha du saloon, enseigne de l'épicerie.

### Les zones

| Zone | Où |
| --- | --- |
| A | La rue, près du kiosque |
| B | Le bout est de la rue |
| C | Le toit-terrasse de l'épicerie |

Le sablier attend en A. Au magot : un sac, au nord-est de la ville et au sud-est, de part et d'autre de la rue.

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
| 4 | Chapelle, au fond | 5ᵉ | Canon scié |
| 5 | Écurie | 2ᵉ | Revolvers |
| 6 | Laboratoire, en haut de la tour | 3ᵉ | Arc |
| 7 | Salle du treuil, au-dessus de l'entrée | 4ᵉ | Lance-pierre |

### Où sont les soins et les armures

| Kit | Endroits |
| --- | --- |
| Soin | Milieu de la cour, cuisine, bibliothèque, salle des chatouilles, galerie, bout du couloir du sud-est (devant le passage muré) |
| Armure | Cachots (bout du couloir), entrée du château, toit de la chapelle |

### Les lieux

| | Lieu | À savoir |
| --- | --- | --- |
| | **Grande salle** | Trône, banquet, six portraits de famille. Une galerie en fait le tour à l'étage, avec le balcon royal sur la cour. Escalier vers la cave. |
| | **Cuisine** | La cantine : « lundi, soupe ». On en descend aux cachots, et l'escalier de bois dehors mène à sa terrasse. |
| | **Chapelle** | Dédiée à la sainte Cuisse. Quatre bancs pour s'abriter, trois portes. On saute sur son toit depuis les tonneaux du rempart est ; le clocher sert d'abri. |
| | **Écurie** | Ouverte sur la cour, avec du foin pour se cacher, une porte au sud et une plus petite au nord, à côté de l'arme. Le « cheval de course » occupe la stalle du fond. |
| <img src="images/labo.webp" width="260" alt="Laboratoire"> | **Tour du sorcier** | Bibliothèque en bas, laboratoire en haut, relié aux remparts. |
| <img src="images/cachots.webp" width="260" alt="Cachots"> | **Cachots** | Un couloir, une cave et la salle des chatouilles. À la cave, deux râteliers de tonnelets : on tire par-dessus, on s'y cache accroupi. Trois escaliers : cour, cuisine, grande salle. |
| | **Remparts** | Presque tout le tour, avec vue sur la cour. Passent par la galerie et la salle du treuil. |

### Ce qui bouge, ce qui s'entend

Bannières, torches, herse qui remonte puis retombe, portillons de la cuisine et de l'écurie, chauves-souris, moulin au loin, cheval, poules, rats des cachots, livres qui volent chez le sorcier : pour le décor seulement. La herse reste fermée.

Cruches, bouteilles, courges et vases se cassent, comme en ville. Aux coins des remparts, une marmite d'huile tiède, une sentinelle de paille et un tonneau de lances servent de petits abris.

Sons d'ambiance : vent, rafales, torches de près, chaudron, hibou, loup, cloche, gouttes aux cachots, bois, et la vache et l'oie de garde quand on est à côté.

### Les zones

| Zone | Où |
| --- | --- |
| A | La cour, au sud |
| B | La cour, au nord |
| C | Le toit de l'écurie |

Le sablier attend en A. Au magot : un coffre, au nord-est de la cour et au sud-ouest.

## La tour Kurosaki

![Le hall de la tour, le soir de la fête](images/tour.webp)

- **Taille :** 40 × 30 m sur trois étages, du 60ᵉ au 62ᵉ, pour 10 combattants.
- **Moment :** la nuit du réveillon, bureaux allumés, la ville tout en bas.
- **Partie :** les mêmes règles que dans la ville.
- **Code :** `src/app/sim/tower.ts` (départs, armes, soins), `tower-shell.ts` (murs, vitres), `tower-fittings.ts` (meubles, objets, lampes).

![Plan de la tour](images/plan-tour.svg)

Tout tourne autour de l'atrium, ouvert du hall jusqu'au 62ᵉ.

### Changer d'étage

| Passage | Où |
| --- | --- |
| Deux cages d'escalier | À l'ouest et à l'est, éclairées en rouge. Elles desservent les trois étages. |
| Grand escalier | Dans l'atrium, à découvert. |
| Quatre trous dans le plancher | Du 61ᵉ au 60ᵉ : la fuite de la cuisine et le bureau explosé. Du 62ᵉ au 61ᵉ : le chantier et les câbles des serveurs. On tombe sans se blesser, et les bots aussi. |
| Trois gaines d'aération, accroupi | Réunion ↔ traiteur (60ᵉ), serveurs ↔ copies (61ᵉ), au-dessus du coffre du patron (62ᵉ, en grimpant). |

### Sous les tables

Tables, bureaux, établi et chariot arrêtent les joueurs, mais les balles passent où c'est ouvert : sous le plateau, entre les pieds. Le plateau, les caissons à tiroirs et les panneaux pleins les arrêtent. On ne se cache donc pas derrière une table ; derrière le bureau du patron, si, du côté des visiteurs. La nappe du buffet n'arrête rien.

### Les cabines des toilettes

Au 60ᵉ, quatre cabines ont une porte à ouvrir et à fermer. Fermée, elle cache des bots et leur barre le passage, mais les balles et les explosions la traversent. Un bot qui veut entrer l'ouvre. Une cinquième, sans porte, mène à la gaine de la salle de réunion.

### Le vide

Les baies vitrées des façades sont solides : on ne les traverse pas en courant, il faut d'abord les briser. Ensuite, plus rien ne retient : **une chute est mortelle, et le point va à celui qui a touché le dernier**, sinon c'est −1. Les bots ne sautent jamais d'eux-mêmes. Au chantier, quelques ouvertures n'ont qu'un garde-corps.

### Ce qui se casse

Les vitres, cloisons intérieures comprises, et plus de deux cents petits objets : écrans, néons, plantes, bouteilles, boules de Noël. Un néon cassé n'éteint pas la pièce.

### Où sont les armes

| N° | Endroit |
| --- | --- |
| 1 | 60ᵉ, derrière le bar de la fête |
| 2 | 60ᵉ, toilettes |
| 3 | 60ᵉ, salle de réunion |
| 4 | 61ᵉ, entre les serveurs |
| 5 | 61ᵉ, bureau explosé |
| 6 | 61ᵉ, bout de l'open space |
| 7 | 62ᵉ, coffre du patron |
| 8 | 62ᵉ, salon du patron |
| 9 | 62ᵉ, bout du chantier |

### Où sont les soins et les armures

| Kit | Endroits |
| --- | --- |
| Soin | Hall (façade sud), traiteur, cuisine, open space, bureau du patron, chantier nord |
| Armure | Pied de l'atrium, bureau d'angle du 61ᵉ, chantier sud |

### Les lieux

| | Lieu | À savoir |
| --- | --- | --- |
| <img src="images/tour-atrium.webp" width="260" alt="Atrium"> | **Atrium** | Le sapin monte sur trois étages, un petit train tourne autour. Des coursives, on voit tout, et tout le monde vous voit. |
| <img src="images/tour-bureaux.webp" width="260" alt="Open space"> | **Open space** | Cloisons basses pour s'abriter, un trou au plafond, une piste de course pour chaises de bureau. |
| <img src="images/tour-serveurs.webp" width="260" alt="Serveurs"> | **Serveurs** | Sombre et étroit. Deux portes sur l'atrium, une à chaque bout de la baie, et une vers chaque pièce voisine : on n'y est jamais coincé. Ne pas débrancher. |
| <img src="images/tour-patron.webp" width="260" alt="Bureau du patron"> | **Bureau du patron** | Deux portraits de lui, son buste en or, sa maquette, son coffre ouvert. |
| <img src="images/tour-chantier.webp" width="260" alt="Chantier"> | **Chantier** | Bâches, échafaudages, un crochet qui se balance, et le vide au bout. |

### Ce qui bouge, ce qui s'entend

L'hélicoptère, les néons malades, les secours rouges, le train du sapin, l'aquarium, la nacelle du laveur de vitres et les pigeons, qui s'envolent quand on approche. Le karaoké, les invités du buffet, la fontaine, les serveurs, la fuite d'eau, le vent.

### Les zones

| Zone | Où |
| --- | --- |
| A | 60ᵉ, l'accueil |
| B | 61ᵉ, à l'est |
| C | 62ᵉ, le chantier |

Le sablier attend en A. Au magot : une caisse noire, au 62ᵉ à l'ouest et au 61ᵉ à l'est.

## Bourbon Alley

![Le carrefour de Bourbon Alley](images/alley.webp)

- **Taille :** 64 × 46 m, rues, étages et toits, pour 10 combattants.
- **Moment :** les années 30, la nuit, juste après la pluie.
- **Partie :** les mêmes règles que dans la ville.
- **Code :** `src/app/sim/alley.ts`.

![Plan de Bourbon Alley](images/plan-alley.svg)

Deux rues se croisent sous une horloge ; quatre ruelles et deux passages contournent les immeubles. En doré sur le plan : les escaliers. Le vide sous une échelle de secours reste un passage.

### Où sont les armes

| N° | Endroit | Arme | Avec le set conseillé |
| --- | --- | --- | --- |
| 1 | Bar clandestin, derrière le comptoir | 2ᵉ du set | Pistolet 1911 |
| 2 | Banque, dans le coffre | 2ᵉ | Pistolet 1911 |
| 3 | Garage, sur la mezzanine | 3ᵉ | Tommy gun |
| 4 | Toit de l'hôtel | 4ᵉ | Fusil à pompe |
| 5 | Garage, au fond de la fosse | 2ᵉ | Pistolet 1911 |
| 6 | La Lessiveuse | 4ᵉ | Fusil à pompe |
| 7 | Hôtel, chambre du fond | 3ᵉ | Tommy gun |
| 8 | Arrière-cour | 2ᵉ | Pistolet 1911 |
| 9 | Pompes funèbres, entre les cercueils | 4ᵉ | Fusil à pompe |

### Où sont les soins et les armures

| Kit | Endroits |
| --- | --- |
| Soin | Carrefour, hall de la banque, salon de l'hôtel, bar clandestin, garage, cabine téléphonique |
| Armure | Toits de l'épicerie, du bar et de La Lessiveuse |

### Les lieux

| | Lieu | À savoir |
| --- | --- | --- |
| <img src="images/alley-bar.webp" width="260" alt="Bar clandestin"> | **Pompes funèbres et bar clandestin** | Au fond de la boutique, un cercueil sans fond mène au bar : scène, piano, comptoir. On en ressort par la ruelle, la cour ou la réserve. On ne traverse ni la contrebasse, ni la batterie, ni le micro, mais on tire entre les fûts et à côté du manche. |
| <img src="images/alley-banque.webp" width="260" alt="Banque"> | **Banque des Petites Coupures** | Colonnes, guichets fermés, coffre ouvert. Des dynamiteurs ont laissé un trou vers la ruelle. En galerie, le bureau du directeur et une planche vers le toit de l'épicerie. |
| <img src="images/alley-garage.webp" width="260" alt="Garage"> | **Garage Manivelle** | Une fosse où l'on descend, un camion par-dessus, une mezzanine et son échelle de secours. |
| <img src="images/alley-hotel.webp" width="260" alt="Hôtel"> | **Hôtel des Soupirs** | Réception, salon et cuisine en bas ; quatre chambres en haut, dont deux réunies par un trou. La porte du couloir donne sur l'échelle de secours. |
| <img src="images/alley-lessiveuse.webp" width="260" alt="Laverie"> | **La Lessiveuse** | On y lave surtout des billets. |
| <img src="images/alley-toits.webp" width="260" alt="Toits"> | **Les toits** | L'hôtel et La Lessiveuse sont reliés par une planche. Chaque toit a son accès, et on peut sauter n'importe quel parapet pour fuir : personne n'y est à l'abri. |

### Ce qui bouge, ce qui s'entend

Le néon de l'hôtel grésille, les plaques d'égout fument, un métro aérien passe au bout de la rue et deux projecteurs cherchent dans le ciel, un dirigeable y fait sa réclame : pour le décor seulement. Des chats vous suivent des yeux, des rats longent les murs, des pigeons s'envolent. Les vitres et les petits objets se brisent.

**Ne pas déranger les chats** (`src/app/sim/cats.ts`). Une balle, une flèche ou une explosion trop près d'un chat, à moins de 24 m de lui, et il se ramasse, puis bondit au visage du tireur. Il s'accroche presque deux secondes et griffe trois fois : environ la moitié de la santé. On l'évite en se cachant pendant qu'il se ramasse ; on le décroche en glissant ou en roulant. Il boude ensuite dix secondes. Les bots y ont droit aussi. En ligne, l'hôte décide de ce que font les chats, et tous les voient.

Sons d'ambiance : piano et brouhaha au bar, vapeur, gouttières, rafales, métro, horloge du carrefour, bois, enseigne de l'hôtel.

### Les zones

| Zone | Où |
| --- | --- |
| A | Le carrefour |
| B | Le toit du bar |
| C | La rue, tout au nord |

Le sablier attend en A. Au magot : une recette, au nord-ouest du quartier et à l'est.

## Planète K

![L'arche de la Planète K](images/planete.webp)

- **Taille :** 90 × 55 m, du ravin (−3 m) à l'arche (5,2 m), pour 10 combattants.
- **Moment :** une planète lointaine, sous un ciel ocre et brumeux.
- **Partie :** les mêmes règles que dans la ville.
- **Code :** `src/app/sim/planet.ts`.

![Plan de la Planète K](images/plan-planete.svg)

Un vaisseau écrasé à l'ouest, un bunker à l'est. Trois chemins les relient : le plateau au nord, le canyon et son arche au milieu, le ravin au sud. En doré sur le plan : les rampes et les escaliers.

### Ses surprises

| | À savoir |
| --- | --- |
| **Gravité réduite** | 11 m/s² : on saute à près de 1,90 m, et tout ce qu'on lance va plus loin. Les bots en profitent aussi. |
| **Tempête de sable** | La première au bout de 40 s, puis toutes les 75 s. Annoncée 3 s avant, elle dure 12 s : on n'y voit plus qu'à 12 m, bots compris. En ligne, elle est la même pour tous. |
| **Tourelle du bunker** | Sur le toit, tournée vers l'ouest, sur 120°. On s'y installe avec le bouton d'action ; le même bouton ou un saut la fait quitter. Tirer la chauffe : à fond, elle se bloque 3 s. La tête du servant dépasse, et elle ne voit pas ce qui est tout près, sous le parapet, ni le fond du ravin. Les bots s'en servent. En ligne aussi : si deux joueurs s'y installent en même temps, l'hôte tranche. |

### Où sont les armes

| N° | Endroit | Arme | Avec le set conseillé |
| --- | --- | --- | --- |
| 1 | Pont du vaisseau, face à la tourelle | 2ᵉ du set | Fusil cafteur |
| 2 | Toit du bunker | 3ᵉ | Fusil laser |
| 3 | En haut de l'arche | 4ᵉ | Lance-grenades |
| 4 | Milieu du ravin | 5ᵉ | Postillonneur |
| 5 | Plateau, à l'est | 2ᵉ | Fusil cafteur |
| 6 | Plateau, à l'ouest | 3ᵉ | Fusil laser |
| 7 | Ravin, à l'est | 4ᵉ | Lance-grenades |
| 8 | Soute du vaisseau | 5ᵉ | Postillonneur |
| 9 | Dortoir du bunker | 2ᵉ | Fusil cafteur |

### Où sont les soins et les armures

| Kit | Endroits |
| --- | --- |
| Soin | Canyon (un de chaque côté de l'arche), ravin à l'ouest, sous-sol du bunker |
| Armure | Arche, plateau |

### Les lieux

| | Lieu | À savoir |
| --- | --- | --- |
| <img src="images/planete-vaisseau.webp" width="260" alt="Vaisseau écrasé"> | **Le vaisseau** | Une bête autant qu'une machine, cassée en deux. Sa tuyère éventrée brûle encore au sud ; les débris de sa glissade servent d'abris. On monte sur le pont par la passerelle ou par l'échelle de la soute. |
| <img src="images/planete-pilotage.webp" width="260" alt="Poste de pilotage"> | **Pilotage, machines et soute** | Des cloisons de peau et d'os. Les cocons et les caisses de la soute arrêtent les balles. |
| <img src="images/planete-bunker.webp" width="260" alt="Dortoir du bunker"> | **Le bunker 12 bis** | Salle de garde et ses meurtrières, dortoir, sous-sol relié au ravin. On y cherche Roger. Les balles passent entre les lits superposés et dans les étagères. Une rampe de sable mène au toit. |
| <img src="images/planete-plateau.webp" width="260" alt="Plateau"> | **Le plateau** | Le chemin du nord, à découvert, avec des roches pour souffler. Au bout, un grand squelette. |
| <img src="images/planete-ravin.webp" width="260" alt="Ravin"> | **Le ravin** | Le chemin du sud, en lacets, hors de vue de la tourelle. Des cristaux bleus marquent l'entrée du sous-sol. |

Des cairns, solides, signalent le bas des rampes ; leur milieu, plus clair, est du sable tassé.

### Ce qui bouge, ce qui s'entend

La tuyère fume, les voyants clignotent, le drapeau et le linge du bunker claquent, plus fort dans la tempête. Des bêtes à pattes, les grignotins, détalent et s'enfouissent quand on approche ; des raies planent au loin. Rien de tout cela n'arrête une balle.

Sons d'ambiance : le feu du vaisseau, le ronflement des deux générateurs. La musique, « Mirage », vient de Suno ([sons](sons.md)).

### Les zones

| Zone | Où |
| --- | --- |
| A | Sous l'arche |
| B | Le poste de pilotage du vaisseau |
| C | La salle de garde du bunker |

Le sablier attend en A. Au magot : un cristal, à l'ouest de l'arche et à l'est.

## Villa Sépulcre

![La Villa Sépulcre, vue de la cour](images/villa.webp)

- **Taille :** 60 × 52 m avec la cour, du labo (−3,4 m) à l'étage (3,8 m), pour 10 combattants.
- **Moment :** les années 1960, une nuit d'orage.
- **Partie :** les mêmes règles que dans la ville.
- **Code :** `src/app/sim/manor.ts`.

![Plan de la Villa Sépulcre](images/plan-villa.svg)

Un grand hall, deux ailes jumelles, un étage de chambres, et un labo caché sous la maison. Trois descentes y mènent : la cave de la cuisine, la bibliothèque qui pivote, la crypte du cimetière. En doré sur le plan : les escaliers, et les secrets.

### Ses surprises

| | À savoir |
| --- | --- |
| **Fusil piégé** | Décrocher l'arme n° 1 fait tomber une grille dans chaque porte, et le plafond descend. Au bout de 8 s, il écrase tout le monde ; l'alerte reste à l'écran tant qu'on est pris. On s'en sort en tirant sur la poulie rouge, du dedans ou depuis le hall, ou en fuyant par la cheminée. Le point va à celui qui a pris l'arme. Le piège se réarme quand elle revient. Les bots n'y touchent pas ; pris dedans, ils filent par la cheminée. |
| **Passages secrets** | Une bibliothèque cache l'escalier du labo, une cheminée relie la salle du fusil au salon de musique. Le bouton d'action les ouvre, ils se referment tout seuls après 5 s. Les bots les empruntent. |
| **Orage** | Un éclair toutes les 20 à 40 s. Un sur trois coupe le courant pendant 6 s : il fait noir, et les bots ne voient plus qu'à 10 m. En ligne, il est le même pour tous. |
| **Fenêtres du couloir nord** | Une vitre éclate quand un joueur passe devant, et une bête bondit sur l'appui. Une fois par fenêtre et par partie, jamais deux en moins de 5 s, sans dégâts. Les bots ne les déclenchent pas. |

Tout fonctionne aussi en ligne : l'hôte décide du piège et des fenêtres.

### Le mode Horde

Seul ou en ligne, tous ensemble contre des vagues de morts-vivants (`src/app/sim/horde.ts`). Aussi à [Karaoké-chō](#karaoké-chō), avec ses propres arrivées.

| | À savoir |
| --- | --- |
| **Vagues** | 6 morts-vivants à la première, 2 de plus à chaque suivante, 40 au plus. Jamais plus de 9 à la fois (réglable). |
| **Arrivées** | Les tombes ; à partir de la vague 3, le jardin aussi ; à partir de la 5, le labo. Jamais à moins de 7 m du joueur s'il y a le choix. |
| **Répit** | 6 s au début, 15 s entre deux vagues. Les soins, les armures et les armes reviennent tous à la fin d'une vague. |
| **Zombies** | Lents, à mains nues : 12 de dégâts, un coup toutes les 1,1 s. |
| **Mutants** | Dès la vague 3. Trois fois plus solides, plus rapides, 24 de dégâts, et rien ne les fait broncher. |
| **Points** | Zombie 10, mutant 50, tête 5 de plus, vague finie 25 fois son numéro. |
| **Fin** | Quand le joueur n'a plus de vies (3 conseillées). L'écran dit la vague atteinte et les points. |

Les corps sont ceux de la troupe inscrits dans `UNDEAD` (`src/app/sim/cast.ts`) : Mademoiselle Suaire, Père Compost, Monsieur Canapé, Berthe Rogaton et Franky Frisson (qui danse) pour les zombies, Professeur Démesure et Girolle pour les mutants. Les morts-vivants créés par le joueur s'y mêlent, dans l'Arcade. Ils ont leurs propres animations (`design/roster/morts.py`) : sortie de terre, démarche traînante, course du mutant, griffes, marche à tâtons.

Abattu d'un tir à la tête, un mort-vivant la perd (événement `behead`) : elle saute, rebondit, roule et disparaît (`src/app/render/severed.ts`, `lost-head.ts`), et le corps la cherche encore 1,3 s. Cela vaut dans tous les modes, pour ces sept-là comme pour un personnage créé avec des pièces de mort-vivant ; du sang en mode gore seulement.

**Les atouts** (`src/app/sim/perks.ts`). Chaque mort-vivant a le sien ; deux peuvent partager le même. Un message l'annonce à la vague où il arrive.

| Atout | Qui | Vague | Effet |
| --- | --- | --- | --- |
| Ruée | Mademoiselle Suaire | 3 | Se ramasse, puis fonce tout droit |
| Hurlement | Berthe Rogaton, Franky Frisson | 4 | Presse les autres à 12 m à la ronde, pendant 5 s |
| Acide | Père Compost, Girolle | 5 | Crache en cloche là où l'on se trouve |
| Revers | Monsieur Canapé, Professeur Démesure | 6 | Ses griffes projettent en arrière |

En Facile, ils arrivent une vague plus tard et servent moins souvent ; en Difficile, plus souvent. Un coup qui fait réagir un zombie annule son geste.

**Les faux pas.** Un zombie touché à la jambe ou au pied tombe à coup sûr, et reste 2 secondes sans pouvoir griffer. Il trébuche aussi de lui-même, en moyenne toutes les 12 secondes de marche. Les mutants, eux, encaissent.

### Où sont les armes

| N° | Endroit | Arme | Avec le set conseillé |
| --- | --- | --- | --- |
| 1 | Salle du fusil (piégée) | 2ᵉ du set | Fusil à pompe |
| 2 | Salle à manger | 3ᵉ | Arbalète |
| 3 | Bibliothèque | 4ᵉ | Hache viking |
| 4 | Salle des cuves, au sous-sol | 5ᵉ | Cocktails Molotov |
| 5 | Chambre bleue, à l'étage | 2ᵉ | Fusil à pompe |
| 6 | Labo, au fond | 3ᵉ | Arbalète |
| 7 | Crypte | 4ᵉ | Hache viking |
| 8 | Serre | 5ᵉ | Cocktails Molotov |
| 9 | Cour, près de la grille | 2ᵉ | Fusil à pompe |

### Où sont les soins et les armures

| Kit | Endroits |
| --- | --- |
| Soin | Cuisine, entrée des cuves, labo, cour, jardin du nord, couloir du nord |
| Armure | Salle de bains, labo |

### Les lieux

| | Lieu | À savoir |
| --- | --- | --- |
| <img src="images/villa-hall.webp" width="260" alt="Grand hall"> | **Le grand hall** | Deux escaliers, un lustre, la galerie au-dessus. Les portraits suivent des yeux celui qui passe. |
| <img src="images/villa-fusil.webp" width="260" alt="Salle du fusil"> | **La salle du fusil** | La poulie rouge est à côté de l'affiche « En cas de plafond ». Les traces en arc au pied de la cheminée disent qu'elle pivote. |
| <img src="images/villa-couloir.webp" width="260" alt="Couloir du nord"> | **Le couloir du nord** | Grandes fenêtres, rideaux qui bougent. Des griffures sous l'appui annoncent la bête. |
| <img src="images/villa-manger.webp" width="260" alt="Salle à manger"> | **La salle à manger** | Une longue table dressée, pleine : on tourne autour. |
| <img src="images/villa-bibliotheque.webp" width="260" alt="Bibliothèque"> | **La bibliothèque** | Trois rayonnages pour se cacher. Au sud-est, l'un d'eux s'ouvre sur l'escalier du labo : sol usé, courant d'air. |
| <img src="images/villa-trophees.webp" width="260" alt="Trophées"> | **Les trophées** | Un pneu, une chaussette, un nain de jardin : la chasse fut rude. |
| <img src="images/villa-horloges.webp" width="260" alt="Salle aux horloges"> | **La salle aux horloges** | À l'étage, au milieu. Aucune n'est d'accord avec les autres. |
| <img src="images/villa-maitre.webp" width="260" alt="Chambre du maître"> | **Les chambres** | Bleue, rouge, verte, du maître et d'enfant : chacune son papier peint. Le fauteuil du maître se balance tout seul. |
| <img src="images/villa-labo.webp" width="260" alt="Labo"> | **Le labo** | Carreaux blancs, cuves qui bouillonnent, grosse machine. Sans courant, c'est l'endroit le plus sombre. |
| <img src="images/villa-serre.webp" width="260" alt="Serre"> | **La serre** | Des plantes qu'on n'arrose pas de trop près. Les grands pots arrêtent les balles, pas leur feuillage. |
| <img src="images/villa-bains.webp" width="260" alt="Salle de bains"> | **La salle de bains** | À l'étage. Le canard de garde et le paravent servent d'abris. |
| <img src="images/villa-tunnel.webp" width="260" alt="Tunnel"> | **Le tunnel** | De la cave au labo, vingt mètres en ligne droite. On passe à côté du wagonnet et des caisses ; deux niches, une de chaque côté, cachent un joueur debout. |
| <img src="images/villa-cimetiere.webp" width="260" alt="Cimetière"> | **Le cimetière et la crypte** | Les tombes couvrent un joueur accroupi. L'escalier de la crypte descend au labo. |

### Ce qui bouge, ce qui s'entend

Horloges, flammes, rideaux, fauteuil à bascule, cuves, chauves-souris et pluie : pour le décor seulement. Pendant une coupure, les lampes s'éteignent ; les bougies et les cheminées restent, et la lune éclaire un peu plus la cour.

Sons d'ambiance : les feux de cheminée et les cuves. La musique, « Sépulcre », vient de Suno ([sons](sons.md)) : de l'horreur glauque, sans râles, pour ne pas les confondre avec ceux des morts-vivants.

### Les zones

| Zone | Où |
| --- | --- |
| A | Le grand hall |
| B | La serre |
| C | Le labo |

Le sablier attend en A. Au magot : une argenterie, au nord du parc et à l'est.

## Karaoké-chō

![L'avenue de Karaoké-chō](images/karaoke.webp)

- **Taille :** 56 × 44 m, de la rue aux toits (10,2 m), pour 10 combattants.
- **Moment :** de nos jours, la nuit, juste après la pluie, dans un Tokyo inventé.
- **Partie :** les mêmes règles que dans la ville.
- **Code :** `src/app/sim/karaoke.ts` ([cadrage](plans/2026-12-30-karaoke-cho.md)).
- **Troupe :** Jun Toujours-Là, Reiko Décibel, Maître Wasabi, Ponpon et les trois gardes de l'hôtel y sont chez eux, avec cinq voisins de passage.

![Plan de Karaoké-chō](images/plan-karaoke.svg)

Une avenue, deux ruelles, quatre immeubles de trois étages aux toits reliés. Le nord et le sud se répondent à un demi-tour près : la salle de jeux vaut l'hôtel, les restaurants valent le karaoké, chaque camp a sa cour. Sur le plan : en doré les escaliers, en rouge les armes, en vert les soins, en bleu les armures, en violet les zones. `node tools/plan.mjs` le redessine.

- **Un étage tous les 3,4 m**, chacun avec deux escaliers : un dedans, du côté du passage, et un de secours dans la ruelle, qui finit sur le toit.
- **Passerelles :** entre immeubles voisins, au premier et sur les toits ; et une seule par-dessus l'avenue, très exposée, avec une armure au milieu.
- **Du toit, on peut toujours sauter** pour fuir : tomber ne blesse pas.

### Ses surprises

<img src="images/karaoke-pieuvre.webp" width="260" alt="La pieuvre-bouilloire">

**La pieuvre-bouilloire** (`src/app/sim/kettle.ts`) trône sur le toit des restaurants. Son voyant est vert : elle est pleine.

1. Un tir sur elle la réveille. Elle gronde une seconde et la chaussée fume : c'est le moment de quitter l'avenue.
2. Son jet de vapeur balaie l'avenue. Il prend les deux tiers de la santé, jamais plus : quelqu'un en pleine forme y survit.
3. Elle se remplit pendant 20 secondes, voyant rouge.

Le point va à qui a tiré. Les robots s'écartent quand elle gronde ; les plus forts savent s'en servir. En ligne, l'hôte décide de tout.

- **La porte de la supérette** joue son air à chaque passage : elle trahit tout le monde. Ses deux entrées ont des portes automatiques (`src/app/game/sliders.ts`), ouvertes avant qu'on y arrive, qu'on entend glisser : elles n'arrêtent ni les corps, ni les balles, ni les regards.
- **Les pinces à peluches :** une balle dedans fait sauter les lots. On ne les garde pas.
- **Le reste répond aussi aux balles :** les tambours font ba-dam-tss, les distributeurs et la caisse rendent la monnaie, les bornes s'affolent, les taxis et la camionnette de livraison klaxonnent (`src/app/game/toys.ts`).
- **Le chat porte-bonheur**, devant un rideau baissé au nord-est, salue la rue de la patte. Une balle le met en joie : sa patte s'emballe trois secondes (`src/app/render/lucky-cat.ts`).
- **La vitrine de faux plats** du restaurant : une balle dedans fait sauter onigiris, brochettes et bols en plastique sur le trottoir.
- **La Horde** y vient aussi : des ruelles et des plaques d'égout, puis de l'hôtel (vague 3), de la salle de jeux et des salles de karaoké (vague 5), enfin des toits (vague 8). Elle arrive à 22 m d'un joueur au plus, s'il y a le choix. Elle est faite de yōkai : Monsieur Personne, qui s'essuie le visage à 6 m puis accourt sans visage, et dès la vague 2 les trios de Pépin, le parapluie qui se replie puis bondit. Maître Glouglou, le kappa, vient à la vague 3 : lent, très solide, il crache de l'eau en cloche, et tout tient à la coupelle d'eau sur sa tête. Madame Étirette vient à la vague 5 : son cou s'allonge jusqu'à 5 m et mord par-dessus les abris bas ; une balle dans le cou la sonne deux secondes. Dame Rancune vient à la vague 8, puis une vague sur deux, et à deux dès la 12 : elle glisse sans bruit, sanglote, plonge dans l'encre, et surgit d'une flaque de cheveux tout près, souvent dans le dos. Tirer dans la flaque la sonne 2,5 s, et son masque encaisse alors double ; à mi-vie il se fend, et elle surgit trois fois de suite. Veuve Filandre prend l'autre vague, dès la 9, puis vient à chacune dès la 12 : elle court sur les façades et les plafonds (`src/app/sim/web.ts`), et ses ongles s'entendent au-dessus de soi. Elle lance un fil de soie qui ralentit de moitié pendant 2,5 s, et qu'un coup de lame coupe ; ou elle se suspend au-dessus de sa proie et tombe, là où une ombre grandit. Tirer dans le fil qui la tient la renverse 2,5 s, et son ventre encaisse alors double. Un talisman lui coupe le chemin comme aux autres.
- **Les talismans** : en Horde, un talisman de papier apparaît à chaque répit (radar). On en porte deux au plus. Collé avec le bouton d'action sur un des huit cadres du premier étage (arrivées d'escalier, passerelles, portes de secours), il ferme le passage aux yōkai pendant 25 s ; les joueurs passent. Il refuse s'il coupait un endroit du reste de la carte.
- **L'écran de la grande salle du karaoké** note chaque tir sur 100 : un génie (天才) quand il touche quelqu'un, sans oreille (音痴) quand il se perd.
- **Les chats** ont les mêmes griffes qu'à Bourbon Alley. Il y en a huit, dont un sur le comptoir à ramen.

### Où sont les armes

| N° | Endroit | Arme | Avec le set conseillé |
| --- | --- | --- | --- |
| 1 | Milieu de l'avenue | 2ᵉ du set | Micro |
| 2 | Salle de jeux, entre les pinces | 3ᵉ | Lance-peluches |
| 3 | Hôtel, les bains | 4ᵉ | Micro-mitraillette |
| 4 | Sushis, au milieu du tapis | 5ᵉ | Katana |
| 5 | Karaoké, petite salle du fond | 2ᵉ | Micro |
| 6 | Piste de danse, au deuxième | 3ᵉ | Lance-peluches |
| 7 | Hôtel, bureau du patron, au deuxième | 4ᵉ | Micro-mitraillette |
| 8 | Toit des restaurants | 5ᵉ | Katana |
| 9 | Toit du karaoké | 2ᵉ | Micro |

### Où sont les soins et les armures

| Kit | Endroits |
| --- | --- |
| Soin | Les deux passages, les deux cours, le bar et la grande salle du karaoké |
| Armure | La passerelle au-dessus de l'avenue, les deux ruelles |

### Les lieux

| | Lieu | À savoir |
| --- | --- | --- |
| <img src="images/karaoke-jeux.webp" width="260" alt="Salle de jeux"> | **Salle de jeux** (nord-ouest) | Les pinces en bas, les bornes dos à dos au premier, la danse et les tambours au deuxième, avec un balcon sur l'avenue. |
| <img src="images/karaoke-ramen.webp" width="260" alt="Ramen"> | **Ramen** (nord-est, en bas) | Un comptoir pour s'abriter, la cuisine derrière, deux portes de service. |
| <img src="images/karaoke-sushis.webp" width="260" alt="Sushis"> | **Sushis** (au premier) | Le tapis roulant fait le tour du chef, qui a une arme. Au-dessus, le bar de six places et son balcon. |
| <img src="images/karaoke-superette.webp" width="260" alt="Supérette"> | **Supérette** (sud-ouest, en bas) | Des rayons bas : on voit les têtes dépasser. La réserve sort sur la ruelle. |
| <img src="images/karaoke-scene.webp" width="260" alt="Karaoké"> | **Karaoké** (au-dessus) | Trois petites salles en enfilade, puis la grande salle et sa scène. |
| <img src="images/karaoke-cabines.webp" width="260" alt="Hôtel capsule"> | **Hôtel capsule** (sud-est) | Accueil et bains en bas, cabines au premier. Celles du bas se traversent accroupi ; les robots ne s'y glissent pas. Au deuxième, le bureau du patron des lieux : sabres, coffre-fort et paravents dorés. |
| <img src="images/karaoke-toits.webp" width="260" alt="Toits"> | **Les toits** | Deux accès chacun, des climatiseurs et des édicules pour s'abriter. |

### Ce qui bouge, ce qui s'entend

Une enseigne grésille, les écrans géants changent d'annonce, les néons se reflètent dans la chaussée, des plaques fument et un train passe au bout de l'avenue. Bouteilles, bols, vases, lampes, écrans et pastèques se cassent.

Sons d'ambiance : bornes d'arcade, chanson lointaine, néons, vapeur, gouttières, train.

### Ce que disent les enseignes

Tout est écrit en japonais, et rien n'est sérieux.

| Enseigne | En français |
| --- | --- |
| カラオケ町 一番街 夜はこれから | Karaoké-chō, première rue : la nuit ne fait que commencer |
| ようこそ 眠らない町へ · 今夜もおつかれさま | Bienvenue au quartier qui ne dort pas · Ce soir encore, bon courage |
| ゲームセンター ハズレ · あと一回だけ! | Salle de jeux « Perdu » · Allez, une dernière ! |
| 取れません | Impossible à attraper (sur les pinces) |
| らーめん 大ため息 · 深夜まで | Ramen « Le grand soupir » · jusque tard |
| すし処 涙目 | Sushis « La larme à l'œil » |
| たこ釜 | « La marmite à pieuvre », le nom du monstre |
| 酒場六席 | Bar, six places |
| 24時間 ネムラナイ | Supérette « Dort pas », 24 heures sur 24 |
| 全品 一円引き | Tout à moins un yen |
| カラオケ 高音注意 · 歌い放題 | Karaoké, attention aux aigus · chant à volonté |
| 声は大きく | Chantez plus fort |
| カプセルホテル 寝返り不可 · 一泊ぎりぎり | Hôtel capsule, interdit de se retourner · une nuit, tout juste |
| ゆ熱すぎ | Bains (trop chauds) |
| 耳栓専門 · 忘れ傘専門 | Spécialiste du bouchon d'oreille · du parapluie oublié |
| 占い大体 · 近所旅行 | Voyance approximative · Voyages dans le coin |
| 夜間歯科 · 合鍵五分 | Dentiste de nuit · Clefs en cinq minutes |
| 花 おわび用あり | Fleurs, rayon excuses |
| 喫茶 夜更かし | Café « La nuit blanche » |
| 仁義と昼寝 | Honneur et sieste (la devise du patron) |
| 立入禁止 | Défense d'entrer (les cordons de police, aux deux bouts de l'avenue) |
| 売店 昨日の新聞 | Kiosque : les journaux d'hier |
| 広告募集中(三年前から) | Espace publicitaire à louer (depuis trois ans) |
| 本日休業 明日もたぶん | Fermé aujourd'hui, demain aussi sans doute |
| 回送中 | Taxi pas libre |
| 本日の麺 写真と違います | Nouilles du jour, différentes de la photo |
| 歌える店 三十分 百円 · 延長 永遠に · 拍手 別料金 | Ici, on chante : 100 yens la demi-heure · prolongation éternelle · applaudissements en supplément |
| 仮眠できます 一晩 ぎりぎり · 一生 応相談 · いびき歓迎 | On peut y somnoler : une nuit, tout juste · toute une vie, à discuter · ronfleurs bienvenus |
| 本日のおすすめ 昨日の残り | Suggestion du jour : les restes d'hier |
| 枯れ花 半額 | Fleurs fanées à moitié prix |
| ご案内 (colonnes des étages) | Ce qu'on fait à chaque étage : danser, jouer, perdre ; boire, tourner, aspirer ses nouilles ; chef de clan, dormir, tremper ; crier, chanter, acheter |
| もう一回 · 一発勝負 · 替え玉無限 | Bannières : Encore une fois · Tout sur un coup · Nouilles à volonté |
| 年中眠い · おにぎり祭 · 空きあり | Bannières : Sommeil toute l'année · Fête de l'onigiri · Places libres |
| 千客 | Mille clients (la pièce du chat) |
| お願い : 走らない 撃たない 転ばない 全部無理 | Prière de ne pas courir, ni tirer, ni tomber. Tout ça est impossible. |
| お品書き : 並 八百円 大 九百円 特大 無理 水 熱い | Menu : normal 800 yens, grand 900, très grand : non, eau : chaude |
| 迷い猫 名はもち 態度大きめ | Chat perdu. Il s'appelle Mochi. Assez prétentieux. |
| 大売り出し 定価のまま · 新曲 発売延期 十四回目 | Grandes soldes, au prix habituel · Nouvelle chanson, sortie repoussée pour la quatorzième fois |
| 音痴祭 出場者全員優勝 | Fête du chant faux : tous les participants gagnent |

### Quand la Horde fait basculer le quartier

À partir de la vague 3, les néons grésillent et une brume monte au ras du sol. À la vague 5, les lanternes rougissent et les enseignes changent. À la vague 8, presque tout s'éteint sous une lune rouge. Le repos rend un peu de lumière. On entend alors une nappe grave, une flûte, des claquoirs et un grelot ; la foule, elle, se tait.

| Enseigne | Ce qu'elle dit alors |
| --- | --- |
| カンオケ町 一番街 夜は終わらない | « Le quartier du Cercueil » (une seule lettre change), première rue : la nuit ne finit pas |
| カンオケ 後ろ注意 · 呪い放題 | Cercueil, attention derrière vous · malédictions à volonté |
| ゲームオーバー アタリ · あと一人だけ! · あの世館 | Partie finie, gagné · encore une personne, une seule ! · la maison de l'au-delà |
| らーめん 首ながめ 丑三つまで | Ramen, cous plutôt longs, jusqu'à l'heure des esprits |
| 見てる · みているよ | Il regarde (la pieuvre) · je te vois (les peluches) |
| すし処 河童 · 化け傘専門 | Sushi du kappa · spécialiste du parapluie hanté |
| のろい · オヤスミ | Malédiction (la pharmacie) · bonne nuit (l'hôtel) |
| 喫茶 夜明けなし · 菊 お供え用あり | Café Sans Aube · chrysanthèmes, pour les offrandes |
| 25時間 ネムレナイ | 25 heures sur 24, « Impossible de dormir » |
| 霊 · 怨 · 呪 | Les lanternes : esprit, rancune, malédiction |
| 目が覚めない水 お皿の水です | Écran géant : l'eau qui ne réveille pas, c'est l'eau de l'assiette (celle du kappa) |
| うしろ 見ないで | Écran géant : derrière… ne regardez pas |

Les autres textes ont la même taille que les premiers, dans la place libre de la planche : `atlas.py` les dessine et écrit leurs places dans `src/app/render/omen-signs.ts`. Déplacer une lanterne dans `street.py`, c'est aussi la déplacer dans `src/app/render/omen-lanterns.ts`.

### Les zones

| Zone | Où |
| --- | --- |
| A, et le sablier | Le milieu de l'avenue |
| B | La piste de danse, au deuxième |
| C | Le bureau du patron de l'hôtel, au deuxième |
| Bases du magot | La cour du sud-ouest, celle du nord-est |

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

## Les cartes des joueurs

« Éditeur de cartes », sur l'accueil : chacun bâtit les siennes avec des salles à emboîter, des meubles et ses propres points de jeu, gardées sur l'appareil et jouables dans l'Arcade. Trois modèles à copier : Chez Gustave, À la Dernière Soif et Concession 13. Voir [l'éditeur](editeur-de-cartes.md).

## Modifier ou ajouter une map

- Une map est une liste de blocs : le décor et les collisions lisent les mêmes.
- Un meuble ouvert dessous : `Masonry.hollow` arrête les corps en entier, et les balles par ses parties pleines seulement.
- Murs de 35 cm au moins, passages de 1,5 m au moins, sinon les bots s'y coincent.
- Dans la ville, `design/town/buildings.py` a les mêmes mesures : changer une porte se fait dans les deux, puis `node tools/town-blocks.mjs`.
- `src/app/sim/town.spec.ts` vérifie que tout est relié et que les départs ne se voient pas.
- Le château est bâti avec `src/app/sim/masonry.ts` (remplir, creuser, escaliers), et ses murs sont dessinés d'après ces mêmes blocs : après un changement, `node tools/castle-blocks.mjs` et `node tools/walkable.mjs`, puis `design/castle/castle.py` avec Blender, puis copier `castle.glb` dans `src/assets/castle/`. `castle.spec.ts` fait les mêmes vérifications que pour la ville.
- La tour, pareil : `node tools/tower-blocks.mjs --sight` (l'option recalcule ce qu'on voit d'où, 3 minutes) et `node tools/walkable.mjs`, puis `design/tower/tower.py` avec Blender, qui copie `tower.glb` dans `src/assets/tower/`. Ses lumières sont calculées d'avance, sans soleil : l'ombre des personnages est une simple tache. `tower.spec.ts` vérifie le reste.
- Bourbon Alley, pareil : `node tools/alley-blocks.mjs` et `node tools/walkable.mjs`, puis `design/alley/alley.py` avec Blender, puis copier `alley.glb` dans `src/assets/alley/`. `alley.spec.ts` vérifie aussi que les bots montent sur les toits et en redescendent.
- Planète K, pareil : `node tools/planet-blocks.mjs` et `node tools/walkable.mjs`, puis `design/planet/planet.py` avec Blender, puis copier `planet.glb` dans `src/assets/planet/`. Le relief est tiré des blocs de sable et de roche, puis érodé ; le script signale les trous et le décor qui s'écarte des collisions. `planet.spec.ts` vérifie aussi les zones et tous les niveaux.
- `design/planet/pieces.json` liste les objets de décor de la Planète K (nom, mesures, collision, triangles, places), pour un futur éditeur de cartes.
- Villa Sépulcre, pareil : `node tools/manor-blocks.mjs` et `node tools/walkable.mjs`. Ensuite `python3 design/manor/atlas.py` (la planche de textures), `design/manor/manor.py` avec Blender, qui compresse `manor.glb` et le copie dans `src/assets/manor/` (`QUICK=1` pour un essai sans lumière ni contrôles). Lumière des lampes, des feux et du ciel : trois valeurs rangées dans chaque sommet. Le script signale les trous, les faces confondues, ce qui bouche une porte et ce qui s'écarte des collisions. `manor.spec.ts` vérifie le reste.
- Les voitures (Bourbon Alley, Karaoké-chō, Villa) ne sont pas dans le décor : `room.cars` les gare (`sim/cars.ts`), des blocs `hidden` les portent, et le jeu pose leur modèle neuf ou abîmé. En ajouter une : ses blocs et un `carAt`, et `cars.spec.ts` vérifie que le moteur se touche de face.
- Karaoké-chō : `karaoke-shell.ts` bâtit un immeuble vide avec ses escaliers, `karaoke.ts` le meuble, `karaoke-fittings.ts` pose les objets, `karaoke-lights.ts` les lampes. Ensuite `node tools/karaoke-blocks.mjs`, `node tools/walkable.mjs`, `python3 design/karaoke/atlas.py` (les textures et les enseignes), puis `design/karaoke/karaoke.py` avec Blender (`QUICK=1` pour un essai sans contrôles), puis copier `karaoke.glb` dans `src/assets/karaoke/`. `karaoke.spec.ts` vérifie le reste. Une carte en chantier se met dans `DRAFTS` (`src/app/sim/maps.ts`) : elle n'apparaît alors qu'avec les réglages Debug.
- `design/manor/pieces.json` : la même liste d'objets que pour la Planète K.
- Les objets de décor sont répertoriés pour un futur éditeur de cartes, avec une image de chacun : voir [les décors](decors.md). Après un changement de décor, refaire l'index.
- Un objet posé en ville ou au château se dessine dans `things.py`, à côté du script de la carte ; s'il est solide, il lui faut aussi son bloc dans `src/app/sim/`.
- Les surprises sont des champs de `Room`, dans `src/app/sim/room.ts`, utilisables par toutes les cartes : gravité (`gravity`), tempête (`storms`), orage (`thunder`), tourelle (`turret`), pièce piégée (`trap`), passage secret (`secret` sur une porte) et vitre qui éclate au passage (`haunt` sur une vitre).
- Pour ouvrir une carte à la horde : ses arrivées dans `Room.hordes`, et son nom dans `HORDE_MAPS` (`src/app/sim/maps.ts`). Sur une grande carte, `Room.within` fait arriver la horde près d'un joueur, un étage comptant triple.
- Garder 80 appels de dessin au plus par vue, 100 pour la première image. Une arme visible dans le monde passe par `arsenal.hang` (`src/app/render/racks.ts`), jamais par une copie ; plusieurs petits objets animés vont dans un `Swarm` (`swarm.ts`) ; l'ombre d'un décor fixe passe par `shadow-only.ts`.
- Augmenter `VERSION` dans `src/app/net/config.ts`.
