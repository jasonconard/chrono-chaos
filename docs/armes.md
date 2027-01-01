# Les armes

49 armes de toutes les époques. Les chiffres viennent de `src/app/sim/weapon.ts` et `src/app/sim/armory.ts` : en changer un là-bas demande de le changer ici.

Voir aussi : [personnages](personnages.md) · [maps](maps.md) · [succès](succes.md)

## Règles communes

**Le set.** Avant une partie, on choisit cinq armes. La première est celle que tout le monde a au départ, bots compris. Les quatre autres sont posées dans l'arène ([où ?](maps.md)) et reviennent 20 s après avoir été prises (45 s pour le lance-grenades, le lance-roquettes, le fusil de précision et le fusil cafteur). Chaque carte propose son set (`SETS`, `src/app/game/loadout.ts`) : revolver, revolvers, arc, lance-pierre, canon scié pour la ville et le château ; 9 mm, paire de 9 mm, micro-mitraillette, fusil de précision, lance-grenades pour la tour ; revolver, 1911, Tommy gun, fusil à pompe, Molotov pour les ruelles ; pistolet à rayons, fusil cafteur, fusil laser, lance-grenades, postillonneur pour la Planète K. En ligne, ce sont les armes de l'hôte.

**Les dégâts.** Chacun a 100 points de santé. L'endroit touché multiplie les dégâts de l'arme :

| Tête | Torse | Jambe | Bras | Pied |
| --- | --- | --- | --- | --- |
| × 1,5 | × 0,8 | × 0,6 | × 0,5 | × 0,4 |

Les colonnes « coups pour abattre » en tiennent compte, contre quelqu'un en pleine santé et à bonne portée. Les bots font deux fois moins mal que les joueurs. La santé ne remonte pas seule : il faut ramasser un kit de soin (+50). Une armure encaisse 50 points à la place de la santé, sauf à la tête. Emplacements : [maps](maps.md).

**Les munitions.** Chaque arme a son chargeur, plus une réserve. Pour la remplir : repasser sur la même arme dans l'arène (réserve pleine), ou près de l'arme d'un vaincu (la moitié, 12 s pour la prendre). Une arme vide laisse la place à la suivante ; quand il ne reste rien, on sort la poêle à frire. À l'entraînement, la réserve ne baisse pas.

**Reprendre ses flèches.** Une flèche d'arc ou un carreau d'arbalète qui touche le décor y reste planté 40 s. En passant à côté (1,1 m, à portée de main), celui qui porte cette arme et n'a pas sa réserve pleine en récupère un, même tiré par un autre. Ceux qui touchent quelqu'un sont perdus.

**Le sac.** On garde toutes les armes ramassées, et on les perd en mourant.

**Le recul.** Font monter le viseur, de la plus forte à la plus faible : Tromblon, Mousquet, Canon scié, Lance-roquettes, Fusil à pompe, Silex, Fusil de précision, Fusil à vapeur, puis les pistolets.

**L'arme fétiche.** C'est l'arme qui va avec un personnage par son histoire. Elle ne change rien au jeu : tout le monde peut tout prendre.

## Pistolets et fusils

Un tir par appui, ou à leur cadence si on tient.

