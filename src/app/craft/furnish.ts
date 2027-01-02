import { createRng } from "../sim/rng";
import {
  type Blueprint,
  type Era,
  type Rect,
  STOREY,
  type Side,
  type Thing,
  type Where,
} from "./blueprint";
import { homeOf } from "./contents";
import { DESK, computerOn, mugOn } from "./desks";
import { DRESSES } from "./dresses";
import { roomOf } from "./gadget-room";
import { LAMPS } from "./lamps";
import { Lanes } from "./lanes";
import { type Built, Lattice, crosses } from "./lattice";
import { LOTS, type Lot, type LotSettled, hangs, leans, lotAt } from "./lots";
import { type ObjectSpec, objectOf } from "./objects";
import { inWall, refilled } from "./obstacles";
import { MOST_THINGS, settleThing } from "./settle-thing";
import { type Box, SHAPES } from "./shapes";
import { eraIn } from "./sheets";
import { overlaps, placed, sideOf, solidsOf } from "./thing-box";
import { breaks } from "./breakables";

/** Un lot principal prend au plus cette part de la salle ; tous ensemble, celle-là */
const SHARE = { main: 0.8, all: 0.55 } as const;
/** Au-delà de tant de cases, un lot n'a pas plus de chances qu'un autre de passer devant */
const LARGE = 14;
/** Une salle déjà meublée ne se remplit pas sans fin : tant d'objets, et tant par m² */
const MOST = { least: 6, each: 0.35 } as const;
/** Un objet seul pour tant de m², de 2 à 9 */
const SINGLES = { each: 9, least: 2, most: 9 } as const;
/** Un lustre pour une salle assez grande, une lanterne ailleurs : tous les tant de mètres */
const LIGHT = { wheel: 8, lantern: 5, roomy: 30, narrow: 4 } as const;
/** Une torche au mur tous les tant de mètres ; là où il fait sombre ; et ce qu'elle se décale */
const TORCH = { each: 5, dim: 6, slide: 0.5, off: 0.5 } as const;
/** Un lampadaire tous les tant de mètres, à tant du mur ; au-delà, des deux côtés */
const POST = { each: 6, off: 0.7, wide: 14 } as const;
/** Sur la Planète K, elles se serrent : une glande éclaire peu, et un cristal luit bas (m) */
const CLOSE: Readonly<Record<string, number>> = {
  ...{ "planet/lampe-cage": 4.5, "planet/lampe-alien": 4.5 },
  "planet/cristaux": 4.5,
};
/** Des cristaux des deux côtés, dès qu'une grotte est large de tant (m) */
const CAVE = 7;
/** Combien de places on essaie pour un lot, et pour un objet seul */
const TRIES = { lots: 60, good: 8, singles: 12 } as const;
/** Libre autour d'une arme, d'un départ ou d'un soin (m) */
const CLEAR_POINT = 0.55;
/** La chaîne d'une lampe pendue (triangles) */
const CHAIN = 8;
/** Plus haut, un meuble bouche la fenêtre qui est derrière lui (m) */
const SILL = 1.6;

