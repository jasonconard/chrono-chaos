# Backlog

Ce qui reste à faire ou à essayer. Ce qui est terminé passe dans [l'historique](docs/historique.md). Mis à jour à chaque commit.

États : 🟡 en cours · 🟠 à essayer (codé, ton avis attendu) · 🔵 en attente · ❓ à décider

## À essayer : Planète K

Terminée, à essayer (`src/app/sim/planet.ts`, [docs/maps.md](docs/maps.md)).

| État | Sujet | Détail |
| --- | --- | --- |
| 🟠 | La carte et ses surprises | Parcours, sauts, tempête et tourelle : à essayer sur le téléphone, au doigt et à la manette |
| 🟠 | Ses deux armes | Fusil cafteur et postillonneur : à essayer sur le téléphone |
| 🟠 | Son décor et sa musique « Mirage » | Vaisseau, bunker, canyon, bêtes et végétation. Fluidité à mesurer sur le téléphone |
| 🟠 | Sa troupe | Commandant Vrac, Adjudante Grabuge et Broutille, dans « Équipage perdu » ; quatorze pièces de plus dans le créateur, pour les deux corps. Voix à juger |
| 🔵 | Petits défauts des nouvelles pièces | Sacoche et plaques qui dépassent à genoux ; lacets des bottines et des rangers qui percent l'ourlet (tige à baisser sous un pantalon) |
| 🔵 | La tourelle en ligne | Hors service : la pose des joueurs ne dit pas qui la tient |

## À essayer : Villa Sépulcre

Terminée, à essayer (`src/app/sim/manor.ts`, [docs/maps.md](docs/maps.md)).

| État | Sujet | Détail |
| --- | --- | --- |
| 🟠 | La carte | Cour, serre, cimetière, manoir sur deux niveaux et labo caché : à essayer sur le téléphone |
| 🟠 | Ses surprises | Fusil piégé, passages secrets, orage et coupures, fenêtres qui éclatent : à essayer, et les sons à écouter |
| 🟠 | Son décor et sa musique | Toutes les pièces, la cour, le jardin et les souterrains ; valse au clavecin et à l'orgue. Fluidité à mesurer sur le téléphone |
| 🟠 | Coupure de courant | La cour a été éclaircie : à juger sur le téléphone |
| 🟠 | Zombies et mutants | Mademoiselle Suaire, Père Compost, Monsieur Canapé, Berthe Rogaton, Professeur Démesure et Girolle : leur marche, leurs voix râpeuses, la tête qui saute (avec et sans gore) |
| 🟠 | Créateur : de quoi faire un mort-vivant | 27 pièces pour chaque corps ; un personnage créé avec elles perd la tête lui aussi. À essayer pour chaque corps, puis en partie |
| ❓ | Morts-vivants créés | Les faire marcher en traînant les pieds, et les laisser entrer dans la horde ? |
| 🔵 | Petits défauts | Accroupi, doublure et tablier se croisent (Robe de service, Robe à pois : jupe à refaire) ; rubans de la coiffe à travers un chignon bas (variante à dessiner) ; bras de Berthe Rogaton à l'arc |
| 🟠 | Mode Horde | Vagues, répit, points et fin de partie : à essayer, la difficulté surtout. Seulement sur la Villa, et pas en ligne |

## Programme décidé le 24 décembre 2026

Dans l'ordre, après la Planète K et la Villa Sépulcre.

| État | Sujet | Détail |
| --- | --- | --- |
| 🟠 | Les six cartes auditées et enrichies | Détails, défauts corrigés : à regarder, avec la fluidité et le chargement sur le téléphone |
| 🟠 | Marge de performance | Au pire 63 appels de dessin à 5 bots, 69 à 9 bots, 77 en Zones sur la Planète K (limite 100). Les triangles n'ont pas baissé : jusqu'à 385 000 sur la Planète K à 9 bots. À mesurer sur le téléphone |
| ❓ | Villa : le labo | Les bots n'y passent que 6 % du temps : un soin à la cave, ou une arme plus forte près des cuves |
| ❓ | Villa : le tunnel | 20 m tout droit sans abri : une niche, ou une sortie au milieu |
| ❓ | Tour : les serveurs | Pièce sombre et étroite : une seconde issue, ou une arme de près |
| 🟠 | Six personnages loufoques | Barbotin, Odile Cabriole, Achille Thermidor, Anatole Piquant, Honoré Ramier et Fulgence Cagouille, avec 20 pièces au créateur : à essayer |
| 🟠 | Deux autres loufoques | Hortense Croquetout, plante carnivore, et Enguerrand Coprin, champignon chevalier : à essayer |
| 🔵 | Petits défauts des nouveaux | Mèche sous l'arrière du calot : calot à élargir ; rentrer les cheveux découvre le crâne |
| ❓ | Personnages créés très chargés | Certaines combinaisons (chaudière, heaume de coprin, cheveux frisés) atteignent 15 000 triangles, pour un repère de 10 000 : limiter, alléger les pièces, ou accepter ? |
| ❓ | Ville : une épicerie ouverte | Aujourd'hui pleine ; une boutique à deux portes donnerait un passage à l'ouest, vers la zone C |
| ❓ | Ville : les revolvers du saloon | Abrités derrière le comptoir ; sur la scène ou à l'étage, il faudrait s'exposer |
| ❓ | Château : le coin sud-est | Long couloir sans rien à gagner : un soin, ou ouvrir le passage muré vers les remparts |
| ❓ | Château : la cave | Un seul pilier : deux rangées de casiers à hauteur d'accroupi casseraient la ligne de tir |
| ❓ | Château : l'écurie | L'arme est au fond d'un cul-de-sac : une petite porte vers le coin sud-ouest |
| 🟠 | Quatre robots | Firmin 2000, Toner de Brest, Amédée Soupape et Planton 12 bis, leur troupe « Pièces et main-d'œuvre » et 19 pièces au créateur : à essayer |
| 🟠 | Index des décors | 692 éléments des six cartes, chacun avec son nom, sa taille, son thème et son image : [docs/decors.md](docs/decors.md). Prêt pour le futur éditeur de cartes |
| 🟠 | Mode Ligue | Trois ligues de six matchs aux règles imposées ([docs/ligue-et-defis.md](docs/ligue-et-defis.md)) : à essayer. Seuils réglés sur des parties simulées, à éprouver au doigt |
| 🟠 | Défis | Stand de tir, casse-tout, course, contraintes, quatre épreuves chacun : à essayer. Les stands de tir et les deux hordes de la ligue sont les plus incertains |
| 🟠 | Récompenses | 22 personnages et 12 pièces du créateur à débloquer ; « Tout débloquer » dans la vue debug |
| 🟠 | Le Magot | Un butin par camp, à voler et à ramener chez soi : à essayer. Une base gagne plus souvent en ville (61 %) et au château (58 %) ; sur la Planète K, une partie sur cinq seulement va jusqu'aux 3 butins |
| 🟠 | Le Colosse | Un géant contre tous ; qui l'abat prend sa place : à essayer, et ses pas à écouter |
| 🟠 | Protection rapprochée | Deux manches, camps inversés : le protégé qui tient le plus longtemps gagne. À essayer |

## Idées du 25 décembre 2026, pour plus tard

| État | Sujet | Détail |
| --- | --- | --- |
| 🔵 | Zombies : de vrais sons | On les entend grommeler quand ils s'approchent. Aujourd'hui, seulement une voix râpeuse sur leurs cris |
| 🔵 | Zombies : leur démarche | Ils titubent, et trébuchent parfois. À voir avec la question des morts-vivants créés, plus haut |
| 🔵 | Zombies : des atouts | Selon la sorte : jet d'acide, force augmentée… À doser avec la difficulté de la Horde |
| 🔵 | Radar | En haut à gauche de l'écran ; se désactive dans les règles de l'Arcade |
| 🔵 | Bourbon Alley : les chats | Si on leur tire dessus, ils nous sautent au visage, et peuvent nous tuer |

## En ligne et publication

| État | Sujet | Détail |
| --- | --- | --- |
| 🟠 | Personnages créés en ligne | À essayer entre deux vrais appareils, à la même version |
| 🟠 | Règles, troupe et armes choisies par l'hôte | Les invités les voient dans le salon : à essayer aussi à deux |
| 🟠 | Cartes créées en ligne et en fichier | Essayé entre deux pages du même ordinateur, et dans un émulateur Android. À essayer entre le téléphone et l'ordinateur, puis par WhatsApp |
| 🔵 | Plus de quatre joueurs | Le Worker accepte trois invités (`GUESTS`, `tools/worker/worker.js`) ; l'écran en promettait huit, corrigé. Aller plus loin demande de mesurer la connexion de l'hôte |
| 🔵 | Les autres modes en ligne | Tous sauf le match à mort chacun pour soi se jouent seulement contre les bots |
| 🔵 | Essais | À 3 ou 4 joueurs, en 4G ou 5G, sur l'iPad |
| 🔵 | Mise en ligne sur GitHub Pages | Un tag `vX.Y.Z` publie ; choisir « GitHub Actions » dans Settings > Pages avant |

## Personnages

| État | Sujet | Détail |
| --- | --- | --- |
| 🔵 | Création : quatre à six corps | Deux aujourd'hui |
| 🔵 | Création : petits défauts | Chaussure qui traverse les robes longues en course, genou qui perce les longs manteaux accroupi, tissu à la hanche en roulade, bottes et intérieur du short, plis étirés |
| 🔵 | Troupe : petits défauts | Les cuisses de Victoria percent sa jupe en course ; le pied de Monica effleure son volant |
| 🔵 | Troupe : visages vivants | Ils sont d'un seul bloc, à reprendre un par un. Ceux des personnages créés bougent déjà |

## Plus tard

| État | Sujet | Détail |
| --- | --- | --- |
| 🔵 | Power-ups à ramasser | Dont un sur le toit de la banque, pour y attirer du monde |
| 🔵 | D'autres succès de fin de partie | Tes idées à venir |
| 🔵 | Handicap, profil | Dans les maquettes, absents des menus tant qu'ils ne sont pas codés |
| 🟡 | Éditeur de cartes | [Cadrage](docs/editeur-de-cartes.md) validé. Étape 1 sur 9 réussie : maquettes validées, 144 images par seconde sur le téléphone. [Étape 2A](docs/plans/2026-12-25-editeur-batir-et-jouer.md) finie : bâtir et jouer, en western. [Étape 2B](docs/plans/2026-12-25-editeur-meubler-et-regler.md) finie, à essayer sur le téléphone : meubler, points de jeu, contrôle, ciel et son, cartes dans l'Arcade. [Étape 2C](docs/plans/2026-12-25-editeur-visiter-et-retoucher.md) finie, à essayer sur le téléphone : visite à pied, retouche de ce qu'on vise, cinq bots, photo, battants et barreaux. [Étape 3A](docs/plans/2026-12-25-editeur-dehors.md) finie, à essayer sur le téléphone : huit bâtiments de la ville, six horizons, quatre bords. [Étape 3B](docs/plans/2026-12-25-editeur-terrain.md), finie et essayée sur le téléphone (144 images par seconde, pinceau et poignées confirmés) : relief, eau, sols peints, herbes et clôtures. [Étape 4A](docs/plans/2026-12-26-editeur-partager.md) finie, à essayer sur le téléphone : partager en ligne et par fichier. [Étape 4B](docs/plans/2026-12-26-editeur-hasard.md) finie, à essayer sur le téléphone : la carte au hasard, et « Carte inventée » dans l'Arcade. [Étape 5](docs/plans/2026-12-26-editeur-mecanismes.md) finie, à essayer sur le téléphone : quatorze mécanismes reliés par des fils. [Étape 6](docs/plans/2026-12-26-editeur-tour.md) finie, à essayer sur le téléphone : les bureaux des années 90, à mélanger avec le western, ascenseurs, baies, horizon « Avenue », objets qui réagissent, et bureaux au hasard. [Étape 7](docs/plans/2026-12-26-editeur-envies.md) finie, à essayer sur le téléphone : défis à battre, pancartes, bâtiments à démonter, figurants. [Étape 8A](docs/plans/2026-12-26-editeur-chateau.md) finie, à essayer sur le téléphone : le château, ses créneaux et ses vitraux. Ensuite, [la villa et son laboratoire](docs/plans/2026-12-26-editeur-villa.md) |
| 🟡 | Éditeur : château, à essayer | Étape 8A finie. `#/jeu?essai=chateau` et `#/jeu?essai=epoques`. Reste : les robots descendent peu aux cachots ; un arc de porte coupe les croix de charpente de l'écurie ; sur une carte au hasard de 40 m, les premiers tirages ont un défaut dans 2 à 7 % des cas, effacé en retirant |
| 🟡 | Éditeur : villa, à essayer | Étape 8B finie. `#/jeu?essai=villa`. Reste : les robots vont peu à la crypte et au labo (54 à 57 % des endroits en deux parties), et n'entrent pas d'eux-mêmes dans les cabinets secrets au hasard ; un tapis posé au hasard peut encore traverser un mur dans les autres univers ; le bord d'une trémie reste en pierre claire dans un hall de bois ; une crypte aux arcs du château serait possible avec `Dress.form` |
| 🟡 | Éditeur : Bourbon Alley, à essayer | Étape 8C finie. `#/jeu?essai=ruelle`. Reste : les robots ne montent pas sur les toits ; le soubassement d'une devanture tombe avec sa vitre ; les côtés de l'escalier de fer sont fermés par un grillage ; la corniche dépasse de 17 cm |
| 🟡 | Éditeur : Planète K, à essayer | Étape 8D finie. `#/jeu?essai=planete` et `#/jeu?essai=univers`. Reste : les robots vont peu dans le boyau de la grotte et à la passerelle (50 à 53 % des endroits) ; sur une rue ou une vallée au hasard de 20 m, il n'y a la place que d'un camp ; les sacs de sable sont anguleux de près |
| 🟡 | Éditeur : bureaux, ce qui reste | Rien ne se casse dans le kit des bureaux (vases et bouteilles viennent du western) ; formes de collision approchées pour le vélo d'appartement et le télescope ; les robots ne montent pas d'eux-mêmes sur les toits ; feuilles et gouttes traversent les murs, et l'écran cassé éclaire encore ; les réactions ne sont pas rejouées dans les ralentis, et restent à essayer en ligne et avec des flèches |
| 🟡 | Éditeur : figurants, à essayer | Bêtes et gens à poser, qui réagissent aux tirs. À regarder sur le téléphone avec `#/jeu?essai=vie`. Reste : le visage des gens ne bouge pas (seuls les personnages créés le peuvent) ; ils ne reçoivent pas la lumière des lampes, comme les adversaires ; un fichier de 0,8 à 1,1 Mo par personnage différent, chargé à l'ouverture de la carte |
| 🔵 | Retouches des cartes, d'après l'audit | Acceptées le 26 décembre. Villa et tour : un soin et une arme forte au labo, une niche dans le tunnel de 20 m, une seconde sortie à la salle des serveurs. Trou-les-Mouches : l'épicerie ouverte, avec deux portes à l'ouest ; les revolvers du saloon sur la scène, plus derrière le comptoir. Froidecuisse : un soin au bout du couloir sud-est, des râteliers bas à la cave, une petite porte à l'écurie |
| 🔵 | Personnages créés, d'après l'audit | Accepté le 26 décembre. Un mort-vivant créé traîne les pieds et rejoint la horde ; les mélanges de pièces trop lourds sont allégés |
| 🟡 | Éditeur : bâtiments, ce qui reste | « Démonter » est fait, à essayer sur le téléphone ; saloon et hôtel démontés pèsent presque le double ; pas de façade en brique, en pierre ni en planches blanches pour les imiter. Quelques meubles d'origine reposés pile à leur place sont refusés (roue, outils, râtelier, patère, un tonneau de la forge) ; un objet peut s'accrocher sur une affiche peinte ; battants bruns au lieu des rouges de la ville ; un filet de lumière en haut de certains murs |
| 🟡 | Éditeur : grande carte d'essai trop lourde | « Concession 13 » vue d'un coin : 124 appels de dessin et 685 000 triangles, pour un budget de 100 et 400 000. C'était déjà le cas avant l'étape 3 ; à l'essai de l'étape 1, le téléphone y tenait 144 images par seconde |
| 🟠 | Objets à casser séparés des meubles | Demandé le 25 décembre. Bouteilles, cruches, vases, lampes et pastèques se posent et se cassent, dans l'éditeur comme à Trou-les-Mouches ; meubles vides. Défis « Casse-tout » : plus rien de peint ou de moulé qui ressemble à une cible au saloon, aux cuisines et aux bureaux. À essayer sur le téléphone |
| 🔵 | Histoire | Gardée en idée |
