# Chrono Chaos

**[Jouer dans le navigateur](https://jasonconard.github.io/chrono-chaos/)** (la première visite télécharge environ 80 Mo : mieux vaut être en Wi-Fi)

Un FPS arcade en PWA : parties courtes, bots, armes de toutes les époques. L'idée et les jalons sont dans [`brief-fps-arcade.md`](brief-fps-arcade.md), les règles de travail dans [`.claude/skills/fps-regles/SKILL.md`](.claude/skills/fps-regles/SKILL.md).

Le contenu du jeu est décrit dans `docs/` : [armes](docs/armes.md), [personnages](docs/personnages.md), [maps](docs/maps.md), [succès](docs/succes.md), [ligue et défis](docs/ligue-et-defis.md), [sons](docs/sons.md). Ce qui reste à faire est dans le [backlog](backlog.md), ce qui est terminé dans l'[historique](docs/historique.md).

Angular 22 (sans zone.js, signals), Three.js (WebGPU, secours WebGL 2), TypeScript strict, Vitest.

## Démarrer

Node.js 22.22+, 24.15+ ou 26+ (voir `.nvmrc`).

```bash
npm install
npm start        # http://localhost:4200/
```

| Commande | Rôle |
| --- | --- |
| `npm start` | Serveur de développement. |
| `npm test` / `npm run test:once` | Tests unitaires, en continu ou une fois. |
| `npm run lint` / `npm run lint:fix` | ESLint et Prettier. |
| `npm run build` | Build de production dans `dist/`. |
| `npm run phone` | Build, puis HTTPS sur le réseau local (port 4443), pour l'essayer sur un téléphone. |
| `npm run apk` | Construit l'app Android de test, `dist/fps-arcade.apk` (il faut Android Studio). |
| `npm run icons` | Refait les icônes de l'application d'après le logo (`design/logo/icon.py`, il faut uv). |

## Contrôles

| Action | Clavier et souris | Tactile | Manette |
| --- | --- | --- | --- |
| Bouger | ZQSD, WASD ou flèches | Joystick, moitié gauche | Stick gauche |
| Viser | Souris (un clic la capture) | Glisser à droite, même depuis un bouton, ou bouger le téléphone (gyroscope) | Stick droit |
| Tirer | Clic gauche | Tir | Gâchette droite |
| Recharger | R | Charger | X |
| Changer d'arme | Molette ou A (Q en QWERTY) | Bouton doré, dès qu'on a deux armes | Y |
| Sauter | Espace | Saut | A |
| Chevaucher | Espace, face à une rambarde ou une fenêtre | Saut | A |
| Se projeter plus loin | Espace, une seconde fois en passant l'obstacle | Saut, une seconde fois | A, une seconde fois |
| S'agripper et monter | Espace, en l'air face à un rebord | Saut, en l'air | A, en l'air |
| Ouvrir, fermer une porte | F, tout près | Ouvrir ou Fermer, qui apparaît à gauche du tir | RB (R1) |
| Marcher sans bruit, puis recourir | X | À peine pousser le stick | À peine pousser le stick |
| Se baisser, glisser | C ou Maj gauche | Baissé (à droite) | B |
| Se couvrir | E ou clic droit | Couvert (à gauche) | Gâchette gauche |
| Pause | Échap ou P | Bouton en haut à droite | Start |
| Menus | Flèches, Entrée | Toucher | Croix ou stick (tenir fait défiler), A valide, B revient, Start lance le bouton orange, L1 et R1 changent d'étape |

Un obstacle de 55 cm au plus se franchit juste en avançant. L'appui d'une fenêtre au bord du
vide, lui, demande toujours de sauter.

« Baissé » :

- appui bref : accroupi, puis debout à l'appui suivant ;
- tenu en courant : une glissade, plus rapide que la course.

Au toucher, glisser depuis « Saut », « Baissé », « Charger » ou le bouton d'arme vise sans
rien déclencher ; l'action part au relâchement, ou après 0,09 s si le doigt reste.

« Couvert », près d'une caisse ou d'un coin de mur (le bouton tactile apparaît) :

- tenu : caché. Tirer relève juste le temps du tir ;
- relâché : on vise par-dessus ou au-delà du coin, à moitié exposé ;
- bouger fait sortir.

Les bots se couvrent aussi, surtout blessés ou à court de balles, et font parfois une roulade de côté quand on les vise. Ils rusent plus ou moins selon la difficulté (`cunning` dans `src/app/sim/level.ts`). Leurs abris sont trouvés tout seuls à partir des blocs de l'arène. Sans personne en vue, ils partent parfois en balade dans un coin où nul n'est passé depuis longtemps, toits compris (`src/app/sim/nooks.ts`).

Le revolver se recharge aussi tout seul une fois vide. Une balle dans la mouche abat une cible, il en faut deux ailleurs.

### Préparer une partie

L'horloge de l'écran titre passe d'une carte à l'autre toutes les huit secondes ; toucher le nom ouvre Arcade dessus. **Partie rapide** reprend tout : la dernière carte, les dernières règles, le dernier personnage. **Arcade** (`#/arcade`) les demande en quatre étapes, déjà remplies ; « Jouer » reste toujours visible.

À l'étape Perso, on peut aussi **créer son personnage** (`#/creation`) : un corps de femme ou d'homme, puis visage (forme, yeux, sourcils, nez, bouche, barbe), coiffure, chapeau, haut, bas et chaussures pris à la troupe, toutes les couleurs, une pose, une humeur et une façon de courir, un nom et une voix. Dix au plus, gardés sur l'appareil ; On peut les mettre dans une troupe de bots. On les joue aussi en ligne, où les autres les voient. Détails dans [`docs/creation-personnages.md`](docs/creation-personnages.md).

« Éditeur de cartes », sur l'accueil (`#/cartes`), permet de **bâtir sa carte** : on pose des salles qui s'ouvrent l'une sur l'autre, on change leurs murs, leur habillage et leur hauteur sur une maquette 3D, on les meuble (plus de 750 objets, 133 lots tout prêts, ou « Meubler » qui remplit une salle), on y met des gens et des bêtes qui réagissent aux tirs, et des pancartes où l'on écrit, on y pose les huit bâtiments de la ville, déjà meublés, qu'on peut démonter en salles, on sculpte le terrain (plateaux, rampes, fosses, pentes, eau, sols peints, herbes et clôtures), on place les armes, les départs et les zones, on relie par des fils boutons, portes, plateformes, téléporteurs, tremplins, pièges et caméras armées (`src/app/craft/works.ts`, et leurs règles dans `src/app/sim/works.ts`), on choisit l'heure, le temps, la musique, l'horizon (sept paysages) et les quatre bords de la carte, on la visite à pied pour retoucher ce qu'on vise, seul ou avec cinq bots, puis on y joue, aussi depuis l'Arcade et en ligne. Un contrôle dit ce qui manque et le répare. Chaque carte peut avoir son **défi** (course, tir aux cibles, casse-tout ou survie) : le meilleur score part avec elle, à battre par ceux qui la reçoivent. On peut partir d'une **copie d'une des sept cartes du jeu**, à changer à son goût, ou d'une **carte au hasard** : une forme (duel, arène, rue, bâtiment, vallée), un sol, une taille, et elle arrive meublée, prête à jouer (chaque sol a son univers : des bureaux sur le béton, un château sur la neige, un manoir sur la mousse, un vieux quartier sur le bitume, Tokyo la nuit sur l'asphalte, un bunker et un vaisseau échoué sur la terre rouge, du western sur le sable) ; « Carte inventée », dans l'Arcade, en tire une neuve à chaque partie (`src/app/craft/invent.ts`). Les cartes restent sur l'appareil ; on les partage en ligne, où les invités peuvent les garder, ou en fichier `.chrono`. Sept univers se mélangent, un par carte du jeu (`src/app/craft/sheets.ts`). Détails dans [`docs/editeur-de-cartes.md`](docs/editeur-de-cartes.md).

