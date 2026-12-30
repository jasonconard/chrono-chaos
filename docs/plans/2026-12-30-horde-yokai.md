# La Horde des yōkai, à Karaoké-chō

Validé le 30 décembre 2026.

## But

Une Horde très différente de celle de la Villa Sépulcre : quatre créatures du folklore japonais, un quartier de néons qui bascule peu à peu dans la légende, et des talismans pour tenir un passage. Inquiétant et drôle, pour tout public.

## Décidé avec l'utilisateur

| Sujet | Choix |
| --- | --- |
| Créatures | Employé sans visage, femme au long cou, kappa, parapluie sauteur |
| Vagues | Les yōkai seuls, sans les morts-vivants de la Villa |
| Ambiance | Néons normaux au début, puis le quartier bascule de vague en vague |
| Défense | Talismans ofuda, à coller à des emplacements prévus |
| Boss | Aucun |
| Ailleurs | Les quatre jouables dans tous les modes, avec leurs pièces au créateur |

Les légendes sont anciennes ; les dessins, les noms et les voix sont les nôtres. Aucun monstre, personnage ou objet repris d'un jeu ou d'un film.

## Les quatre yōkai

Noms de travail. Les chiffres se règlent en parties simulées.

| Yōkai | Dès la vague | Ce qu'il fait | La parade |
| --- | --- | --- | --- |
| **Employé sans visage** (noppera-bō), « Monsieur Personne » | 1 | La foule. De loin, un salarié ordinaire qui rentre du travail. À 6 m, il s'essuie le visage avec son mouchoir : plus rien. Il accourt | Tirer avant qu'il range son mouchoir |
| **Parapluie sauteur** (kasa-obake), « Pépin » | 2 | Petit, fragile, par groupes de trois. Se replie, puis bondit | Pas de côté, ou un coup de corps à corps en plein saut |
| **Kappa**, « Maître Glouglou » | 3 | Lent et très solide sous sa carapace. Crache de l'eau en cloche | Viser la coupelle d'eau sur sa tête : vidée, il perd ses forces |
| **Femme au long cou** (rokurokubi), « Madame Étirette » | 5 | Rare. Son cou s'étire à 5 m et mord par-dessus un abri bas | Tirer sur le cou pendant qu'il se tend : elle reste sonnée 2 s |

- **Le secret du kappa** : la légende le dit très poli. Accroupi face à lui, on le salue ; il s'incline et renverse son eau. Jamais expliqué dans le jeu.
- Chaque attaque s'annonce par un geste et un son.
- Vaincus, ils ne perdent pas la tête comme les morts-vivants : ils partent en fumée d'encre et en papiers. Pas de sang, sauf mode gore.

## Le quartier bascule

| Vague | Ce qui change | Nouvelles arrivées |
| --- | --- | --- |
| 1 | Karaoké-chō comme d'habitude | Les deux ruelles et leurs plaques d'égout |
| 3 | Des néons grésillent, une brume basse monte | Les bains et les cabines de l'hôtel |
| 5 | Les lanternes rougissent, les enseignes changent de texte | La salle de jeux et les salles de karaoké |
| 8 | Presque tout s'éteint, la lune est rouge | Les toits |

- Pendant les 15 s de répit, les néons reviennent un peu : on sait qu'on peut souffler.
- Les nouveaux textes des enseignes sont en japonais, comme le reste du quartier.
- Dans le noir, les yeux et les contours des yōkai restent clairs. L'employé, qui n'a plus d'yeux, a son col et son mouchoir blancs.
- Jamais d'arrivée à moins de 7 m d'un joueur s'il y a le choix, comme à la Villa.

## Les talismans

- Huit emplacements environ, sur des portes, des escaliers et des passerelles, signalés par un cadre de papier.
- On en porte deux au plus. Un est posé quelque part à chaque répit.
- Le bouton d'action le colle. Pendant 25 s, aucun yōkai ne passe ; les joueurs, si. Il brûle peu à peu, on voit le temps qui reste.
- **Jamais d'abri parfait** : s'il fermait le dernier chemin vers un joueur, l'emplacement refuse et le dit.
- La femme au long cou mord quand même à travers une porte protégée.
- En ligne, l'hôte tranche ; tout le monde voit les talismans et peut en poser.

## Jouables et au créateur

En partie normale, ils suivent **les mêmes règles que tous** : même santé, même allure, mêmes zones touchables. Leurs attaques n'existent que dans la Horde.

| Yōkai | Comment il se joue | Au créateur |
| --- | --- | --- |
| Employé sans visage | Corps ordinaire | Visage lisse, costume fatigué, mallette |
| Kappa | Corps ordinaire, carapace dans le dos | Coupelle, bec, carapace |
| Femme au long cou | Cou de taille normale en jeu ; il ne s'étire que dans ses gestes de menu et de victoire | Coiffure à épingles, kimono sobre |
| Parapluie | L'ombrelle fait la tête et le buste, avec deux bras pour l'arme, comme sur certaines estampes. Une seule jambe : il court en sautillant | Chapeau-parapluie à gros œil, sandale de bois |

