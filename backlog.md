# Backlog

Ce qui reste à faire ou à essayer. Ce qui est terminé passe dans [l'historique](docs/historique.md). Mis à jour à chaque commit.

États : 🟡 en cours · 🟠 à essayer (codé, ton avis attendu) · 🔵 en attente · ❓ à décider

## À essayer : Planète K

Terminée, à essayer (`src/app/sim/planet.ts`, [docs/maps.md](docs/maps.md)).

| État | Sujet | Détail |
| --- | --- | --- |
| 🟠 | La carte et ses surprises | Parcours, sauts, tempête et tourelle : à essayer sur le téléphone, au doigt et à la manette |
| 🟠 | Ses deux armes | Fusil cafteur et postillonneur : à essayer sur le téléphone |
| 🟠 | Son décor et sa musique « Mirage » | Vaisseau, bunker, canyon, bêtes et végétation. Fluidité à mesurer sur le téléphone : 358 000 triangles et 91 appels de dessin au pire |
| 🔵 | Petits défauts du décor | Balles arrêtées entre les lits superposés et les étagères ; poteaux des panneaux et cairns qui se traversent ; salles du bunker un peu vides |
| 🟠 | Sa troupe | Commandant Vrac, Adjudante Grabuge et Broutille, dans « Équipage perdu » ; quatorze pièces de plus dans le créateur, pour les deux corps. Voix à juger |
| 🔵 | Petits défauts des nouvelles pièces | Chignon et longs cheveux qui traversent le casque du désert, sacoche et plaques qui dépassent à genoux, lacets qui percent l'ourlet |
| 🔵 | La tourelle en ligne | Hors service : la pose des joueurs ne dit pas qui la tient |

## En cours : Villa Sépulcre

Jouable, avec un décor provisoire (`src/app/sim/manor.ts`, [docs/maps.md](docs/maps.md)).

| État | Sujet | Détail |
| --- | --- | --- |
| 🟠 | La carte | Cour, serre, cimetière, manoir sur deux niveaux et labo caché : à essayer sur le téléphone |
| 🟠 | Ses surprises | Fusil piégé, passages secrets, orage et coupures, fenêtres qui éclatent : à essayer, et les sons à écouter |
| 🔵 | Son décor et sa musique | Tout reste à modeler, la bête des fenêtres aussi (une silhouette en tient lieu) ; les blocs peints servent en attendant |
| 🔵 | Zombies et mutants | La horde se bat avec des corps provisoires (`BODIES`, `src/app/sim/horde.ts`). À faire : des personnages, et des pièces dans l'éditeur pour les deux corps |
| 🟡 | La tête des zombies | Elle disparaît et le corps fait encore quelques pas ; il reste à la faire sauter et rouler. Toujours actif, sans sang hors du mode gore |
| 🟠 | Mode Horde | Vagues, répit, points et fin de partie : à essayer, la difficulté surtout. Seulement sur la Villa, et pas en ligne |

## Programme décidé le 24 décembre 2026

Dans l'ordre, après la Planète K et la Villa Sépulcre.

| État | Sujet | Détail |
| --- | --- | --- |
| 🔵 | Audit critique des cartes | Ajouter des détails, corriger les défauts ; un changement de parcours ou d'armes devient une proposition ici |
| 🔵 | Huit personnages loufoques | Canard, chèvre, homard maître d'hôtel, cactus en poncho, pigeon détective, escargot coursier, plante carnivore, champignon chevalier |
| 🔵 | Quatre robots | Ménager des années 1960, photocopieuse, armure à vapeur, robot de garde |
| 🔵 | Index des décors | Toutes les cartes, anciennes et nouvelles : chaque élément avec son nom, sa taille, sa carte, son thème et son image, réutilisable à part. Pour le futur éditeur de cartes |
| 🔵 | Tenues des nouveaux personnages dans le créateur | Vêtements, coiffes et accessoires de chaque nouveau personnage, rangés et adaptés aux deux corps |
| 🔵 | Mode Ligue | Trois ligues d'environ six matchs aux règles imposées ; bronze, argent, or, et un platine secret pour un score très haut, jamais annoncé |
| 🔵 | Défis | Stand de tir, casse-tout, course, contraintes ; mêmes médailles |
| 🔵 | Récompenses | Tenues du créateur et personnages à débloquer : loufoques, robots et une dizaine de la troupe actuelle |
| 🔵 | Le Magot | Un sac par camp, à voler et à ramener chez soi |
| 🔵 | Le Colosse | Un géant très solide contre tous ; qui l'abat prend sa place |
| 🔵 | Protection rapprochée | Chaque camp protège l'un des siens à son tour : le protégé qui tient le plus longtemps gagne |

## En ligne et publication

| État | Sujet | Détail |
| --- | --- | --- |
| 🟠 | Personnages créés en ligne | À essayer entre deux vrais appareils, à la même version |
| 🟠 | Règles, troupe et armes choisies par l'hôte | Les invités les voient dans le salon : à essayer aussi à deux |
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
| 🔵 | Histoire, éditeur de cartes | Gardés en idée |