/** Ce qui se pose seul, d'après l'habillage : `x` pour ce qui est à l'écart d'un mur */
const TOWN: Readonly<Record<string, string>> = {
  saloon:
    "tonneau crachoir crane-boeuf porte-chapeaux cible roue-fortune banjo balai table-tonneau",
  suite: "valises pot toilette porte-chapeaux armoire crachoir banjo",
  parlor:
    "crachoir banjo porte-chapeaux crane-boeuf table-tonneau roue-fortune balai",
  lobby: "valises sac crachoir porte-chapeaux balai canape",
  kitchen: "seau balai sac tonneau fagot toilette corde-murale",
  cellar: "tonneau sac seau toile-araignee corde echelle balai",
  tunnel: "charbon corde pierre toile-araignee echelle seau fourche",
  barn: "fagot outils corde seau fers-a-cheval poule crottin fourche collier selle",
  office: "porte-chapeaux crachoir cible sac balai coffre",
  store: "sac tonneau seau balai valises echelle corde",
  house: "toilette balai valises armoire porte-chapeaux pot banjo",
  cabin: "fagot seau balai crane-boeuf fourche corde-murale sac tonneau",
  adobe: "tonneau seau sac fagot crane-boeuf corde-murale pot",
  porch: "poule fagot touffe-seche tonneau sac crachoir fers-a-cheval",
  yard: "cactus touffe-seche pierre crane poule abreuvoir charrette-foin poteau-directions latrines niche linge-long etal-primeurs fagot crottin",
};
/** Pareil pour la tour, sans les « tower/ » */
const TOWER: Readonly<Record<string, string>> = {
  office:
    "bureau-poste classeurs poubelle-bureau cartons ramettes affiche bibliotheque extincteur parapluies cadre",
  open: "bureau-poste photocopieuse poubelle-bureau ramettes affiche fontaine-eau pointeuse cartons ballon cadre",
  meeting:
    "bibliotheque affiche globe-bar maquette-tour poubelle-bureau cartons fontaine-eau cadre",
  boss: "bibliotheque buste-dore globe-bar trophee-truite telescope maquette-tour putting parapluies affiche cadre",
  lobby:
    "jardiniere canape-hall affiche buste-dore parapluies extincteur aquarium panneau-mouille maquette-tour",
  servers: "serveurs extincteur ramettes cartons pupitre cone",
  restroom:
    "wc seau-serpillere panneau-mouille poubelle-bureau cireuse extincteur",
  cafeteria:
    "distributeur poubelle-bureau affiche seau-serpillere table-cafeteria fontaine-eau couronne",
  stairwell: "extincteur cartons seau-serpillere casiers panneau-mouille",
  parking: "cone poubelle-bureau bidons extincteur caisse-bois touret cartons",
  site: "gravats sacs-ciment pots-peinture touret cone brouette caisse-bois poutrelles bache bidons",
  roof: "jardiniere pigeon caisse-bois touret telescope cone bidons",
};
/** Et pour le château, sans les « castle/ » */
const CASTLE: Readonly<Record<string, string>> = {
  keep: "armure-calecon tonneau-lances ecu banniere ratelier-lances tonneau caisse banc tenture",
  hall: "armure-calecon ecu banniere tenture trophee-poule buffet cierges banc portrait",
  chamber: "portrait tenture valises globe buffet tabouret cierges ecu livres",
  chapel: "benitier cierges rosace banniere banc-chapelle corde-cloche",
  kitchen:
    "tonneau legumes sac seau baratte jambon-pendu casseroles etagere-murale buffet tabouret",
  library: "bibliotheque globe parchemins cierges portrait longue-vue tabouret",
  mage: "chaudron parchemins globe longue-vue bibliotheque crocodile etagere-murale balai",
  armory:
    "ratelier-lances tonneau-lances armure-calecon ecu boulets caisse selle banniere",
  jail: "squelette boulet-prisonnier chaines-murales plumeaux seau fantome tabouret cage chaine-pendue",
  cellar: "tonneau foudre sac caisse seau corde-murale balai legumes echelle",
  stable: "fagot selle seau fumier pelle corde-murale sac legumes oie",
  court:
    "oie fagot etal fontaine tonneau boulets epouvantail pilori fumier vache-blason bonhomme caisse",
  rampart:
    "boulets chaudron-siege epouvantail tonneau-lances bonhomme caisse charrue-echelle flaque corde",
};
/** Et pour la villa, sans les « manor/ » */
const VILLA: Readonly<Record<string, string>> = {
  hall: "armure buste statue console porte-manteau horloge-parquet portrait miroir plante-geante bete-empaillee",
  salon:
    "fauteuil meridienne gramophone tapis-rond rocking-chair pendule portrait trophee plante-geante journaux",
  library:
    "globe planetaire lutrin fauteuil livres-tas telescope secretaire coffre-fort buste pendule cadre",
  bedroom:
    "coiffeuse malle miroir pantoufles cheval-bascule maison-poupee armoire papillons coucou",
  sixties:
    "lit-rond television fauteuil tapis-rond gramophone radiateur porte-manteau miroir coucou pantoufles",
  kitchen:
    "frigo evier vaisselier fourneau panier-suspendu etagere-murale seau coucou caisses-vin",
  bath: "baignoire douche toilettes canard miroir radiateur seau journaux",
  attic:
    "malle cheval-bascule maison-poupee livres-tas fauteuil-roulant paravent journaux mobile lit-enfant trou-souris sablier-geant",
  lab: "classeur paillasse cuves ordinateur machine cage-hamster chauffe-eau seau",
  crypt: "sarcophage niche-crypte lutrin seau mobile champignons",
  mine: "wagonnet malle caisses-vin seau champignons",
  glasshouse:
    "grand-pot plante-geante plante-carnivore table-botanique panier-suspendu champignons seau",
  garden:
    "haie tombe terre-tombe arbre-mort champignons touffe-herbe niche gargouille grand-pot puits feuilles-mortes",
  yard: "voiture fontaine haie niche puits caisses-vin feuilles-mortes gargouille champignons grand-pot",
};
const prefixed = (era: Era, lists: Readonly<Record<string, string>>) =>
  Object.fromEntries(
    Object.entries(lists).map(([dress, list]) => [
      `${era}/${dress}`,
      list.replace(/\S+/g, `${era}/$&`),
    ]),
  );
