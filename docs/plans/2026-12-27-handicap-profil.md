# Handicap et profil

Cadré le 27 décembre 2026. Deux étapes, une seule version : le handicap, puis le profil.

## Pourquoi

- Des joueurs de niveaux différents s'amusent dans la même partie, surtout en ligne.
- Le jeu se souvient de ce qu'on a fait : aujourd'hui il ne garde que le nom, les médailles et les réglages.

Hors sujet : plusieurs profils sur un appareil, un compte, un classement en ligne, un historique des parties. Rien ne part sur un serveur.

## Handicap

| Cran | Dégâts donnés | Dégâts reçus |
| --- | --- | --- |
| Coup de pouce | × 1,3 | × 0,6 |
| Aucun | × 1 | × 1 |
| Léger | × 0,8 | × 1,25 |
| Fort | × 0,6 | × 1,6 |

- Pour les joueurs, jamais pour les bots : ils ont leur niveau. Ni la vitesse, ni la visée, ni la santé affichée ne changent.
- Il compte contre tout le monde, morts-vivants et Colosse compris. Les dégâts qu'on se fait soi-même ne changent pas.
- Choisi dans l'écran « Perso », retenu d'une partie à l'autre. Chacun le sien en ligne.
- Affiché à tous dans le salon et au tableau final, sauf « Aucun ».
- Sans effet dans la Ligue, les défis et les cartes à défi, et avec la règle qui fait mourir au premier tir. L'écran le dit quand c'est le cas.
- L'hôte applique les dégâts, donc le handicap ; il vérifie ce qu'il reçoit, l'inconnu redevient « Aucun ». Un joueur parti est remplacé par un bot, sans son handicap.

## Profil

Un bouton avec le portrait du joueur, à côté des réglages, sur l'accueil. Trois onglets.

- **Moi** : la carte de joueur (nom, personnage emblème, titre), puis parties, victoires, victimes, temps de jeu, personnage et arme préférés.
  - Le nom est celui qui existe déjà (`game/my-name.ts`).
  - L'emblème : un personnage débloqué ou un des siens ; par défaut, le plus joué.
  - Le titre : un succès déjà obtenu, ou aucun. Les autres le voient dans le salon.
- **Succès** : les 33 de `sim/feats.ts` (sans « Figurant ») et leur compteur. Jamais obtenu : grisé, avec un indice.
- **Records** : par mode et par carte, victoires, plus de victimes en une partie, meilleure série ; la plus haute vague en Horde, le plus long temps tenu en Survie et en Compte à rebours.

### Ce qui compte

- Toutes les parties contre des bots ou en ligne, partie rapide comprise.
- Pas l'entraînement, ni les visites, ni les essais de l'éditeur. La Ligue et les défis comptent dans les chiffres et les succès, pas dans les records : ils ont leurs médailles.
- Une partie quittée avant la fin : le temps et les victimes seulement.
- Les cartes créées ou inventées comptent dans les chiffres et les succès, et tiennent ensemble une seule ligne des records.
- Les compteurs partent de zéro.

## Façons de faire

- **Des totaux tenus à jour (retenu)** : une petite fiche sur l'appareil, complétée à la fin de chaque partie. Léger ; une statistique ajoutée plus tard partira de zéro.
- Un journal de toutes les parties : tout serait recalculable, mais plus lourd, avec un ménage à faire.

Une fiche abîmée ou inconnue ne bloque jamais le jeu : ce qui est illisible repart de zéro. Un stockage interdit laisse jouer sans rien retenir.

## En ligne

Le handicap et le titre s'ajoutent au joueur du salon (`net/plan.ts`) : `VERSION` monte une fois pour les deux. Le téléphone et le site doivent alors avoir la même version pour jouer ensemble.

## À surveiller

- La partie d'un invité : ses victimes et ses succès viennent de l'hôte, le résultat s'écrit une seule fois.
- Une revanche compte une nouvelle partie, sans recompter la précédente.
- L'hôte qui s'en va avant la fin : comme une partie quittée.
- Un personnage emblème supprimé : on revient au plus joué.
- L'écran « Perso » à 827 × 374 : le choix du handicap ne doit pas cacher les personnages.
