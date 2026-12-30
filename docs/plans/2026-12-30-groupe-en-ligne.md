# Le groupe en ligne : enchaîner les parties

Décidé le 30 décembre 2026. Les étapes 1 à 3 sont codées ; voir « Les étapes ».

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

## Décidé avec les maquettes

- La pause en ligne montre **le groupe et son code** à la place du rappel des commandes : on peut inviter un ami sans quitter la partie. Sur ordinateur, les deux tiennent.
- Une partie arrêtée par l'hôte ne garde pas son score.
- Une envie peut ne porter que sur la carte, ou que sur le mode (« Peu importe »).
- Demander la Horde emmène à la Villa Sépulcre, la seule carte où elle vient ; choisir ensuite une autre carte retire la Horde. Si l'hôte jouait la Horde et adopte une autre carte sans mode, on passe à « Chacun pour soi ».
- Adopter une envie retire aussi celles qui demandaient exactement la même chose.
- L'écran des envies ne propose que les cartes du jeu, pas les cartes créées.
- L'envie d'un invité remplace, sur sa ligne, le bouton « Proposer » ; dans les modes à camps, elle se réduit à l'image de la carte.

## Comment

Retenu : **les liaisons appartiennent au groupe**, du premier salon au départ de l'hôte ; une partie les emprunte puis les rend. Écarté : reconnecter tout le monde après chaque partie, plus lent et plus fragile. Écarté : le menu principal en « mode en ligne », plus long à faire, et l'on y voit moins bien qui est prêt.

- `OnlineService` garde ses invités et le salon après le lancement. Une partie reçoit une voie numérotée sur chaque liaison (`net/match-link.ts`) : `["m", numéro, message]`, et `["out", numéro]` pour en sortir. `HostPlay` et `GuestPlay` la ferment sans couper la liaison.
- Un message en retard d'une partie finie porte un autre numéro : il est ignoré.
- Rejouer (`OnlineService.replay`) recommence le même monde si rien n'a changé, sans rien recharger ; sinon une nouvelle partie part avec tout le groupe.
- Revenir au titre quitte le groupe.
- Changement de messages : `VERSION` (`net/config.ts`) augmente à chaque étape qui en change.

## Une soirée de plus d'une heure

- **Le code** : le serveur oublie un salon au bout d'une heure, ou la liaison lâche. L'hôte le rouvre seul, avec le même code, et réessaie de plus en plus lentement (3 s, puis jusqu'à 30 s). Ceux qui sont déjà reliés ne voient rien.
- **Le relais** : à l'expiration des identifiants, Cloudflare coupe la liaison relayée peu après ([sa FAQ](https://developers.cloudflare.com/realtime/turn/faq/)). Ils peuvent durer 48 h au plus. `TTL` est passé d'une à douze heures dans `tools/worker/worker.js`, en ligne depuis le 30 décembre 2026. Une partie consomme environ 0,08 Go par heure et par invité, quand elle passe par le relais ; les 1 000 premiers Go sont gratuits.
- L'hôte demande des identifiants neufs pour chaque arrivée.
- Un joueur qui revient après une coupure reprend sa place et son camp : son ancienne liaison est fermée, il ne compte pas deux fois.

## Les étapes, chacune jouable

- [x] **0. Maquettes** : validées pour le téléphone le 30 décembre 2026 ; quatre écrans d'ordinateur ajoutés (`design/mobile-arcade-fps.pen`, page « Chrono Chaos, groupe en ligne »).
- [x] **1. Retour au salon et nouvelle partie**, depuis les scores et la pause (30 décembre 2026). Le code reste ouvert pendant la partie, se rouvre seul si le serveur lâche, et un retardataire attend déjà au salon ; quatre joueurs au plus. Essayé à deux puis à quatre dans un navigateur, pas encore sur deux appareils.
- [x] **2. Code durable et retardataires** (30 décembre 2026) : le temps qui reste s'affiche au salon. Essayé à trois dans un navigateur, tous par le relais, serveur des codes coupé exprès. Reste une vraie soirée de plus d'une heure.
- [x] **3. Envies des invités** (30 décembre 2026) : une carte, un mode, ou les deux, que l'hôte adopte d'un appui. Essayé à trois dans un navigateur, à la taille du téléphone et d'un ordinateur. Reste à essayer sur de vrais appareils.

## Hors du chantier

Entrer en pleine partie, voter, changer d'hôte, discuter par écrit.

## Terminé, ça veut dire

- Chaque commande marche au toucher, au clavier et à la manette ; lisible à 827 × 374.
- Testé avec le réseau simulé : trois parties de suite sur des cartes et des modes différents ; un départ, un retour et un retardataire ; une coupure du serveur des codes ; des messages en retard.
- À essayer sur deux vrais appareils : une soirée de plus d'une heure, en Wi-Fi et en 4G.

## Le bug vu à plusieurs

Horde à deux, Villa Sépulcre : sans vie, on suit son coéquipier, mais les murs et les sols autour de lui ne s'affichent pas. Corrigé le 30 décembre 2026 : le décor choisissait ses pièces depuis le corps du joueur tombé, avant que la caméra ne parte. La caméra est posée d'abord (`src/app/game/vantage.ts`) ; même défaut corrigé pour la caméra de sa mort et le ralenti du dernier coup. À revoir à deux, sur de vrais appareils.
