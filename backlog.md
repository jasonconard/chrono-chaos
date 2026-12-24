# Backlog

Les idées pour le jeu et où elles en sont. Mis à jour à chaque commit.

États : 🔵 en attente · 🟡 en cours · 🟠 à essayer (codé, ton avis attendu) · ❓ à décider · ✅ terminé

## Combat

| État | Idée | Notes |
| --- | --- | --- |
| ✅ | Ralenti du dernier coup de la partie | La caméra suit la balle, puis la chute ; pas de ralenti si la partie finit au temps |
| ✅ | Munitions limitées par arme | Réserve en plus du chargeur ; la poêle à frire quand tout est vide |
| 🟠 | L'effort du bras se sent en tendant l'arc | Vibrations de plus en plus fortes, déclic à fond, puis tremblement ; lance-pierre aussi, plus doux |
| 🟠 | Reprendre ses flèches et carreaux plantés | Arc et arbalète, au sol ou au mur, celles des autres aussi ; 40 s avant de disparaître |
| ✅ | Récupérer l'arme et les munitions d'un vaincu | En passant près de sa dépouille |
| ✅ | Mode gore, désactivé par défaut | Giclées et taches au sol ; autre couleur pour les extraterrestres, huile pour les robots |
| ✅ | La dynamite blesse aussi son lanceur | Les potions aussi |
| ✅ | Touché en chargeant : le viseur bouge, la charge reste | Arc, lance-pierre, dynamite, potions |
| ✅ | Recul des armes à fort impact | |
| ✅ | Arc et lance-pierre plus forts d'en haut | +8 % par mètre, 40 % au plus |
| ✅ | Succès de fin de partie, à la TimeSplitters | Une vingtaine, dont Sniper, Sanguinaire et Peureux ; d'autres idées à venir |
| ✅ | Kits de soin et d'armure à ramasser, plus de santé qui remonte seule | |
| ✅ | Petit éclaboussement quand un tir touche | |
| ✅ | Sifflement aigu quand un tir passe près des oreilles, façon GoldenEye | |
| ✅ | Peu de santé : halo rouge et souffle fort | |
| ✅ | Viseur qui monte et descend doucement au repos, comme une respiration | |
| ✅ | Enjamber rambardes et fenêtres | |
| ✅ | Tête visible au-dessus d'un abri : touchable | |

## Écrans et commandes