|  | Arme | Dégâts | Coups pour abattre (tête / torse) | Entre deux tirs | Chargeur | Réserve | Recharger | Portée | Arme fétiche de |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| <img src="../src/assets/menu/arms/revolver.webp" height="34" alt=""> | **Revolver** | 50 | 2 / 3 | 0,34 s | 6 | 24 | 1,5 s | 60 m | Le Cow-boy, Johnny Flamingo, Lenny, Anatole Piquant |
| <img src="../src/assets/menu/arms/pair.webp" height="34" alt=""> | **Revolvers** | 50 | 2 / 3 | 0,18 s | 12 | 36 | 2 s | 60 m | — |
| <img src="../src/assets/menu/arms/silenced.webp" height="34" alt=""> | **Silencieux** | 36 | 2 / 4 | 0,24 s | 10 | 40 | 1,3 s | 60 m | Anselme, Sunny, Dahlia Swing, Monsieur Canapé |
| <img src="../src/assets/menu/arms/broom.webp" height="34" alt=""> | **Pistolet d’aviateur** | 34 | 2 / 4 | 0,2 s | 10 | 40 | 1,5 s | 60 m | Baron Otto |
| <img src="../src/assets/menu/arms/raygun.webp" height="34" alt=""> | **Pistolet à rayons** | 30 | 3 / 5 | 0,22 s | 12 | 48 | 1,2 s | 60 m | Colonel Comète, Professeur Démesure |
| <img src="../src/assets/menu/arms/steam.webp" height="34" alt=""> | **Fusil à vapeur** | 72 | 1 / 2 | 0,8 s | 3 | 12 | 2,2 s | 80 m | Lady Ophélia, Amédée Soupape |
| <img src="../src/assets/menu/arms/laser.webp" height="34" alt=""> | **Fusil laser** | 40 | 2 / 4 | 0,3 s | 12 | 48 | 1,8 s | 90 m | Nyx, Planton 12 bis |
| <img src="../src/assets/menu/arms/acid.webp" height="34" alt=""> | **Glande à acide** | 34 | 2 / 4 | 0,26 s | 10 | 40 | 1,6 s | 60 m | Xzirr, Girolle, Hortense Croquetout |
| <img src="../src/assets/menu/arms/umbrella.webp" height="34" alt=""> | **Parapluie-fusil** | 58 | 2 / 3 | 0,5 s | 5 | 20 | 1,6 s | 60 m | Miss Ada, Mademoiselle Suaire, Barbotin |
| <img src="../src/assets/menu/arms/wand.webp" height="34" alt=""> | **Baguette magique** | 38 | 2 / 4 | 0,36 s | 8 | 32 | 1 s | 60 m | Rosa |
| <img src="../src/assets/menu/arms/nine.webp" height="34" alt=""> | **Pistolet 9 mm** | 31 | 3 / 5 | 0,17 s | 15 | 60 | 1,3 s | 60 m | Jack Dalton, Kenji Fait-Sa-Ronde |
| <img src="../src/assets/menu/arms/ninepair.webp" height="34" alt=""> | **Pistolets 9 mm** | 31 | 3 / 5 | 0,1 s | 30 | 60 | 2 s | 60 m | — |
| <img src="../src/assets/menu/arms/colt.webp" height="34" alt=""> | **Pistolet 1911** | 46 | 2 / 3 | 0,27 s | 7 | 28 | 1,3 s | 60 m | Sam Mallone, Honoré Ramier |

« Revolvers » est la paire : ramasser un deuxième revolver la donne. Les deux tirent tour à tour. Pareil pour les 9 mm.

## Automatiques

Tenir le tir. Elles perdent leur force avec la distance.

|  | Arme | Dégâts | Coups pour abattre (tête / torse) | Entre deux tirs | Chargeur | Réserve | Recharger | Pleins dégâts → plus que 15 % | Arme fétiche de |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| <img src="../src/assets/menu/arms/tommy.webp" height="34" alt=""> | **Tommy gun** | 18 | 4 / 7 | 0,09 s | 40 | 120 | 2 s | 10 → 32 m | Vinnie, Toner de Brest |
| <img src="../src/assets/menu/arms/kalash.webp" height="34" alt=""> | **Kalachnikov** | 25 | 3 / 5 | 0,12 s | 30 | 90 | 2 s | 20 → 50 m | Katya |
| <img src="../src/assets/menu/arms/sten.webp" height="34" alt=""> | **Mitraillette** | 21 | 4 / 6 | 0,1 s | 28 | 84 | 1,7 s | 12 → 34 m | Lucienne |
| <img src="../src/assets/menu/arms/minigun.webp" height="34" alt=""> | **Sulfateuse** | 14 | 5 / 9 | 0,06 s | 90 | 90 | 3 s | 16 → 44 m | BR-U7 |
| <img src="../src/assets/menu/arms/uzi.webp" height="34" alt=""> | **Micro-mitraillette** | 17 | 4 / 8 | 0,07 s | 32 | 96 | 1,5 s | 8 → 26 m | Commandant Vrac |

## Gerbes

Elles pardonnent une visée imprécise. Redoutables de près, presque rien au-delà de 15 m.

|  | Arme | Dégâts | Coups pour abattre (tête / torse) | Entre deux tirs | Chargeur | Réserve | Recharger | Pleins dégâts → plus que 15 % | Arme fétiche de |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| <img src="../src/assets/menu/arms/blunder.webp" height="34" alt=""> | **Tromblon** | 120 | 1 / 2 | 0,4 s | 1 | 11 | 1,5 s | 3 → 15 m | Citoyenne Margot |
| <img src="../src/assets/menu/arms/sawed.webp" height="34" alt=""> | **Canon scié** | 100 | 1 / 2 | 0,7 s | 5 | 20 | 2,2 s | 3 → 15 m | Rouille |
| <img src="../src/assets/menu/arms/pump.webp" height="34" alt=""> | **Fusil à pompe** (calibre 12) | 105 | 1 / 2 | 0,85 s | 8 | 16 | 0,5 s par cartouche | 5 → 21 m | Don Gelato |

