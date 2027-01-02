# Les sons

D'où vient chaque son du jeu, et comment en faire d'autres sans crédits.

## Faire un nouveau son

1. **Fabriquer sur le Mac**, avec Audio Studio (modèle Stable Audio 3 `sm-sfx`) : gratuit, environ une seconde par son, 120 s au plus. Pour tout ce qui est sur mesure.
2. **Chercher sur Freesound**, pour un son réel que le modèle rate. Prendre seulement les sons CC0, ou CC BY en créditant l'auteur. Jamais de CC BY-NC.
3. **ElevenLabs**, en dernier : seulement pour les voix et les cris, que les deux autres ne savent pas faire. Demander avant, à cause des crédits.

Décrire le son en anglais : source + action + matière + espace, et une durée (impact 1 à 3 s, action 3 à 6 s, ambiance 6 à 15 s). Faire trois versions, puis choisir à l'oreille : `node tools/listen.mjs` refait la page `design/sounds/ecoute.html`.

Les essais vont dans `design/sounds/essais/`. Ceux qu'on garde vont dans `design/sounds/mac/` ou `design/sounds/freesound/`. Le `.json` à côté d'un son fabriqué garde sa description, son modèle et sa graine : on peut le refaire à l'identique.

## Installation

Deux serveurs MCP, enregistrés pour ce projet sur ce Mac. Sur une autre machine :

```bash
uvx --python 3.11 audio-studio-mcp==1.3.1 setup --model sm-sfx    # 1,7 Go
claude mcp add audio-studio -e AUDIO_STUDIO_SA3_MODEL=sm-sfx -- uvx --python 3.11 audio-studio-mcp==1.3.1

cd tools/freesound && npm ci --ignore-scripts && cd ../..
claude mcp add freesound -e FREESOUND_DOWNLOAD_DIR="$PWD/design/sounds/freesound" -- node --env-file-if-exists="$PWD/.env.freesound" "$PWD/tools/freesound/node_modules/@mushan_bit/freesound-mcp/build/index.js"
```

La clé Freesound va dans `.env.freesound` (`FREESOUND_API_KEY=…`), qui n'est pas versionné. Ce fichier est séparé de `.env` pour que ce serveur ne voie pas les autres clés.

## Registre