| État | Idée | Notes |
| --- | --- | --- |
| ✅ | Commandes tactiles à deux pouces | |
| ✅ | Réglages au doigt, partage du code de partie | À essayer sur le téléphone |
| ✅ | Écran titre, réglages, pause, en ligne, HUD d'après les maquettes | |
| ✅ | Titre du jeu : « Chrono Chaos » | Logo sur l'écran titre (`design/logo/`) |
| 🟠 | Nouveaux menus : accueil et quatre étapes (mode, carte, règles, perso) | Style cyan et cybernétique, sur tous les écrans. Tout est déjà rempli : on joue quand on veut |
| 🟠 | Debug : se balader seul dans une carte | En bas des réglages |
| ✅ | Le bref parasite quand on change d'écran | Gardé |
| 🟠 | Sons et vibrations des menus | Se déplacer, choisir, revenir, lancer, cran de jauge ; vibration forte en cochant « Vibrations » |
| 🟠 | Musique du menu : « Néon » | Deux minutes en boucle, avec 30 s de calme puis une reprise ; volume à part dans les réglages. Composée en code (`tools/make-music.mjs`, qui garde aussi Horloge et Orage) |
| 🟠 | Musique du château : « Gothique » | Gardée ; joue en partie, plus bas que les bruits, et s'arrête en pause |
| 🟠 | Musique de la ville : « Cow-boy » | Gardée dans sa deuxième version, menée à l'harmonica ; à juger en partie, avec les tirs |
| 🟠 | Nouveau personnage : Monica Gothica | Organiste gothique, d'après une illustration ; dans la troupe. À juger : sa voix (hauteur 1,08, réglable dans la vue debug). Défauts connus : le pied effleure le volant en course |
| 🟠 | Carte « Tour Kurosaki » (années 90) | Trois étages autour d'un atrium, façades à briser, chute mortelle, 233 objets cassables. 144 images/s à 10 combattants, mesuré sur le téléphone. À juger : la chauffe sur une longue partie, la lumière des serveurs et des escaliers, le clignotement des néons |
| 🟠 | Carte « Bourbon Alley » (années 30) | Nuit après la pluie, bar clandestin, banque, garage, hôtel, toits. 144 images/s à 10 combattants, mesuré sur le téléphone. À juger : la lisibilité dans les ruelles bleues, la force des halos |
| 🟠 | Douze nouvelles armes | Lance-grenades, lance-roquettes, fusil à pompe calibre 12, 9 mm (seul et en paire), micro-mitraillette, 1911, précision à lunette, mines laser, Molotov, poing américain, extincteur. L'ancien fusil à pompe s'appelle « Canon scié » |
| 🟠 | Maintenir pour viser, relâcher : lance-roquettes, lance-grenades, mines | Le trait montre les rebonds ; la mine se lance et se colle où l'on vise, son rayon annoncé |
| 🟠 | Brouillard translucide de l'extincteur | Remplace les boules opaques |
| 🟠 | Le souffle des explosions pousse | Tout le monde, tireur compris : on peut sauter plus haut avec une roquette |
| 🟠 | Bots : ils vont s'équiper | Une arme du set d'abord, et un détour pour celles qu'ils n'ont pas |
| 🟠 | Six nouveaux personnages | Sam Mallone, Dahlia Swing, Don Gelato (années 30) ; Jack Dalton, Victoria Stern, Kévin Octet (années 90). À juger : leurs voix, à la hauteur réglable dans la vue debug |
| 🟠 | Musiques des deux nouvelles cartes | « Bourbon » (swing, 1 min 24) et « Kurosaki » (film d'action, 1 min 56), composées en code |
| 🟠 | Gyroscope : jauge à 16 crans | De ×0,25 à ×4, « Non » au premier cran ; l'ancien choix est repris |
| 🟠 | HUD dans le même style | Panneaux coupés, santé en segments cyan (rouge à bout), boutons à huit côtés, à la même place |
| 🟠 | Règles de la partie | Victimes (jauge de 5 à 100), durée (jauge de 3 min à 1 h, puis sans limite), un tir tue, soins, nombre et niveau des bots, armes |
| 🟠 | Trois personnages pour la Planète K | Commandant Vrac (pilote alien), Adjudante Grabuge (bunker), Broutille (mécanicienne alien). À juger : leurs voix, à la hauteur réglable dans la vue debug. Restent à mettre dans la troupe de la carte |
| 🟠 | Refonte des menus | Codée d'après la page « Chrono Chaos, refonte UX » de Pencil, 18 planches. Accueil et modes sans personnages, horloge qui change de carte avec un parasite, troupes d'adversaires, frise des époques, set d'armes séparé du catalogue, création en cinq rubriques avec défaire et refaire, salon |
| 🟠 | Vibrations des menus | Appuis plus francs, un cran à chaque époque qui défile, le parasite de l'horloge. Force à régler sur le téléphone |
| 🟠 | Troupes d'adversaires | Choisies depuis les règles, ligne « Troupe » (décidé : pas sur l'écran Carte). Une conseillée par carte, des thèmes, les siennes (personnages créés compris) ; ne décide que des bots |
| ✅ | Photos des cartes refaites | Sans combattants ni curseur |
| 🟠 | Règles, troupe et armes choisies par l'hôte en ligne | Les invités les voient dans le salon. Une version 38 ne joue pas avec une plus ancienne |
| 🔵 | Handicap | Dans les premières maquettes, pas encore codé |
| 🔵 | Défis, profil | Dans les maquettes, absents de l'accueil tant qu'ils ne sont pas codés |
| ✅ | Mode « Match à mort en équipe » | Deux camps, score commun, tir allié au choix ; repère cyan au-dessus des alliés |
| ✅ | Mode « Survie » | Jauge de 1 à 100 vies ; éliminé, on suit les survivants ou on passe au résultat |
| 🟠 | Mode « Compte à rebours » | Chrono personnel : 1 min 30, +20 s par victime, −10 s par chute ; départ et gain sur des jauges |
| 🟠 | Le sablier | Le garder 60 s ; il ralentit son porteur de 15 %, et rentre à sa place après 12 s à terre. Contre les bots |
| 🟠 | Zones | Deux camps, trois lieux fixes par carte : 3 s pour en prendre un, 1 point par seconde ensuite, 200 points |
| 🟠 | Virus | Un contaminé tiré au sort, mains nues, plus rapide mais plus fragile ; il transmet au toucher. Le dernier sain gagne, ou tous les sains à la fin du temps |
| 🔵 | Mode Horde | Des zombies par vagues, lents mais nombreux, à mains nues. Avec le manoir |
| 🔵 | Les autres modes en ligne | Pour l'instant contre les bots seulement |
| 🔵 | Plus tard : histoire, ligue, éditeur de cartes | Gardés en idée, absents des menus pour l'instant |
| 🔵 | Power-ups à ramasser | Dont un sur le toit de la banque, pour y attirer joueurs et bots ; l'armure de la ruelle ne bouge pas |
| 🟠 | Icône de l'app d'après le logo | L'horloge et les deux « C » ; aussi sur la PWA et l'écran de démarrage (`npm run icons`) |