/** Et pour Bourbon Alley, sans les « alley/ » */
const ALLEY: Readonly<Record<string, string>> = {
  flat: "buffet-tsf canape garde-manger table-bois horloge-parquet porte-manteau batterie-cuisine gramophone tapis livres ventilateur fil-chaussettes",
  hotel:
    "commode table-toilette porte-manteau armoire boites-lettres tapis ventilateur fil-chaussettes horloge-parquet",
  speakeasy:
    "piano contrebasse micro machine-sous tabouret-bar coin-trompette futs-couches flechettes gramophone ventilateur billets-perdus",
  bank: "banc-marbre buste-fondateur casiers etagere-lingots globe horloge-parquet classeurs billets-perdus ventilateur",
  office:
    "classeurs casiers bureau-enquete porte-manteau globe fauteuil horloge-parquet billets-perdus flechettes livres ventilateur",
  kitchen:
    "cuisiniere garde-manger batterie-cuisine caisse-poisson bidons compteurs gamelles tuyaux",
  laundry:
    "cuve-lessive lessive panier-linge tringle-chemises fil-chaussettes tuyaux compteurs billets-perdus",
  garage:
    "etabli banquette-auto pneus fut-petrole enseigne-pneu velo bureau-garage bidons caisses compteurs",
  cinema:
    "scene fauteuil canape banc-marbre file-attente micro piano buste-fondateur ventilateur",
  store:
    "caisses tonneaux futs-couches pneus bidons caisse-poisson velo compteurs tuyaux rat",
  cellar:
    "futs-couches tonneaux caisses tuyaux compteurs rat soupirail bidons poubelles cercueil billets-perdus",
  street:
    "berline taxi camion coupe livraison cabine kiosque horloge bouche-incendie benne poubelles plaque-egout flaque pompe-essence herbes",
  lane: "benne poubelles caisses tonneaux bidons chat gamelles flaque plaque-egout herbes grille-aeration bouche-incendie",
  roof: "chateau-eau pigeonnier verriere lanterneau mitrons tourelle aeration antenne girouette-chat potager bal-chats table-echecs transat parasol lit-camp caisse-assise pigeon panneau-toit",
};
/** Et pour la Planète K, sans les « planet/ » */
const PLANET: Readonly<Record<string, string>> = {
  // (le plus gros vient par ensembles : seul au milieu, il barrerait la salle)
  bunker: "armoires bidon radio velo-dynamo ratelier etagere tabouret cables",
  mess: "table tabouret etagere distributeur bidon chateaux ventilo",
  dorm: "lits armoires tabouret tapis radio velo-dynamo trou ventilo",
  store: "ratelier etagere fut bidon generateur armoires cables",
  command: "radio console-brulee armoires tabouret distributeur ventilo cables",
  hull: "console-alien siege-alien caisse-alien cocon oeuf ecran-alien hublot glyphes moteur",
  // (pas le hamac : seul, il ne tiendrait à rien)
  nest: "cocon oeuf reacteur caisse-alien glyphes siege-alien petit-parasol",
  bridge:
    "console-alien console-brulee siege-alien ecran-alien caisse-alien hublot glyphes",
  cave: "cristaux eclats caillou cairn vertebre petit-parasol tuyaux langues oeuf",
  desert:
    "parasol petit-parasol langues tuyaux touffe cairn caillou crane cote vertebre eclats dard debris-coque panneau",
  slab: "sacs barbeles ventilation mat bidon panneau touffe caillou",
  deck: "debris-coque oeil-mort dard eclats oeuf langues petit-parasol",
};
/** Et pour Karaoké-chō, sans les « karaoke/ » */
const TOKYO: Readonly<Record<string, string>> = {
  arcade:
    "pinces gacha tambour bornes distributeurs neon-jeu neon-pince affiche-fete tabouret plante etages-jeux",
  dance:
    "enceinte platines danse micro neon-chant ecran-chanson affiche-concours tabouret plante",
  ramen:
    "table-ronde tabouret affiche-menu carte-ramen distributeurs plante parapluies horloge neon-ouvert poubelles",
  sushi:
    "paravent plante carte-sushis tabouret table-ronde affiche-rue parapluies horloge fuji",
  bar: "table-ronde tabouret etagere-bar neon-bar tarifs parapluies affiche-silence horloge neon-complet enceinte",
  konbini:
    "bento revues rayon frigos poubelles neon-promo parapluies distributeurs affiche-chat neon-ouvert plante",
  karaoke:
    "canape coussin table-karaoke tele micro paroles-rouges tarifs enceinte neon-chant plante affiche-concours",
  capsule:
    "consignes fauteuils banc mangas affiche-capsules affiche-silence horloge plante distributeurs etages-bains",
  baths:
    "baquet banc lavabos fuji consignes toilettes plante douches horloge etages-bains",
  tatami:
    "futon table-basse coussins paravent plante affiche-fete horloge fuji mangas",
  backroom:
    "etagere cartons casiers poubelles parapluies horloge affiche-non cuisine benne baquet",
  // (aussi des enseignes : contre un mur, ou pas du tout)
  street:
    "taxi mini distributeurs sportive kiosque camionnette bac poteau-rue cones flaque plaque-egout poubelles pots chevalet pancarte drapeau-bar drapeau-disques",
  lane: "echoppe casiers benne poubelles bambou pots chat flaque plaque-egout distributeurs cones drapeau-brochettes drapeau-bains tag-sommeil",
  roof: "clim citerne antenne cheminee panneau-toit fourneau pots banc bac plante casiers",
};
const ALONE: Readonly<Record<string, string>> = {
  ...TOWN,
  ...prefixed("tower", TOWER),
  ...prefixed("castle", CASTLE),
  ...prefixed("manor", VILLA),
  ...prefixed("alley", ALLEY),
  ...prefixed("planet", PLANET),
  ...prefixed("karaoke", TOKYO),
};
/** De quoi éclairer : une grande salle, puis les autres */
const LIGHTS: Readonly<Partial<Record<Era, readonly [string, string]>>> = {
  town: ["lustre-roue", "lanterne"],
  tower: ["tower/plafonnier", "tower/neon"],
  castle: ["castle/lustre", "castle/torche"],
  manor: ["manor/lustre", "manor/applique"],
  alley: ["alley/suspension", "alley/suspension"],
  planet: ["planet/lampe-cage", "planet/lampe-cage"],
  karaoke: ["karaoke/plafonnier", "karaoke/plafonnier"],
};
/** Là, pas celles de l'univers : une grande salle, puis les autres */
const OWN_LIGHTS: Readonly<Record<string, readonly [string, string]>> = {
  "manor/lab": ["manor/neon", "manor/neon"],
  "manor/crypt": ["manor/lampe-cave", "manor/chandelle-murale"],
  "manor/mine": ["manor/lampe-cave", "manor/lampe-cave"],
  "manor/attic": ["manor/lampe-cave", "manor/lampe-cave"],
  "manor/glasshouse": ["manor/lampe-cave", "manor/lampe-cave"],
  "manor/sixties": ["manor/suspension", "manor/suspension"],
  "manor/kitchen": ["manor/suspension", "manor/suspension"],
  "manor/yard": ["manor/lampadaire", "manor/lampadaire"],
  "manor/garden": ["manor/lampadaire", "manor/lampadaire"],
  "alley/bank": ["alley/lustre", "alley/suspension"],
  "alley/hotel": ["alley/lustre", "alley/suspension"],
  "alley/cinema": ["alley/lustre", "alley/suspension"],
  // (petits, l'applique au-dessus de la porte suffit)
  "alley/cellar": ["alley/suspension", "alley/applique"],
  "alley/store": ["alley/suspension", "alley/applique"],
  "alley/street": ["alley/reverbere", "alley/reverbere"],
  "alley/lane": ["alley/reverbere", "alley/reverbere"],
  "alley/roof": ["alley/reverbere", "alley/reverbere"],
  "planet/hull": ["planet/lampe-alien", "planet/lampe-alien"],
  "planet/nest": ["planet/lampe-alien", "planet/lampe-alien"],
  "planet/bridge": ["planet/lampe-alien", "planet/lampe-alien"],
  "planet/cave": ["planet/cristaux", "planet/cristaux"],
  "planet/desert": ["planet/projecteur", "planet/projecteur"],
  "planet/slab": ["planet/projecteur", "planet/projecteur"],
  "planet/deck": ["planet/cristaux", "planet/cristaux"],
  "karaoke/dance": ["karaoke/boule", "karaoke/neon-bleu"],
  "karaoke/karaoke": ["karaoke/boule", "karaoke/neon-rose"],
  "karaoke/ramen": ["karaoke/lanterne", "karaoke/lanterne"],
  "karaoke/bar": ["karaoke/lanterne", "karaoke/lanterne"],
  "karaoke/sushi": ["karaoke/lampion", "karaoke/lampion"],
  "karaoke/tatami": ["karaoke/lampion", "karaoke/lampion"],
  "karaoke/street": ["karaoke/lampadaire", "karaoke/lampadaire"],
  "karaoke/lane": ["karaoke/lampadaire", "karaoke/lampadaire"],
  "karaoke/roof": ["karaoke/lampadaire", "karaoke/lampadaire"],
};
/** Celles qui éclairent loin */
const WHEELS = new Set([
  "lustre-roue",
  "castle/lustre",
  "manor/lustre",
  "alley/lustre",
]);
/** Il peut y en avoir plusieurs ; du reste, un seul suffit à une salle */
const MANY: ReadonlySet<string> = new Set(
  (
    "tonneau sac cactus touffe-seche pierre poule tower/bureau-poste tower/cone " +
    "tower/wc tower/jardiniere tower/pigeon tower/serveurs tower/cartons " +
    "castle/tonneau castle/sac castle/caisse castle/oie castle/banc " +
    "castle/bonhomme castle/bibliotheque " +
    "manor/fauteuil manor/tombe manor/haie manor/champignons manor/touffe-herbe " +
    "manor/grand-pot manor/plante-geante manor/livres-tas manor/niche-crypte " +
    "alley/table-nappe alley/tabouret-bar alley/pneus alley/caisses " +
    "alley/tonneaux alley/bidons alley/poubelles alley/flaque alley/herbes " +
    "alley/mitrons alley/aeration alley/pigeon alley/transat " +
    "planet/sacs planet/fut planet/bidon planet/caisse-munitions planet/tabouret " +
    "planet/cocon planet/oeuf planet/petit-parasol planet/langues planet/touffe " +
    "planet/caillou planet/eclats planet/cristaux planet/herisson planet/tuyaux " +
    "karaoke/tabouret karaoke/pinces karaoke/bornes karaoke/gacha karaoke/rayon " +
    "karaoke/capsules karaoke/futon karaoke/coussins karaoke/etagere karaoke/cartons " +
    "karaoke/casiers karaoke/canape karaoke/enceinte karaoke/baquet karaoke/plante " +
    "karaoke/cones karaoke/pots karaoke/flaque karaoke/bac karaoke/clim"
  ).split(" "),
);
const SEVERAL = 3;
/** Un ordinateur sur quatre est en panne */
const CRASHED = 0.25;
/** Une seule lampe au milieu : le reste est à la lueur des voyants */
const GLOOMY = new Set(["tower/servers"]);
/** Une torche ici, une autre plus loin en face : on y voit juste assez */
const DIM = new Set(["castle/jail", "castle/cellar"]);
/** Là, une lanterne suffit */
const PLAIN = new Set([
  "cellar",
  "tunnel",
  "barn",
  "kitchen",
  "cabin",
  "porch",
  "tower/stairwell",
  "tower/parking",
  "tower/site",
  "castle/kitchen",
  "castle/stable",
  ...DIM,
]);