1. **Mode** : chacun pour soi, équipes, survie, compte à rebours, le sablier, zones, virus, le magot, le colosse, protection rapprochée ou horde. Un mode qui n'est pas codé n'est pas montré.
2. **Carte** : l'une des cartes, ou au hasard.
3. **Règles** (`src/app/game/match-rules.ts`) : 5 à 100 victimes (ou 1 à 100 vies en survie, 30 à 500 secondes ou points au sablier, aux zones et au colosse, 1 à 10 butins au magot, des manches de 1 à 5 minutes en protection rapprochée, où l'on choisit aussi si l'on est le protégé), de 3 minutes à une heure ou sans limite, un tir tue, soins, tir allié en équipe, 1 à 7 bots (9 dans la tour et les ruelles), leur niveau, leur **troupe** et les armes. « Conseillées » revient aux règles prévues pour le mode.
4. **Perso** : rangés par époque (`src/app/game/eras.ts`), avec une frise pour sauter de l'une à l'autre.

La troupe (`src/app/game/troops.ts`) dit parmi qui les bots sont tirés : celle que la carte conseille, un thème, tout le monde, ou la sienne (dix au plus, de douze personnages, créés compris). Trop petite, elle est complétée au hasard.

On choisit parmi 79 personnages (ou un au hasard), et cinq armes pour la carte, parmi 49. La première est celle que tout le monde a au départ, bots compris ; les quatre autres sont posées dans l'arène, à la place des armes habituelles, et reviennent 20 s après avoir été prises. Toucher une place, puis une arme ; « Set au hasard » en tire cinq. En ligne, ce sont les armes de l'hôte ; chacun garde son personnage. On y va aussi depuis la fin d'une partie, hors ligne, pour rejouer aussitôt avec un autre choix.

On garde toutes les armes ramassées, et on passe de l'une à l'autre ; elles se perdent en mourant. Une arme rangée pendant qu'on la recharge est à recharger de nouveau. Les bots prennent celle qui convient à la distance.

