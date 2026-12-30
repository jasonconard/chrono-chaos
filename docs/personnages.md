# Les personnages

68 personnages originaux, de la préhistoire au futur intergalactique. La liste est dans `src/app/sim/cast.ts`, leurs modèles et leurs fiches dans `design/roster/chars/`.

Voir aussi : [armes](armes.md) · [maps](maps.md) · [succès](succes.md)

## Règles communes

- **Tous à égalité.** Même santé, même vitesse, mêmes armes : on choisit celui qu'on aime. Seule la silhouette à toucher suit le modèle : une grande robe ou un gros ventre est un peu plus large, Barnabé et Hana sont plus petits.
- **Choix.** L'écran « Personnage et armes », ou « Au hasard ». Les sept adversaires sont tirés au sort parmi les autres.
- **Arme fétiche.** Elle raconte le personnage, sans rien changer au jeu.
- **Voix.** Sept ont leur voix propre. Les autres partagent des voix par type, à une hauteur différente (× 1 : telle quelle).
- **Mode gore.** Rouge pour tous, sauf Xzirr (vert), le Commandant Vrac (bleu), Broutille (ambre), Achille Thermidor et Fulgence Cagouille (bleu), Anatole Piquant et Hortense Croquetout (sève), Enguerrand Coprin (encre) et les morts-vivants (brun). Un robot perd des pièces et des étincelles, et ne tache rien (`scraps`, `src/app/render/blood.ts`).
- **Morts-vivants.** Les six de la Villa Sépulcre sont dans `UNDEAD` (`src/app/sim/cast.ts`), et forment la horde ([maps](maps.md)). Abattus à la tête, ils la perdent, dans tous les modes. Ils ne crient jamais : touchés ou abattus, ils râlent, dans tous les modes ([sons](sons.md)).
- **Loufoques.** Huit animaux, plantes et champignon, au dernier arrêt de la frise et dans la troupe « Basse-cour et Cie ». Cornes, antennes, coquille et bouée ne comptent pas comme touchées. Leurs formes communes (becs, pinces, coquille, accessoires) sont dans `design/roster/menagerie.py`.
- **Robots.** Cinq, dans la troupe « Pièces et main-d'œuvre », avec trois mécaniciennes ; sur la frise, chacun est à son époque. Leurs formes communes (caissons, tuyaux, cadrans, rotules, rouille) sont dans `design/roster/machines.py`.

Pour les voir en 3D et écouter leurs voix : l'adresse `#/troupe`, ou le bouton « Personnages et voix » des réglages, visible quand l'affichage des images par seconde est activé.

## La troupe, par époque

