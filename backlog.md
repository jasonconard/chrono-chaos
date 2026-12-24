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
| 🔵 | Règles choisies par l'hôte en ligne | Pour l'instant, les règles conseillées |
| 🔵 | Handicap, et troupe d'adversaires à choisir | Dans les maquettes, pas encore codés |
| 🔵 | Défis, profil | Dans les maquettes, absents de l'accueil tant qu'ils ne sont pas codés |
| ✅ | Mode « Match à mort en équipe » | Deux camps, score commun, tir allié au choix ; repère cyan au-dessus des alliés |
| ✅ | Mode « Survie » | Jauge de 1 à 100 vies ; éliminé, on suit les survivants ou on passe au résultat |
| 🟠 | Mode « Compte à rebours » | Chrono personnel : 1 min 30, +20 s par victime, −10 s par chute ; départ et gain sur des jauges |
| 🔵 | Modes suivants | Dans l'ordre : Le sablier, puis Zones. Saut d'époque : abandonné |
| ❓ | Mode « Paradoxe » | Ceux qu'on touche changent de camp : à garder ou non |
| 🔵 | Équipe, survie et compte à rebours en ligne | Pour l'instant contre les bots seulement |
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
| 🟠 | Création de personnages, en solo | Femme et homme, 62 pièces, toutes les couleurs, dix enregistrés, à jouer ou à inviter en bots : [décisions et étapes](docs/creation-personnages.md) |
| 🟠 | Personnages créés en ligne | Salon, partie et classement ; l'hôte peut inviter les siens en bots. À essayer entre deux vrais appareils, à la même version |
| 🔵 | Personnages créés : quatre à six corps, puis tenues complètes | Robes, armures, longs manteaux |
| 🔵 | Personnages créés : petits défauts | Coin de tissu à la hanche pendant la roulade, tige des santiags et rangers avec le short, intérieur du short genou plié |
| 🟠 | Retouches : chapeau de Lucienne, jambes de Hana, mèche d'Ada, crâne de Mélisande, pantalons de Jack et Kévin | Même trou sur le crâne comblé chez sept autres : Nefret, Otto, Juno, Comète, Johnny, Alba, Anselme |
| 🔵 | Victoria : les cuisses percent la jupe en courant | Vu en corrigeant Jack et Kévin |
| 🔵 | Ajouter les nouveaux personnages à la galerie partagée | |
| ✅ | Parties en ligne en Wi-Fi | |