| Sons | Origine | Licence |
| --- | --- | --- |
| Cris, tirs de revolver, de silex, de mousquet et de tromblon (`flintlock`, `musket`, `blunderbuss`, 2 janvier 2027), claquement final du rechargement, coup sur la tête (`design/sounds/*.mp3`) | ElevenLabs, textes dans `tools/make-sounds.mjs` | Selon l'offre au moment de la création : **avec l'offre gratuite, pas d'usage commercial**, même en s'abonnant ensuite, et ElevenLabs à créditer |
| Voix, radio et clés des gardes (`design/sounds/gardes/`) | Synthèse, `tools/make-guards.mjs` | Libre : tout est calculé ici |
| Voix des morts-vivants (`design/sounds/morts/`) | Synthèse, `tools/make-groans.mjs` | Libre : tout est calculé ici |
| Musiques des menus et des cartes (`src/assets/music/`) | Suno, compte Pro, 2 janvier 2027, coupées en boucle | Téléchargées avec un abonnement payant : usage commercial permis par Suno |
| Anciennes musiques (`design/music/`), plus dans le jeu | Composées et calculées par `tools/make-music.mjs` | À nous |
| Ambiance des cartes (`design/sounds/air/`), sauf les sons enregistrés listés ici | Calculée par `tools/make-ambience.mjs` | À nous |
| Cheval (`design/sounds/freesound/cheval-269571.mp3`) | Freesound, « horse neigh shortened.wav » de shadoWisp, https://freesound.org/s/269571/, pris le 23 décembre 2026 | CC0 : usage libre, sans crédit |
| Enseigne (`design/sounds/freesound/enseigne-861827.mp3`) | Freesound, « Creaking Metal Wire of Wooden Gate » de qubodup, https://freesound.org/s/861827/, pris le 23 décembre 2026 | CC0 : usage libre, sans crédit |
| Éclaboussement (`eclat-360942.mp3`) | Freesound, « splat.ogg » de gprosser, https://freesound.org/s/360942/, pris le 23 décembre 2026 | CC0 |
| Rechargement du revolver : ouverture et insertion (`rechargement-722902.mp3`) | Freesound, « Revolver Reload Break 2 » de tkane0512, https://freesound.org/s/722902/, pris le 23 décembre 2026 | CC0 |
| Rechargement du revolver : douilles (`douilles-693125.mp3`) | Freesound, « 22lr Revolver ejecting bullets from cylinder » de serøutōnin--deprivəd, https://freesound.org/s/693125/, pris le 23 décembre 2026 | CC0 |
| La vache coincée (`vache-59245.mp3`) | Freesound, « z-moo01.wav » de Zozzy, https://freesound.org/s/59245/, pris le 23 décembre 2026 | CC0 |
| Le lustre qui s'écrase (`fracas-177959.mp3`) | Freesound, « CrashingMetalAndGlass.wav » de Sclolex, https://freesound.org/s/177959/, pris le 23 décembre 2026 | CC0 |
| La herse qui retombe (sans le grincement du début) (`herse-336888.mp3`) | Freesound, « Gate-Heavy-OpenClose-WAV.wav » de Omnisis, https://freesound.org/s/336888/, pris le 23 décembre 2026 | CC0 |
| Une vitre qui éclate (`vitre-221528.mp3`) | Freesound, « Glass Break » de unfa, https://freesound.org/s/221528/, pris le 23 décembre 2026 | CC0 |
| La chaîne du lustre (`chaine-370877.mp3`) | Freesound, « Chains.wav » de cribbler, https://freesound.org/s/370877/, pris le 23 décembre 2026 | CC0 |
| Torches (boucle) (`torche-422742.mp3`) | Freesound, « Fire_Crackle_1.wav » de KieranKeegan, https://freesound.org/s/422742/, pris le 23 décembre 2026 | CC0 |
| Hibou (`hibou-465697.mp3`) | Freesound, « Owl Hoot » de Breviceps, https://freesound.org/s/465697/, pris le 23 décembre 2026 | CC0 |
| Loup, au loin (`loup-503516.mp3`) | Freesound, « Distant howling pupper » de sandboks, https://freesound.org/s/503516/, pris le 23 décembre 2026 | CC0 |
| Chaudron du sorcier (boucle) (`chaudron-591151.mp3`) | Freesound, « water bubbling » de ultraaxvii, https://freesound.org/s/591151/, pris le 23 décembre 2026 | CC0 |
| Gouttes des cachots (`gouttes-696438.mp3`) | Freesound, « Water drops with reverb » de Patrick_Corra, https://freesound.org/s/696438/, pris le 23 décembre 2026 | CC0 |
| L'oie de garde (`oie-805297.mp3`) | Freesound, « goose honk » de jahjahjahjah, https://freesound.org/s/805297/, pris le 23 décembre 2026 | CC0 |
| Balle qui frôle, quatre passages (`siffle-886465.mp3`) | Freesound, « BLLTBy_Bullet Fly By with Ricochet x 4 » de harrisonlace, https://freesound.org/s/886465/, pris le 23 décembre 2026 | CC0 |
| Souffle des hommes jeunes ou âgés (`souffle-homme-554906.mp3`) | Freesound, « Male_Breath_Scared_Frozen_Loop_Stereo.wav » de Nox_Sound, https://freesound.org/s/554906/, pris le 23 décembre 2026 | CC0 |
| Souffle des femmes fortes ou mûres (`souffle-femme-151215.mp3`) | Freesound, « Female Breathing Heavily (2) » de OwlStorm, https://freesound.org/s/151215/, pris le 23 décembre 2026 | CC0 |
| Souffle des femmes jeunes (`souffle-femme-235586-propre.mp3`) | Freesound, « Girl_Gasp_Heavy_Breathing.wav » de tcrocker68, https://freesound.org/s/235586/, pris le 23 décembre 2026, nettoyé par `tools/clean-breath.mjs` | CC0 |
| Fusil à pompe (`pompe-427595.mp3`) | Freesound, « 20 gauge shotgun gunshot » de michorvath, https://freesound.org/s/427595/, pris le 2 janvier 2027 | CC0 |
| Canon scié (`canon-scie-473846.mp3`) | Freesound, « Shotgun Shot 03.wav » de LilMati, https://freesound.org/s/473846/, pris le 2 janvier 2027 | CC0 |
| Pistolets 9 mm, d'aviateur, parapluie-fusil (`neuf-427592.mp3`) | Freesound, « 9mm pistol shot » de michorvath, https://freesound.org/s/427592/, pris le 2 janvier 2027 | CC0 |
| Tommy gun et mitraillettes (`mitrailleuse-212601.mp3`) | Freesound, « Machine Gun 001 - single shot.ogg » de pgi, https://freesound.org/s/212601/, pris le 2 janvier 2027 | CC0 |
| Kalachnikov (`kalachnikov-386845.mp3`) | Freesound, « Single Gunshot 5.2.wav » de morganpurkis, https://freesound.org/s/386845/, pris le 2 janvier 2027 | CC0 |
| Fusil de précision (`precision-369782.mp3`) | Freesound, « Single Gunshot.wav » de morganpurkis, https://freesound.org/s/369782/, pris le 2 janvier 2027 | CC0 |
| Fusil à vapeur, trois coups (`design/sounds/mac/arme-vapeur_v*`) | Audio Studio 1.3.1, Stable Audio 3 `sm-sfx`, 2 janvier 2027 | Stability AI Community License |
| Autres bruitages du jeu | Calculés dans `src/app/audio/sounds.ts` | À nous |
| Sons des menus | Calculés dans `src/app/audio/ui-sounds.ts` | À nous |
| Corbeau, brouhaha du saloon, explosion, souffle des hommes virils (`design/sounds/mac/`) | Audio Studio 1.3.1, Stable Audio 3 `sm-sfx`, 23 décembre 2026 | Stability AI Community License : usage commercial permis sous 1 M$ de revenus annuels |
| Voitures : quatre balles dans la tôle, vapeur, feu, explosion, débris, épave (`design/sounds/mac/auto-*`) | Audio Studio 1.3.1, Stable Audio 3 `sm-sfx`, 1er janvier 2027 | Stability AI Community License |

