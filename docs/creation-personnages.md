# Création de personnages

Créer son propre personnage à partir des pièces de la troupe : visages, coiffures, couvre-chefs, hauts, bas, chaussures, morphologies.

## Décidé

- **Mélange :** seulement des pièces compatibles. Robes longues, armures et longs manteaux restent des tenues complètes.
- **Corps :** une femme et un homme d'abord, puis quatre à six.
- **Couleurs :** toutes dès la première version : peau, cheveux, vêtements, yeux et maquillage.
- **Où :** en solo d'abord, en ligne ensuite.
- **Enregistrés :** une dizaine de personnages. On peut les donner aux bots d'une partie.

## Comment

- Les scripts de `design/roster/` refont chaque pièce sur un corps de référence et l'exportent avec un masque de couleurs (peau, cheveux, tissu 1, tissu 2, yeux, maquillage).
- Le jeu prend le squelette et les animations du corps, colore les pièces, et fusionne le tout en un maillage et une texture : un personnage créé coûte autant qu'un autre à dessiner. 10 000 triangles au plus.
- Un personnage enregistré est une petite liste de numéros et de couleurs (`localStorage`), vérifiée à la lecture ; la même liste partira en ligne.

## Étapes

1. **Essai technique :** un corps, deux visages, deux hauts, deux bas. Juger les raccords de peau, de cou et de taille.
2. **Première version, en solo :** deux corps ; pour chacun, environ six visages, six coiffures, quatre couvre-chefs, six hauts, cinq bas, quatre paires de chaussures ; toutes les couleurs, le nom, la voix ; dix personnages enregistrés, utilisables pour les bots.
3. **En ligne.**
4. **Plus de choix :** quatre à six corps, barbes, accessoires, bouton « Au hasard ».
5. **Tenues complètes :** robes, armures, longs manteaux.