Le fusil à pompe se recharge cartouche par cartouche : tirer interrompt le rechargement, avec celles déjà glissées.

## Un coup, puis recharger

|  | Arme | Dégâts | Coups pour abattre (tête / torse) | Réserve | Recharger | Portée | Arme fétiche de |
| --- | --- | --- | --- | --- | --- | --- | --- |
| <img src="../src/assets/menu/arms/flintlock.webp" height="34" alt=""> | **Silex** | 95 | 1 / 2 | 11 | 1,3 s | 60 m | Rascasse, Capitaine Alba |
| <img src="../src/assets/menu/arms/musket.webp" height="34" alt=""> | **Mousquet** | 115 | 1 / 2 | 11 | 1,7 s | 80 m | Malo |
| <img src="../src/assets/menu/arms/crossbow.webp" height="34" alt=""> | **Arbalète** | 100 | 1 / 2 | 11 | 1,1 s | 70 m | Sire Gontran, Père Compost |
| <img src="../src/assets/menu/arms/blowgun.webp" height="34" alt=""> | **Sarbacane** | 55 | 2 / 3 | 11 | 0,6 s | 40 m | Itzel |

## À tendre

Tenir le tir pour tendre, relâcher pour tirer. Plus c'est tendu, plus le coup fait mal, va vite et droit, et plus la vue zoome.

|  | Arme | Dégâts à fond | Coups à fond (tête / torse) | Tendre à fond | Réserve | Suivante prête en | Vitesse | Zoom | Arme fétiche de |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| <img src="../src/assets/menu/arms/bow.webp" height="34" alt=""> | **Arc** | 70 | 1 / 2 | 1 s | 11 | 0,5 s | 16 à 56 m/s | 25 % | Dorian |
| <img src="../src/assets/menu/arms/sling.webp" height="34" alt=""> | **Lance-pierre** | 45 | 2 / 3 | 0,5 s | 19 | 0,25 s | 12 à 36 m/s | 12 % | Grouk |

- Une flèche tirée à fond en pleine tête tue d'un coup. Le lance-pierre, jamais.
- Tirés d'en haut, flèches et cailloux font plus mal : 8 % par mètre, 40 % au plus.
- Recharger, rouler ou mourir détend sans tirer. Être touché secoue le viseur, sans détendre.

## À lancer

Tenir pour lancer plus loin : un arc montre la trajectoire, un cercle rouge la zone touchée.

|  | Arme | Dégâts au centre | Rayon | Élan complet | Réserve | Suivante prête en | Arme fétiche de |
| --- | --- | --- | --- | --- | --- | --- | --- |
| <img src="../src/assets/menu/arms/potion.webp" height="34" alt=""> | **Potions** | 80 | 3 m | 0,6 s | 5 | 0,9 s | Père Noël, Mélisande |
| <img src="../src/assets/menu/arms/dynamite.webp" height="34" alt=""> | **Dynamite** | 115 | 4 m | 0,6 s | 4 | 1,5 s | Barnabé |

- Elles explosent à l'arrivée. Au bord de l'explosion, il reste 30 % des dégâts ; un mur protège.
- Celui qui lance est blessé aussi s'il est trop près. Se faire sauter ne rapporte pas de point.

## Explosifs et pièges

|  | Arme | Dégâts au centre | Rayon | Chargeur | Réserve | Recharger | Comment elle marche |
| --- | --- | --- | --- | --- | --- | --- | --- |
| <img src="../src/assets/menu/arms/launcher.webp" height="34" alt=""> | **Lance-grenades** | 95 | 3,4 m | 6 | 6 | 2,6 s | Tenir pour viser (0,6 s pour aller au plus loin), relâcher pour tirer. Le trait montre aussi les rebonds. Explose au bout de 2 s, ou tout de suite en touchant quelqu'un. |
| <img src="../src/assets/menu/arms/rocket.webp" height="34" alt=""> | **Lance-roquettes** | 135 | 4,2 m | 1 | 3 | 2,6 s | Tenir pour viser, relâcher pour tirer. Tout droit, 26 m/s : on peut l'esquiver. |
| <img src="../src/assets/menu/arms/mine.webp" height="34" alt=""> | **Mines laser** | 120 | 3,6 m | 1 | 2 | 0,8 s | Tenir pour viser, relâcher pour la lancer : elle se colle au sol, au mur ou au plafond, là où le trait l'annonce, sans blesser personne en vol. Son rayon s'allume au bout d'une seconde, et qui le coupe saute. Un tir la fait exploser. |
| <img src="../src/assets/menu/arms/molotov.webp" height="34" alt=""> | **Cocktails Molotov** | 25 + 30 par seconde | 2,3 m | 1 | 3 | 1,1 s | Se lance comme la dynamite, puis brûle 6 s. Les bots évitent les flammes. |

