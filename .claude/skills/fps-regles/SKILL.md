---
name: fps-regles
description: Règles du projet mobile-arcade-fps (architecture, contrôles, art, performance, définition de « terminé »). À lire avant d'écrire ou de modifier du code, un modèle, une texture ou un écran de ce jeu.
---

# Règles du FPS arcade

Le brief complet est dans `brief-fps-arcade.md`. Réponses en français. Univers, noms et contenus originaux.

## Décisions prises

- Vue à la première personne. Les personnages complets servent aux adversaires, aux bots et aux menus.
- WebGPU (`three/webgpu`), avec le WebGL 2 intégré à three en secours. Pas de shader GLSL : TSL seulement.
- Hébergement : GitHub Pages. Adresses en `#/…`.
- Une app Android (Capacitor, `android/`) en plus de la PWA, pour la fréquence de l'écran et le mode jeu du téléphone. Le jeu ne dépend jamais de Capacitor : il doit marcher dans un navigateur.
- Appareil de référence : RedMagic 11 Pro. L'iPad ancien doit marcher, sans objectif de 60 FPS.

## Architecture

- `src/app/sim/` : règles, collisions, armes, bots. TypeScript pur : ni Angular, ni Three.js, ni DOM, ni `Math.random`, ni `Date.now` (ESLint le vérifie). Tout y est testé.
- `stepWorld` (`sim/world.ts`) avance tout d'un pas et signale les événements (`shot`, `reload`…). Le rendu et le son les écoutent (`game/shooting.ts`), sans rien décider.
- Combattants : le joueur et les bots sont des `Fighter` (`sim/fighter.ts`), avancés par les mêmes règles. Un bot (`sim/bot.ts`) ne fait que produire des commandes, et cherche son chemin avec `sim/nav.ts`.
- Zones touchées : `sim/zones.ts` donne dégâts et durée du gag. Le gag bloque les bots, jamais le joueur. Une zone = `Hit<Zone>` (`L`/`R` pour les membres) et `Die<Zone>` dans le `.glb`, un bruitage `gag-` et un `fall-` (`audio/sounds.ts`), un cri au hasard de sa voix (`audio/bank.ts`, fabriqué par `tools/make-bank.mjs`), volontairement rare et discret (`audio/cry-pace.ts`). Réactions brèves (moins d'une seconde, sauf le pied) et légères ; le comique est pour les chutes. Le rouge des taches (`render/stains.ts`) marque l'endroit touché, sans autre sang, hors du mode gore.
- Postures : `sim/stance.ts` (accroupi et glissade sur un bouton, couverture sur un autre ; à couvert, un tir attend que la ligne soit libre) ; les bots passent par les mêmes commandes (`cover`, et `roll` pour eux seuls), abris calculés dans `sim/hideouts.ts` et `sim/cover.ts` (où se cacher, déduit des blocs). Les yeux (`eyeOf`) servent à la caméra, aux tirs et à la vue des bots ; les zones touchées suivent la posture. Animations d'un joueur accroupi : `Low`, `Sneak`, `Slide` (`legsClip`, `render/fighter-view.ts`), calées sur la hauteur des zones touchées. Les bots ne s'accroupissent pas encore.
- À couvert, la tête dessinée et la tête touchable doivent coïncider : hauteurs dans `POSTURE` (`sim/cover.ts`), une animation chacune (`Tuck`, `Duck`, `Low`, `Crouch`, `Aim`). Ne pas ajouter de hauteur sans son animation.
- Chevaucher (`sim/vault.ts`) : sauter face à une rambarde ou une fenêtre (0,5 à 1,3 m de haut, 0,9 m d'épaisseur au plus). Le passage est vérifié au départ, puis suivi sans collision ; pas de tir pendant. `Nav` relie les deux côtés, et les bots passent par la même touche de saut. Animation `Vault`, même durée que `VAULT.time`.
- Armes : 32, décrites par leurs chiffres seuls (`sim/weapon.ts`, `sim/armory.ts`) : `hold` (façon de tenir, donc gestes), `melee`, `wide` (ouverture qui pardonne, `sim/aimed.ts`), `fades` (dégâts selon la distance), `blast` (`sim/blast.ts`, jamais pour le lanceur). Ajouter une arme : `WeaponId`, `armory.ts`, `render/arsenal.ts` (`SHAPES`), `game/reports.ts`, `game/weapon-names.ts`, modèle `W_<nom>`, vignette.
- Set de carte (décidé) : cinq armes choisies ; la première pour tous au départ (`fighter.start`), les autres posées dans l'arène (`createWorld({ set })`). En ligne, le set de l'hôte est dans le plan. On porte plusieurs armes (`sim/arsenal.ts` : `weapon` en main, `bag` rangées) ; celle en main est dans la pose et dans chaque tir annoncé. L'hôte seul distribue (événement `pick`).
- Page de test `#/troupe` (`pages/troupe/`, `render/cast-viewer.ts`) : tous les personnages et tous leurs cris, joués comme en partie.
- Coup armé (`windup`, décidé) : toutes les armes de corps à corps frappent au relâchement, plus fort si on a tenu (`heft`) ; être touché n'annule pas l'élan. La force est dans le tir annoncé. Bombes : `sim/arc.ts` calcule la trajectoire montrée avec les mêmes pas que le vol (`render/arc-view.ts`).
- Modèles des armes : `arsenal.glb`, chargé une fois (`render/arsenal.ts`), cloné partout. À l'écran, revolvers, arc et lance-pierre ont leur modèle animé (`render/hands-view.ts`) ; les autres passent par `render/gun-view.ts`, gestes calculés. Adversaires : `<Animation>` + `One`, `Rifle`, `Melee`…, `Swing` pour un coup ou un lancer.
- Personnages : 37 (`sim/cast.ts` : nom, époque, corpulence, `size` pour les petits), sans arme dans leur `.glb`. Seuls les huit tirés au sort sont chargés. Voix par type de personnage et hauteur (`audio/voices.ts`, décidé) : pas de cris propres à chacun.
- Santé : elle ne remonte jamais seule (décidé). Kits de soin et armures dans `room.kits` (`sim/kits.ts`), distribués par l'hôte (événement `kit`) ; l'armure encaisse tout sauf la tête. À `FIGHT.low` ou moins (`game/peril.ts`) : halo rouge et souffle. Au repos, le viseur respire (`game/breath.ts`), et s'arrête net dès qu'on agit.
- Armes à charge (`charge` dans `sim/weapon.ts`) : l'arc et le lance-pierre (deux fois plus rapide, dégâts réduits, jamais de mort en un coup : décidé). On tend en maintenant le tir, le coup part quand on relâche, et les dégâts sont proportionnels à la charge, jusqu'à un maximum. À fond, une flèche en pleine tête tue d'un coup (décidé). Rouler, mourir ou recharger détend sans tirer. Être touché ne détend pas (décidé) : le viseur bouge un peu ; un bot, lui, se détend. Arc et lance-pierre font plus mal tirés d'en haut (`damageOf`), pas de loin. Une bombe blesse aussi son lanceur (décidé). Plus on charge, plus le champ de vision se resserre (`followZoom`, sensibilité réduite d'autant, arme de même taille à l'écran) ; il revient vite ensuite.
- Munitions (décidé) : `ammo` dans le chargeur, `spare` en réserve ; à sec, arme suivante puis `LAST` (la poêle). Le butin d'un vaincu occupe des places réutilisées de `world.pickups` (`loot`), posées par l'hôte (événement `drop`). L'hôte compte les tirs des invités (`spend`) pour savoir ce qu'ils peuvent ramasser.
- Ambiance : `audio/ambience.ts` (règles, testées), `audio/ambience-player.ts`, sons calculés par `tools/make-ambience.mjs`.
- Succès de fin de partie : `sim/feats.ts` (`FEATS`, compté par `Tally` chez l’hôte ou en solo, envoyé aux invités).
- Ralenti du dernier coup : `game/finale.ts` (qui, d'où, caméra ; testé), `render/finale-view.ts` (projectile), joué par `GameRuntime` avant `finish()`.
- Mode gore : `render/gore.ts`, réglage local, désactivé par défaut.
- Flèches : `sim/arrows.ts`, 24 réutilisées, événements `loose` puis `strike`. En ligne, le tireur décide de ce qu'elle touche et l'hôte vérifie ; les autres appareils ne font que la montrer. À l'écran (`render/arrows-view.ts`), elles sont bien plus grosses que nature, sinon l'archer ne les voit pas.
- Les cailloux suivent les mêmes règles que les flèches (`sim/arrows.ts`), dessinés à part (`render/pebbles-view.ts`), et ne se plantent pas.
- Lance-pierre d'un adversaire : pareil que l'arc, avec `Sling`, `Haul` et `W_slingshot`.
- Arc d'un adversaire : `<Animation>Bow` pour le haut du corps, `<Animation>Pull` pour le bras droit tendu à fond, mélangé selon la charge ; la corde est une forme (`rest`) du maillage `W_bow`.
- Collisions : un cylindre contre des blocs et des rampes (`sim/collide.ts`), sans moteur physique. Le décor et les collisions lisent les mêmes blocs.
- Cartes (`sim/maps.ts`, `sim/arenas.ts`) : la ville et le château, au choix ou au hasard ; en ligne, celle de l'hôte est dans le plan. Le château (`sim/castle.ts`) est bâti avec `Masonry` ; ses murs sont dessinés d'après ses blocs (`tools/castle-blocks.mjs`, `design/castle/`), ses ombres viennent des blocs, sa lumière de torches est calculée dans le second jeu d'UV. Les bots n'y grimpent que parce que `Room.climb` est donné. Lustre : `sim/chandelier.ts` ; le tireur a le point. Un décor suit l'interface `Decor` (`render/decor.ts`) ; l'ambiance de chaque carte est dans `audio/scenery.ts`.
- Arènes : `sim/town.ts` (ville de western, décidé : les parties) et `sim/room.ts` (entraînement). Des blocs sans chevauchement, murs de 35 cm au moins, passages de 1,5 m au moins pour les bots, plusieurs sols possibles au même endroit (`Nav` range une case par sol) à condition de laisser 1,75 m dessous ; chaque étage a deux accès au moins, escaliers à 0,75 m de montée par mètre au plus. Les murs de la ville sont des blocs `hidden`, dessinés par `design/town/buildings.py` avec les mêmes mesures : garder les deux d'accord. Contour : `Block.edge` (`fence` arrête les corps, pas les balles ni les regards ; `beyond`, le sol dehors, ignoré par les bots). Le lointain (`design/town/outskirts.py`) : un maillage sans ombre, fondu dans la brume (`haze`, `render/stage.ts`). Matière `look` ; ciel et lumière par `room.id` (`render/stage.ts`). Un bloc `hidden` porte les collisions d'un modèle du décor (`design/town/town.py`, un seul maillage) : déplacer l'un, c'est déplacer l'autre. Huit combattants (décidé). Changer une arène : augmenter `VERSION`.
- Obstacles bas : jusqu'à 55 cm (`BODY.stride`), on passe juste en avançant, bots compris (décidé). Au bord du vide, un bloc `brink` demande toujours de sauter.
- Portes : `sim/doors.ts`, places dans `room.doors`. Fermée, une porte arrête les corps et les regards, pas les balles (décidé). Action `use`. Son passage (1 m) doit tomber au milieu d'une case de `Nav`, sinon les bots n'y passent pas. En ligne, l'hôte tranche.
- `src/app/render/` : Three.js. Lit l'état simulé, ne le modifie jamais.
- `src/app/game/` : relie simulation, rendu et entrées. Une seule boucle.
- `src/app/hud/`, `src/app/pages/`, `src/app/shared/` : Angular, sans zone.js, `OnPush`, signals.
- Écrans : maquettes dans `design/mobile-arcade-fps.pen`. Styles communs dans `styles.scss` (`.button`, `.button-main`, `.button-quiet`, `.scene`, `.sheet`, `.card`), icônes dans `shared/icon.component.ts`. Les réglages sont un seul composant (`hud/settings-panel.component.ts`), pour la page `#/reglages` et la pause. Nouveau réglage : `game/settings.ts`, avec sa valeur d'origine. Le banc d'essai et les mesures ne se montrent qu'avec « Afficher les FPS ».
- `src/app/vr/` : le casque (essai). Il place les yeux et les mains, les règles restent dans `sim/`. Three montre la couche 1 à l'œil gauche et la 2 au droit : ne rien cacher dessus. Rien de collé à l'écran ni de tourné vers la caméra sans penser à ses deux yeux.
- `src/app/input/` : une `Source` par périphérique, réunies par `Controls` en `Actions`.
- `src/app/net/` et `worker/` (jalon 4).
- Simulation à pas fixe de 60 Hz (`FixedLoop`), rendu interpolé. Le HUD ne reçoit que des valeurs qui changent, jamais un signal écrit à chaque image.
- La simulation accepte des entrées locales, distantes ou de bot, sans savoir d'où elles viennent.
- Projectiles et effets réutilisés (pooling), aucune allocation par image dans la boucle. Toute ressource Three.js est libérée (`disposeTree`).
- Three.js ne se charge qu'à l'ouverture du jeu : ne jamais l'importer depuis le menu.
- Petits fichiers, une responsabilité chacun. Pas de nouvelle dépendance sans l'expliquer d'abord.

## Contrôles

- Le jeu lit des actions (`move`, `look`, `fire`, `reload`, `jump`, `crouch`, `cover`, `switchWeapon`, `use`, `pause`), jamais un périphérique.
- Menus à la manette (`shared/pad-menu.directive.ts`, `shared/pad-way.ts`, décidé) : une direction suit les bords des boutons sans sauter de rangée, A valide, B revient, Start lance le `.button-main`. Un nouvel écran porte `appPadMenu`, et `data-pad-first` sur ce qui doit être choisi en premier.
- Toute nouvelle action marche au clavier/souris (`event.code`), au tactile et à la manette, menus compris.
- Gyroscope et vibrations : `FeelPlugin.java` dans l'app Android, avec un secours web (`input/motion-sensors.ts`, `haptics/haptics.ts`). Le gyroscope ajoute au regard sans jamais changer de périphérique. Un motif de vibration remplace le précédent : un seul par événement.
- Tactile à deux pouces : les boutons du pouce droit longent le bord, le reste de la moitié droite sert à viser, sans aucun bouton. Hors tir, couverture et pause, un bouton attend de savoir si le doigt appuie ou vise (`SLIP`, `HOLD` dans `input/touch.ts`). Tout appui se voit (doré, halo plus large que le pouce) et une posture tenue reste dorée. Vérifier à 827 × 374, la taille réelle du RedMagic.
- Zones sûres de l'écran respectées (`--safe-x`, `--safe-y`), cibles tactiles d'au moins 48 px.

## Art

- 1 unité = 1 mètre. Low-poly, `NearestFilter` de près, textures de décor de 64 ou 128 px à 32 texels par mètre.
- Modèles en `.glb`. Sources `.blend` et `.pen` versionnées dans `design/`, avec les scripts qui les construisent.
- Ne jamais écraser un `.blend` que l'utilisateur peut avoir ouvert.
- Arme à la première personne : un seul maillage à os rigides (`design/viewmodels/`), 5 000 triangles, texture de 512 px. Les mains sont à part (`mains.py`, `render/hand-kit.ts`), choisies et colorées par personnage dans `render/hand-styles.ts` : un nouveau personnage y a sa ligne. Le bonus en cours se voit dessus (`render/hand-charm.ts`). Les durées de `sim/weapon.ts` sont celles des animations. Elle est dessinée réduite et près de l'œil pour ne jamais traverser un mur.
- Bruitages : d'abord Audio Studio (sur le Mac, sans crédits) ou Freesound (CC0, sinon CC BY crédité) ; ElevenLabs pour les voix seulement. Règles et registre des licences : `docs/sons.md`.
- ElevenLabs : clé dans `.env` seulement, jamais dans le jeu ni dans Git. Demander avant toute série de générations (crédits).
- PixelLab : demander avant toute série de générations (crédits).

## Budgets provisoires (à revoir après mesure sur le téléphone)

| | Téléphone | Ordinateur |
| --- | --- | --- |
| Images par seconde | 144 visées sur le RedMagic, 30 au minimum ailleurs | 60 au minimum |
| Draw calls | 100 | 200 |
| Triangles | 400 000 (décidé : le RedMagic tient 144 FPS au-delà de 220 000 ; à alléger seulement si l'iPad peine) | 400 000 |
| Netteté (pixel ratio) | 1,5 | 2 |

- Un personnage : 5 000 triangles visés, 1 texture. Rosa, Rascasse et Alba en ont 8 000 à 9 600, les 18 derniers 4 400 à 6 500 : accepté tant que la scène tient dans le budget. Une seule lumière avec ombre.
- Téléchargement : 100 Ko pour le menu, 15 Mo pour une partie (les 37 personnages pèsent 32 Mo, chargés à la demande).

## Terminé, ça veut dire

- `backlog.md` à jour : les idées de l'utilisateur et leur état.
- `npm run lint`, `npm run test:once` et `npm run build` passent. Ces vérifications et les optimisations utiles au jeu ne sautent jamais par souci de simplicité.
- Essayé avec les contrôles concernés. Dire clairement ce qui reste à vérifier sur un vrai appareil.
- Arme, personnage, map ou succès changé : `docs/` mis à jour.
- Budgets respectés (panneau de debug), `README.md` à jour, commit clair.
- Rien n'est envoyé sur GitHub ni mis en ligne sans l'accord de l'utilisateur.

## Réseau
- `src/app/net/` : l'hôte décide des dégâts, du score et des bots ; chaque joueur déplace son propre corps et annonce ses tirs. Un combattant `remote` ne se simule jamais ici.
- Tout message reçu est vérifié avant de toucher au monde (`sim/wire.ts`). Changer un message : augmenter `VERSION` (`net/config.ts`).
- Tests avec `Airwaves` (`net/memory-link.ts`) : retard, désordre et pertes.
- `wrangler` n'existe que dans `tools/worker`. Mettre le Worker à jour en ligne : demander avant.