/** Dans un lot, un sac adossé peut toucher le mur, d'autant (m) */
const BRUSH = 0.03;

/** Une salle qu'on meuble, et tout ce qui y est déjà */
class Room {
  private lattice: Lattice;
  private readonly lanes: Lanes;
  private readonly rng: () => number;
  private readonly dress: string;
  private readonly outside: boolean;
  private readonly area: number;
  /** Les cases des lots posés */
  private readonly taken: Rect[] = [];
  /** Ce qu'on voit de chaque objet de la salle, et combien il y en a de chaque */
  private readonly boxes: Box[];
  /** Devant un bouton, sur une dalle : la place des mécanismes */
  private readonly kept: readonly Box[];
  private readonly pieces = new Map<string, number>();
  private readonly points: readonly {
    readonly x: number;
    readonly z: number;
  }[];
  private readonly lit: boolean;
  private count: number;

  constructor(
    private plan: Blueprint,
    private readonly hall: Built,
    at: number,
    lattice: Lattice,
    seed: number,
    private budget: number,
  ) {
    this.lattice = lattice;
    this.rng = createRng(seed);
    this.area = hall.w * hall.d;
    this.dress = ALONE[hall.dress] ? hall.dress : "saloon";
    this.outside = !!DRESSES[this.dress]?.outside;
    const mine = (plan.things ?? []).filter(
      (one) => homeOf(lattice, { ...one, level: one.level ?? 0 }) === at,
    );
    this.count = mine.length;
    this.lit = mine.some(({ piece }) => LAMPS[piece]);
    this.boxes = mine.map(boxOf);
    this.kept = (plan.gadgets ?? []).flatMap(roomOf);
    this.tally(mine);
    const { spawns, arms, kits = [], areas = [], bases = [] } = plan;
    this.points = [...spawns, ...arms, ...kits, ...areas, ...bases].filter(
      ({ level = 0 }) => level === hall.level,
    );
    this.lanes = new Lanes(lattice, hall, this.points);
  }