Le lance-grenades est l'arme fétiche de l'Adjudante Grabuge, les mines laser celle de Broutille, le lance-roquettes celle de Fulgence Cagouille.

**Le souffle.** Toute explosion pousse ceux qui sont autour, le tireur aussi : avec le lance-grenades ou le lance-roquettes, on se blesse moins soi-même (la moitié, ou 40 %), assez pour sauter plus haut grâce à une explosion. Attention près du vide.

## À la lunette

| | Arme | Dégâts | Chargeur | Réserve | Recharger | Portée |
| --- | --- | --- | --- | --- | --- | --- |
| <img src="../src/assets/menu/arms/sniper.webp" height="34" alt=""> | **Fusil de précision** | 72 (108 à la tête : un coup) | 4 | 8 | 2,4 s | 140 m |
| <img src="../src/assets/menu/arms/beam.webp" height="34" alt=""> | **Fusil cafteur** | 84 (126 à la tête : un coup) | 3 | 9 | 2,2 s | 140 m |

Tenir le tir pour regarder dans la lunette, relâcher pour tirer. Le fusil de précision est l'arme fétiche de Victoria Stern, le fusil cafteur celle d'Odile Cabriole. L'image flotte un peu : s'accroupir la calme. Un appui trop bref tire moins fort.

Le fusil cafteur vient du bunker de la Planète K. Il tire un rayon plus puissant (deux coups suffisent, même dans les jambes), mais plus lentement : 0,75 s pour bien viser au lieu de 0,6 s, 1,4 s entre deux tirs au lieu de 1,1 s. Et son rayon reste une demi-seconde dans l'air : tout le monde voit d'où il vient. Même un tir perdu dans le ciel laisse sa trace.

## À rebonds

|  | Arme | Dégâts | Coups pour abattre (tête / torse) | Entre deux tirs | Chargeur | Réserve | Recharger | Vitesse |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| <img src="../src/assets/menu/arms/ricochet.webp" height="34" alt=""> | **Postillonneur** | 44 | 2 / 3 | 0,32 s | 8 | 32 | 1,5 s | 32 m/s |

Un pistolet vivant, trouvé dans le vaisseau écrasé de la Planète K. Sa bille de plasma va tout droit et blesse au contact. Elle rebondit deux fois sur les murs, le sol ou le plafond, comme un rayon sur un miroir, et fait toujours aussi mal après. Au troisième obstacle, elle s'éteint, sans explosion. Elle ne blesse jamais celui qui l'a tirée. Les bots visent un peu en avant de celui qui court, mais ne calculent pas les rebonds. C'est l'arme fétiche d'Achille Thermidor.

|  | Arme | Dégâts | Coups pour abattre (tête / torse) | Entre deux tirs | Chargeur | Réserve | Recharger | Pleins dégâts → plus que 15 % | Vitesse |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| <img src="../src/assets/menu/arms/plush.webp" height="34" alt=""> | **Lance-peluches** | 76 | 1 / 2 | 0,6 s | 5 | 20 | 2,1 s | 5 → 24 m | 25 m/s |

Une pince de fête foraine montée en canon, trouvée dans la salle de jeux de Karaoké-chō. Il tire un lot au hasard : pieuvre, boulette de riz, radis blanc ou lapin. La peluche retombe comme une balle molle, couine et rebondit deux fois. De près, elle cogne fort ; de loin, elle chatouille. Le lot tiré ne change rien au jeu. C'est l'arme fétiche de Ponpon.

## Corps à corps

Ni munitions ni rechargement ; le coup balaie devant soi. Appui bref : coup normal. Tenir 0,7 s puis relâcher : coup fort, dégâts × 1,8.

