---
name: release
description: Publie une nouvelle version de Chrono Chaos — rédige les notes de version en phrases simples (src/notes.json, affichées pendant le chargement et dans les réglages), monte le numéro (src/notes.json et ngsw-config.json), fait le commit « Version X.Y.Z » et prépare le tag qui met le site en ligne. À utiliser dès que l'utilisateur demande une release, une nouvelle version, un tag, de mettre le site à jour, ou de rédiger les nouveautés.
---

# Publier une version de Chrono Chaos

Une version = une entrée en tête de `src/notes.json`, le même numéro dans `ngsw-config.json` (`appData.version`), un commit « Version X.Y.Z » sur `main`, puis le tag `vX.Y.Z` poussé. Le tag met le jeu en ligne sur https://jasonconard.github.io/chrono-chaos/ (`.github/workflows/pages.yml`, qui vérifie que le tag porte le numéro des deux fichiers).

Au lancement suivant, le jeu voit la nouvelle version, ne télécharge que les fichiers dont l'empreinte a changé, et montre les notes pendant ce temps. Il les lit sur le site (`notes.json` n'est jamais gardé hors ligne) : l'ancienne version les affiche donc aussi.

Ne pas toucher au numéro de `package.json` : il ne sert pas.

## Étapes

1. **Vérifier l'état** : arbre propre, à jour avec `origin/main` (`git fetch`). Sinon, le dire et s'arrêter. Suivre les règles du projet sur le dossier de travail et l'adresse des commits.
2. **Trouver ce qui a changé** : dernier tag (`git tag --sort=-v:refname | head -1`), puis `git log <tag>..HEAD --format='%h %s' --no-merges`. Rien qui se voie en jouant : le dire, et demander si on publie quand même.
3. **Numéro** : le dernier + 1 sur le dernier chiffre (0.1.0 → 0.1.1), sauf si l'utilisateur en donne un. Pour le tout premier tag, prendre l'entrée déjà écrite.
4. **Rédiger les notes** (règles ci-dessous), les **montrer à l'utilisateur** et attendre son accord avant d'écrire.
5. **Écrire** : l'entrée en tête de `src/notes.json` (`version`, `date` du jour en AAAA-MM-JJ, `notes`), et `appData.version`. Toutes les vérifications du projet passent (un test compare les deux numéros).
6. **Commit** : ces deux fichiers seulement, « Version X.Y.Z ». **Demander avant de pousser.**
7. **Tag** : il publie pour tout le monde. Demander un accord exprès, puis `git tag vX.Y.Z && git push origin vX.Y.Z`. Compter un quart d'heure, puis vérifier le site.
8. **Dire** s'il faut aussi réinstaller l'app Android : si `VERSION` de `src/app/net/config.ts` a changé, le site et l'app ne jouent plus ensemble tant que les deux ne sont pas à jour.

Le dépôt doit autoriser les tags à publier : Settings → Environments → github-pages → Deployment branches and tags, règle de tag `v*.*.*`. Sans elle, les tests passent mais la mise en ligne est refusée.

## Écrire les notes

Elles sont lues par des joueurs, pendant un chargement.

- En **français**, des **phrases simples et courtes**, au présent, avec un point. Une idée par phrase.
- **Du point de vue du joueur** : ce qu'il voit ou peut faire de nouveau.
- **Pas de jargon** : ni fichier, ni fonction, ni « PWA », « cache » ou « synchronisation ».
- Dire où c'est, quand c'est utile : « Villa Sépulcre : … », « En ligne : … », « Sur téléphone : … ».
- Un correctif dit ce qui marche maintenant, pas le bug. Les optimisations tiennent en une phrase.
- Ignorer la documentation, les tests et le ménage.
- 1 à 6 phrases par version, 90 signes au plus : elles tiennent sur un téléphone.
- Ne **jamais** mentionner la médaille secrète.