  furnish(): Blueprint {
    if (this.bridge()) {
      return this.plan;
    }
    if (!this.lit) {
      this.light();
    }
    this.lots();
    this.singles();
    return this.plan;
  }

  /** Une passerelle de la Planète K : deux mètres de large, et l'on y court */
  private bridge(): boolean {
    const { w, d, level } = this.hall;
    const high = level > 0 && this.outside;
    return high && Math.min(w, d) <= 2 && eraIn(this.dress) === "planet";
  }

  /** De quoi éclairer : au milieu, ou à distance égale s'il en faut plusieurs */
  private light(): void {
    const { x, z, w, d } = this.hall;
    const roomy = this.area >= LIGHT.roomy && Math.min(w, d) >= LIGHT.narrow;
    const gloomy = GLOOMY.has(this.dress);
    const wheel = roomy && !gloomy && !PLAIN.has(this.dress);
    const all =
      OWN_LIGHTS[this.dress] ?? LIGHTS[eraIn(this.dress)] ?? LIGHTS.town!;
    const lamps = wheel ? all : all.slice(1);
    if (objectOf(lamps[0]!)!.hold === "floor") {
      this.posts(lamps[0]!);
      return;
    }
    if (objectOf(lamps[0]!)!.hold === "wall") {
      this.sconces(lamps[0]!, all[0]);
      return;
    }
    const each =
      CLOSE[lamps[0]!] ?? (WHEELS.has(lamps[0]!) ? LIGHT.wheel : LIGHT.lantern);
    const [across, deep] = [w, d].map((v) =>
      gloomy ? 1 : Math.max(1, Math.round(v / each)),
    );
    for (let j = 0; j < deep!; j++) {
      for (let i = 0; i < across!; i++) {
        const [cx, cz] = [
          x + ((i + 0.5) * w) / across!,
          z + ((j + 0.5) * d) / deep!,
        ];
        this.hang(lamps, cx, cz);
      }
    }
  }

