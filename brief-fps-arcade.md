# Brief : FPS arcade en PWA

## Ton rôle
Tu es mon développeur principal sur ce projet. Réponds en français.
Avant de coder : inspecte le dossier et mon environnement, pose les questions bloquantes, puis propose un plan pour le jalon 0. Attends ma validation.
Travaille par petites étapes jouables. À la fin de chacune, dis-moi comment la tester.

## Vision
FPS arcade inspiré de l'esprit de TimeSplitters : rythme rapide, parties courtes, humour, bots, visuels stylisés.
Univers, noms, personnages, niveaux, sons et graphismes 100 % originaux.

## Plateformes et stack
- PWA : ordinateur et mobile (paysage), jouable hors ligne après le premier chargement.
- Contrôles : clavier/souris, tactile, manette.
- TypeScript strict, Angular et Three.js, dernières versions stables compatibles entre elles (à vérifier avant installation, puis à figer).
- Aucune autre dépendance sans me l'expliquer.

## Périmètre de la première version (hypothèse à confirmer)
- Deathmatch en ligne (hypothèse : 2 à 4 joueurs, partie privée par code), complété par des bots. Solo hors ligne possible.
- 1 arène, 3 armes, 1 type de bot, score et chronomètre.
- Hors périmètre : matchmaking public, comptes, écran partagé, campagne, éditeur de niveaux.

## Architecture
- Angular gère les menus, les réglages et le HUD ; Three.js gère la scène.
- La boucle de jeu tourne hors de la détection de changements d'Angular. Le HUD ne reçoit que les valeurs qui changent.
- La logique (dégâts, score, IA, états) est séparée du rendu et testée unitairement.
- Simulation à pas de temps fixe.
- Projectiles et effets réutilisés (object pooling). Ressources Three.js libérées avec `dispose()`.
- Physique et collisions : propose la solution la plus simple qui suffit, et justifie-la.

## Multijoueur
- WebRTC `RTCDataChannel`, avec Cloudflare Realtime TURN en secours quand la connexion directe échoue.
- Signalisation (salons et échange SDP/ICE) : Cloudflare Worker + Durable Object. Le TURN ne la fournit pas.
- Identifiants TURN temporaires générés par le Worker. La clé TURN et le jeton API restent en secrets côté serveur, jamais dans Angular ni dans Git.
- Protéger cette route (vérification de l'origine et du salon, limitation de débit, durée de vie courte).
- Topologie proposée : un joueur hôte fait autorité (dégâts, score, bots). Explique-moi ses limites (triche, latence, départ ou mise en arrière-plan de l'hôte) avant de la retenir.
- Positions et entrées sur un canal non ordonné sans retransmission ; événements importants sur un canal fiable.
- Prédiction locale, interpolation des autres joueurs, compensation de latence des tirs.
- La simulation accepte des entrées locales, distantes ou de bot, dès le jalon 1.
- Tester avec latence et pertes simulées, en 4G/5G, et en forçant le relais (`iceTransportPolicy: 'relay'`).
- Vérifie les tarifs et quotas Cloudflare actuels, et propose des alertes de consommation.

## Contrôles
Le jeu lit des actions (`move`, `look`, `fire`, `reload`, `jump`, `switchWeapon`, `pause`), jamais un périphérique directement.
- Clavier/souris : Pointer Lock API, touches lues avec `event.code` (ZQSD et WASD), réassignables plus tard.
- Manette : Gamepad API, zones mortes, courbe de sensibilité, aide à la visée légère, menus navigables.
- Tactile : joystick à gauche, visée à droite, boutons multi-touch, respect des zones sûres de l'écran.
- En portrait, afficher « tournez votre téléphone ». Sur iPhone, expliquer l'ajout à l'écran d'accueil.
- Toute nouvelle action doit fonctionner avec les trois.

## Direction artistique
3D low-poly avec textures pixelisées (`NearestFilter`).
- 1 unité = 1 mètre.
- Textures de 64 ou 128 px, palette commune, atlas.
- Modèles en `.glb`. Sources `.blend` et `.pen` versionnées.

## Outils graphiques
Vérifie lesquels sont réellement connectés avant de t'en servir.
- Pen.dev : maquettes HUD et menus (ordinateur et mobile), à convertir en composants Angular.
- Blender MCP : personnages, armes, arène, export glTF. Sauvegarde avant toute modification d'une scène.
- PixelLab : textures, icônes, réticules, impacts. Demande-moi avant une série de générations (crédits).

## Performance (objectifs à ajuster après mesure)
- 60 FPS sur ordinateur, au moins 30 FPS stables sur mon téléphone.
- Ratio de pixels plafonné sur mobile, peu de lumières dynamiques.
- Propose des budgets de triangles, de draw calls et de poids à télécharger.
- Affichage de debug : FPS, draw calls, triangles.

## Skills à installer (Claude Code)
Lis chaque dépôt et demande mon accord avant installation. Donne-moi les commandes `/plugin` à taper.

    /plugin marketplace add obra/superpowers-marketplace
    /plugin install superpowers@superpowers-marketplace

    /plugin marketplace add anthropics/skills
    /plugin install example-skills@anthropic-agent-skills

    /plugin marketplace add DietrichGebert/ponytail
    /plugin install ponytail@ponytail

Ensuite, crée un skill de projet `.claude/skills/fps-regles/SKILL.md` qui reprend les règles d'architecture, de contrôles, d'art et de performance ci-dessus.
ponytail ne doit jamais faire sauter les tests ni les optimisations nécessaires au jeu.

## Jalons
0. Socle : projet, Git, tests, skills, canvas Three.js, installation PWA, test sur mon téléphone en HTTPS.
1. Déplacement, visée et collisions dans une salle, avec les trois contrôles.
2. Une arme de bout en bout (Blender, texture, export, jeu, HUD) et des cibles.
3. Bots, santé, réapparition, deathmatch local.
4. Réseau : Worker, salons, TURN, deux joueurs sur des réseaux différents, puis quatre.
5. Arène définitive, 3 armes, menus, sons libres de droits ou originaux.
6. Hors ligne (solo), mises à jour de la PWA, performances, finitions.

## Définition de « terminé »
- Compile sans erreur, tests au vert.
- Testé avec les contrôles concernés ; signale ce que je dois vérifier sur un vrai appareil.
- Budget de performance respecté.
- Commit clair, et `README.md` à jour.

## Première question à me poser
Quels sont mon système, mon téléphone, ma manette et les outils MCP déjà connectés ?