## Cartes

| État | Idée | Notes |
| --- | --- | --- |
| ✅ | Deuxième map : château médiéval, la nuit | 44 × 34 m sur trois niveaux ; fluidité à vérifier sur le téléphone |
| ✅ | Nom du château : « Froidecuisse » | |
| 🟠 | Château : toit de la chapelle | L'escalier est retiré : on saute depuis les tonneaux du rempart est ; l'armure y reste, les bots n'y vont pas |
| 🟠 | Dos des escaliers, faces qui tremblent, donjon coupé, menu caché, arches traversables | Corrigé, avec un contrôle automatique à chaque construction des cartes |
| ✅ | Ville : poteaux, rampes d'escalier et tonneaux des porches solides | On tire à travers les barreaux des balcons et des rampes (château aussi). À essayer : ne pas s'y accrocher en courant |
| ✅ | Tirer sous les voitures et les meubles | Contrôle automatique des blocs invisibles pleins de vide ; mur est du barbier et grille du shérif refaits |
| ✅ | Vitres transparentes et cassables | 35 fenêtres de la ville : balles, regards et corps passent, le verre éclate et revient à la partie suivante |
| ✅ | Choix de la map dans le menu, ou au hasard | En ligne, l'hôte choisit |
| 🟠 | Château : lustre à faire tomber | Il écrase ceux qui sont dessous, le point va au tireur |
| 🟠 | Château : éléments qui bougent et sons d'ambiance | Sons choisis sans écoute, au spectre : à juger à l'oreille |
| 🔵 | Alléger les ombres de la ville | Pas utile sur le RedMagic (budget relevé à 400 000 triangles) ; à faire seulement si l'iPad peine. Environ 45 000 triangles de moins par image |
| ✅ | Nom de la ville : « Trou-les-Mouches » | |
| 🟠 | Ville : une planche entre l'étage du saloon et le toit de la banque | On marche sur le toit, autour du dôme, et on saute le parapet pour redescendre. Les bots n'y vont que pour déloger quelqu'un |
| ✅ | Le balcon reste comme il est | |
| ✅ | Sons d'ambiance | Vent, piano, rafale, portes, bois, cloche, train, cheval, corbeau, brouhaha, enseigne ; sans crédits |
| 🔵 | Textures PixelLab | Crédits : à valider avant |
| ✅ | Étages du saloon et de l'hôtel, contours de la ville | |

### Tour Kurosaki : corrections à faire