  /**
   * Des torches sur les deux murs les plus longs, face à face et à pas égaux ; dans un
   * couloir ou un cachot, une fois d'un côté, une fois de l'autre. Sans mur, un lustre.
   */
  private sconces(piece: string, wheel: string): void {
    const { x, z, w, d } = this.hall;
    const [flat, dim] = [w >= d, DIM.has(this.dress)];
    const [long, wide] = flat ? [w, d] : [d, w];
    const zigzag = dim || wide < LIGHT.narrow;
    const count = Math.max(1, Math.round(long / TORCH[dim ? "dim" : "each"]));
    const [main, others]: readonly Side[][] = flat
      ? [
          ["n", "s"],
          ["w", "e"],
        ]
      : [
          ["w", "e"],
          ["n", "s"],
        ];
    let made = 0;
    for (let k = 0; k < count; k++) {
      main!.forEach((side, n) => {
        if (!zigzag || (k + n) % 2 === 0) {
          const along = ((k + 0.5) * long) / count;
          made += this.sconce(piece, side, along, long / count) ? 1 : 0;
        }
      });
    }
    if (made === 0) {
      const lit = [...main!, ...others!].some((side) => {
        const all = side === "n" || side === "s" ? w : d;
        return this.sconce(piece, side, all / 2, all);
      });
      if (!lit) {
        this.hang([wheel], x + w / 2, z + d / 2);
      }
    }
  }

  /** Des lampadaires le long des deux grands côtés, l'un après l'autre, hors du chemin */
  private posts(piece: string): void {
    const { x, z, w, d } = this.hall;
    const flat = w >= d;
    const [long, wide] = flat ? [w, d] : [d, w];
    const near = CLOSE[piece];
    const count = Math.max(1, Math.round(long / (near ?? POST.each)));
    // (un gros tas de cristaux s'écarte un peu plus du mur)
    const [x0, , z0, x1, , z1] = objectOf(piece)!.box;
    const off = Math.max(POST.off, Math.max(-x0, -z0, x1, z1) + 0.2);
    let made = 0;
    for (let k = 0; k < count; k++) {
      for (const far of [k % 2 === 1, k % 2 === 0]) {
        const across = far ? wide - off : off;
        const lit = this.slid(((k + 0.5) * long) / count, long / count, (at) =>
          this.stand(piece, flat ? [x + at, z + across] : [x + across, z + at]),
        );
        made += lit ? 1 : 0;
        if (lit && wide < (near ? CAVE : POST.wide)) {
          break;
        }
      }
    }
    if (made === 0 && !this.outside) {
      this.hang(LIGHTS[eraIn(this.dress)]!, x + w / 2, z + d / 2);
    }
  }

  /** Là, ou un peu à côté, jusqu'à ce que ça tienne */
  private slid(
    along: number,
    reach: number,
    put: (at: number) => boolean,
  ): boolean {
    for (let k = 0; k * TORCH.slide <= reach; k++) {
      if (put(along + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * TORCH.slide)) {
        return true;
      }
    }
    return false;
  }

  /** Debout exactement là, si la place est libre */
  private stand(piece: string, [x, z]: readonly [number, number]): boolean {
    const { thing, refused } = settleThing(
      ...([this.lattice, piece, this.inside({ x, z })] as const),
      { ...FREE, magnet: false, turn: 0 },
    );
    if (refused || !this.fits([thing])) {
      return false;
    }
    this.add([thing]);
    return true;
  }

  /** Une torche sur ce mur, à tant de son bout, ou un peu à côté s'il y a une porte */
  private sconce(
    piece: string,
    side: Side,
    along: number,
    room: number,
  ): boolean {
    const { x, z, w, d } = this.hall;
    const { back = "n" } = objectOf(piece)!;
    return this.slid(along, room, (on) => {
      const at = this.inside(
        {
          n: { x: x + on, z: z + TORCH.off },
          s: { x: x + on, z: z + d - TORCH.off },
          w: { x: x + TORCH.off, z: z + on },
          e: { x: x + w - TORCH.off, z: z + on },
        }[side],
      );
      const { thing, refused } = settleThing(
        ...([this.lattice, piece, at, FREE] as const),
      );
      // (l'aimant a pu lui trouver un autre mur)
      const here = sideOf(back, thing.turn ?? 0) === side;
      if (refused || !here || !this.fits([thing])) {
        return false;
      }
      this.add([thing]);
      return true;
    });
  }

  /** Une lampe sous le plafond, là ou tout près */
  private hang(lamps: readonly string[], x: number, z: number): void {
    const around = [0, 1, -1, 2, -2];
    for (const piece of lamps) {
      for (const dz of around) {
        for (const dx of around) {
          const at = this.inside({ x: x + dx, z: z + dz });
          const { thing, snap, refused } = settleThing(
            ...([this.lattice, piece, at, FREE] as const),
          );
          if (refused || snap !== "ceiling" || !this.fits([thing])) {
            continue;
          }
          this.add([thing]);
          return;
        }
      }
    }
  }

