# Création de personnages

Créer son propre personnage à partir des pièces de la troupe : visages, coiffures, couvre-chefs, hauts, bas, chaussures, morphologies.

## Décidé

- **Mélange :** seulement des pièces compatibles. Robes, armures et longs manteaux sont des tenues complètes, dans leur propre rubrique (24 décembre 2026) : gothiques, uniformes d'école, robes d'époque, armures et manteaux, pour les deux corps.
- **Jambes :** collants, bas, chaussettes hautes ou jambes nues se choisissent à part, sous une jupe, un short ou une robe.
- **Silhouette :** « cartoon mesuré », de très mince à très costaud, par partie du corps. L'épaisseur ne change pas les zones à toucher.
- **Taille :** environ plus ou moins 8 %. Les zones à toucher suivent ; la hauteur des yeux et la vitesse, non.
- **Uniformes d'école :** sobres, au genou, et la poitrine y reste à la taille standard quel que soit le réglage.
- **Corps :** femme, homme, costaude et costaud (27 décembre 2026).
- **Couleurs :** toutes dès la première version : peau, cheveux, vêtements, yeux et maquillage.
- **Où :** en solo d'abord, en ligne ensuite.
- **Visage :** la forme, les yeux, les sourcils, le nez, la bouche et la barbe se choisissent à part (24 décembre 2026).
- **Attitude :** une pose et une humeur, enregistrées avec le personnage ; gestes, clignements et émotions s'enchaînent seuls dans l'écran de création, au choix du personnage et à la fin de partie. Pas de réaction du visage en partie.
- **Course :** l'ordinaire ou l'une des treize façons de courir (`GAITS`, `sim/gait.ts`), montrée quelques secondes quand on la choisit. Elle ne change ni la vitesse ni les zones touchées. Un mort-vivant qui n'en a pas choisi traîne la patte ; dans une robe jusqu'aux pieds, l'ordinaire devient les petits pas « de cour » (`LONG`, `sim/gait.ts`), sinon la chaussure traverserait l'étoffe. Les jambes sont calculées dans le jeu pour chaque squelette (`render/gaits.ts` : les réglages ; `render/gait-clip.ts` : l'animation), et `render/poise.ts` garde la tête droite et l'arme pointée. Qui court comment, dans la troupe : `RUNNERS`, `sim/gait.ts`.
- **Enregistrés :** une dizaine de personnages. On peut les donner aux bots d'une partie.

## Comment

- `design/roster/parts.py` refait chaque pièce sur un corps de référence et l’exporte dans `src/assets/parts/<corps>/` : forme, peinture neutre et deux masques de couleurs (peau, cheveux, iris, lèvres, paupières, tissu 1, tissu 2, fixe). `essai/tout.sh` refait des pièces et leurs planches de contrôle.
- `render/look/` prend le squelette et les animations du corps, colore les pièces, et fusionne le tout en un maillage et une texture : un personnage créé coûte autant qu'un autre à dessiner. 10 000 triangles au plus.
- Chaque pièce est refaite pour chaque corps, sur des mesures communes (cou, poignets, taille, chevilles, crâne), en tête de `design/roster/parts.py`. Les longs cols et les bottes hautes ne les respectent pas : tenues complètes, ou règles en plus.
- **Longs manteaux :** `pans` et `fendre` (`parts.py`) donnent chaque pan à sa jambe, et ouvrent une fente au dos sous 80 cm. D'un seul tenant, le dos passait devant le genou posé au sol. Au-delà de son plafond de triangles (`PLAFOND`), une pièce est allégée et perd les tours de tissu qui plient à la hanche : le manteau gothique a le sien, 5 200.
- **Robes de l'homme :** `double=False` retire la doublure d'une robe longue ou retroussée, qui passait devant l'étoffe à genoux. Contrôle : `node design/roster/essai/planches.mjs homme <dossier> tenuesGenoux tenue=<nom>`.
- En partie, un personnage créé est un `Fighter` ordinaire : `cast` est celui dont il a le corps (animations, zones touchées), `made` porte son apparence et sa voix. On le joue (Arcade, étape Perso), ou on le met dans une troupe de bots (`src/app/game/troops.ts`). En ligne aussi ; seul l'hôte choisit la troupe.
- Un personnage enregistré est une petite liste de numéros et de couleurs (`localStorage`), vérifiée à la lecture ; la même liste part en ligne, et le portrait à part.

## Tenues et jambes : ce que le jeu attend

- **Texture commune :** 1536 × 1024. Places (x, y, largeur, hauteur) : visage 0,0,512,512 ; haut 512,0,512,512 ; bas 512,512,512,512 ; tenue 512,0,512,1024 (celles du haut et du bas réunies) ; coiffure 0,512,512,256 ; chapeau 0,768,256,256 ; chaussures 256,768,256,160 ; mains 256,928,256,96 ; jambes 1024,0,512,512. Le reste (1024,512,512,512) est libre. Les UV d'une pièce vont de 0 à 1 dans sa place : déplacer une place ne demande pas de refaire les pièces.
- **`famille: "jambes"`** : les deux jambes, de sous la taille à la cheville. La première de la liste, `jambes-nues`, sert par défaut. Jamais facultatif.
- **`famille: "tenue"`** : facultatif. Remplace toujours le haut et le bas.
- **`jambes: true`** sur la fiche d'un bas ou d'une tenue : les jambes se voient, le jeu ajoute la pièce « jambes ». Sans cela, il ne la dessine pas.
- **`couvre: ["chaussures"]`** sur une tenue qui a ses propres bottes.
- **`sage: true`** sur les uniformes d'école : la poitrine reste standard.
- **Silhouette :** le jeu écarte ou resserre tous les sommets autour des os, de la même distance pour la peau et pour le tissu qui la couvre. Un vêtement doit donc rester à 4 mm au moins de ce qu'il couvre.

## Les costauds

« Costaude » et « Costaud » n'ont aucune pièce à eux : ils portent toute la garde-robe de la femme et de l'homme (`parts`, dans `BODIES`, `sim/look.ts`). Leur carrure se fait à l'assemblage, en deux temps :

- `build` : des crans ajoutés à ceux du joueur (`figureOf`). Épaules et bras surtout ; trop de cuisses ou de corpulence, et le costaud devient gros. La taille compte pour les zones à toucher, comme celle du joueur.
- `broad` : tout le corps élargi d'un bloc, tête, mains et armes comprises. Écarter les seules épaules décollerait les mains des fusils.

Un autre corps de ce genre tient en une ligne de `BODIES` et quelques noms au hasard (`look-random.ts`). Une nouvelle pièce leur va donc aussi : la regarder sur eux.

## Ajouter une pièce

1. Une fonction de forme et une de peinture dans `design/roster/parts.py` (femme) ou `parts_homme.py`, et une ligne dans `PIECES` : nom, origine, deux couleurs par défaut.
2. `design/roster/essai/tout.sh <corps> <dossier des planches> <piece>`, puis regarder les planches : chaque pièce doit aller avec toutes les autres.
3. `node design/roster/essai/vignettes.mjs <corps> <piece>`. L'écran la propose tout seul.

Coiffures et chapeaux se font avec `parts_tete.py -- <corps> <pièce>` et les visages avec `parts_visage.py -- <corps>` ; après un changement d'yeux ou de bouche, `parts_visage.py -- <corps> traces`. Ne pas nommer un ancien visage, une coiffure ou un chapeau à `parts.py` ou `parts_homme.py` : ils remettraient l'ancienne version. Plusieurs vêtements de femme sont tirés de `parts_homme.py` : changer l'un change l'autre à la prochaine fabrication.

La garde-robe de la Planète K (Vrac, Grabuge, Broutille) est dessinée une seule fois, pour l'homme, dans `parts_k_homme.py` ; `parts_k.py` la ramène aux mesures de la femme, tenues comprises. Ses chapeaux sont dans `parts_tete.py`. Les têtes des deux aliens (voiles, quatre yeux, antennes) restent à eux : elles ne vont ni au crâne commun, ni aux visages, ni aux coiffures. Il n'y a pas de famille d'accessoires : harnais, outils, sac et thermos sont cousus à leur vêtement.

La garde-robe de la Villa Sépulcre (Mademoiselle Suaire, Père Compost, Monsieur Canapé, Berthe Rogaton, Professeur Démesure, Girolle) suit la même règle : `parts_manoir_homme.py` la dessine, `parts_manoir.py` la ramène à la femme. Coiffures et chapeaux sont dans `parts_tete.py`, plaies, yeux et bouches dans `parts_visage.py`, et les formes communes aux six et aux pièces dans `manoir.py`.

La garde-robe de la Basse-cour et Cie (Barbotin, Odile Cabriole, Achille Thermidor, Anatole Piquant, Honoré Ramier, Fulgence Cagouille) compte vingt pièces, les mêmes pour les deux corps : `parts_menagerie_homme.py` la dessine, `parts_menagerie.py` la ramène à la femme, et `menagerie.py` garde les formes communes aux six et aux pièces. Coiffes, cornes, fleur et tentacules sont dans `parts_tete.py`. Les têtes animales n'y entrent pas : un bec, un museau ou une carapace prendraient la place du nez, de la bouche et des coiffures, et une pince celle de la main. Cornes et tentacules y sont donc sur un serre-tête.

La garde-robe des robots, d'Hortense Croquetout et d'Enguerrand Coprin compte dix-neuf pièces, les mêmes pour les deux corps : `parts_machines_homme.py` la dessine, `parts_machines.py` la ramène à la femme, et `machines.py` garde les formes communes aux six et aux pièces. Leurs coiffes et le casque à antenne de BR-U7 sont dans `parts_tete.py`. Leurs têtes (urne, grille-pain à visage, écran, chaudière, projecteur, pied de coprin) n'y entrent pas : elles remplaceraient le visage. Les gants sont cousus au haut. Une porte ou une pancarte posée sur une coque passe par `panneau()`, et la coque a un tour tous les 4 cm : sinon le buste de la femme avale ce qui est posé dessus.

La garde-robe de Karaoké-chō (Jun Toujours-Là, Reiko Décibel, Maître Wasabi, Ponpon) compte dix-sept pièces, les mêmes pour les deux corps, et des sourcils broussailleux qui manquaient à la femme : `parts_nuit_homme.py` la dessine, `parts_nuit.py` la ramène à la femme, et `nuit.py` garde les formes communes aux quatre et aux pièces. Coiffures et couvre-chefs sont dans `parts_tete.py`, les yeux cernés dans `parts_visage.py`. La tête de la peluche s'y porte en capuche : le visage sort par la gueule. Les textes japonais sont écrits par `ecrit()` (`nuit.py`), avec les polices Hiragino du Mac et ImageMagick : refaire ces pièces demande les deux.

La garde-robe des yōkai (Monsieur Personne, Pépin, Maître Glouglou, Madame Étirette, Dame Rancune, Veuve Filandre) compte quatorze pièces, les mêmes pour les deux corps : `parts_yokai_homme.py` la dessine, `parts_yokai.py` la ramène à la femme. Coupelle, masque à cornes, parapluie et coiffure à épingles sont dans `parts_tete.py` ; le bec et les quatre traits effacés, dans `parts_visage.py`. Carapace et cocon sont cousus au dos de leur haut, la mallette à la tenue. Le bec est une bouche, et les traits effacés remplacent chacun le leur : avec l'un d'eux à la place des yeux ou de la bouche, le visage ne cligne pas et ne sourit pas. Le hasard ne les tire jamais (`ODD`, `game/look-random.ts`). Les deux kimonos longs raccourcissent la foulée (`LONG`, `sim/gait.ts`). Les sabots de bois (`chaussures-geta`) viennent de Karaoké-chō. Le corps à une jambe de Pépin n'est pas au créateur.

Avant de nommer une pièce, vérifier que ce nom est libre **sur les deux corps** : la fabrication écrase sans prévenir.

**Un personnage créé mort-vivant.** Ses pièces le disent, jamais sa couleur de peau : la liste `GRAVE` (`sim/look.ts`) donne, pour chacune, « zombie » ou « mutant ». Un visage recousu, des yeux vides ou dépareillés, une mâchoire de travers, une bouche cousue ou des lambeaux font un zombie ; le bras énorme ou le dos de champignons, un mutant. Il perd alors la tête comme les six, et entre dans la horde de l'Arcade : une seule fois chacun, sur la moitié des places au plus. Dans les autres modes, il se bat comme un vivant, en traînant les pieds. Le tirage au sort ne donne pas ces pièces. Une nouvelle pièce de mort-vivant s'ajoute à `GRAVE`.

`allures.py` greffe la marche traînante, les griffes et le tâtonnement sur les deux corps ; à relancer si `mains` est refait, qui repart sans elles.

Une nouvelle pièce s'ajoute à la fin de sa famille dans `pieces.json` : la première sert par défaut.

Une pièce garde le même **nom** d'un corps à l'autre : c'est lui qui fait la correspondance quand on change de corps, le numéro ne sert qu'ensuite.

## Un personnage vivant

- **Corps :** `sim/idles.ts` tire les gestes ; `render/alive/` les calcule pour chaque gabarit, sans fichier d'animation, troupe comprise. Dans les menus seulement.
- **Visage :** `sim/expression.ts` calcule l'air (clignements, regard, émotions) ; `loadLiving` assemble un visage qui le montre. En partie, `loadBody` garde un visage fixe, sans aucun coût

**Dans la troupe**, 59 visages vivent aussi, dans les menus seulement. Leurs modèles n'ont pas changé : `design/roster/visages.py` relit la fiche de chacun (où sont l'œil, la bouche, les sourcils) et retrouve ses sommets dans le `.glb` ; il écrit `src/assets/cast/visages.json`. Au chargement, `render/look/flat-face.ts` redessine le visage à plat, au format du créateur, et `troupe-face.ts` lui donne la même peau vivante. À refaire après tout nouvel export d'un personnage : ses sommets changent de numéro.