Chaque arme a une réserve limitée, en plus de son chargeur (`spare` dans les chiffres de l'arme) : 24 balles pour le revolver, 11 flèches pour l'arc, 4 bâtons de dynamite… Une arme vide laisse la place à la suivante ; quand il ne reste rien, on sort la poêle à frire. Pour refaire le plein : repasser sur la même arme dans l'arène (réserve pleine), ou près de l'arme laissée par un vaincu (moitié d'une réserve, 12 secondes pour la prendre). Celle-ci va dans le sac sans changer l'arme en main. À l'entraînement, la réserve ne baisse pas.

| Famille | Comment elle marche |
| --- | --- |
| Pistolets, fusils | Un tir par appui, ou à leur cadence si on tient. Les revolvers vont par un ou par deux. |
| Automatiques (kalachnikov, Tommy gun, mitraillette, sulfateuse) | Tenir le tir. Moins de dégâts de loin. |
| Canon scié, fusil à pompe, tromblon | Pardonnent une visée imprécise ; redoutables de près, presque rien au-delà de 15 m. |
| Un coup (mousquet, silex, arbalète, sarbacane) | Font mal, puis il faut recharger. |
| Corps à corps (katana, hache, batte, poêle…) | Balaient devant soi à 2 ou 3 m. Un appui bref : coup normal ; tenir 0,7 s puis relâcher : coup fort, dégâts × 1,8. Ni munitions ni rechargement. |
| Dynamite, potions | Tenir pour lancer plus loin (un arc montre la trajectoire, un cercle rouge la zone touchée), relâcher. Explosent à l'arrivée ; celui qui lance est blessé aussi s'il est à moins de 4 m (3 m pour les potions) ; se faire sauter ne rapporte pas de point. |
| Molotov | Se lance pareil, puis brûle 6 s. |
| Lance-grenades, lance-roquettes | Tenir pour viser, relâcher pour tirer. La grenade rebondit (le trait le montre) et explose après 2 s ou sur quelqu'un ; la roquette file droit. Le souffle pousse tout le monde, tireur compris. |
| Mines laser | Tenir pour viser, relâcher : elles se collent au sol, aux murs, au plafond ; couper le rayon les fait sauter, un tir aussi. |
| Fusil de précision | Tenir pour viser à la lunette, relâcher pour tirer ; accroupi, l'image flotte moins. |
| Arc, lance-pierre | Tenir pour tendre, relâcher. |

Tous les chiffres sont dans `src/app/sim/armory.ts` et `src/app/sim/weapon.ts`.

L'arc met une seconde à se tendre à fond ; recharger le détend sans tirer. Plus il est tendu, plus la flèche fait mal, va vite et droit, et plus la vue zoome. À fond, le viseur se dore : en pleine tête, la flèche tue d'un coup ; il en faut deux dans le corps. Être touché en le tendant ne le détend pas, mais secoue un peu le viseur (pareil pour le lance-pierre, la dynamite et les potions). Tirés d'en haut, flèches et cailloux font plus mal : 8 % par mètre, 40 % au plus. Le lance-pierre est deux fois plus rapide, mais fait moins mal, zoome moins, et le caillou retombe plus vite.

Les armes à fort impact (revolvers, silex, mousquet, fusil à vapeur, parapluie, tromblon, fusil à pompe) font monter le viseur à chaque tir ; il redescend seul, ou plus vite si on le retient (`kick` dans les chiffres de l'arme, `src/app/game/aim-kick.ts`).

Le **mode gore** (réglages, désactivé au départ) remplace les étoiles par des giclées et des taches au sol et aux murs : rouge, vert pour Xzirr, boulons et étincelles pour les robots (`src/app/render/blood.ts`). C'est un réglage de chaque joueur, même en ligne.

Sa propre mort a **huit mises en scène** (`src/app/game/death-show.ts`, `src/app/hud/death-view.component.ts`), tirées au hasard sans jamais deux fois la même de suite : les yeux qui se ferment, la vieille télé qu'on éteint, la fin de dessin animé (un rond noir se referme sur sa tête), la photo souvenir (sa chute, avec la carte et le nom du vainqueur), la visite au vainqueur, de face, la chute vue à la troisième personne, et une coulée de sang en mode gore seulement. Certaines vont avec le coup : la troisième personne pour une explosion ou une chute dans le vide, et la tête qui roule quand un mort-vivant perd la sienne. Si l'appareil demande moins de mouvement, seul un fondu reste.

Qui a eu qui s'écrit sous le score (`src/app/game/kill-feed.ts`, phrases dans `src/app/game/jokes.ts`) : en grand pour ses propres coups, en petit pour ceux des autres (une seule ligne, 4 s). La phrase dépend de l'arme ou de la cause, jamais la même deux fois de suite, et en équipe un nom porte la couleur de son camp. Ajouter une phrase : une ligne dans `jokes.ts`. Les grosses annonces (`src/app/game/milestones.ts` : dernière minute, dernières victimes ; vagues, décompte) arrivent en zoom à la même place.

Quand un coup donne la victoire, il se rejoue au **ralenti** avant le classement : la caméra suit la balle, la flèche ou la dynamite jusqu'à sa cible, ou tourne autour d'un coup au corps à corps. Tirer, sauter ou « Passer » l'abrège. Une partie finie au temps n'en a pas. Le film (`src/app/game/finale.ts`) est calculé par chaque appareil, même en ligne.

À la fin, chacun reçoit un ou deux **succès** selon sa façon de jouer (« Peureux — 58 s planqué derrière un abri »). La liste est dans `src/app/sim/feats.ts` : une entrée de `FEATS` donne le nom, ce qui compte, le minimum et la phrase. En ligne, l'hôte les décide pour tous.

## Les modes

- **Jouer** (`#/jeu`) : chacun pour soi contre des adversaires tirés au sort dans la troupe. Avec les règles conseillées, ils sont sept, et le premier à 10 points gagne, ou le meilleur au bout de 3 minutes. La santé ne remonte pas toute seule : des kits de soin (+50) et des armures (50 points, sauf à la tête) se ramassent dans l'arène et reviennent après 20 secondes. Deux bonus attendent aussi, annoncés par un rayon de lumière : dégâts doublés (15 s, mais une lueur rouge trahit), vitesse (15 s), invisible (12 s, sauf un instant après un tir) et tir rapide (12 s). Chacun change de sorte quand on le prend et revient après 30 secondes. La règle « Bonus » les retire ; il n'y en a ni en Ligue, ni dans les Défis. À 35 de santé ou moins, l'écran rougit et le personnage respire fort.
- **Équipes** : deux camps, le sien compris (7 bots : 4 contre 4), qui partent chacun de leur côté. Les points s'additionnent, jusqu'à 20 ou 5 minutes. Un repère cyan marque ses alliés, même à travers les murs. Sans « tir allié », les balles les traversent et les explosions les épargnent ; avec, les bots retiennent leur tir quand un des leurs est devant, et abattre un allié ne rapporte rien.
- **Survie** : trois vies chacun, le dernier debout gagne. Au bout de 5 minutes, c'est celui à qui il en reste le plus, puis les points. Une fois éliminé, on suit les survivants (tir : suivant) ou on passe au résultat (saut).
- **Compte à rebours** : chacun a son chrono (1 min 30 au départ), qui descend sans cesse. Une victime rend 20 secondes, 25 d'une balle en pleine tête ; tomber en coûte 10. À zéro, on est hors jeu, et le dernier debout gagne. Le chrono s'arrête à terre, et tous accélèrent après deux minutes (deux fois plus vite à 4 minutes, trois à 6) : une partie finit toujours, en 2 min 45 environ. Les règles sont dans `src/app/sim/countdown.ts`.
- **Le sablier** : un seul sablier, chacun pour soi. On marque une seconde par seconde passée à le porter ; 60 suffisent. Il ralentit son porteur de 15 % et se voit à travers les murs. Il tombe avec lui, et rentre à sa place après 12 secondes par terre.
- **Zones** : deux camps, trois lieux fixes par carte (`areas`, `src/app/sim/room.ts`). Rester 3 secondes dans une zone la prend, moitié plus vite à plusieurs ; si les deux camps y sont, rien ne bouge. Une zone prise rapporte un point par seconde, même vide. 200 points gagnent.
- **Virus** : un contaminé tiré au sort, mains nues, 15 % plus rapide, mais les coups lui font deux fois plus mal. Il transmet au toucher, après 8 secondes d'avance laissées aux sains ; le nouveau contaminé attend 4 secondes. On ne guérit pas. Le dernier sain gagne ; au bout de 3 minutes, tous les sains ont gagné.
- **Le Magot** : deux camps, chacun son butin dans sa base (`bases`, un sac, un coffre, une caisse noire… selon la carte). Toucher celui de l'autre le met sur son dos : 10 % plus lent, ni roulade ni glissade, et il sème des pièces. Le rapporter marque un point, si le sien est à sa place. Abattu, le voleur le lâche : un des siens le renvoie en le touchant, sinon il rentre seul après 20 secondes. 3 butins gagnent, ou le meilleur score au bout de 5 minutes. On revient de son côté de la carte. Les règles sont dans `src/app/sim/heist.ts`, les rôles des bots (un défenseur sur trois, les autres volent, escortent ou reprennent) dans `bot-heist.ts`.
- **Le Colosse** : six secondes après le départ, l'un de vous, tiré au sort, devient un géant : 1,4 fois plus grand, 450 de vie, 10 % plus lent. Qui le touche se fait bousculer. Il ne se soigne pas, ne roule pas et ne s'abrite pas, et « un tir tue » ne vaut pas contre lui. Il marque un point par seconde, et 5 par victime. Qui l'abat prend sa place aussitôt, la vie pleine ; s'il tombe tout seul, un autre est tiré au sort. Entre eux, les autres ne se blessent pas. Conseillé : 60 points, 5 minutes. Il garde la largeur et la hauteur de tous pour les murs, donc il passe partout : sous un linteau, il se voûte, et rapetisse s'il le faut (`src/app/sim/colossus.ts`, les bots : `bot-colossus.ts`).
- **Protection rapprochée** : deux camps, deux manches, un protégé par camp, tiré au sort (vous une fois sur quatre, ou selon la règle). Un camp garde le sien, l'autre l'attaque ; puis on échange, sur le même terrain, remis à neuf. Le protégé qui tient le plus longtemps gagne, et la seconde manche s'arrête dès que le temps à battre est dépassé. S'ils tiennent tous les deux, la vie qui leur reste les départage, puis c'est l'égalité. Le protégé a 220 de vie, un revolver toujours rempli et un casque de chantier à gyrophare ; ni soins, ni armes, ni « un tir tue », et il ne revient pas. Les autres reviennent : les gardes près de lui, les attaquants à 16 m au moins. Conseillé : des manches de 2 minutes (`src/app/sim/escort.ts`, les bots : `bot-escort.ts`).
- **Horde** : seul contre des vagues de morts-vivants à mains nues (de yōkai à Karaoké-chō), 15 secondes de répit entre deux. À Karaoké-chō, des talismans ferment un passage pendant 25 s. Trois vies, et pas de fin : on compte la vague atteinte et les points. Sur la Villa Sépulcre et à Karaoké-chō ; détails dans [docs/maps.md](docs/maps.md).
- **Handicap** : dans l'étape « Perso », chacun règle le sien, de « Coup de pouce » (+30 % de dégâts donnés, −40 % reçus) à « Fort » (−40 % et +60 %). Il s'affiche dans le salon et au tableau final. Sans effet dans la Ligue, les défis et quand un tir suffit (`src/app/sim/handicap.ts`).
- **Profil** (`#/profil`, le portrait sous les réglages) : sa carte de joueur (nom, emblème, et pour titre un succès déjà gagné, montré dans le salon), ses chiffres, ses 33 succès comptés et ses records par mode et par carte. Tout reste sur l'appareil (`fps-profile`, `game/profile.ts`), en totaux. `game/ledger.ts` note chaque partie, une seule fois. L'entraînement, les visites et les essais de l'éditeur ne comptent pas ; Ligue et défis comptent, sauf dans les records ; d'une partie quittée, on ne garde que le temps et les victimes.
- **Radar** : en haut à gauche, devant soi en haut. Un adversaire n'y apparaît que s'il fait du bruit : un tir à moins de 30 m, une course à moins de 14 m. Accroupi ou immobile, il reste caché. Un triangle : un autre étage. Alliés (bleu) et objectifs (jaune) s'y voient toujours. Il s'éteint dans les règles de l'Arcade, et n'existe pas dans la Ligue ni dans les défis.
- **Ligue et défis** (`#/ligue`) : vingt-trois matchs, vingt défis et une infiltration aux règles imposées, leurs médailles, et des personnages à débloquer.
- **Infiltration** (dans « Ligue et défis », ou `#/jeu?epreuve=coffre-du-patron`) : de la ruelle nord au coffre du patron, à Karaoké-chō, sans se faire voir de sept gardes, l'équipe de sécurité de l'hôtel (`WATCHMEN`, `sim/cast.ts`). On part à mains nues : un coup de poing en pleine tête assomme, même de face si l'on est assez rapide ; dans un casque, il le fait seulement tomber. Par derrière, l'action assomme d'un bond silencieux jusqu'à 3,5 m. Les canettes se ramassent (deux au plus) ; la touche de recharge (R, X à la manette, « Canette » au doigt) en sort une, qu'on lance pour attirer les gardes. Au clavier, l'écran rappelle X (marcher ou courir) et C (se baisser). Trois caméras balaient les passages : au rouge, elles envoient un garde ; une canette les aveugle dix secondes. Un pistolet silencieux à trois balles est caché dans la cour : une balle dans la tête tue, sauf ceux qui portent un casque. Assommer ou tuer ne coûte rien au score. Le radar montre leurs regards, le bruit de ses propres pas et l'endroit où ils vous croient. On part de 1 000 points, et chaque faute en coûte. Mourir recommence aussitôt. Règles dans `sim/stealth.ts`, `sim/watchers.ts` et `sim/karaoke-stealth.ts` ([plan](docs/plans/2026-12-31-infiltration.md)).
- **Entraînement** (`#/jeu?mode=cibles`), en haut de « Ligue et défis » : les cibles, sans adversaire, avec le même choix d'armes.

Le sablier, les zones et le virus sont dans `src/app/sim/quests.ts` (les bots : `bot-quests.ts`) ; comme le magot, le colosse et la protection rapprochée, ils n'ont pas de ralenti du dernier coup.

La difficulté (facile, normal, difficile) se choisit avec les règles, dans les réglages ou en pause. Elle règle surtout la précision des bots : environ 22, 38 et 47 % de leurs tirs touchent (`src/app/sim/level.ts`).

Un bot réagit selon l'endroit touché, avec un cri à sa voix, et tombe aussi d'une façon différente. Le rouge marque l'endroit touché jusqu'à sa réapparition :

| Zone | Dégâts | Touché | Abattu |
| --- | --- | --- | --- |
| Tête | 75 | Rejetée en arrière, il se secoue | Tombe raide comme une planche |
| Torse | 40 | Plié, le souffle coupé | Salto arrière, à plat ventre |
| Jambe | 30 | Un petit saut sur l'autre jambe | S'assoit, puis se couche |
| Bras | 25 | Secoue le bras | Toupie, puis étoile sur le dos |
| Pied | 20 | Sautille sur un pied en tenant l'autre | Sautille, puis tombe sur le nez |

**Dégâts de chute** (`src/app/sim/falls.ts`) : rien jusqu'à 5 m, puis 12 points par mètre, 80 au plus. L'armure les encaisse. Une chute mortelle donne le point à celui qui avait touché la victime dans les 6 secondes. Ne comptent pas : un vol parti d'un tremplin, d'une explosion ou d'un téléporteur, et l'arrivée dans l'eau. Les bots, la Horde, l'entraînement et la visite d'une carte, seul, n'y sont pas soumis.

## L'arène

Sept cartes au choix (`src/app/sim/maps.ts`), ou au hasard : la ville de western, le château de Froidecuisse, la tour Kurosaki (bureaux des années 90, au 60ᵉ étage et plus), Bourbon Alley (quartier des années 30, la nuit), la Planète K (canyon à gravité réduite, tempêtes de sable et tourelle) la Villa Sépulcre (manoir des années 1960 : fusil piégé, passages secrets, orage) et Karaoké-chō (quartier de Tokyo la nuit : immeubles à étages et pieuvre-bouilloire). En ligne, l'hôte choisit. Détails : [docs/maps.md](docs/maps.md).

Les parties se jouent dans une ville de western de 56 × 36 m (`src/app/sim/town.ts`), l'entraînement dans la salle aux cibles (`src/app/sim/room.ts`). Le plan et les collisions sont des blocs simples ; neuf bâtiments à l'architecture différente (saloon à balcon, banque à dôme, église à flèche, hôtel à tourelle, grange, prison de moellons, forge en rondins, barbier, épicerie en adobe) les habillent. On monte à l'étage du saloon et de l'hôtel par un escalier intérieur ou par celui de la ruelle, et on ressort sur le balcon ; les bots aussi. Une clôture à claire-voie ferme l'arène : elle arrête les joueurs, pas les balles. Au-delà, un désert, la voie ferrée, une ferme, une mine et un village en basse résolution (`design/town/outskirts.py`).

```
 nord   épicerie (arc sur le toit) | saloon (paire) | banque (lance-pierre) | église | cimetière | barbier (paire)
 rue    wagon, puits               | diligence      | kiosque               | charrette          | caisses
 sud    grange                     | shérif (lance-pierre) | forge          | hôtel              | château d'eau (paire)
```

Le décor (enseignes, diligence, comptoir, tonneaux, cactus…) et les bâtiments partagent une seule texture, sans collision, en quatre quartiers pour ne dessiner que ce qui est en vue (environ 61 000 triangles en tout) : `design/town/atlas.py` peint la planche, `design/town/buildings.py` modélise les bâtiments, `design/town/town.py` construit `town.glb` (à copier dans `src/assets/town/`). Les murs de `buildings.py` et de `sim/town.ts` ont les mêmes mesures : changer une porte se fait dans les deux, puis `node tools/town-blocks.mjs` met à jour les blocs lus par Blender. Un modèle qui arrête les balles remplit un bloc `hidden` de `sim/town.ts`. Les portes du saloon et les virevoltants sont animés dans `render/decor-view.ts`.

Les vitres (`src/app/sim/glass.ts`, places dans `sim/town.ts`, image dans `render/glass-view.ts`) n'arrêtent rien : elles éclatent au passage d'un tir, d'une explosion ou d'un joueur. Une fenêtre vitrée se change dans `GLASS`, des deux côtés (`town.ts` et `buildings.py`).

Le château (`src/app/sim/castle.ts`, 44 × 34 m sur trois niveaux, la nuit) est bâti avec `sim/masonry.ts` : on remplit, on creuse, on pose des escaliers, et les blocs obtenus ne se chevauchent jamais. `node tools/castle-blocks.mjs` les donne à Blender, et `node tools/walkable.mjs` les endroits où l'on marche ; `design/castle/skin.py` en dessine la surface, `castle.py` ajoute les modèles et `outside.py` les alentours (à copier dans `src/assets/castle/`). La lumière des flammes est calculée d'avance dans le second jeu d'UV et vacille dans `render/castle-view.ts`, qui anime aussi le lustre, la herse, les bannières et les portillons. Les ombres viennent des blocs, pas du décor. `design/town/audit.py`, commun aux deux cartes, écarte les faces confondues, qui trembleraient à l'écran, et liste le décor qu'on traverse en marchant. Le lustre est une règle du jeu (`sim/chandelier.ts`) : un tir dans la chaîne le fait tomber sur ceux qui sont dessous.

Dans la ville, une ruelle passe derrière chaque rangée. `sim/town.spec.ts` vérifie que tout est relié, que les départs ne se voient pas et que les bots y jouent vraiment.

## Gyroscope et vibrations

Le gyroscope, les vibrations et le plein écran se règlent dans les réglages, depuis le menu ou la pause. Sur ordinateur, « Plein écran » agit tout de suite et n’est pas gardé ; sur tactile, il vaut pour chaque lancement de partie (`src/app/shared/immersive.ts`). Dans un navigateur, Chrome ne vibre jamais quand le téléphone est en silencieux, et n'en dit rien au jeu ; l'app Android, elle, vibre par ses propres moyens. Le gyroscope a une jauge à 16 crans : à « ×1 » le regard tourne autant que le téléphone, à « ×4 » quatre fois plus, et le premier cran l'éteint. L’app démarre sur « ×2 », un navigateur sur « Non ». Safari ne demande l’accès au capteur que lors d’un vrai appui : un bouton « Activer » remplace la jauge tant qu’il manque, et le premier appui dans les menus le redemande à chaque lancement (`src/app/shared/gyro-access.ts`). Il compte aussi l’angle d’un iPad depuis le paysage : `src/app/input/screen-angle.ts` le ramène au portrait. L’app Android lit le capteur 200 fois par seconde et dose la force des vibrations. Un navigateur ne donne qu’une soixantaine de mesures : `src/app/input/web-motion.ts` répartit la rotation sur chaque image et stabilise la verticale. L’iPad ne vibre pas.

Les menus aussi répondent, par un son et une vibration (`src/app/shared/ui-feel.ts`) : le service écoute toute la page et reconnaît le bouton touché, donc un nouveau bouton n'a rien à ajouter. `data-cue` impose un autre retour. Les sons suivent « Volume » et « Tirs et bruits ».

La **musique des menus** (« Néon », deux minutes en boucle, `src/assets/music/menu.mp3`) démarre au premier appui, passe d'un écran à l'autre et s'efface au lancement d'une partie (`src/app/shared/menu-music.ts`). Elle a son volume dans les réglages ; à zéro, elle n'est pas chargée. En partie, chaque carte peut avoir son morceau, plus bas que les bruits (`TUNES`, dans `src/app/audio/tunes.ts`) : « Cow-boy » pour la ville, « Gothique » pour le château, « Bourbon » pour les ruelles, « Mirage » pour la Planète K, « Kurosaki » pour la tour.

Le **lecteur de musique** (`#/musique`, la note sur l'accueil) fait écouter les huit morceaux : lecture, pause, suivant, précédent, avancer, boucle, volume. « Utiliser pour… » donne un morceau aux menus ou à n'importe quelle carte ; en pause, une ligne change celui de la partie, et le garde pour cette carte. Sur une carte de l'éditeur, la musique de l'auteur reste la règle : le changement ne vaut que pour la partie. En ligne, chacun entend la sienne, rien n'est envoyé. Les choix sont gardés sur l'appareil (`src/app/game/tune-choice.ts`).

Tendre l'arc se sent dans la main : des impulsions de plus en plus fortes, un déclic à fond, puis un léger tremblement tant qu'on tient (`effort` dans `src/app/haptics/haptics.ts`). Le lance-pierre fait pareil, en plus souple.

## Télé 3D

« Télé 3D », dans les réglages (menu ou pause), coupe l'écran en deux moitiés côte à côte (« half side by side ») : une image par œil, à étirer par la télé dans son mode 3D « Side by Side ». « Écart des yeux » va de 0 (aucun relief) à 15 cm, 7 au départ. C'est fait pour jouer à la manette, ou au clavier et à la souris.

- Le jeu dessine la scène deux fois (`src/app/render/eyes.ts`), avec les mêmes ombres. Ce qui est à 4 m se voit à la surface de la télé (`SCREEN`), comme le HUD et le viseur ; l'arme, très proche de l'œil, n'a qu'un dixième de l'écart (`HELD`), sinon on la verrait double. L'écart se réduit avec le zoom.
- Le HUD et tous les menus sont serrés dans la moitié gauche, et `src/app/shared/mirror.ts` en tient une copie identique à droite : nets, sans dédoublement. Un nouvel écran n'a rien à ajouter, sauf s'il lit la position du doigt : la page y est deux fois moins large.
- L'éditeur de cartes reste en 2D. Les morts « vieille télé » et « photo », qui déforment l'image entière, ne sortent pas.
- Environ une fois et demie plus de triangles et d'appels de dessin : à Trou-les-Mouches, 96 appels au lieu de 62.

## Casque VR (essai)

Dans le navigateur d'un casque, l'accueil propose « Jouer en VR » (`#/casque`). Un appui sur « Entrer en VR », puis tout se choisit dedans, en visant un panneau avec une manette : partie en solo, en ligne, Ligue et défis, ses propres cartes, stand de tir, visite des cartes, personnage (et son créateur), armes, règles, confort. On passe d'une partie à l'autre sans enlever le casque. En sortant, la page montre la fluidité mesurée, à copier. Essayé sur un Quest 3 avant les menus et le jeu en ligne ([cadrage de la visite](docs/plans/2026-12-28-visite-vr.md), [menus et jeu en ligne](docs/plans/2027-01-01-menus-et-ligne-vr.md)). En solo, jusqu'à douze combattants, soi compris, sur les grandes cartes, et dix sur les deux autres.

- **Raccourcis** : `#/casque?partie=town` ouvre une partie, `?carte=entrainement` le stand de tir (stick droit enfoncé : arme suivante), `?carte=town` une visite.
- **Une seule session, un seul moteur** (`src/app/vr/shell.ts`) : `Shell` garde la session et le moteur, montre les menus dans l'antichambre (`den.ts`), et ouvre des `GameRuntime` qui s'y branchent (`headset` dans les options, puis `mount` et `tick`). `Wearer` lit la tête et les mains une fois par image. Le moteur survivant aux parties, tout ce qu'une carte y charge doit être rendu (`disposeTree`, `unweave`).
- **Menus** (`src/app/vr/menu/`) : `menu.ts` dit les pages et ce que font leurs boutons, sans rien dessiner ; `screen.ts` les peint, `pointer.ts` les vise. Y ouvre le menu en partie, B revient en arrière.
- **Créer un personnage** (`menu/maker.ts`, `mirror.ts`) : les mêmes choix que `#/creation`, rangés par `game/look-sections.ts` et nommés par `game/look-names.ts`. Le personnage se tient grandeur nature à gauche du panneau, et s'approche à hauteur d'yeux pour le visage ; le stick droit le tourne. `maker.ts` ne connaît ni Three.js ni le son : il parle à un `Mirror`.
- **En ligne** : le même salon que les autres écrans (`OnlineService`), avec des joueurs au casque ou non. Les messages n'ont pas changé. Les autres voient l'arme pointer là où va la main (`packPose`).
- **En partie** : ni ralenti final ni chute, la caméra est la tête du joueur. Un coup reçu rougit le bord d'où il vient et fait trembler les deux manettes ; la vie, les munitions et le score sont au poignet gauche, la mort et les annonces sur des panneaux (`board.ts`). S'accroupir pour de vrai accroupit le personnage.
- **Collé à l'écran** : une matière qui n'utilise pas la caméra arrête le rendu à deux yeux. Passer par `overEyes` (`render/over-eyes.ts`).
- **Tenir une arme** (`src/app/vr/wielder.ts`, les gestes dans `gestures.ts`) : une paire, une arme et une gâchette par main ; un fusil se saisit à l'avant avec la poignée gauche ; la corde d'un arc suit l'écart des mains (`pull` dans `PlayerInput`) ; une lame frappe quand on la balance ; une bombe montre sa trajectoire, gâchette tenue. Les fusils à lunette ont un point rouge au lieu du zoom. La balle part du canon (`aim`), et s'arrête sur le mur qu'il traverse.
- **Assis à un poste** (`src/app/vr/seat.ts`) : à la tourelle, le canon suit la main droite et la tête reste libre ; devant un ordinateur, la caméra suit les mouvements de la main, et son image est sur un écran devant soi (`monitor.ts`, une image sur trois) : toute la vue n'y passe pas, à cause de la nausée.
- **Radar et gardes** (`dial.ts`) : le radar se lit à gauche de la main gauche, les regards des gardes autour du sien. Mêmes dessins que hors du casque (`hud/radar-paint.ts`, `hud/wary-paint.ts`).
- Le jeu garde ses règles : `GameRuntime.mount` y branche `src/app/vr/headset.ts`, qui place les yeux et les mains. Le rendu y passe par WebGL 2.
- Le corps suit la tête quand on marche pour de vrai (`src/app/vr/footing.ts`) ; dans un mur, l'image devient noire.
- Sans casque : coller `tools/faux-casque.js` dans la console du navigateur, sur la page des réglages, puis aller à `#/casque` sans recharger. Les deux images s'affichent côte à côte. Cela ne dit rien de la fluidité ni du confort.
- Fréquence d'images : la demander après avoir branché le rendu, sans attendre la réponse. Le Quest peut ne jamais répondre, et resterait sur ses trois points.
- L'extension Chrome « Immersive Web Emulator » de Meta marche aussi pour les commandes (il faut l'activer pour le site), mais l'image y reste noire : elle ne fournit pas la surface où le jeu dessine.

## Essayer sur un téléphone

1. Le téléphone et l'ordinateur sont sur le même Wi-Fi.
2. `npm run phone` affiche une adresse en `https://192.168.…:4443/`.
3. L'ouvrir sur le téléphone et accepter l'avertissement : le certificat est fabriqué par l'ordinateur.

WebGPU exige le HTTPS. Avec ce certificat, l'installation et le hors-ligne ne marchent pas : ils se vérifient sur GitHub Pages.

## Chargement, mises à jour et versions

Le jeu marche sans réseau une fois ses fichiers gardés (`ngsw-config.json`). Le service worker d'Angular les prend un par un : à la première visite, `src/app/shared/loader.service.ts` les demande lui-même, douze à la fois, et `loading.component.ts` montre la jauge, étape par étape (`downloads.ts`). « Jouer sans attendre » laisse le reste arriver derrière. Les personnages (108 Mo) ne viennent qu'à la demande.

À une mise à jour, chaque fichier est comparé par son empreinte : les inchangés sont recopiés, seuls les autres sont téléchargés, avec la même jauge, puis le jeu redémarre. Loin de l'accueil, elle se fait sans rien montrer et sert au lancement suivant.

Les nouveautés affichées pendant ce temps, et dans les réglages, sont dans `src/notes.json`. Le skill [`release`](.claude/skills/release/SKILL.md) les rédige à chaque version ; un tag `vX.Y.Z` met le site en ligne.

## L'app Android

Le même jeu dans une app Capacitor. Elle demande la fréquence maximale de l'écran, cache les barres du système et se déclare comme un jeu.

- Par câble : `npm run apk`, puis `adb install -r dist/fps-arcade.apk`.
- Par Wi-Fi : `npm run apk`, puis `node tools/serve-https.mjs`, qui affiche l'adresse de l'APK.

L'APK est signé avec la clé de test de l'ordinateur : il ne sert qu'aux essais.

## Mesurer

« Debug », dans les réglages, montre ceux des essais : mesures, tout débloquer, personnages et voix, balades et cartes d'essai. Le panneau de mesures se montre avec « Afficher les FPS ». Le bouton « 10 cow-boys » du menu Pause (partie en solo, mesures affichées) charge la scène. Dans le panneau, « Calcul » est le temps du processeur pour préparer une image : il dit la marge restante même quand les FPS sont bloqués par l'écran.

`#/jeu?rendu=webgl2` force le rendu de secours.

## Commenter une carte sur place

`npx ng build && node tools/serve-https.mjs --retours` construit le jeu et le sert sur le réseau local, comme `npm run phone`. En balade (réglages, « Debug »), un bouton « Capture » apparaît alors, avec la touche T, ou « Commenter une capture » dans le menu Pause à la manette. Il prend l'image à l'écran, la carte, la position et l'angle du regard, puis demande un commentaire. Tout arrive dans `tmp/retours/`, hors de Git : une image et une fiche `.json` par retour. Sans ce serveur, sur le site public et dans l'app, le bouton n'existe pas.

## Où en est le jeu

- [x] **0. Socle** : écran titre, salle d'essai avec un personnage animé, boucle à pas fixe, panneau de debug, PWA. 144 images par seconde sur un RedMagic 11 Pro.
- [x] **1.** Déplacement, visée et collisions, avec les trois contrôles.
- [x] **2.** Le revolver de bout en bout, des cibles, une aide légère à la visée (doigt et manette).
- [x] **3.** Bots, santé, réapparition, deathmatch local, une réaction par zone touchée.
- [ ] **4.** Réseau.
- [ ] **5.** Arène définitive, armes, menus, sons (choix du personnage et des armes : fait).
- [ ] **6.** Hors ligne, mises à jour, finitions.

## Dossiers

| Dossier | Contenu |
| --- | --- |
| `src/app/sim/` | Les règles du jeu, sans Angular ni Three.js. Qui gagne, et dans quel ordre, selon le mode : `score.ts`. |
| `src/app/craft/` | Les cartes faites de salles à emboîter : le plan, ses règles, et ce qu'on en tire (collisions, pièces, lumière). Sans Angular ni Three.js. |
| `src/app/input/` | Clavier, souris, tactile et manette, réunis en actions. |
| `src/app/render/` | La scène Three.js. |
| `src/app/vr/` | Le casque : tête, manettes, confort, mesures. Chargé seulement quand on l'ouvre. |
| `src/app/haptics/` | Les vibrations, calées sur les sons. |
| `src/app/audio/` | Les sons : quelques-uns enregistrés (`bank.mp3`), les autres fabriqués par le jeu. |
| `src/app/game/` | La boucle qui relie tout. |
| `src/app/pages/`, `hud/`, `shared/` | Les écrans Angular. |
| `android/` | Le projet de l'app Android (Capacitor). |
| `design/` | Sources Blender : 79 personnages, 49 armes, animations et leurs scripts. |

`design/viewmodels/` contient les armes vues à la première personne, `design/props/` les objets du décor. Chaque script refait son `.glb`, à copier dans `src/assets/` :

```bash
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P design/viewmodels/revolver.py
cp design/viewmodels/revolver.glb src/assets/weapons/                                              # de même pour bow.py (l'arc, bow.glb) et bow.py -- sling (le lance-pierre, sling.glb)
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P design/viewmodels/mains.py      # les mains de chaque personnage : sept sortes, douze manches (couleurs dans src/app/render/hand-styles.ts)
```

« Se balader seul dans une carte », en bas des réglages (`#/jeu?balade=tower`), ouvre une carte sans adversaire ni limite de temps, avec les armes de la carte et des munitions sans fin.

« Personnages et voix », dans les réglages quand « Debug » est à « Oui » (`#/troupe`), montre chaque personnage en 3D et joue chacun de ses cris, à la hauteur voulue.

`#/gardes` montre, sur le plan de Karaoké-chō, ce que voient, entendent et croient deux gardes de l'infiltration ([plan](docs/plans/2026-12-31-infiltration.md)). Glisser fait marcher ou courir, toucher le plan fait tomber un objet. Au clavier : ZQSD ou les flèches, Maj pour marcher, C pour s'accroupir. À la manette : stick gauche, B pour s'accroupir, A pour lancer, X pour voir de près, Y pour recommencer, Start pour sortir.

Les personnages du jeu se refont avec `design/roster/game.py` ; leurs réactions sont dans `gags.py`. Leur nom et leur corpulence sont dans `src/app/sim/cast.ts`. Sept ont leurs propres cris (`tools/make-sounds.mjs`), les autres ont celle de leur type (homme jeune, viril ou âgé ; femme jeune, forte ou mûre), plus ou moins grave : `src/app/audio/voices.ts`. Avec `sheet` et des noms d'animation, il dessine une planche de contrôle dans `design/roster/renders/` :

```bash
cd design/roster
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P game.py -- rosa
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P game.py -- rosa sheet HitHead DieLeg
cp game/rosa.glb ../../src/assets/cast/
```

Ils n'ont pas d'arme dans leur fichier : toutes sont dans `src/assets/weapons/arsenal.glb`, partagé par les adversaires, les armes au sol et la vue à la première personne. Les modèles sont dans `weapons.py` et `arms2.py`, les personnages dans `chars/`, les outils de costume dans `kit.py`.

```bash
cd design/roster
./troupe.sh regle hana juno       # cale les mains sur les armes (tune.json)
./troupe.sh exporte hana juno     # refait leurs .glb et les copie dans le jeu
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P arsenal.py                    # toutes les armes
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P thumbs.py -- cast hana juno   # images de l'écran de choix (« -- arms » pour les armes)
```

L'ambiance de chaque carte (`src/app/audio/scenery.ts` : qui s'entend où et quand) est lue dans `ambience.mp3`. Les pas (`steps.mp3`, fabriqué par `tools/make-steps.mjs`) suivent la matière du sol : `src/app/audio/treads.ts` la choisit, `footsteps.ts` donne le rythme. Les gardes de l'infiltration ont leur banque à eux (`guards.mp3`, `tools/make-guards.mjs`), chargée avec le défi. L'explosion vient du Mac ; les cris, le tir, le rechargement et le coup sur la tête viennent d'ElevenLabs (prises dans `design/sounds/`). La clé `ELEVENLABS_API_KEY` reste dans `.env`, qui n'est pas versionné : le jeu ne reçoit que des fichiers audio. Il faut `ffmpeg`.

```bash
node --env-file=.env tools/make-sounds.mjs          # ce qui manque, sans rien dépenser
node --env-file=.env tools/make-sounds.mjs <nom>    # fabrique ce son (crédits)
node tools/make-ambience.mjs                        # ambiance des cartes : aucun crédit
node tools/make-music.mjs neon                      # musiques : neon va dans src/assets/music/menu.mp3, cowboy dans town.mp3, gothique dans castle.mp3, bourbon dans alley.mp3, mirage dans planet.mp3, kurosaki dans tower.mp3
node tools/listen.mjs                               # page d'écoute : design/sounds/ecoute.html
node tools/make-bank.mjs                            # réunit les sons gardés pour le jeu
```

Pour un nouveau bruitage, d'abord le Mac ou Freesound, sans crédits : [docs/sons.md](docs/sons.md), qui tient aussi le registre des licences. Avant toute mise en ligne, vérifier celle des sons ElevenLabs.

Les gros fichiers de `design/roster/web/` (page de démonstration) ne sont pas versionnés : `build.py`, `anims.py` et `weapons.py` les refont.

## Jeu en ligne (en cours)

« En ligne » sur l'écran titre : un joueur crée la partie et donne son code de cinq signes, les autres le saisissent. Quatre joueurs au plus ; des bots complètent jusqu'à huit. L'hôte choisit la carte (du jeu, ou l'une des siennes, envoyée aux invités), la troupe, les règles et les armes, que les invités voient dans le salon. Tous les modes s'y jouent.

- **Équipes, Zones, Magot et Protection rapprochée** : chacun choisit son camp dans le salon, les bots équilibrent à quatre contre quatre. On peut donc jouer tous ensemble contre eux, ou les uns contre les autres.
- **Horde** : tous du même côté. Chaque joueur en plus amène moitié plus de morts-vivants. Celui qui n'a plus de vies regarde ses amis, puis revient avec une vie à la vague suivante ; la partie finit quand tout le monde est à terre en même temps.
- **Protection rapprochée** : le protégé est tiré au sort chez l'hôte, le même pour tous ; on peut aussi imposer un joueur ou un bot.
- **Virus** : le contaminé décide sur son écran qui il a touché ; l'hôte vérifie, à deux mètres près.
- **Éliminé**, on regarde les autres jusqu'à la fin.

Comment ça marche :

- **L'hôte** calcule les bots, les dégâts, le score et le temps (`src/app/net/host-play.ts`). S'il part, la partie s'arrête.
- **Les invités** déplacent leur personnage chez eux, sans attendre, et annoncent leurs tirs tels qu'ils les ont vus ; l'hôte écarte ceux qui sont impossibles (`guest-play.ts`). Un invité qui part est remplacé par un bot.
- **Le groupe** (`src/app/net/online.service.ts`) garde ses liaisons et son code d'une partie à l'autre. Depuis les scores ou la pause, l'hôte ramène tout le monde au salon, change la carte, le mode ou les armes, et relance ; un invité peut y rentrer seul. Un ami qui arrive en pleine partie attend la suivante. Au salon, un invité propose une carte ou un mode, et l'hôte l'adopte d'un appui (`src/app/game/wish.ts`). Chaque partie a sa voie numérotée (`match-link.ts`).
- Un **personnage créé** voyage dans le salon et le plan de la partie (`plan.ts`) : ses pièces, ses couleurs et sa voix, vérifiées à l'arrivée. Son portrait, plus lourd, part à part et une seule fois (`face-mail.ts`), et n'est gardé que le temps du salon (`src/app/game/faces.ts`).
- Une **carte créée** part chez chaque invité dès que l'hôte la choisit, compressée et en morceaux de 16 Ko (`crate.ts`, `map-mail.ts`), avant le lancement, qui attend qu'elle soit relue. Chaque appareil la vérifie, puis la bâtit lui-même. Une carte abîmée fait quitter le salon avec un message, sans gêner les autres.
- Ce qu'un mode a de particulier (chronos, vague en cours, points) voyage avec chaque état de la partie, trente fois par seconde (`src/app/sim/wire-modes.ts`) ; les annonces, les gestes de la horde, la couronne du Colosse et les manches, une par une (`wire-horde.ts`, `wire-quests.ts`, `wire-rivals.ts`).
- Les autres s'affichent avec un dixième de seconde de retard, pour rester fluides malgré les pertes (`timeline.ts`).
- Tout passe en direct entre les appareils (WebRTC), ou par le relais Cloudflare si c'est impossible. Le panneau de mesures indique le chemin et l'aller-retour.

`tools/worker/worker.js` est le code du Worker Cloudflare `mobile-arcade-fps` : les salons, et des identifiants TURN valables douze heures (à leur fin, le relais coupe la liaison). La clé TURN reste dans ses réglages (`TURN_KEY_ID` et `TURN_KEY_API_TOKEN`, de type Secret), jamais dans le jeu ni dans Git.

```bash
cd tools/worker && npm install
npm run dev              # l'essayer sur l'ordinateur (changer ROOMS_URL dans src/app/net/config.ts)
npx wrangler deploy      # le mettre à jour en ligne
```