Pour chaque son de Freesound gardé, ajouter une ligne : fichier, titre, auteur, lien, licence, date.

À relire avant une sortie commerciale : la licence de Stability AI, et les conditions de l'API Freesound, dont l'usage commercial se négocie avec eux.

## Les musiques

Huit morceaux faits avec Suno le 2 janvier 2027, environ quatre minutes chacun. Le jeu n'en garde qu'une boucle de deux minutes : un morceau est décompressé en entier dans la mémoire, et quatre minutes y prendraient environ 85 Mo. Passages gardés, en secondes dans le WAV d'origine :

| Fichier | De | À |
| --- | --- | --- |
| `menu.mp3` | 71,58 | 192,29 |
| `town.mp3` | 40,99 | 169,41 |
| `castle.mp3` | 79,71 | 204,92 |
| `tower.mp3` | 56,47 | 181,58 |
| `alley.mp3` | 30,08 | 150,04 |
| `planet.mp3` | 25,04 | 157,81 |
| `manor.mp3` | 30,94 | 172,90 |
| `karaoke.mp3` | 91,19 | 195,54 |

La fin se fond sur 0,18 s dans ce qui précède le début, juste avant un temps fort. MP3 à 128 kbit/s, 44,1 kHz, entre −17 et −21 LUFS : le volume des morceaux qu'ils remplacent.

## Les voix des morts-vivants

- Chacun des six a un râle, un gag (hoquet, rot, bâillement, gargarisme, ricanement, bulles) et un cri d'attaque, choisis à l'écoute le 26 décembre 2026. Mademoiselle Suaire n'a pas de cri : elle râle avant de foncer.
- Dans la Horde, un seul râle à la fois, surtout le plus proche ; un sur quatre est un gag, et tomber aussi (`src/app/audio/groans.ts`). Le cri accompagne le geste d'un atout. Leur volume suit le réglage des cris.
- À Karaoké-chō, la Horde change aussi l'ambiance : nappe, flûte, claquoirs, grelot et coupure de courant, tous calculés par `tools/make-ambience.mjs`.
- Touché, il râle ou lâche son gag ; abattu, son râle s'éteint, plus grave. Jamais un cri de vivant.
- Un mort-vivant créé emprunte la voix d'un des six de son espèce.
- Pour le jeu, `make-bank.mjs` renforce leurs médiums (`THROAT`) : un téléphone ne rend presque rien sous 500 Hz.
- Les refaire : `node tools/make-groans.mjs`, puis `node tools/listen.mjs morts` pour écouter, et `node tools/make-bank.mjs` pour les mettre dans le jeu.