D'après les captures du 24 décembre 2026 (`tmp/captures`, hors Git ; le numéro est celui de la capture). Corrigé le 24 décembre, à revoir en jeu, sauf les deux lignes à décider. Meubles et détails : `design/tower/fittings.py` ; ville : `outside.py` ; textes : `atlas.py`, puis reconstruire la tour.

| État | À corriger | Notes |
| --- | --- | --- |
| 🟠 | Bandes dorées derrière les vitres du nord (3, 6, 7, 13, 17) | Un immeuble déformé, large de 311 m, passe à 10 m de la façade : ses fenêtres s'étirent en bandes. Le script prévoit 24 m au plus ; cause à trouver |
| 🟠 | Chemin de câbles qui traverse le trou du chantier (1) | 62ᵉ, au-dessus des serveurs : le couper net au bord, avec des bouts qui pendent |
| 🟠 | Panneau « Attention, plancher facultatif » qui perce la bâche (3) | 62ᵉ : le déplacer ou le poser devant la bâche |
| 🟠 | Cadre accroché sur une vitre (4) | 61ᵉ, cuisine (`tower-fittings.ts`, x = −16,2) : le mettre sur un vrai mur |
| 🟠 | Cadre qui flotte dans une porte (16) | 62ᵉ, secrétariat (`tower-fittings.ts`, x = −18,6) : même correction. Ajouter un test : aucun cadre devant une porte ou une vitre |
| 🟠 | Cadre posé sur le panneau « WC » (12) | 60ᵉ (`tower-fittings.ts`, x = −13,2) |
| 🟠 | Publicité « POF ! » coupée à gauche (5, 15) | Environ un quart de l'affiche est enfoncé dans l'immeuble : l'avancer. Vérifier aussi « Hôtel Lune » au sud-est, qui mord un peu |
| 🟠 | Textes illisibles (6, 7) | Mot du frigo (il déborde aussi du papier jaune) et menu du buffet : écrits en 6 et 7 px. Agrandir les images, et revoir les autres petits textes |
| 🟠 | Poignées du frigo en double (6) | Dessinées sur l'image et modélisées à côté : n'en garder qu'une |
| 🟠 | Porte de cabine qui traverse le lavabo (10) | 60ᵉ, toilettes de droite : 10 cm de trop ; à régler avec les nouvelles cabines, plus bas |
| 🟠 | Dossier du trône qui barre l'écriteau (13) | On ne lit plus « Le père » ; l'écriteau dépasse aussi en haut : le baisser ou le réduire |
| 🟠 | Grand escalier creux vu d'en dessous (14) | Volée du 61ᵉ au 62ᵉ : il manque le dessous, on voit à travers, et la barre de laiton semble flotter |
| 🟠 | Numéro « 60 » enfoncé dans les marches (18) | Dans les deux cages d'escalier : le remonter ou le mettre sur le palier |
| 🟠 | Franchir les obstacles bas juste en avançant (2, 17) | Sans le bouton de saut : monter sur la pile de poutres du chantier (50 cm), enjamber le muret d'une cloison vitrée une fois la vitre brisée (45 cm, secrétariat du 62ᵉ). Fait le 24 décembre : jusqu'à 55 cm, sauf au bord du vide (il faut sauter). Règle de jeu : vaut pour toutes les cartes, et pour les bots |
| 🟠 | Eau animée, flaques plus naturelles (4, 8, 11, 19) | Jets de la fuite et de la fontaine qui coulent ; flaques au contour irrégulier et transparentes, au lieu de disques bleus |
| 🟠 | Cabines de toilettes à refaire, avec des portes à ouvrir et fermer (8, 10, 11) | Pour s'y cacher, comme dans GoldenEye. Aujourd'hui, 0,70 m de porte pour 1,40 m d'ouverture. Fait le 24 décembre : quatre portes, avec F, RB ou un bouton tactile ; fermées, elles cachent des bots mais pas des balles ; les bots les ouvrent ; elles marchent en ligne |
| 🟠 | Guirlandes qui scintillent (5) | Les ampoules alternent de temps en temps |