Le corps à une jambe du parapluie n'est pas au créateur : seules ses pièces le sont.

## Comment

- **Retenu : étendre la Horde actuelle.** Chaque carte dit sa troupe et ses arrivées (`Room.hordes`, `HORDE_MAPS`), et les attaques rejoignent `src/app/sim/perks.ts`. La Villa ne change pas, et la Horde en ligne marche déjà.
- Écarté : un mode à part. Il ferait doublon avec les vagues, les vies et les points.
- Les chemins : un talisman ferme un passage dans `Nav` pour les yōkai seulement.
- L'ambiance : la lumière est déjà calculée dans le décor ; on la fait varier par vague, sans vraie lampe en plus.

**Les risques**

- **Fluidité** : la carte monte déjà à 79 appels de dessin sur 80 visés et 271 000 triangles sur 400 000. La brume et les yōkai se mesurent sur le téléphone dès l'étape 1.
- **Le long cou** : il doit se toucher exactement là où on le voit, et ne pas traverser les murs.
- **Le parapluie jouable** : sa silhouette étroite ne doit pas donner un avantage ; sa zone touchable couvre l'ombrelle.

## Étapes, chacune jouable

1. [x] **La Horde ouvre à Karaoké-chō** (30 décembre 2026) : arrivées et rythme, avec les morts-vivants de la Villa en attendant. La horde surgissait à 28 m en moyenne, contre 15 m à la Villa : elle arrive maintenant à 22 m au plus (`Room.within`). À la taille du téléphone, neuf morts-vivants devant soi : 71 appels de dessin et 332 000 triangles au pire. **Reste à mesurer sur le téléphone.**
2. [x] **L'employé et le parapluie** (codés le 30 décembre 2026) : ils remplacent les morts-vivants à Karaoké-chō. L'employé s'arrête 1,5 s pour s'essuyer ; touché avant la fin, il recommence. Le parapluie se replie 0,6 s puis bondit droit devant, par trios. Sa langue a ses propres os et bouge en direct (`src/app/render/tongue.ts`). Vaincus, ils partent en encre et en papiers. Gestes : `design/roster/yokai.py` ; règles : `sim/perks.ts` et `sim/horde.ts`. Ils ne se choisissent pas encore (étape 6). Une vague de sept devant soi : 69 appels de dessin, 286 000 triangles au pire.
3. [x] **Le kappa et la femme au long cou** (codés le 30 décembre 2026). Maître Glouglou arrive à la vague 3, un de plus toutes les deux vagues, quatre au plus : 420 points de vie, protégé dans le dos par sa carapace, il crache de l'eau en cloche. Touché à la tête, ou salué (accroupi face à lui 0,7 s, à moins de 8 m), il perd son eau : il ne crache plus, ralentit et encaisse deux fois plus. Madame Étirette arrive à la vague 5, trois au plus : son cou se dresse 0,85 s, file là où l'on se tient jusqu'à 5,2 m, mord une fois et rentre. Il passe par-dessus un abri bas, pas à travers un mur. Une balle dans le cou la sonne 2 s. Une seule courbe (`sim/neck.ts`) sert aux tirs, à la morsure et à l'image (`render/long-neck.ts`). Les deux ont chacun leur corps en plus dans la troupe, sans plus de monde debout à la fois. Neuf yōkai devant soi : 62 appels de dessin, 261 000 triangles.
4. [ ] **Le quartier bascule** (codé le 30 décembre 2026, à valider en jeu, à l'oreille et sur le téléphone). Vague 3 : des néons grésillent, une brume monte au ras du sol. Vague 5 : les lanternes rougissent et vingt enseignes et écrans disent autre chose. Vague 8 : seules les lanternes et quelques néons tiennent, sous une lune rouge. Au repos, la moitié du courant revient. Une règle unique, testée, relie la vague à tout le reste (`src/app/render/omen.ts`). Dans le noir, les combattants gardent leur lumière et prennent un liseré de lune, plus fort de loin. Aucun appel de dessin ni triangle de plus ; seul le calcul par pixel augmente : **fluidité à mesurer sur le téléphone**. Hors de la Horde, le quartier est dessiné exactement comme avant.
5. [ ] **Les talismans**, en ligne aussi.
6. [ ] **Jouables et au créateur**, une épreuve de ligue, documentation.

Les personnages se valident sur images avant d'entrer dans le jeu, et les sons à l'oreille. Sons synthétiques : aucun crédit dépensé sans demander.

## Hors du chantier

Boss, Horde sur les autres cartes, Horde dans les copies de l'éditeur, mélange avec les morts-vivants.