- Fiches : `/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P design/roster/visages.py -- <id>…`
- Planche des expressions : `node design/roster/essai/troupe.mjs <dossier> <id>…`
- Dix-neuf robots, yōkai, animaux, aliens et une peluche bougent des volumes : paupières, yeux qui roulent, bec, mandibules, volets, antennes. `design/roster/gestes.py` dit ce que chaque air déplace sur chaque tête ; `visages.py` l'écrit dans la même fiche
- Une paupière fermée reprend la lumière et la couleur de son côté clair (`turned`, `lidTint`, `flat-face.ts`) : son dessous, peint sombre, passe alors devant l'œil. La fiche dit quels sommets (`paupieres`)
- Six d'entre eux ont une bouche peinte (`BOUCHES`, `gestes.py`) : elle s'ouvre comme celle d'un humain
- Un nouveau personnage de ce genre : une fonction à son nom dans `gestes.py`, son nom dans `GLOBES` ou `SANS_PAUPIERES` (`visages.py`). `troupe-face.spec.ts` refuse un personnage sans fiche, sauf Monsieur Personne (lisse) et Dame Rancune (masquée)
- Les formes propres au modèle (coupelle vide, yeux du front) restent, rangées à la suite de celles du visage (`look/own-shapes.ts`)
- **Écrans :** `CastViewer` réunit les deux ; `shared/live-cast.component.ts` le montre dans un menu, avec l'image en secours.

## Étapes

1. **Essai technique (fait, `design/roster/essai/`) :** quatorze pièces de six personnages sur le corps de Victoria, huit combinaisons. Aucun raccord visible au cou ni aux poignets ; 7 100 triangles au plus ; une texture de 1024 ; environ 11 ms pour assembler sur le Mac. Pas encore essayé sur le téléphone.
2. **Première version, en solo (faite, à essayer) :** deux corps ; pour chacun, environ six visages, six coiffures, quatre couvre-chefs, six hauts, cinq bas, quatre paires de chaussures ; toutes les couleurs, le nom, la voix ; dix personnages enregistrés, utilisables pour les bots.
3. **En ligne (faite, à essayer) :** visible dans le salon, en partie et au classement. Si l'hôte lance la partie pendant qu'un joueur est dans l'écran de création, ce qui n'est pas enregistré est perdu ; l'hôte voit « fait son choix ».
4. **Plus de choix :** quatre corps (faits), accessoires.
5. **Tenues complètes et jambes :** quatorze tenues et onze paires de jambes par corps. **Fait** (24 décembre 2026), avec la silhouette réglable. Trois tenues de plus avec la garde-robe de la Planète K, faite, à essayer.
