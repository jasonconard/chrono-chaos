# FPS Arcade (nom provisoire)

Un FPS arcade en PWA : parties courtes, bots, armes de toutes les époques. L'idée et les jalons sont dans [`brief-fps-arcade.md`](brief-fps-arcade.md), les règles de travail dans [`.claude/skills/fps-regles/SKILL.md`](.claude/skills/fps-regles/SKILL.md).

Angular 22 (sans zone.js, signals), Three.js (WebGPU, secours WebGL 2), TypeScript strict, Vitest.

## Démarrer

Node.js 22.22+, 24.15+ ou 26+ (voir `.nvmrc`).

```bash
npm install
npm start        # http://localhost:4200/
```

| Commande | Rôle |
| --- | --- |
| `npm start` | Serveur de développement. |
| `npm test` / `npm run test:once` | Tests unitaires, en continu ou une fois. |
| `npm run lint` / `npm run lint:fix` | ESLint et Prettier. |
| `npm run build` | Build de production dans `dist/`. |
| `npm run phone` | Build, puis HTTPS sur le réseau local (port 4443), pour l'essayer sur un téléphone. |
| `npm run apk` | Construit l'app Android de test, `dist/fps-arcade.apk` (il faut Android Studio). |
| `npm run icons` | Redessine les icônes de l'application. |

## Contrôles

| Action | Clavier et souris | Tactile | Manette |
| --- | --- | --- | --- |
| Bouger | ZQSD, WASD ou flèches | Joystick, moitié gauche | Stick gauche |
| Viser | Souris (un clic la capture) | Glisser à droite, même depuis un bouton, ou bouger le téléphone (gyroscope) | Stick droit |
| Tirer | Clic gauche | Tir | Gâchette droite |
| Recharger | R | Recharger | X |
| Sauter | Espace | Saut | A |
| Pause | Échap ou P | Bouton en haut à droite | Start |
| Menus | Flèches, Entrée | Toucher | Croix ou stick, A, B |

Le revolver se recharge aussi tout seul une fois vide. Une balle dans la mouche abat une cible, il en faut deux ailleurs. Changer d'arme viendra avec la deuxième.

Le gyroscope (non, doux, normal, vif) et les vibrations se règlent dans le menu Pause. « Doux » tourne le regard autant que le téléphone, « vif » trois fois plus. L'app Android lit le capteur 200 fois par seconde et dose la force des vibrations ; un navigateur mobile fait les deux plus simplement, et l'iPad ne vibre pas.

## Essayer sur un téléphone

1. Le téléphone et l'ordinateur sont sur le même Wi-Fi.
2. `npm run phone` affiche une adresse en `https://192.168.…:4443/`.
3. L'ouvrir sur le téléphone et accepter l'avertissement : le certificat est fabriqué par l'ordinateur.

WebGPU exige le HTTPS. Avec ce certificat, l'installation et le hors-ligne ne marchent pas : ils se vérifient sur GitHub Pages.

## L'app Android

Le même jeu dans une app Capacitor. Elle demande la fréquence maximale de l'écran, cache les barres du système et se déclare comme un jeu.

- Par câble : `npm run apk`, puis `adb install -r dist/fps-arcade.apk`.
- Par Wi-Fi : `npm run apk`, puis `node tools/serve-https.mjs`, qui affiche l'adresse de l'APK.

L'APK est signé avec la clé de test de l'ordinateur : il ne sert qu'aux essais.

## Mesurer

Le bouton « + 10 cow-boys » du menu Pause charge la scène. Dans le panneau, « Calcul » est le temps du processeur pour préparer une image : il dit la marge restante même quand les FPS sont bloqués par l'écran.

`#/jeu?rendu=webgl2` force le rendu de secours.

## Où en est le jeu

- [x] **0. Socle** : écran titre, salle d'essai avec un personnage animé, boucle à pas fixe, panneau de debug, PWA. 144 images par seconde sur un RedMagic 11 Pro.
- [x] **1.** Déplacement, visée et collisions, avec les trois contrôles.
- [x] **2.** Le revolver de bout en bout, des cibles, une aide légère à la visée (doigt et manette).
- [ ] **3.** Bots, santé, deathmatch local.
- [ ] **4.** Réseau.
- [ ] **5.** Arène définitive, 3 armes, menus, sons.
- [ ] **6.** Hors ligne, mises à jour, finitions.

## Dossiers

| Dossier | Contenu |
| --- | --- |
| `src/app/sim/` | Les règles du jeu, sans Angular ni Three.js. |
| `src/app/input/` | Clavier, souris, tactile et manette, réunis en actions. |
| `src/app/render/` | La scène Three.js. |
| `src/app/haptics/` | Les vibrations, calées sur les sons. |
| `src/app/audio/` | Les sons, fabriqués sans fichier. |
| `src/app/game/` | La boucle qui relie tout. |
| `src/app/pages/`, `hud/`, `shared/` | Les écrans Angular. |
| `android/` | Le projet de l'app Android (Capacitor). |
| `design/` | Sources Blender : 14 personnages, 14 armes, animations et leurs scripts. |

`design/viewmodels/` contient les armes vues à la première personne, `design/props/` les objets du décor. Chaque script refait son `.glb`, à copier dans `src/assets/` :

```bash
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P design/viewmodels/revolver.py
cp design/viewmodels/revolver.glb src/assets/weapons/
```

Les gros fichiers de `design/roster/web/` (page de démonstration) ne sont pas versionnés : `build.py`, `anims.py` et `weapons.py` les refont.
