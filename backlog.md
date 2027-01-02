# Backlog

Ce qui reste à faire ou à essayer. Ce qui est terminé passe dans [l'historique](docs/historique.md). Mis à jour à chaque commit.

## En cours

| Sujet | Détail |
| --- | --- |
| Horde des yōkai, à Karaoké-chō | Cadrage validé le 30 décembre 2026 ([plan](docs/plans/2026-12-30-horde-yokai.md)). Étape 5 codée : les talismans, en ligne aussi ; **à valider en jeu, avec leurs sons, et à deux appareils**. Dame Rancune (vague 8) et Veuve Filandre (vague 9) sont en jeu, **à juger en jouant : difficulté, distance où l'une surgit, obscurité, cadence et sons de l'autre**. La fluidité reste à mesurer sur le téléphone. Les six sont jouables partout depuis le 31 décembre 2026 : quatre libres, Dame Rancune et Veuve Filandre à gagner dans deux nouvelles Hordes de ligue, **dont la difficulté est à juger**. Leurs quatorze pièces sont au créateur. |
| Voitures qui explosent | Cadré le 1er janvier 2027 ([plan](docs/plans/2027-01-01-voitures.md)). Modèles, sons et règles faits, posés à Bourbon Alley (13), Karaoké-chō (4) et à la Villa (1) le 2 janvier. **À essayer en jeu** : dégâts, durée du feu, volume des sons. Dans l'éditeur, dix voitures à poser, qui explosent aussi (fait le 2 janvier, à essayer). |

## À décider

| Sujet | Détail |
| --- | --- |
| Visite en VR, étape 2 | Parties contre des bots et armes validées sur le Quest 3. Menus dans le casque et jeu en ligne en place le 1er janvier 2027, menus et parties essayés sur le Quest 3 (« hyper fluide ») ; à essayer : douze combattants, puis le jeu en ligne à deux. Ajoutés ensuite, et essayés au casque simulé seulement : la Ligue et les défis, ses propres cartes en solo, le radar, les signes des gardes, les talismans, la tourelle et les écrans de surveillance. Puis le créateur de personnage (le personnage debout à côté du panneau), ses personnages à choisir, les règles détaillées et la troupe des bots, ses cartes en ligne quand on est l'hôte, le sang et deux volumes de plus. Il ne manque rien de prévu ([plan](docs/plans/2027-01-01-menus-et-ligne-vr.md)) ([cadrage](docs/plans/2026-12-28-visite-vr.md)) |
| Lecteur de musique | Codé le 31 décembre 2026 : écouter, choisir pour les menus et chaque carte, changer en pause. Sorti en 0.1.21 ; à écouter sur le téléphone ([plan](docs/plans/2026-12-31-lecteur-de-musique.md)) |
| Infiltration | Nouveau genre de défi, de A à B sans se faire voir, à Karaoké-chō d'abord, pour préparer le mode Histoire. Cadrage et maquettes validés le 31 décembre 2026 ; défi jouable, avec trois caméras, un pistolet silencieux et l'équipe de sécurité de l'hôtel, avec ses voix ; dans les Défis depuis le 1er janvier 2027, avec le Chef Ronflemard à gagner ; reste à l'éprouver en vraie partie, du départ au coffre ([plan](docs/plans/2026-12-31-infiltration.md)) |
| Mode Histoire | À cadrer, sans date |
| Plus de quatre joueurs | Sans date. Limite dans `PLAYERS` (`src/app/net/config.ts`) et `GUESTS` (`tools/worker/worker.js`) ; mesurer d'abord la connexion de l'hôte |

## Idées de jeu

Demandées le 30 décembre 2026, à cadrer avant de coder. Chacune au clavier, au tactile et à la manette ; décider si les bots s'en servent.

| Sujet | Détail |
| --- | --- |
| Rambardes et rebords | En place le 31 décembre 2026 : un second appui sur saut projette plus loin, et un appui en l'air face à un rebord fait monter dessus (2,1 m au plus). Les bots et la Horde grimpent aussi. À essayer au pouce, à la manette, au casque et à deux |
| Toits hors d'atteinte | En place le 31 décembre 2026 : les bots et la Horde sautent par-dessus un vide, rambarde comprise, vers tout toit qu'on n'atteint qu'ainsi, et en reviennent (`src/app/sim/jumps.ts`). Restent quelques appuis de fenêtre très étroits sur l'avenue de Karaoké-chō, et le sapin de la Tour. À voir en jeu |
| Bruits de pas | En place le 30 décembre 2026, neuf matières de sol, flaques comprises ; à régler à l'oreille (`tools/make-steps.mjs`, `src/app/audio/treads.ts`) |
| Les mains de son personnage | En place le 31 décembre 2026 : à la première personne, chacun a ses mains (main nue, gant, robot, patte, palme, mort-vivant ; yōkai prêtes) et ses manches, à ses couleurs, créés compris, sur toutes les armes. À juger en jeu |
| Les bonus sur ses mains | En place le 31 décembre 2026 : mains et arme translucides avec le bonus invisible, un peu moins tant qu'un tir ou une blessure le montre, et teintées de la couleur du bonus pour les autres. À juger en jeu |

## Petits défauts

| Sujet | Détail |
| --- | --- |
| Éditeur de cartes | [Liste par univers](docs/editeur-de-cartes.md#ce-qui-reste), rien de gênant |

## À essayer

Codé et testé par la machine : il manque ton avis.

### À plusieurs, sur de vrais appareils à la même version

| Sujet | À regarder |
| --- | --- |
| Groupe en ligne (0.1.19) | Enchaîner des parties en changeant de carte et de mode ; un ami qui arrive en pleine partie ; proposer et adopter une envie ; la pause et son code ; plus d'une heure de suite, avec un joueur en 4G ([plan](docs/plans/2026-12-30-groupe-en-ligne.md)) |
| Horde, sans vie | Le décor s'affiche bien autour de l'ami que l'on suit |
| Tous les modes | Sauf Survie, déjà validé ; avec les bonus, les règles et les armes de l'hôte ([plan](docs/plans/2026-12-26-modes-en-ligne.md)) |
| Handicap, titres et succès | Handicap d'un seul côté, puis des deux ; le titre de chacun au salon ; l'invité retrouve ses victimes et ses succès dans son profil |
| Tourelle et pieuvre-bouilloire | La tourelle : s'asseoir, tirer, se lever, y mourir. La pieuvre : la réveiller à plusieurs |
| Cartes créées | Du téléphone à l'ordinateur, puis par WhatsApp |
| Trois ou quatre joueurs | En 4G ou 5G, et sur l'iPad |

### Seul, sur le téléphone : les cartes

| Sujet | À regarder |
| --- | --- |
| Fluidité et chargement | Les sept cartes, surtout la Planète K à 9 bots et Karaoké-chō (l'avenue, puis depuis les toits) |
| Planète K | Parcours, sauts, tempête et tourelle ; fusil cafteur et postillonneur ; musique « Mirage » ([carte](docs/maps.md)) |
| Villa Sépulcre | Parcours, fusil piégé, passages secrets, orage et fenêtres ; la cour pendant une coupure de courant ; les sons ([carte](docs/maps.md)) |
| Objets à casser | À Trou-les-Mouches et dans les défis « Casse-tout » |
| Éditeur de cartes | Objets cassables des bureaux, façades, battants rouges, figurants (`#/jeu?essai=vie`) |
| Karaoké-chō dans l'éditeur | « Rue de la Fausse-Note » et « Karaoké-chō bis » : fluidité (jusqu'à 390 000 triangles), enseignes, sons ; une carte au hasard sur l'asphalte |

### Seul, sur le téléphone : les modes et leurs réglages

| Sujet | À regarder |
| --- | --- |
| Horde | La difficulté surtout, dès la vague 3 ; à Karaoké-chō, le rythme et la fluidité ([plan](docs/plans/2026-12-26-zombies.md)) |
| Le Magot, Le Colosse, Protection rapprochée | Magot : une base gagne plus souvent en ville (61 %) et au château (58 %), et peu de parties finissent sur la Planète K. Colosse : ses pas. Protection : les deux manches |
| Ligue, défis et succès | Seuils réglés sur des parties simulées ; les plus incertains : stands de tir, hordes de la ligue et « Heure de pointe » ([défis](docs/ligue-et-defis.md), [succès](docs/succes.md)) |
| Bonus et radar | Durée, force et places des quatre bonus ; l'invisible sur un vrai écran ; la portée du radar |
| Robots | Leurs balades : plus vivantes, ou trop dispersées ? Leur visite des cabinets secrets, sur une carte au hasard de la villa ou de la ruelle |

### Seul, sur le téléphone : les personnages

| Sujet | À regarder |
| --- | --- |
| Zombies et mutants | Marche, voix, tête qui saute, faux pas et chutes ; en fabriquer un dans le créateur |
| Derniers arrivés | Les huit loufoques, les quatre robots, Jun, Reiko, Maître Wasabi, Ponpon et Franky : allure, voix, visage, et leurs pièces au créateur |
| Visages des robots et des animaux | Les seize, dans l'écran « Perso » : regard, paupières, bouche et gags |
| Façons de courir | Les douze, sur les personnages et dans le créateur (Attitude, tout en bas) |
| Longs manteaux et robes | Au créateur : à genoux, en marche accroupie, en roulade |

### Commandes et autres appareils

| Sujet | À regarder |
| --- | --- |
| Menus à la manette | Tout parcourir à la croix et au stick, A, B, L1, R1 et Start ; la sélection se voit toujours ; pas de « Rejouer » par mégarde. « Votre envie » aussi |
| Profil | Le clavier du téléphone ne cache pas le champ du nom ; chiffres et records justes après une partie |
| iPhone et iPad | La page ne zoome plus, dans Safari et depuis l'icône ; les listes défilent, et l'éditeur se zoome toujours à deux doigts |
| Vibrations du navigateur | Hors du mode silencieux |
| Visite en VR, sur le Quest 3 | Les cartes, vides puis avec du monde (X), et copier les mesures ; nausée ou non, taille du décor, portes, assis et debout, retirer puis remettre le casque ; pluie, vitres et eau, œil par œil |
| VR, la suite, sur le Quest 3 | Une épreuve de la Ligue et le coffre du patron au casque ; radar lisible près de la main gauche ; arcs des gardes autour du regard ; bond sur un garde sans nausée ; tourelle de la Planète K (viser avec la main, chaleur au poignet) ; une carte de l'éditeur avec ordinateur et caméras : taille de l'écran, fluidité ; créer un personnage : taille et place du personnage, visage de près sans gêne, petits carrés de couleur faciles à viser, attente à chaque pièce, photo ; régler une partie ; apporter une de ses cartes en ligne |
