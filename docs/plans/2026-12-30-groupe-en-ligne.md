# Le groupe en ligne : enchaîner les parties

Décidé le 30 décembre 2026. Rien n'est codé : les maquettes d'abord.

## Pourquoi

En ligne, on reste bloqué sur une seule partie. L'hôte peut rejouer, mais avec les mêmes réglages : pour changer de carte, de mode ou de personnage, il faut quitter, recréer un salon et redonner un code. Le salon sait pourtant déjà régler tout cela ; il disparaît au lancement.

**But** : un code donné une fois, et une soirée de parties différentes.

## Ce qui est décidé

- **Entre deux parties, on se retrouve au salon**, l'écran actuel. Ligue, Histoire et Éditeur restent inaccessibles sans quitter le groupe.
- **L'hôte choisit, les invités proposent** : une carte officielle et un mode, affichés près de leur nom. L'hôte les adopte d'un appui.
- **Le code reste valable** : un retardataire, ou un joueur déconnecté, entre au salon, voit « Partie en cours » et joue la suivante. Quatre joueurs au plus.
- **En pleine partie**, l'hôte peut ramener tout le monde au salon, après confirmation. Un invité y rentre seul : un bot prend sa place, et il joue la suivante.

## Le déroulé

```
Salon ──Lancer──> Partie ──fin──> Scores ──> Salon
  ^                 │               └─ Rejouer (mêmes réglages)
  └─Retour au salon─┘
```

| Écran | Hôte | Invité |
| --- | --- | --- |
| Salon | Règle la partie, adopte une envie, lance | Change de personnage et de camp, propose |
| Salon, partie en cours | Sans objet : il est toujours dans la partie | Attend, change de personnage, propose |
| Pause | Reprendre, Retour au salon (pour tous), Quitter le groupe | Reprendre, Retour au salon (seul), Quitter le groupe |
| Scores | Rejouer, Changer la partie (tous au salon), Quitter le groupe | Retour au salon, Quitter le groupe |

- **Rejouer** reprend tout le groupe, y compris les amis arrivés entre-temps et ceux rentrés au salon. Une carte au hasard est retirée au sort.
- **Quitter le groupe** : l'invité part seul. Si l'hôte part, le groupe se termine : son appareil calcule la partie.
- Les camps et les personnages sont gardés d'une partie à l'autre.
- Une envie reste affichée jusqu'à ce que son auteur la change, la retire, ou que l'hôte l'adopte.

## Proposé par les maquettes, à valider

- La pause en ligne montre **le groupe et son code** à la place du rappel des commandes : on peut inviter un ami sans quitter la partie.
- Une partie arrêtée par l'hôte ne garde pas son score.
- Une envie peut ne porter que sur la carte, ou que sur le mode (« Peu importe »).
- L'envie d'un invité remplace, sur sa ligne, le bouton « Proposer » ; dans les modes à camps, elle se réduit à l'image de la carte.

## Comment

Retenu : **les liaisons appartiennent au groupe**, du premier salon au départ de l'hôte ; une partie les emprunte puis les rend. Écarté : reconnecter tout le monde après chaque partie, plus lent et plus fragile. Écarté : le menu principal en « mode en ligne », plus long à faire, et l'on y voit moins bien qui est prêt.

- `OnlineService` garde ses invités et le salon après le lancement. `HostPlay` et `GuestPlay` se terminent sans fermer les liaisons.
- Chaque partie porte un numéro : un message en retard de la précédente est ignoré.
- Changement de messages : `VERSION` (`net/config.ts`) augmente à chaque étape qui en change.

## Deux faiblesses à corriger en route

- L'hôte perd un instant la liaison avec le serveur des codes : le salon se ferme pour tous. Il doit se rouvrir seul, avec le même code, sans déranger ceux qui sont déjà reliés.
- Un code expire au bout d'une heure : même remède.

**À vérifier** : les identifiants du relais durent aussi une heure (`TTL`, `tools/worker/worker.js`). Il faut en demander de nouveaux pour chaque retardataire, et mesurer si une liaison relayée survit à l'heure. Sinon, le Worker est à mettre à jour, avec l'accord de l'utilisateur.

## Les étapes, chacune jouable

- [ ] **0. Maquettes** : dessinées, à valider (`design/mobile-arcade-fps.pen`, page « Chrono Chaos, groupe en ligne », dix écrans en 827 × 374).
- [ ] **1. Retour au salon et nouvelle partie**, depuis les scores et la pause.
- [ ] **2. Code durable et retardataires.**
- [ ] **3. Envies des invités.**

## Hors du chantier

Entrer en pleine partie, voter, changer d'hôte, discuter par écrit.

## Terminé, ça veut dire

- Chaque commande marche au toucher, au clavier et à la manette ; lisible à 827 × 374.
- Testé avec le réseau simulé : trois parties de suite sur des cartes et des modes différents ; un départ, un retour et un retardataire ; une coupure du serveur des codes ; des messages en retard.
- À essayer sur deux vrais appareils : une soirée de plus d'une heure, en Wi-Fi et en 4G.

## Question ouverte

Les bugs vus à plusieurs dans la nuit du 29 au 30 décembre ne sont pas encore décrits : appareils, hôte, mode, ce qui s'est passé.
