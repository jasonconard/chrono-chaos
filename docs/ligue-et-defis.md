# Ligue, Défis et récompenses

Ce qui est prévu, avant le code. Les seuils des médailles se règlent sur des parties simulées, puis en vraie partie.

## Les règles communes

- **Une épreuve** est un match ou un défi aux règles imposées : carte, mode, adversaires, niveau des bots, armes. On choisit seulement son personnage.
- **Médailles :** bronze, argent, or. La meilleure reste, avec le meilleur score.
  - Bronze : l'objectif est rempli.
  - Argent : bien joué. C'est elle qui donne la récompense.
  - Or : très bien joué, à la portée d'un bon joueur en quelques essais.
- **Récompense :** une par épreuve, annoncée sur sa fiche (silhouette et nom caché pour un personnage).
- **Progression :** la ligue suivante s'ouvre avec quatre médailles, de bronze ou mieux, sur les six de la précédente. Les défis avancent par famille : une médaille ouvre le suivant.
- **Hors ligne seulement.** Tout est enregistré sur l'appareil.

## Où ça se trouve

- À l'accueil, le bouton « Cibles » devient « Ligue et défis » ; l'entraînement libre y prend place.
- Un écran : à gauche, Amateur, Pro, Élite, puis les quatre familles de défis ; à droite, les épreuves et leurs médailles ; en bas, la fiche de celle qui est choisie, ses trois objectifs, sa récompense et « Jouer ».
- En partie, une ligne discrète rappelle le prochain objectif.
- À la fin : la médaille gagnée, le score, le meilleur score, ce qui se débloque, puis « Rejouer » et « Épreuve suivante ».
- Tout se fait au tactile, à la manette et au clavier.

## Ligue amateur (bots faciles)

| Match | Carte | Mode | Ce qui le rend drôle |
| --- | --- | --- | --- |
| Bienvenue à Trou-les-Mouches | Ville | Chacun pour soi, 3 bots | Revolvers seulement |
| Portes ouvertes au château | Château | Équipes, 3 contre 3 | Arcs et lance-pierres |
| Pot de départ | Tour | Survie, 3 vies, 4 bots | Extincteurs et armes de bureau |
| Tournée du patron | Bourbon Alley | Zones, 3 contre 3 | Contre les mafieux |
| Premier contact | Planète K | Chacun pour soi, 4 bots | On apprend à sauter |
| Visite guidée | Villa | Virus, 5 bots | Rester sain jusqu'au bout |

## Ligue pro (bots normaux)

| Match | Carte | Mode | Ce qui le rend drôle |
| --- | --- | --- | --- |
| L'heure des comptes | Ville | Compte à rebours, 5 bots | Peu de temps au départ |
| Le roi est tombé | Château | Le sablier, 5 bots | Armes de corps à corps et explosifs |
| Heures sup | Tour | Équipes, 3 contre 5 | En sous-effectif, comme au bureau |
| La nuit est à nous | Bourbon Alley | Chacun pour soi, 7 bots | Un coup au but suffit |
| Tempête annoncée | Planète K | Zones, 4 contre 4 | La tempête, encore et encore |
| Veillée funèbre | Villa | Horde, 3 vies | Atteindre la cinquième vague |

## Ligue élite (bots difficiles)

| Match | Carte | Mode | Ce qui le rend drôle |
| --- | --- | --- | --- |
| Règlement de comptes | Ville | Survie, 1 vie, 5 bots | Un coup au but suffit |
| Dîner de têtes | Château | Chacun pour soi, 7 bots | Seuls les tirs à la tête comptent |
| Plan social | Tour | Le sablier, 7 bots | Sans kits de soin |
| Dernier service | Bourbon Alley | Équipes, 2 contre 6 | Ils sont vraiment nombreux |
| Contrôle fiscal | Planète K | Compte à rebours, 7 bots | Contre Basse-cour et Cie |
| Réveil de la Villa | Villa | Horde, 1 vie | Pas de deuxième chance |

## Défis

| Famille | Principe | Les quatre |
| --- | --- | --- |
| Stand de tir | Des cibles en carton surgissent dans la carte : des points au centre, une série qui les multiplie, une pénalité si on touche un passant en carton | Ville au revolver, château à l'arc, Bourbon Alley à la mitraillette, Planète K au Fusil cafteur |
| Casse-tout | Tout casser avant la fin du temps ; ce qui s'enchaîne vaut plus | Saloon, cuisines du château, bureaux de la tour, salle à manger de la Villa |
| Course | Des anneaux à passer dans l'ordre, contre la montre ; sauts, glissades et passages secrets | Toits de la ville, remparts du château, ravin de la Planète K, Villa de la cave au grenier |
| Contraintes | Une partie avec une règle tordue | À la poêle contre des fusils ; une seule balle dans le chargeur ; on perd de la vie si on ne bouge pas ; désarmé après chaque victime |

## À débloquer

34 épreuves, 34 récompenses : 22 personnages et 12 tenues du créateur.

- **Loufoques (8) et robots (4).**
- **Dix de la troupe actuelle :** Noël, Itzel, Goro, Dorian, Barnabé, Gaston, Roxy, Comète, Juno et BR-U7. Tous les autres sont ouverts dès le début, dont le Cow-boy, Rosa, Hana, Monica, les trois de la Planète K et les morts-vivants.
- **Tenues :** prises parmi celles des loufoques, des robots et des morts-vivants, pour ne rien retirer de ce que le créateur proposait déjà.
- Les plus attendus demandent les épreuves les plus dures.

Règles :

- Un personnage à débloquer se voit en silhouette, avec l'épreuve à gagner. Il n'est ni choisi, ni tiré au hasard pour le joueur.
- Les bots jouent tout le monde : on rencontre un personnage avant de le gagner.
- Un personnage déjà créé avec une pièce à débloquer garde ses pièces.
- Dans la vue debug, un interrupteur « Tout débloquer » sert aux essais, sans toucher aux médailles.

## Pour le code

- Les épreuves sont une liste de données, vérifiée par un test : cartes, armes et modes qui existent, récompenses toutes différentes.
- Juger une médaille est une fonction pure de la fin de partie, testée pour chaque épreuve.
- Les règles tordues et les défis vivent dans `src/app/sim/`, sans rien d'écrit en dur dans l'affichage.
- Une épreuve ne change jamais les règles ni l'équipement enregistrés pour l'Arcade.