|  | Arme | Coup normal | Coup fort | Coups normaux (tête / torse) | Coups forts (tête / torse) | Entre deux coups | Allonge | Arme fétiche de |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| <img src="../src/assets/menu/arms/shinai.webp" height="34" alt=""> | **Sabre de bambou** | 45 | 81 | 2 / 3 | 1 / 2 | 0,34 s | 2,3 m | Hana |
| <img src="../src/assets/menu/arms/khopesh.webp" height="34" alt=""> | **Khépesh** | 60 | 108 | 2 / 3 | 1 / 2 | 0,44 s | 2 m | Nefret |
| <img src="../src/assets/menu/arms/trident.webp" height="34" alt=""> | **Trident** | 70 | 126 | 1 / 2 | 1 / 1 | 0,6 s | 2,9 m | Tibère |
| <img src="../src/assets/menu/arms/axe.webp" height="34" alt=""> | **Hache viking** | 85 | 153 | 1 / 2 | 1 / 1 | 0,68 s | 2,1 m | Sigrun, Enguerrand Coprin |
| <img src="../src/assets/menu/arms/katana.webp" height="34" alt=""> | **Katana** | 65 | 117 | 2 / 2 | 1 / 2 | 0,42 s | 2,4 m | Goro |
| <img src="../src/assets/menu/arms/bat.webp" height="34" alt=""> | **Batte** | 60 | 108 | 2 / 3 | 1 / 2 | 0,48 s | 2,1 m | Eddie, Mika Halte-Là |
| <img src="../src/assets/menu/arms/guitar.webp" height="34" alt=""> | **Guitare** | 80 | 144 | 1 / 2 | 1 / 1 | 0,66 s | 2,2 m | Roxy Tonnerre, Franky Frisson |
| <img src="../src/assets/menu/arms/pan.webp" height="34" alt=""> | **Poêle à frire** | 55 | 99 | 2 / 3 | 1 / 2 | 0,42 s | 1,9 m | Chef Gaston, Berthe Rogaton, Firmin 2000, Maître Wasabi |
| <img src="../src/assets/menu/arms/hammer.webp" height="34" alt=""> | **Marteau à plasma** | 105 | 189 | 1 / 2 | 1 / 1 | 0,85 s | 2,3 m | Juno |
| <img src="../src/assets/menu/arms/knuckles.webp" height="34" alt=""> | **Poing américain** | 42 | 84 | 2 / 3 | 1 / 2 | 0,24 s | 1,8 m | Chef Ronflemard |
| <img src="../src/assets/menu/arms/extinguisher.webp" height="34" alt=""> | **Extincteur** | 75 | 135 | 1 / 2 | 1 / 1 | 0,6 s | 2 m | Kévin Octet, Jun Toujours-Là |
| <img src="../src/assets/menu/arms/mic.webp" height="34" alt=""> | **Micro de karaoké** | 40 | 68 | 2 / 4 | 1 / 2 | 0,27 s | 2 m | Reiko Décibel |

Le poing américain s'arme en 0,5 s et son coup fort double les dégâts. Le coup fort de l'extincteur lâche un brouillard translucide pendant 6 s : on y devine les silhouettes, mais les bots ne voient plus à travers.

Le micro s'arme en 0,55 s et son coup fort ne fait que 1,7 fois les dégâts, mais il part en larsen : tous ceux qui sont devant, jusqu'à 4,6 m et sans mur entre les deux, sont repoussés, sans être blessés par le bruit. Au bord d'un toit, c'est une arme.

## Les poings

Ils n'existent que dans l'infiltration (`FISTS`, `src/app/sim/weapon.ts`) : 14 dégâts, 28 en coup fort, 1,7 m. En pleine tête, ils assomment d'un coup ; dans un casque, ils le font seulement tomber. Ailleurs, ils préviennent le garde, et il finit par s'endormir : ils ne tuent jamais.

## La canette

Ce n'est pas une arme mais un objet de poche : elle se ramasse, se sort avec la touche de recharge, et rend la main à ce qu'on tenait une fois lancée. Elle n'existe que dans l'infiltration, et ne blesse personne : là où elle tombe, le bruit attire les gardes à moins de dix mètres. On en porte deux au plus. Modèle calculé dans `src/app/render/can-model.ts`.

## Ajouter une arme

1. Ses chiffres dans `src/app/sim/armory.ts`, à la fin de `WEAPONS` (l'ordre sert au réseau), et son `id` dans `src/app/sim/weapon.ts`.
2. Son nom dans `src/app/game/weapon-names.ts`.
3. Son modèle dans `src/assets/weapons/`, son image dans `src/assets/menu/arms/`.
4. Augmenter `VERSION` dans `src/app/net/config.ts`.