|  | Nom | Époque | Qui | Allure | Arme fétiche | Voix |
| --- | --- | --- | --- | --- | --- | --- |
| <img src="../src/assets/menu/cast/grok.webp" height="90" alt=""> | **Grouk** | Préhistoire | Homme préhistorique | Peau de bête, barbe en bataille et os dans les cheveux | Lance-pierre | Homme viril (× 0,84) |
| <img src="../src/assets/menu/cast/nefret.webp" height="90" alt=""> | **Nefret** | Égypte antique | Gardienne du temple | Coiffe rayée bleu et or, robe de lin blanc | Khépesh | Femme forte (× 1,08) |
| <img src="../src/assets/menu/cast/dorian.webp" height="90" alt=""> | **Dorian** | Grèce antique | Héros grec | Casque à cimier rouge, cuirasse de bronze | Arc | Homme jeune (× 0,94) |
| <img src="../src/assets/menu/cast/tibere.webp" height="90" alt=""> | **Tibère** | Rome antique | Gladiateur invaincu (ou presque) | Casque à large bord et cimier, épaulière, torse nu | Trident | Homme viril (× 0,94) |
| <img src="../src/assets/menu/cast/sigrun.webp" height="90" alt=""> | **Sigrun** | Ère viking | Terreur du fjord | Casque rond, tresses rousses, cape rouge | Hache viking | Femme forte (× 0,92) |
| <img src="../src/assets/menu/cast/goro.webp" height="90" alt=""> | **Goro** | Japon féodal | Samouraï à la retraite | Casque à croissant d’or, armure rouge, moustache blanche | Katana | Homme viril (× 0,92) |
| <img src="../src/assets/menu/cast/gontran.webp" height="90" alt=""> | **Sire Gontran** | Moyen Âge | Chevalier un peu perdu | Armure complète, tabard bleu et blanc, plumet rouge | Arbalète | Homme âgé (× 1,08) |
| <img src="../src/assets/menu/cast/melisande.webp" height="90" alt=""> | **Mélisande** | Moyen Âge | Alchimiste | Capuche verte, robe violette et tablier de cuir | Potions | Femme mûre (× 1,1) |
| <img src="../src/assets/menu/cast/itzel.webp" height="90" alt=""> | **Itzel** | Empire aztèque | Éclaireuse de la jungle | Couronne de plumes multicolores, tenue blanche et turquoise | Sarbacane | Femme jeune (× 0,96) |
| <img src="../src/assets/menu/cast/malo.webp" height="90" alt=""> | **Malo** | Renaissance | Corsaire | Chapeau à plume, fraise, pourpoint vert et culotte dorée | Mousquet | Homme jeune (× 1,05) |
| <img src="../src/assets/menu/cast/rascasse.webp" height="90" alt=""> | **Rascasse** | Piraterie | Pirate | Tricorne, barbe noire, long manteau rouge | Silex | Voix propre |
| <img src="../src/assets/menu/cast/alba.webp" height="90" alt=""> | **Capitaine Alba** | Piraterie | Reine des corsaires | Cheveux blonds, long manteau noir brodé d’or, sabre au côté | Silex | Voix propre |
| <img src="../src/assets/menu/cast/margot.webp" height="90" alt=""> | **Citoyenne Margot** | Révolution française | Meneuse de barricade | Bonnet phrygien, veste bleue, jupe tricolore | Tromblon | Femme forte (× 1,04) |
| <img src="../src/assets/menu/cast/rosa.webp" height="90" alt=""> | **Rosa** | Conte de fées | Princesse magicienne | Couronne, cheveux roses, grande robe à volants | Baguette magique | Voix propre |
| <img src="../src/assets/menu/cast/anselme.webp" height="90" alt=""> | **Anselme** | Conte de fées | Majordome de Rosa | Cheveux blancs, nœud papillon, gilet rose sous la queue-de-pie | Silencieux | Voix propre |
| <img src="../src/assets/menu/cast/noel.webp" height="90" alt=""> | **Père Noël** | Pôle Nord | Livreur de cadeaux | Bonnet, barbe blanche, gros ventre et sucre d’orge | Potions | Voix propre |
| <img src="../src/assets/menu/cast/ophelia.webp" height="90" alt=""> | **Lady Ophélia** | Ère de la vapeur | Aristocrate mécanicienne | Petit haut-de-forme, corset de cuir, bras mécanique en laiton | Fusil à vapeur | Femme mûre (× 0,95) |
| <img src="../src/assets/menu/cast/barnabe.webp" height="90" alt=""> | **Barnabé** | Ruée vers l’or | Prospecteur au nez creux | Petit et rond, longue barbe blanche, salopette rapiécée | Dynamite | Homme âgé (× 1,12) |
| <img src="../src/assets/menu/cast/cowboy.webp" height="90" alt=""> | **Le Cow-boy** | Far West | Pistolero | Chapeau, moustache, foulard rouge et jambières de cuir | Revolver | Voix propre |
| <img src="../src/assets/menu/cast/ada.webp" height="90" alt=""> | **Miss Ada** | Belle Époque | Suffragette et espionne | Canotier à plume, tailleur violet, écharpe de suffragette | Parapluie-fusil | Femme mûre (× 1,04) |
| <img src="../src/assets/menu/cast/otto.webp" height="90" alt=""> | **Baron Otto** | Années 1910 | As de l’aviation | Lunettes d’aviateur, blouson à col de fourrure | Pistolet d’aviateur | Homme viril (× 1,06) |
| <img src="../src/assets/menu/cast/vinnie.webp" height="90" alt=""> | **Vinnie** | Années 30 | Gangster | Chapeau mou, costume rayé bleu nuit | Tommy gun | Homme viril (× 0,89) |
| <img src="../src/assets/menu/cast/marlow.webp" height="90" alt=""> | **Sam Mallone** | Années 30 | Détective privé, surtout de sommeil | Imperméable froissé, chapeau mou, pansement sur le nez, beignet dans la poche | Pistolet 1911 | Homme viril (× 0,97) |
| <img src="../src/assets/menu/cast/dahlia.webp" height="90" alt=""> | **Dahlia Swing** | Années 30 | Chanteuse du bar clandestin | Robe longue à sequins émeraude, boa, gants longs, plume, micro à la ceinture | Silencieux | Femme mûre (× 0,97) |
| <img src="../src/assets/menu/cast/donato.webp" height="90" alt=""> | **Don Gelato** | Années 30 | Parrain, toujours à table | Costume rayé, œillet, canne, moustache fine, serviette à carreaux tachée | Fusil à pompe | Homme âgé (× 0,88) |
| <img src="../src/assets/menu/cast/lucienne.webp" height="90" alt=""> | **Lucienne** | Années 40 | Agente de liaison à vélo | Béret, trench beige, jupe à carreaux | Mitraillette | Femme mûre |
| <img src="../src/assets/menu/cast/eddie.webp" height="90" alt=""> | **Eddie** | Années 50 | Roi du rock’n’roll et du parking | Banane, blouson noir, jean et chaussures bleues | Batte | Homme jeune (× 1,04) |
| <img src="../src/assets/menu/cast/sunny.webp" height="90" alt=""> | **Sunny** | Années 60 | Hippie | Cheveux longs, tee-shirt psychédélique, pattes d’éléphant fleuries | Silencieux | Homme jeune (× 0,88) |
| <img src="../src/assets/menu/cast/suaire.webp" height="90" alt=""> | **Mademoiselle Suaire** | Années 60 | Gouvernante, au service de la maison même après sa mort (zombie) | Grande et maigre, coiffe amidonnée, tablier en lambeaux, trousseau de clés et plumeau, la bouche recousue d’un côté | Parapluie-fusil | Mort-vivant, femme mûre (× 0,8) |
| <img src="../src/assets/menu/cast/compost.webp" height="90" alt=""> | **Père Compost** | Années 60 | Jardinier, enterré dans ses propres plates-bandes (zombie) | Voûté, barbe moussue, un géranium qui pousse dans son chapeau de paille, bottes de caoutchouc | Arbalète | Mort-vivant, homme âgé (× 0,78) |
| <img src="../src/assets/menu/cast/canape.webp" height="90" alt=""> | **Monsieur Canapé** | Années 60 | Invité de cocktail, jamais reparti (zombie) | Veste ivoire tachée de vin, une ombrelle à cocktail plantée dans le crâne, un pied nu | Silencieux | Mort-vivant, homme jeune (× 0,8) |
| <img src="../src/assets/menu/cast/rogaton.webp" height="90" alt=""> | **Berthe Rogaton** | Années 60 | Cuisinière : « tout se mange si l’on mijote assez » (zombie) | Ronde, passoire sur les bigoudis, chapelet de saucisses en collier, louche à la ceinture | Poêle à frire | Mort-vivant, femme forte (× 0,76) |
| <img src="../src/assets/menu/cast/demesure.webp" height="90" alt=""> | **Professeur Démesure** | Années 60 | Savant du labo caché, premier à goûter son sérum (mutant) | Blouse déchirée, un bras gauche énorme et vert, houppes rousses, lunettes sur le front | Pistolet à rayons | Mort-vivant, homme âgé (× 0,8) |
| <img src="../src/assets/menu/cast/girolle.webp" height="90" alt=""> | **Girolle** | Années 60 | A goûté les champignons du labo, et pris racine (mutant) | Pyjama d'enfant trop petit, vert d'eau à lunes et nuages, col rond et gros boutons dépareillés, dos et crâne couverts de champignons qui luisent, deux dents de lapin | Glande à acide | Mort-vivant, homme viril (× 0,76) |
| <img src="../src/assets/menu/cast/comete.webp" height="90" alt=""> | **Colonel Comète** | Rétrofutur | Cosmonaute de série B | Combinaison argent et rouge, casque radio à antenne | Pistolet à rayons | Homme âgé (× 0,95) |
| <img src="../src/assets/menu/cast/johnny.webp" height="90" alt=""> | **Johnny Flamingo** | Années 70 | Cascadeur de Miami | Chemise à fleurs, lunettes teintées, pattes d’éléphant | Revolver | Voix propre |
| <img src="../src/assets/menu/cast/roxy.webp" height="90" alt=""> | **Roxy Tonnerre** | Années 80 | Guitariste de hard rock | Crinière blonde, veste rose à franges, pantalon rayé | Guitare | Femme jeune (× 0,91) |
| <img src="../src/assets/menu/cast/frisson.webp" height="90" alt=""> | **Franky Frisson** | Années 80 | Vedette de clip, revenue danser (zombie) | Blouson de satin prune à éclairs orange, grande coiffure bouclée et bandeau, baladeur à la ceinture, pantalon trop court ; il avance en dansant | Guitare | Mort-vivant, homme jeune |
| <img src="../src/assets/menu/cast/katya.webp" height="90" alt=""> | **Katya** | Années 90 | Soldate soviétique | Chapka, treillis camouflage et marinière | Kalachnikov | Femme forte (× 0,96) |
| <img src="../src/assets/menu/cast/bruno.webp" height="90" alt=""> | **Jack Dalton** | Années 90 | Flic en congé, au mauvais étage | Débardeur sale, pieds nus, moustache rousse, guirlande de Noël sur le holster | Pistolet 9 mm | Homme viril |
| <img src="../src/assets/menu/cast/victoria.webp" height="90" alt=""> | **Victoria Stern** | Années 90 | Directrice du 62ᵉ étage | Tailleur bleu à énormes épaulettes, chignon au crayon, téléphone géant, baskets | Fusil de précision | Femme mûre (× 0,92) |
| <img src="../src/assets/menu/cast/kevin.webp" height="90" alt=""> | **Kévin Octet** | Années 90 | Informaticien du 61ᵉ étage | Grosses lunettes rafistolées, cravate courte, stylos, souris qui pend de la poche | Extincteur | Homme jeune (× 1,15) |
| <img src="../src/assets/menu/cast/lenny.webp" height="90" alt=""> | **Lenny** | Années 2000 | Vedette du quartier | Dreadlocks, veste en cuir bordeaux, chaîne en or, jean déchiré | Revolver | Homme jeune (× 0,9) |
| <img src="../src/assets/menu/cast/gaston.webp" height="90" alt=""> | **Chef Gaston** | Aujourd’hui | Cuisinier trois étoiles, zéro patience | Toque, moustache, tablier taché | Poêle à frire | Homme viril (× 1,1) |
| <img src="../src/assets/menu/cast/hana.webp" height="90" alt=""> | **Hana** | Aujourd’hui | Championne de kendo du lycée | Couettes brunes, uniforme marin bleu nuit | Sabre de bambou | Femme jeune (× 1,38) |
| <img src="../src/assets/menu/cast/monica.webp" height="90" alt=""> | **Monica Gothica** | Aujourd’hui | Organiste gothique | Carré noir et violet, robe noire à col marin blanc, gros nœud à broche | Arbalète | Femme mûre (× 1,08) |
| <img src="../src/assets/menu/cast/jun.webp" height="90" alt=""> | **Jun Toujours-Là** | Aujourd’hui | Caissier de nuit, que rien n’étonne | Tablier rayé orange et vert « いつもいる » (toujours là), cernes, épi de celui qui a dormi dans la réserve, badge de travers « en formation », café en boîte et boulette de riz dans la poche | Extincteur | Homme jeune (× 0,82) |
| <img src="../src/assets/menu/cast/reiko.webp" height="90" alt=""> | **Reiko Décibel** | Aujourd’hui | Vedette de karaoké, à la retraite pour la sixième fois | La soixantaine, brushing lilas immense, grandes lunettes fumées sur le bout du nez, veste à sequins « さよなら 六回目 » (adieu, sixième fois) dans le dos, perles, plateformes dorées | Guitare | Femme mûre (× 1,26) |
| <img src="../src/assets/menu/cast/nyx.webp" height="90" alt=""> | **Nyx** | Futur proche | Hackeuse | Cheveux roses, visière, tenue noire à liserés lumineux | Fusil laser | Femme jeune (× 0,96) |
| <img src="../src/assets/menu/cast/rouille.webp" height="90" alt=""> | **Rouille** | Post-apocalypse | Pilleuse du désert | Crête orange, lunettes de soudeur, épaulière en pneu | Canon scié | Femme forte (× 0,88) |
| <img src="../src/assets/menu/cast/juno.webp" height="90" alt=""> | **Juno** | Conquête spatiale | Mécanicienne orbitale | Cheveux blancs courts, combinaison spatiale blanche et orange | Marteau à plasma | Femme forte (× 1,12) |
| <img src="../src/assets/menu/cast/grabuge.webp" height="90" alt=""> | **Adjudante Grabuge** | Conquête spatiale | Adjudante du bunker K-7, n’a jamais ri (en service) | Armure sable et rouille, casque à visière ambrée relevée, thermos à la ceinture | Lance-grenades | Femme mûre (× 0,86) |
| <img src="../src/assets/menu/cast/brutus.webp" height="90" alt=""> | **BR-U7** | Futur robotique | Robot de combat | Robot jaune de chantier, cœur bleu lumineux | Sulfateuse | Homme viril (× 0,78) |
| <img src="../src/assets/menu/cast/xzirr.webp" height="90" alt=""> | **Xzirr** | Futur intergalactique | Extraterrestre insectoïde | Insecte vert géant, yeux rouges, antennes et ailes | Glande à acide | Homme viril (× 1,32) |
| <img src="../src/assets/menu/cast/vrac.webp" height="90" alt=""> | **Commandant Vrac** | Futur intergalactique | Pilote alien, s’est posé un peu fort | Grand et bleu, deux voiles orange de chaque côté de la tête, combinaison trouée, parachute en lambeaux | Micro-mitraillette | Homme âgé (× 1,2) |
| <img src="../src/assets/menu/cast/broutille.webp" height="90" alt=""> | **Broutille** | Futur intergalactique | Mécanicienne alien : « c’est trois fois rien » | Trapue et rose, quatre yeux, touffe d’antennes sous un bandana, salopette et ceinture à outils | Mines laser | Femme forte (× 0,8) |
| <img src="../src/assets/menu/cast/piquant.webp" height="90" alt=""> | **Anatole Piquant** | Far West | Cactus. Cherche un câlin depuis 1871 | Grand cactus à la fleur rose et aux yeux tristes, poncho indigo, pancarte « CALINS GRATUITS » dans le dos, bottes à éperons | Revolver | Homme viril (× 0,86) |
| <img src="../src/assets/menu/cast/thermidor.webp" height="90" alt=""> | **Achille Thermidor** | Belle Époque | Homard et maître d’hôtel, vexé par la carte des plats | Bleu, une vraie pince et un gant blanc, spencer bordeaux, nœud papillon, cloche d’argent sur la tête, menu raturé, la queue en queue-de-pie | Postillonneur | Homme âgé (× 0,92) |
| <img src="../src/assets/menu/cast/ramier.webp" height="90" alt=""> | **Honoré Ramier** | Années 30 | Pigeon et détective, paie ses indics en miettes | Imperméable olive, feutre à plume, œil orange, cou irisé, baguette entamée dans la poche | Pistolet 1911 | Homme âgé (× 1,04) |
| <img src="../src/assets/menu/cast/cabriole.webp" height="90" alt=""> | **Odile Cabriole** | Années 70 | Chèvre et contrôleuse des impôts, avale les justificatifs | Cornes annelées, lunettes à chaînette, tailleur moutarde à carreaux et pattes d’éléphant, lavallière, cartable, un reçu dans la bouche | Fusil cafteur | Femme mûre (× 1,2) |
| <img src="../src/assets/menu/cast/barbotin.webp" height="90" alt=""> | **Barbotin** | Années 80 | Canard et maître-nageur, a horreur d’être mouillé | Charlotte de douche rose à pois, polo jaune, brassards, sifflet, short rouge, bouée dans le dos, pattes palmées | Parapluie-fusil | Homme jeune (× 1,26) |
| <img src="../src/assets/menu/cast/cagouille.webp" height="90" alt=""> | **Fulgence Cagouille** | Aujourd’hui | Escargot et coursier : « j’arrive dans deux minutes » | Casque de scooter rouge, yeux au bout des tentacules, veste turquoise, coquille et caisse « EXPRESS » sur le dos, baskets | Lance-roquettes | Homme jeune (× 1,2) |
| <img src="../src/assets/menu/cast/hortense.webp" height="90" alt=""> | **Hortense Croquetout** | Années 50 | Plante carnivore : s’excuse toujours avant de croquer | Tête en urne, feuille en guise de capeline, robe à fleurs, tablier ; la chaussure du dernier invité dépasse | Glande à acide | Femme mûre (× 1,15) |
| <img src="../src/assets/menu/cast/coprin.webp" height="90" alt=""> | **Enguerrand Coprin** | Moyen Âge | Chevalier sans peur : à la moindre émotion, il fond en encre | Heaume en coprin chevelu, armure dépareillée, couvercle de marmite dans le dos | Hache viking | Homme âgé (× 1,18) |
| <img src="../src/assets/menu/cast/firmin.webp" height="90" alt=""> | **Firmin 2000** | Années 60 | Majordome électroménager, vexé par les miettes | Tête en grille-pain, torse en frigo, tuyaux d’aspirateur, fers à repasser aux pieds, plumeau | Poêle à frire | Homme jeune (× 1,12) |
| <img src="../src/assets/menu/cast/toner.webp" height="90" alt=""> | **Toner de Brest** | Années 90 | Photocopieuse du 12ᵉ étage : bourrage papier depuis 1994 | Capot ouvert, écran vert furieux, papier froissé, roulettes | Tommy gun | Femme forte (× 0,78) |
| <img src="../src/assets/menu/cast/soupape.webp" height="90" alt=""> | **Amédée Soupape** | Belle Époque | Armure à vapeur : ne perd ni son calme, ni sa pression | Haut-de-forme en tuyau de poêle, moustache en laiton, œil en manomètre, bouteilles dans le dos | Fusil à vapeur | Homme âgé (× 0,86) |
| <img src="../src/assets/menu/cast/planton.webp" height="90" alt=""> | **Planton 12 bis** | Conquête spatiale | Garde une porte qui n’existe plus | Un seul œil en projecteur, calot, tôle rouillée, barrière levée dans le dos, poignée de porte à la ceinture | Fusil laser | Homme viril (× 0,81) |

## Ajouter un personnage

1. Sa fiche `design/roster/chars/<id>.py`, qui construit son modèle, à copier dans `src/assets/cast/<id>.glb`. Viser 5 000 triangles.
2. Son nom, son époque et sa carrure dans `src/app/sim/cast.ts`.
3. Sa voix dans `src/app/audio/voices.ts` : un type existant et une hauteur suffisent.
4. Son portrait dans `src/assets/menu/cast/<id>.webp`.
5. Augmenter `VERSION` dans `src/app/net/config.ts`.