  /** Un lot principal, puis d'autres, tant qu'il y a de la place */
  private lots(): void {
    const left = LOTS.filter(({ suits }) => suits.includes(this.dress))
      // (un grand lot d'abord, mais pas toujours le même)
      .map((lot) => ({
        lot,
        rank: Math.min(lot.w * lot.d, LARGE) * (0.35 + this.rng()),
      }))
      .sort((a, b) => b.rank - a.rank);
    let used = this.boxes.reduce((sum, box) => sum + 2 * flat(box), 0);
    let first = used === 0;
    for (const { lot } of left) {
      const size = lot.w * lot.d;
      // (deux comptoirs dans une salle, ce serait un de trop)
      const { piece } = lot.things[0]!;
      if (this.pieces.has(piece) && !MANY.has(piece)) {
        continue;
      }
      const most = this.area * (first ? SHARE.main : SHARE.all);
      if (used + size > most || this.count + sturdy(lot.things) > this.most) {
        continue;
      }
      const made = this.placeFor(lot);
      if (made) {
        this.add(made.things.filter((one) => !this.spare(one)));
        this.taken.push(made.rect);
        used += size;
        first = false;
      }
    }
  }

  /** Une petite chose que la salle a déjà : un deuxième crachoir, une deuxième patère */
  private spare({ piece }: Thing): boolean {
    const { hold } = objectOf(piece)!;
    const small = !SHAPES[piece] && (hold === "floor" || hold === "wall");
    return small && !MANY.has(piece) && this.pieces.has(piece);
  }

  /** Une bonne place pour ce lot : le dos au mur, sans rien perdre ni boucher */
  private placeFor(lot: Lot): LotSettled | null {
    const { x, z, w, d, level } = this.hall;
    const against = leans(lot);
    const spots: { side: number; x: number; z: number }[] = [];
    for (const side of [0, 1, 2, 3]) {
      const [a, b] = side % 2 === 0 ? [lot.w, lot.d] : [lot.d, lot.w];
      for (let j = z; j <= z + d - b; j++) {
        for (let i = x; i <= x + w - a; i++) {
          const back = [j === z, i === x + w - a, j === z + d - b, i === x];
          if (!against || back[side]) {
            spots.push({ side, x: i, z: j });
          }
        }
      }
    }
    let [best, least]: [LotSettled | null, number] = [null, Infinity];
    let good = 0;
    for (const spot of this.shuffled(spots).slice(0, TRIES.lots)) {
      const whole = lotAt(this.lattice, lot, { ...spot, level }, spot.side);
      const { refused, rect } = whole;
      const things = whole.things.filter((one) => !this.sinks(one, BRUSH));
      const made = { ...whole, things };
      if (
        refused ||
        this.taken.some((one) => crosses(one, rect)) ||
        !this.fits(things)
      ) {
        continue;
      }
      const hidden = things.filter((one) => blinds(this.lattice, one)).length;
      const cost = lot.things.length - things.length + 2 * hidden;
      if (cost < least) {
        [best, least] = [made, cost];
      }
      if (cost === 0 || ++good >= TRIES.good) {
        break;
      }
    }
    return best;
  }

  /** De petites choses, chacune à sa place */
  private singles(): void {
    const { each, least, most } = SINGLES;
    const wanted = Math.max(
      least,
      Math.min(most, Math.round(this.area / each)),
    );
    const list = this.shuffled(ALONE[this.dress]!.split(" "));
    // (dehors, d'abord ce qui est de dehors)
    const order = [...list].sort(
      (a, b) => Number(this.odd(a)) - Number(this.odd(b)),
    );
    let made = 0;
    for (let k = 0; k < order.length * SEVERAL; k++) {
      const piece = order[k % order.length]!;
      const had = this.pieces.get(piece) ?? 0;
      if (made >= wanted || this.count >= this.most) {
        return;
      }
      if (had < (MANY.has(piece) ? SEVERAL : 1)) {
        made += this.single(objectOf(piece)!) ? 1 : 0;
      }
    }
  }

  private tally(things: readonly Thing[]): void {
    for (const { piece } of things) {
      this.pieces.set(piece, (this.pieces.get(piece) ?? 0) + 1);
    }
  }

  private readonly odd = (piece: string): boolean =>
    this.outside && objectOf(piece)!.family !== "outside";

  private single(spec: ObjectSpec): boolean {
    const wall = !!spec.leans || spec.hold === "wall" || spec.hold === "corner";
    for (let k = 0; k < TRIES.singles; k++) {
      const at = wall ? this.beside(spec) : this.anywhere();
      const turn = wall ? null : Math.floor(this.rng() * 24) * 15;
      const { thing, snap, refused } = settleThing(
        ...([this.lattice, spec.id, at, { ...FREE, turn }] as const),
      );
      const lost = wall && (snap === "grid" || snap === null);
      const under = this.taken.some(
        ({ x, z, w, d }) =>
          thing.x > x && thing.x < x + w && thing.z > z && thing.z < z + d,
      );
      const inLot = under && spec.hold === "floor";
      if (refused || lost || inLot || this.sinks(thing)) {
        continue;
      }
      // (un bureau vient avec son ordinateur et un mug : ils se poussent ensemble)
      const crashed = spec.id === DESK && this.rng() < CRASHED;
      const both = [thing, ...computerOn(thing, crashed), ...mugOn(thing)];
      if (this.fits(both)) {
        this.add(both);
        return true;
      }
    }
    return false;
  }

