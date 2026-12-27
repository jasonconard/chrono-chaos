# Backlog

Ce qui reste à faire ou à essayer. Ce qui est terminé passe dans [l'historique](docs/historique.md). Mis à jour à chaque commit.

## À essayer

Codé et testé par la machine : il manque ton avis, sur le téléphone.

| Sujet | À regarder |
| --- | --- |
| Planète K | Parcours, sauts, tempête et tourelle ; fusil cafteur et postillonneur ; musique « Mirage » ; voix de Vrac, Grabuge et Broutille ([carte](docs/maps.md)) |
| Villa Sépulcre | Parcours, fusil piégé, passages secrets, orage et fenêtres ; la cour pendant une coupure de courant ; les sons ([carte](docs/maps.md)) |
| Zombies et mutants | Marche, voix, tête qui saute, faux pas et chutes ; en fabriquer un dans le créateur |
| Horde | La difficulté surtout, avec ruée, hurlement, acide et revers dès la vague 3 ([plan](docs/plans/2026-12-26-zombies.md)) |
| Le Magot | Une base gagne plus souvent en ville (61 %) et au château (58 %) ; sur la Planète K, une partie sur cinq seulement va jusqu'aux 3 butins |
| Le Colosse | Ses pas, à écouter |
| Protection rapprochée | Deux manches, camps inversés |
| Ligue, défis et récompenses | Seuils réglés sur des parties simulées ; les plus incertains : stands de tir et hordes de la ligue ([détail](docs/ligue-et-defis.md)) |
| Nouveaux personnages | Huit loufoques et quatre robots, avec leurs pièces au créateur |
| Radar | La portée surtout |
| Chats de Bourbon Alley | Ils sautent au visage quand un tir les dérange |
| Objets à casser | Séparés des meubles, à Trou-les-Mouches et dans les défis « Casse-tout » |
| Fluidité et chargement | Les six cartes, surtout la Planète K à 9 bots (385 000 triangles pour 400 000 permis ; au pire 77 appels de dessin sur 100, en Zones) |
| Vibrations du navigateur | Hors du mode silencieux |

## À essayer à plusieurs

| Sujet | À regarder |
| --- | --- |
| Deux vrais appareils, à la même version | Tous les modes, les personnages créés, les règles et les armes choisies par l'hôte ([plan](docs/plans/2026-12-26-modes-en-ligne.md)) |
| Cartes créées | Du téléphone à l'ordinateur, puis par WhatsApp |
| Trois ou quatre joueurs | En 4G ou 5G, et sur l'iPad |

## À faire

| Sujet | Détail |
| --- | --- |
| Façons de courir | Que chacun ait sa démarche : un zombie qui traîne la patte, un gros balourd qui court le dos en arrière, etc. Aujourd'hui, tous les vivants partagent la même course (`RunAim`) ; seuls les zombies (`Shamble`) et les mutants (`Lurch`) ont la leur (`GAIT`, `src/app/render/fighter-view.ts`). À prévoir : pieds qui ne glissent pas, zones touchées qui suivent encore le corps, et le choix dans le créateur |
| Création : quatre à six corps | Deux aujourd'hui |
| Visages vivants de la troupe | Ils sont d'un seul bloc, à reprendre un par un. Ceux des personnages créés bougent déjà |
| Tourelle de la Planète K en ligne | Hors service : la pose des joueurs ne dit pas qui la tient |
| Chats en ligne | Ils ne bougent pas |
| Power-ups à ramasser | Dont un sur le toit de la banque, pour y attirer du monde |
| D'autres succès de fin de partie | Tes idées à venir |

## Petits défauts

| Sujet | Détail |
| --- | --- |
| Tenues du créateur | Chaussure qui traverse les robes longues en course, genou qui perce les longs manteaux accroupi, tissu à la hanche en roulade, bottes et intérieur du short, plis étirés |
| Tenues de la Planète K | Sacoche et plaques qui dépassent à genoux ; lacets des bottines et des rangers qui percent l'ourlet (tige à baisser sous un pantalon) |
| Tenues de la Villa | Accroupi, doublure et tablier se croisent (Robe de service, Robe à pois : jupe à refaire) ; rubans de la coiffe à travers un chignon bas (variante à dessiner) ; bras de Berthe Rogaton à l'arc |
| Coiffures des nouveaux | Mèche sous l'arrière du calot : calot à élargir ; rentrer les cheveux découvre le crâne |
| Troupe | Les cuisses de Victoria percent sa jupe en course ; le pied de Monica effleure son volant |
| Trou-les-Mouches | Les robots vont peu à l'épicerie |
| Éditeur de cartes | [Liste par univers](docs/editeur-de-cartes.md#ce-qui-reste) ; le plus gênant : une très grande carte dépasse le budget d'affichage |

## Idées gardées, sans date

| Sujet | Détail |
| --- | --- |
| Mode Histoire | À cadrer |
| Handicap, profil | Dans les maquettes, absents des menus tant qu'ils ne sont pas codés |
| Plus de quatre joueurs | Le Worker accepte trois invités (`GUESTS`, `tools/worker/worker.js`). Aller plus loin demande de mesurer la connexion de l'hôte |
