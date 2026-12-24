# Création de personnages

Créer son propre personnage à partir des pièces de la troupe : visages, coiffures, couvre-chefs, hauts, bas, chaussures, morphologies.

## Décidé

- **Mélange :** seulement des pièces compatibles. Robes longues, armures et longs manteaux restent des tenues complètes.
- **Corps :** une femme et un homme d'abord, puis quatre à six.
- **Couleurs :** toutes dès la première version : peau, cheveux, vêtements, yeux et maquillage.
- **Où :** en solo d'abord, en ligne ensuite.
- **Visage :** la forme, les yeux, les sourcils, le nez, la bouche et la barbe se choisissent à part (24 décembre 2026).
- **Attitude :** une pose et une humeur, enregistrées avec le personnage ; gestes, clignements et émotions s'enchaînent seuls dans l'écran de création, au choix du personnage et à la fin de partie. Pas de réaction du visage en partie.
- **Enregistrés :** une dizaine de personnages. On peut les donner aux bots d'une partie.

## Comment

- `design/roster/parts.py` refait chaque pièce sur un corps de référence et l’exporte dans `src/assets/parts/<corps>/` : forme, peinture neutre et deux masques de couleurs (peau, cheveux, iris, lèvres, paupières, tissu 1, tissu 2, fixe). `essai/tout.sh` refait des pièces et leurs planches de contrôle.
- `render/look/` prend le squelette et les animations du corps, colore les pièces, et fusionne le tout en un maillage et une texture : un personnage créé coûte autant qu'un autre à dessiner. 10 000 triangles au plus.
- Chaque pièce est refaite pour chaque corps, sur des mesures communes (cou, poignets, taille, chevilles, crâne), en tête de `design/roster/parts.py`. Les longs cols et les bottes hautes ne les respectent pas : tenues complètes, ou règles en plus.
- En partie, un personnage créé est un `Fighter` ordinaire : `cast` est celui dont il a le corps (animations, zones touchées), `made` porte son apparence et sa voix. On le joue, ou on l'invite parmi les bots, dans Arcade, étape Perso. En ligne aussi ; seul l'hôte choisit les bots.
- Un personnage enregistré est une petite liste de numéros et de couleurs (`localStorage`), vérifiée à la lecture ; la même liste part en ligne, et le portrait à part.

## Ajouter une pièce

1. Une fonction de forme et une de peinture dans `design/roster/parts.py` (femme) ou `parts_homme.py`, et une ligne dans `PIECES` : nom, origine, deux couleurs par défaut.
2. `design/roster/essai/tout.sh <corps> <dossier des planches> <piece>`, puis regarder les planches : chaque pièce doit aller avec toutes les autres.
3. `node design/roster/essai/vignettes.mjs <corps> <piece>`. L'écran la propose tout seul.

Coiffures et chapeaux se font avec `parts_tete.py -- <corps> <pièce>` et les visages avec `parts_visage.py -- <corps>` ; après un changement d'yeux ou de bouche, `parts_visage.py -- <corps> traces`. Ne pas nommer un ancien visage, une coiffure ou un chapeau à `parts.py` ou `parts_homme.py` : ils remettraient l'ancienne version. Plusieurs vêtements de femme sont tirés de `parts_homme.py` : changer l'un change l'autre à la prochaine fabrication.

Une pièce garde le même **nom** d'un corps à l'autre : c'est lui qui fait la correspondance quand on change de corps, le numéro ne sert qu'ensuite.

## Un personnage vivant

- **Corps :** `sim/idles.ts` tire les gestes ; `render/alive/` les calcule pour chaque gabarit, sans fichier d'animation, troupe comprise. Dans les menus seulement.
- **Visage :** `sim/expression.ts` calcule l'air (clignements, regard, émotions) ; `loadLiving` assemble un visage qui le montre. En partie, `loadBody` garde un visage fixe, sans aucun coût. Ceux de la troupe sont d'un seul bloc : ils ne bougent pas encore.
- **Écrans :** `CastViewer` réunit les deux ; `shared/live-cast.component.ts` le montre dans un menu, avec l'image en secours.

## Étapes

1. **Essai technique (fait, `design/roster/essai/`) :** quatorze pièces de six personnages sur le corps de Victoria, huit combinaisons. Aucun raccord visible au cou ni aux poignets ; 7 100 triangles au plus ; une texture de 1024 ; environ 11 ms pour assembler sur le Mac. Pas encore essayé sur le téléphone.
2. **Première version, en solo (faite, à essayer) :** deux corps ; pour chacun, environ six visages, six coiffures, quatre couvre-chefs, six hauts, cinq bas, quatre paires de chaussures ; toutes les couleurs, le nom, la voix ; dix personnages enregistrés, utilisables pour les bots.
3. **En ligne (faite, à essayer) :** visible dans le salon, en partie et au classement. Si l'hôte lance la partie pendant qu'un joueur est dans l'écran de création, ce qui n'est pas enregistré est perdu ; l'hôte voit « fait son choix ».
4. **Plus de choix :** quatre à six corps, accessoires.
5. **Tenues complètes :** robes, armures, longs manteaux.