### Bourbon Alley : corrections à faire

D'après les captures du 24 décembre 2026 (`tmp/captures-2`, hors Git ; le numéro est celui de la capture, la 22 et la 23 sont identiques). Tout est fait le 24 décembre 2026, à essayer. Trois fausses fenêtres sont devenues de vraies vitres, qu'on peut casser et enjamber (réception de l'hôtel, blanchisserie, garage). Rues : `design/alley/streets.py` ; intérieurs : `inside.py` ; textes : `atlas.py`, puis reconstruire la carte.

| État | À corriger | Notes |
| --- | --- | --- |
| 🟠 | Corniche qui barre les enseignes (21, 29) | « Mordicus & Fils » et « Épicerie Zanzi » : la corniche dépasse plus que l'enseigne. Descendre les enseignes ou couper la corniche |
| 🟠 | Fenêtre posée sur une inscription (27) | Arrière-cour, mur ouest : elle cache le début de « les billets de 100 se lavent à froid » |
| 🟠 | Poteaux devant le panneau « Travaux » (28) | Barrières des quatre bouts de rue : avancer le panneau devant les poteaux |
| 🟠 | Bande bleue sous les barrières (28) | On voit le vide entre la chaussée et la rue du lointain : prolonger le sol |
| 🟠 | « De retour dans 5 minutes » déborde de son papier (30) | Vitrine de l'épicerie : élargir le papier ou réduire le texte |
| 🟠 | Porte « Bureau du boss » à retirer (20) | Étage de la banque : simple image sur le mur, inutile puisque la pièce est ouverte |
| 🟠 | Table ronde dans une table carrée (25) | Salon de l'hôtel : deux plateaux à la même hauteur ; n'en garder qu'un |
| 🟠 | Caisse de vinaigre dans l'appui d'une fenêtre (24) | Ruelle de La Lessiveuse : la caisse est aussi devant la vitre ; la décaler |
| 🟠 | Fausses fenêtres (22, 26) | Images plates : montrer un intérieur, comme par les vraies vitres d'à côté. Là où il y a une pièce derrière, une vraie vitre est possible ; ailleurs, un faux intérieur en profondeur. Surveiller le budget de triangles |
| 🟠 | Fenêtres trop répétées (22, 26) | Trois dessins allumés seulement (rideaux, homme au chapeau, chat) et un éteint : en ajouter, et varier |
| 🟠 | Personne aux fenêtres | Demandé le 24 décembre : les habitants dessinés derrière les vitres font peur |
| 🟠 | Pas de fausse pièce sur un bâtiment où l'on entre | Volets, stores ou rideaux tirés à la place, ou pas de fenêtre ; les fausses pièces restent sur les immeubles fermés |

### Carte extraterrestre : à construire (cadrée le 24 décembre)

| État | Sujet | Détail |
| --- | --- | --- |
| 🔵 | La carte | Désert d'une autre planète, environ 90 × 55 m : vaisseau écrasé et sa traînée de débris à un bout, bunker à l'autre, canyon, arche où monter et ravin abrité entre les deux. De longues lignes de vue ; les deux camps servent de départs en équipe |
| 🔵 | Ses surprises | Gravité réduite, tempête de sable par moments, tourelle fixe au bunker |
| 🔵 | Ses armes et sa troupe | Fusil de précision à énergie, pistolet alien, deux ou trois personnages (alien, soldat du bunker) |

### Manoir : à construire (cadré le 24 décembre)

| État | Sujet | Détail |
| --- | --- | --- |
| 🔵 | La carte | Années 1960 : cour (grille, fontaine à sec, cimetière) et manoir (grand hall à double escalier, salle à manger, bibliothèque, couloirs étroits, labo caché) |
| 🔵 | Ses surprises | Fusil au mur qui déclenche un plafond qui descend, passages secrets, orage et coupures de lumière, fenêtres qui éclatent |
| 🔵 | Zombies et mutants | Personnages à part entière, et pièces dans l'éditeur pour les deux corps |
| 🔵 | La tête des zombies | Abattu d'un tir à la tête : elle saute et roule, le corps fait encore quelques pas. Toujours actif, sans sang hors du mode gore |

## En ligne et publication

| État | Idée | Notes |
| --- | --- | --- |
| 🔵 | Essai à 3 ou 4 joueurs | |
| 🔵 | Essai en 4G ou 5G | |
| 🔵 | Essai sur l'iPad | |
| ✅ | Dépôt GitHub | https://github.com/jasonconard/chrono-chaos (public) ; chaque envoi lance lint, tests et build |
| 🔵 | Mise en ligne sur GitHub Pages | Un tag `vX.Y.Z` publie, comme pour retro-ng-kart ; choisir « GitHub Actions » dans Settings > Pages avant |
| 🔵 | Alerte de consommation Cloudflare | |
| ✅ | Hana : du relief sur le visage | Puis joues plus fines, yeux un peu plus petits, bouche un peu plus large |
| ✅ | Une forme de visage propre à chaque personnage féminin | Contour, mâchoire, nez, yeux, lèvres (`design/roster/visage.py`) ; Rosa et Alba à peine retouchées ; Lady Ophélia garde son ancien visage |
| 🟠 | Création de personnages, en solo | Femme et homme, plus de 140 pièces par corps, visage en six traits, barbes, toutes les couleurs, dix enregistrés, à jouer ou à mettre dans une troupe : [décisions et étapes](docs/creation-personnages.md) |
| 🟠 | Personnages vivants dans les menus | Décidé le 24 décembre 2026 : gestes d'attente qui s'enchaînent seuls (s'épousseter, regarder autour de soi, s'étirer…), pose à choisir et enregistrée avec le personnage. Écran de création, choix du personnage (toute la troupe) et fin de partie |
| 🟠 | Visages vivants (personnages créés) | Clignement des yeux, émotions qui accompagnent les gestes, humeur à choisir et enregistrée. La troupe a des visages d'un seul bloc : à reprendre un par un, plus tard. Pas de réactions en partie pour l'instant |
| 🟠 | Personnages créés en ligne | Salon, partie et classement ; l'hôte peut mettre les siens dans sa troupe. À essayer entre deux vrais appareils, à la même version |
| 🟠 | Personnages créés : silhouette | Dix jauges (taille, corpulence, tête, épaules, poitrine, ventre, hanches, bras, cuisses, mollets) et dix silhouettes toutes prêtes. Les zones à toucher suivent la taille, pas l'épaisseur |
| 🟠 | Personnages créés : garde-robe de la Planète K | Quatorze pièces par corps, tirées de Vrac, Grabuge et Broutille : trois tenues, trois hauts, deux bas, trois paires de chaussures, trois couvre-chefs. À essayer dans le jeu. Défauts connus : les dreadlocks traversent le bandeau à pois, un gros chignon ou une crinière traverse le couvre-nuque du casque |
| 🟠 | Personnages créés : tenues complètes et jambes | Quatorze tenues et onze paires de jambes pour chaque corps. Défauts connus : une chaussure traverse les robes longues en course, un genou perce les longs manteaux accroupi, quelques plis et motifs étirés. Cumuler les pièces les plus lourdes d'un homme donne 12 315 triangles, au-dessus des 11 500 prévus |
| 🔵 | Personnages créés : quatre à six corps | |
| 🔵 | Personnages créés : petits défauts | Coin de tissu à la hanche pendant la roulade, tige des santiags et rangers avec le short, intérieur du short genou plié |
| 🟠 | Retouches : chapeau de Lucienne, jambes de Hana, mèche d'Ada, crâne de Mélisande, pantalons de Jack et Kévin | Même trou sur le crâne comblé chez sept autres : Nefret, Otto, Juno, Comète, Johnny, Alba, Anselme |
| 🔵 | Victoria : les cuisses percent la jupe en courant | Vu en corrigeant Jack et Kévin |
| 🔵 | Ajouter les nouveaux personnages à la galerie partagée | |
| ✅ | Parties en ligne en Wi-Fi | |
