# Éditeur de cartes, étape 8D : la Planète K

**But :** le sixième et dernier univers, la Planète K : un bunker oublié dans le sable, un vaisseau vivant échoué, et le désert entre les deux. À mélanger librement avec les cinq autres.

**Cadrage :** [l'éditeur de cartes](../editeur-de-cartes.md), « Univers et bâtiments ».

**Ne commence qu'une fois Bourbon Alley fini, vérifié et poussé.**

## Comment

[La recette d'un univers de plus](2026-12-26-editeur-villa.md). Tout s'écrit `planet/…`. Les objets viennent de `design/decors/planet.glb`.

**La planche** garde sa taille, 1 024 pixels : elle est vide au tiers. Les matières du kit vont dans ce tiers : le sable, la roche en strates, le béton coffré, la peau et le sol du vaisseau.

**Deux familles dans un seul univers.** Le bunker (béton, acier, bois, toile) et le vaisseau (coque, os, membrane) n'ont ni les mêmes murs ni les mêmes portes. Le bunker est la forme de l'univers ; le vaisseau a la sienne (`form: "vaisseau"` dans son habillage, dossier `planet/vaisseau/` du kit), et garde son sas des deux côtés d'une porte (`hatch`). La soute et la grotte ont des murs intérieurs nus (`form: "nu"`).

## Habillages

| Habillage | Murs | Sol |
| --- | --- | --- |
| `bunker` Bunker | béton coffré, bande peinte | béton |
| `mess` Cantine | béton clair, soubassement olive | planches |
| `dorm` Dortoir | toile et béton | couvertures |
| `store` Soute | tôle rouillée | caillebotis |
| `command` Commandement | béton sombre, écrans | caillebotis |
| `hull` Vaisseau | peau bleue, côtes d'os | membrane |
| `nest` Couveuse | alvéoles, chair | mousse |
| `bridge` Passerelle | coque sombre, plasma | coque |
| `cave` Grotte | roche en strates | sable |
| `desert`, `slab`, `deck` | dehors | sable, dalle, coque |

Façades : béton coffré, béton ensablé, peau du vaisseau, tôle, roche.

## Ce qui change de forme

- **Murs** épais à fruit : un large pied en biseau, un nez arrondi en haut ; dehors, le sable monte contre le socle.
- **Portes** à pans coupés, comme un sas, seuil et cadre d'acier ou d'os.
- **Fenêtres** : une meurtrière large et basse, à rebord, d'où l'on tire ; **« Baie »** : une verrière à côtes, qui se brise.
- **Parapet** de sacs de sable sur les terrasses ; **garde-corps** à tubes ; **escalier** à caillebotis plein.
- **Toit** : une voûte de tôle ou de peau à côtes, sur les mêmes blocs qu'un toit pentu.

## Modules uniques

| Module | Ce que c'est |
| --- | --- |
| Bunker | Une entrée en chicane, la salle, deux meurtrières |
| Tourelle | Un poste de tir à sacs de sable et sa tourelle (étape 5) |
| Vaisseau | Une coque de 14 m, la passerelle, le trou dans le flanc |
| Couveuse | Des cocons, des œufs, un réacteur au milieu |
| Grotte aux cristaux | Une cave qui luit, deux entrées |
| Tranchée | Un couloir à ciel ouvert, bordé de sacs |
| Cratère | Dehors, de l'épave, de l'ombre et des cristaux |

Et les formes communes : petite salle, grande salle, couloir, angle, cour, cave.

## Objets

55 des 62 : ni le dôme de commandement (5,5 m), ni la tôle des tuyaux de 9 m, ni le mur de sacs de 9,6 m, remplacé par un tronçon de 2 m. Lampes : lampe grillagée, glande lumineuse, projecteur, cristaux. Une pancarte et une plaque à écrire.

## Ce qui réagit

Le **distributeur** crache du sable, l'**écran ovale** et la **radio** éclatent, la **citerne** fuit, les **œufs** gigotent, le **réacteur** fait des bulles, les **parasols** lâchent leurs spores, les **châteaux de sable** s'effondrent en poussière.

## Au hasard

Sol « Terre rouge » (`planet`, horizon de canyons) : un bunker, un vaisseau, le désert et ses rochers entre les deux. Gravité faible une fois sur cinq, annoncée dans le nom.

## Contraintes

Celles de l'étape 8A, mot pour mot, `VERSION` augmentée comprise.

## À surveiller

1. Une meurtrière : on voit et on tire à travers, on ne passe pas ; accroupi derrière, on est caché.
2. Le sable contre les murs : décoratif, jamais une marche invisible.
3. Six univers dans une même carte : la planche réunie reste sous 4 096 px dans les deux sens.
4. La gravité faible et les plafonds de 3,4 m.
5. Un vaisseau en cave sous un château : ses portes et l'escalier.

## Tâches

- [x] **1. Le socle** : planche, habillages, objets, formes, vignettes, raccords.
- [x] **2. Les pièces 3D** des murs, portes, fenêtres et toits.
- [ ] **3. L'éditeur** : modules, ensembles, « Meubler », lampes, bruits, réactions.
- [ ] **4. Le hasard** : `invent/planete.ts`, sur la terre rouge.
- [ ] **5. Ensemble** : carte d'essai `planete`, et une à six univers, regardées en WebGPU et WebGL 2, parties de robots, suite complète, lint, build, docs, APK.
