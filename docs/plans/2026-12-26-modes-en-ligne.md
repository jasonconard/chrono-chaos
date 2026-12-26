# Les modes en ligne

Décidé le 26 décembre 2026 :

- **Camps** : chacun choisit le sien dans le salon, tous ensemble au départ. Les bots équilibrent.
- **Horde** : à court de vies, on regarde, puis on revient avec une vie à la vague suivante. Fin quand tout le monde est à terre.
- **Par étapes**, chacune installée et jouable.

## Le principe

L'hôte calcule tout, comme avant. Un invité reçoit deux choses :

- **l'état du mode**, joint à chaque état de la partie : une liste de nombres, relue par `src/app/sim/wire-modes.ts`. Perdu, le suivant le remplace. Un mode de plus : un `Codec` ;
- **les nouvelles** (`wire.ts`, `wire-horde.ts`, `wire-quests.ts`, `wire-rivals.ts`), sûres et dans l'ordre, pour les annonces, les sons et les gestes.

Tous les modes sont ouverts en ligne (`onlineRules`, `src/app/game/match-rules.ts`). Changer un message : augmenter `VERSION`.

## Les étapes

- [x] **1. Équipes, Survie, Compte à rebours** : camps du salon, chronos, éliminés qui regardent.
- [x] **2. Horde** : vagues, atouts, acide, retour à la vague suivante, plus de monde à plusieurs.
- [x] **3. Zones, Sablier, Virus** : qui tient quoi, qui porte le sablier, qui est contaminé. Au virus, un invité voit les autres en retard : il annonce lui-même qui il touche (`touch`), l'hôte vérifie.
- [x] **4. Magot, Colosse, Protection rapprochée** : sacs, règne du géant, manches et protégés. Le tirage des protégés ne dépend plus de qui regarde ; en repartant, l'hôte redit les places et les rôles à tous.

## À vérifier sur de vrais appareils

Tout est testé avec un réseau simulé (retards et pertes), et essayé à deux dans une même page. Restent la 4G, et une Horde à trois ou quatre.