  /** Un tapis ou un sac entré dans un mur : on marche dessus, rien d'autre ne l'y arrête */
  private sinks(thing: Thing, by = 0): boolean {
    if (objectOf(thing.piece)!.hold !== "floor" || SHAPES[thing.piece]) {
      return false;
    }
    const [x0, y0, z0, x1, y1, z1] = boxOf(thing);
    const box: Box = [x0 + by, y0, z0 + by, x1 - by, y1, z1 - by];
    return inWall(this.lattice, box, this.hall.level);
  }

  /** Tout près d'un mur au hasard ; d'un angle pour ce qui s'y range */
  private beside({ hold }: ObjectSpec): Where {
    const { x, z, w, d } = this.hall;
    const side = Math.floor(this.rng() * 4);
    const along = this.rng();
    const near = 0.6;
    if (hold === "corner") {
      const [east, south] = [side % 2 === 1, side > 1];
      return this.inside({
        x: east ? x + w - near : x + near,
        z: south ? z + d - near : z + near,
      });
    }
    return this.inside(
      side % 2 === 0
        ? { x: x + along * w, z: side === 0 ? z + near : z + d - near }
        : { z: z + along * d, x: side === 1 ? x + w - near : x + near },
    );
  }

  private anywhere(): Where {
    const { x, z, w, d } = this.hall;
    return this.inside({ x: x + this.rng() * w, z: z + this.rng() * d });
  }

  private inside(spot: { readonly x: number; readonly z: number }): Where {
    const { x, z, w, d, level } = this.hall;
    const within = (v: number, low: number, high: number) =>
      Math.max(low + 0.3, Math.min(high - 0.3, v));
    return {
      ...{ x: within(spot.x, x, x + w), z: within(spot.z, z, z + d) },
      level,
    };
  }

  /** Assez de triangles, rien l'un dans l'autre, et le chemin reste libre */
  private fits(things: readonly Thing[]): boolean {
    const { things: all = [] } = this.plan;
    if (
      weigh(things) > this.budget ||
      all.length + things.length > MOST_THINGS
    ) {
      return false;
    }
    const seen = things.map(boxOf);
    const held = [...this.boxes, ...this.kept];
    if (seen.some((a) => held.some((b) => overlaps(a, b)))) {
      return false;
    }
    const solids = things.flatMap(solidsOf);
    const base = this.hall.level * STOREY;
    const crowded = this.points.some(({ x, z }) =>
      solids.some((solid) =>
        overlaps(solid, [
          ...([x - CLEAR_POINT, base, z - CLEAR_POINT] as const),
          ...([x + CLEAR_POINT, base + 1.8, z + CLEAR_POINT] as const),
        ]),
      ),
    );
    return !crowded && this.lanes.keeps(solids);
  }

  private add(things: readonly Thing[]): void {
    const { plan } = this;
    this.plan = { ...plan, things: [...(plan.things ?? []), ...things] };
    this.lattice = refilled(this.lattice, this.plan.things!);
    this.lanes.add(things.flatMap(solidsOf));
    this.boxes.push(...things.map(boxOf));
    this.budget -= weigh(things);
    this.count += sturdy(things);
    this.tally(things);
  }

  private get most(): number {
    return MOST.least + this.area * MOST.each;
  }

  private shuffled<T>(list: readonly T[]): T[] {
    return list
      .map((one) => ({ one, rank: this.rng() }))
      .sort((a, b) => a.rank - b.rank)
      .map(({ one }) => one);
  }
}

const FREE = { magnet: true, turn: null, lift: 0 } as const;

/** Tout ce qu'on en voit, à sa place */
const boxOf = (thing: Thing): Box => placed(objectOf(thing.piece)!.box, thing);
const flat = ([x0, , z0, x1, , z1]: Box): number => (x1 - x0) * (z1 - z0);

/** Combien il y en a, sans ce qui se casse : une bouteille n'encombre pas une salle */
const sturdy = (things: readonly Thing[]): number =>
  things.filter((one) => !breaks(one)).length;

const weigh = (things: readonly Thing[]): number =>
  things.reduce(
    (sum, { piece }) =>
      sum +
      objectOf(piece)!.triangles +
      (LAMPS[piece]?.hung === undefined ? 0 : CHAIN),
    0,
  );

/** Un grand meuble devant une fenêtre */
const blinds = (lattice: Lattice, thing: Thing): boolean => {
  const { leans: tall, box } = objectOf(thing.piece)!;
  return (
    !!tall && !!SHAPES[thing.piece] && box[4] > SILL && !hangs(lattice, thing)
  );
};

/**
 * Remplit cette salle d'après son habillage, sans toucher à ce qui est là : de quoi
 * l'éclairer, un lot principal, d'autres plus petits, puis des objets seuls. `budget` : les
 * triangles qui restent dans la carte ; la même graine redonne la même salle.
 */
export function furnish(
  plan: Blueprint,
  at: number,
  seed: number,
  budget: number,
): Blueprint {
  const lattice = new Lattice(plan);
  const hall = lattice.halls[at];
  return hall && budget > 0
    ? new Room(plan, hall, at, lattice, seed, budget).furnish()
    : plan;
}
