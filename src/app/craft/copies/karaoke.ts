import type { Blueprint, Cut, Flight, Hall, Joint, Wall } from "../blueprint";
import { board, leant, pendant, room, stamp, thing } from "../karaoke-parts";
import { cuts } from "../sample-parts";
import { type Stamp, turned } from "../stamp";

/** Le terrain : la rue, ses ruelles et ses cours (cases) */
const [WIDE, DEEP] = [56, 44];
/** La façade des immeubles, leur mur du fond, et le toit (un étage) */
const [FRONT, BACK, ROOF] = [17, 4, 3];

const run = (kind: Joint, at: number, long: number): Cut => ({
  ...{ at, kind, long },
});
const tube = (x: number, z: number, level = 0) =>
  pendant("plafonnier", x, z, level);
const at = (level: number, turn = 0) => ({
  ...(level ? { level } : {}),
  ...(turn ? { turn } : {}),
});
/** Au ciel, bordé de fer : un palier, une passerelle, un balcon */
const deck = (
  [x, z, w, d]: readonly [number, number, number, number],
  level: number,
  walls: Hall["walls"],
): Hall => room([x, z, w, d], "roof", { level, top: "open", walls });

/** Les escaliers d'un immeuble : une cage du côté du passage, et trois volées de secours */
interface Shell {
  readonly halls: readonly Hall[];
  readonly flights: readonly Flight[];
}

/** La cage, étage par étage ; son autre côté s'ouvre sur les salles, de part et d'autre du mur */
function well(
  x: number,
  dresses: readonly string[],
  facade: string,
  open: "w" | "e",
  doors: readonly [ground: number, first: number],
): readonly Hall[] {
  const out = open === "w" ? "e" : "w";
  const side: Wall = [run("none", 0, 3), run("wall", 3, 6), run("none", 9, 4)];
  return dresses.map((dress, level) =>
    room([x, BACK, 4, FRONT - BACK], dress, {
      ...{ ...at(level), finish: { facade: `karaoke/${facade}` } },
      ...(level === 2 ? ({ top: "terrace", rim: "parapet" } as const) : {}),
      walls: {
        n: "wall",
        s: level === 0 && open === "e" ? cuts("swing", 1) : cuts("window", 1),
        [open]: side,
        [out]: level < 2 ? cuts("swing", doors[level]!) : "wall",
      },
    }),
  );
}

/** Au nord-ouest : la salle de jeux ; en face, d'un demi-tour, l'hôtel capsule */
function wide(dresses: readonly string[], facade: string): Shell {
  return {
    halls: [
      ...well(20, dresses, facade, "w", [8, 0]),
      // Les paliers de fer, au premier puis au deuxième, et l'arrivée sur le toit
      deck([16, 2, 2, 2], 1, { n: "rail", s: cuts("swing", 0) }),
      deck([6, 2, 4, 2], 2, {
        ...{ n: "rail", w: "rail" },
        s: [run("none", 0, 2), ...cuts("swing", 2)],
      }),
      deck([6, 10, 2, 2], ROOF, { s: "rail", w: "rail", e: "none" }),
    ],
    flights: [
      { x: 22, z: 7, to: "n" },
      { x: 20, z: 7, level: 1, to: "s" },
      { x: 22, z: 7, level: 2, to: "n" },
      { x: 18, z: 2, to: "w" },
      { x: 10, z: 2, level: 1, to: "w" },
      { x: 6, z: 4, level: 2, to: "s" },
    ],
  };
}

/** Au nord-est : les restaurants empilés ; en face, le karaoké sur sa supérette */
function narrow(dresses: readonly string[], facade: string): Shell {
  return {
    halls: [
      ...well(27, dresses, facade, "e", [0, 0]),
      deck([33, 2, 2, 2], 1, { n: "rail", s: cuts("swing", 0) }),
      // (le palier tourne le coin)
      deck([41, 2, 2, 2], 2, { n: "rail", e: "rail", s: "none" }),
      deck([40, 4, 3, 2], 2, {
        ...{ n: [run("rail", 0, 1), run("none", 1, 2)], e: "rail" },
        ...{ s: [run("none", 0, 2), run("rail", 2, 1)], w: cuts("swing", 0) },
      }),
      deck([40, 12, 2, 2], ROOF, { s: "rail", e: "rail", w: "none" }),
    ],
    flights: [
      { x: 27, z: 7, to: "s" },
      { x: 29, z: 7, level: 1, to: "n" },
      { x: 27, z: 7, level: 2, to: "s" },
      { x: 27, z: 2, to: "e" },
      { x: 35, z: 2, level: 1, to: "e" },
      { x: 40, z: 6, level: 2, to: "s" },
    ],
  };
}

/** Le tour du quartier : le café du coin, la galerie vers la cour, et deux boutiques */
function around(corner: string, left: string, right: string): readonly Hall[] {
  const facade = (name: string) => ({ finish: { facade: `karaoke/${name}` } });
  return [
    room([0, 10, 5, 7], corner, {
      ...{ tall: 2, ...facade("tilec"), top: "terrace", rim: "parapet" },
      walls: {
        ...{ s: cuts("swing", 2), e: cuts("swing", 1), n: "wall", w: "wall" },
      },
      upper: { s: cuts("window", 2), e: cuts("window", 3), n: "wall" },
    }),
    room([47, 8, 3, 9], "lane", {
      top: "terrace",
      walls: { n: "arch", s: "arch" },
    }),
    room([43, 8, 4, 9], left, {
      ...{ tall: 2, ...facade("concrete"), top: "terrace", rim: "parapet" },
      walls: {
        s: cuts("curtain", 1),
        n: "wall",
        w: "wall",
        e: cuts("door", 2),
      },
      upper: { s: cuts("window", 1), n: "wall", w: "wall", e: "wall" },
    }),
    room([50, 8, 6, 9], right, {
      ...{ tall: 2, ...facade("panelw"), top: "terrace", rim: "parapet" },
      walls: {
        ...{ s: cuts("curtain", 2), n: cuts("swing", 2), e: "wall" },
        w: cuts("door", 5),
      },
      upper: { s: cuts("window", 2), n: "wall", w: "wall", e: "wall" },
    }),
  ];
}

/** Les passerelles entre deux voisins : d'un palier à l'autre, puis d'un toit à l'autre */
const LINKS: readonly Hall[] = [
  deck([24, 4, 3, 2], 1, { n: "rail", s: "rail" }),
  deck([24, 4, 3, 2], ROOF, { n: "rail", s: "rail", w: "none", e: "none" }),
];

/** Ce qui se répète de chaque côté de l'avenue : sa ruelle, sa cour et ses toits */
const SAME = [
  ...[leant("distributeurs", "n", FRONT, 44.8), thing("bac", 7.7, 18.4)],
  ...[thing("plante", 15.5, 18.4), thing("plante", 31.7, 18.4)],
  ...[thing("casiers", 9.6, 0.8), thing("echoppe", 25.5, 1.1)],
  ...[thing("cartons", 38.1, 0.8), thing("cartons", 24.7, 9.8)],
  ...[leant("distributeurs", "s", 8, 45.4), thing("benne", 52.7, 2.5)],
  ...[thing("cartons", 44.4, 2.6), thing("flaque", 14, 20.4)],
  ...[thing("flaque", 38, 20), thing("plaque-egout", 26, 20.6)],
  // (la ruelle s'éclaire de lanternes et de néons)
  ...[leant("neon-rose", "s", 4, 14.4), leant("neon-bleu", "s", 4, 38.8)],
  ...[leant("neon-vert", "w", 24, 15.6), leant("neon-rose", "w", 40, 9)],
  ...[leant("neon-bleu", "e", 8, 8), thing("pots", 1, 8.8)],
  // L'avenue
  ...[10, 22, 34, 46].map((x) => thing("lampadaire", x, 18.2)),
  // Les toits
  ...[thing("clim", 10.6, 14, at(ROOF)), thing("citerne", 15.6, 8, at(ROOF))],
  thing("clim", 17.6, 12.6, at(ROOF, 90)),
  thing("clim", 33.4, 7, at(ROOF)),
  ...[
    thing("cheminee", 37.4, 10, at(ROOF)),
    thing("antenne", 32, 12, at(ROOF)),
  ],
];

/** La salle de jeux, le ramen, les sushis et le bar ; la pieuvre sur le toit */
function north(): Stamp {
  const games = wide(["arcade", "arcade", "dance"], "tiled");
  const eats = narrow(["ramen", "sushi", "bar"], "brick2");
  const here = { finish: { facade: "karaoke/tiled" } };
  const there = { finish: { facade: "karaoke/brick2" } };
  return stamp(
    [WIDE, DEEP],
    [
      ...around("bar", "tatami", "konbini"),
      ...[...games.halls, ...eats.halls, ...LINKS],
      room([8, 4, 12, 13], "arcade", {
        ...here,
        walls: {
          n: cuts("swing", 3),
          s: [...cuts("curtain", 0, 5), ...cuts("arch", 2, 9)],
          w: cuts("swing", 8),
        },
      }),
      room([8, 4, 12, 13], "arcade", {
        ...{ level: 1, finish: { ...here.finish, walls: "karaoke/pink" } },
        walls: { s: cuts("window", 1, 5, 9), w: "wall" },
      }),
      room([8, 4, 12, 13], "dance", {
        ...{ level: 2, ...here, top: "terrace", rim: "parapet" },
        walls: {
          w: "wall",
          s: [...cuts("swing", 3, 8), ...cuts("window", 5)],
        },
      }),
      deck([11, 17, 8, 2], 2, { s: "rail", w: "rail", e: "rail" }),
      // Le ramen et sa cuisine
      room([31, 9, 9, 8], "ramen", {
        ...there,
        walls: {
          ...{ n: cuts("arch", 1, 6), e: cuts("swing", 1) },
          s: [...cuts("curtain", 0, 2), ...cuts("swing", 4)],
        },
      }),
      room([31, 4, 9, 5], "backroom", {
        ...there,
        walls: { n: cuts("swing", 3), e: "wall" },
      }),
      // Le tapis tourne au premier, les tatamis devant
      room([31, 4, 9, 9], "sushi", {
        ...{ level: 1, ...there },
        walls: { e: "wall", s: "none" },
      }),
      room([31, 13, 9, 4], "tatami", {
        ...{ level: 1, ...there },
        walls: { e: "wall", s: cuts("window", 2, 6) },
      }),
      room([31, 4, 9, 13], "bar", {
        ...{ level: 2, ...there, top: "terrace", rim: "parapet" },
        walls: { s: cuts("swing", 2, 6), n: "wall" },
      }),
      deck([32, 17, 8, 2], 2, { s: "rail", w: "rail", e: "rail" }),
      // La seule par-dessus l'avenue
      deck([19, FRONT, 2, 10], ROOF, {
        ...{ n: "none", s: "none", w: "rail", e: "rail" },
      }),
    ],
    [
      ...SAME,
      // Les pinces, dos à dos, puis le comptoir des lots
      ...[thing("pinces", 11.4, 11.7), thing("pinces", 16, 11.7)],
      ...[thing("pinces", 11.8, 7.6), thing("pinces", 16, 7.6)],
      ...[leant("lots", "w", 8, 6.2), leant("gacha", "e", 20, 10)],
      ...[tube(11, 9.6), tube(16.6, 9.6), tube(11, 14.4), tube(16.6, 14.4)],
      // Les bornes, et d'autres pinces : une borne pèse quatre pinces
      ...[10.3, 13.9, 17.3].map((x) => thing("bornes", x, 13, at(1))),
      ...[thing("pinces", 11.4, 7.6, at(1)), thing("pinces", 16, 7.6, at(1))],
      ...[tube(12, 7, 1), tube(15.6, 10.4, 1), tube(12, 14, 1)],
      thing("tabouret", 15.6, 12.4, at(1)),
      // La danse et les tambours
      thing("danse", 11, 11, at(2)),
      leant("ecran-danse", "w", 8, 13.4, 2),
      ...[thing("tambour", 14, 8.8, at(2)), thing("tambour", 16.8, 8.8, at(2))],
      leant("buvette", "e", 20, 10, 2),
      ...[
        pendant("boule", 10.6, 11, 2),
        pendant("boule", 15.4, 11, 2),
        pendant("boule", 13, 6, 2),
      ],
      // Le comptoir à ramen
      thing("comptoir-ramen", 35.4, 12),
      ...[33.6, 34.6, 35.6, 36.6].map((x) => thing("tabouret", x, 13)),
      leant("cuisine", "e", 40, 6.4),
      ...[leant("etagere", "e", 40, 15.4), thing("cartons", 31.9, 5)],
      ...[32.6, 35.4, 38.2].map((x) => pendant("lanterne", x, 14.4)),
      ...[tube(33, 6.6), tube(37, 6.6), leant("carte-ramen", "n", 9, 35.4)],
      // Les sushis
      thing("comptoir-sushi", 35.4, 9, at(1)),
      ...[34.2, 35, 35.8, 36.6].map((x) => thing("tabouret", x, 10, at(1))),
      leant("carte-sushis", "n", 4, 37.4, 1),
      ...[
        thing("table-basse", 37.4, 15, at(1)),
        thing("coussins", 37.4, 13.8, at(1)),
      ],
      ...[
        thing("table-basse", 33.6, 15, at(1)),
        thing("coussins", 33.6, 13.8, at(1)),
      ],
      ...[33.4, 37.4].flatMap((x) => [
        pendant("lampion", x, 7, 1),
        pendant("lampion", x, 14.6, 1),
      ]),
      // Six places, et deux tables
      ...[
        thing("comptoir-bar", 35.2, 8, at(2)),
        leant("etagere-bar", "n", 4, 35.2, 2),
      ],
      ...[33.2, 34, 34.8, 35.6, 36.4, 37.2].map((x) =>
        thing("tabouret", x, 8.9, at(2)),
      ),
      ...[
        thing("table-ronde", 34, 12.6, at(2)),
        thing("table-ronde", 37.6, 12.6, at(2)),
      ],
      ...[
        pendant("lanterne", 33.6, 6.4, 2),
        pendant("lanterne", 34, 12.4, 2),
        pendant("lanterne", 37.6, 12.4, 2),
      ],
      // Le monstre sur son four, au-dessus de l'avenue
      thing("fourneau", 36.4, 14.4, at(ROOF)),
      thing("pieuvre", 36.4, 14.4, { ...at(ROOF), y: 1.13 }),
      // Le café, l'alcôve et la petite supérette
      ...[leant("etagere-bar", "w", 0, 14), thing("table-ronde", 1.4, 11.6)],
      ...[pendant("lanterne", 2.5, 12), pendant("lanterne", 2.5, 15)],
      ...[thing("table-basse", 45, 13.6), leant("paravent", "n", 8, 44.6)],
      ...[pendant("lampion", 45, 13), pendant("lampion", 45, 10)],
      ...[thing("rayon", 53.8, 12), leant("frigos", "e", 56, 14.6)],
      ...[tube(52.6, 10.4), tube(52.6, 14.6), tube(48.5, 12.5)],
      // Dans les cages d'escalier
      ...[0, 1, 2].flatMap((level) => [
        tube(21, 14.8, level),
        tube(30, 14.8, level),
      ]),
      // Sur l'avenue : les voitures, et le kiosque contre un rideau baissé
      ...[thing("taxi", 12, 23.6), thing("sportive", 43, 20.4)],
      ...[thing("mini", 31.4, 23.7, at(0, 180)), thing("kiosque", 52.2, 18.2)],
      thing("camionnette", 22.6, 20.4),
      ...[thing("pilier", 4, 18.2), thing("pilier", 4, 25.8)],
      // Les enseignes en drapeau
      leant("drapeau-jeux", "n", FRONT, 8.4, 1),
      leant("drapeau-peluches", "n", FRONT, 23.4, 1),
      leant("drapeau-sushi", "n", FRONT, 31.6, 1),
      leant("drapeau-bar", "n", FRONT, 27.5, 1),
      leant("drapeau-dentiste", "n", FRONT, 43.5, 1),
      leant("drapeau-voyante", "n", FRONT, 46.5, 1),
      leant("drapeau-voyages", "n", FRONT, 51, 1),
      leant("drapeau-go", "n", FRONT, 55, 1),
      leant("drapeau-pharmacie", "n", FRONT, 1.2, 1),
      ...[thing("chat", 17.4, 13.6, { ...at(ROOF, 150), y: 0 })],
      thing("chat", 24.7, 8.4, at(0, 90)),
    ],
    {
      flights: [...games.flights, ...eats.flights],
      signs: [
        board("jeux", "s", FRONT, [14, 3.4, 5]),
        board("jeux-haut", "s", FRONT, [14, 3.4, 7.6], 2),
        board("ramen", "s", FRONT, [35.4, 3.42, 3]),
        board("tako", "s", FRONT, [35.6, 3.4, 3.8], 2),
        board("cafe", "s", FRONT, [2.5, 3.3, 2.6]),
        board("e0", "s", FRONT, [53, 3.35, 2], 1),
        board("etages", "s", FRONT, [22.5, 1.7, 0.7]),
        board("noren1", "s", FRONT, [36, 2.75, 1.4]),
        board("graff1", "n", BACK, [18.6, 1.6, 1.6]),
      ],
    },
  );
}

/** L'hôtel et ses bains, la supérette et son karaoké ; écrits comme s'ils étaient au nord */
function south(): Stamp {
  const hotel = wide(["capsule", "capsule", "capsule"], "tilea");
  const songs = narrow(["konbini", "karaoke", "karaoke"], "brick");
  const here = { finish: { facade: "karaoke/tilea" } };
  const there = { finish: { facade: "karaoke/brick" } };
  const booth = (z: number, d: number, walls: string): Hall =>
    room([33, z, 7, d], "karaoke", {
      ...{ level: 1, finish: { ...there.finish, walls: `karaoke/${walls}` } },
      walls: {
        ...{ w: cuts("door", 1), e: "wall" },
        ...{ n: z > BACK ? cuts("door", 4) : cuts("swing", 0) },
        ...(z + d === FRONT
          ? { s: cuts("window", 2) }
          : { s: cuts("door", 4) }),
      },
    });
  return stamp(
    [WIDE, DEEP],
    [
      ...around("sushi", "backroom", "ramen"),
      ...[...hotel.halls, ...songs.halls, ...LINKS],
      // L'accueil, et les bains derrière
      room([8, 10, 12, 7], "capsule", {
        ...here,
        walls: {
          n: cuts("swing", 1, 9),
          s: [...cuts("curtain", 0, 5), ...cuts("swing", 2, 9)],
          w: cuts("swing", 2),
        },
      }),
      room([8, 4, 12, 6], "baths", {
        ...here,
        walls: { n: cuts("swing", 3), w: "wall" },
      }),
      ...([1, 2] as const).map((level) =>
        room([8, 4, 12, 13], "capsule", {
          ...{ level, ...here },
          ...(level > 1 ? ({ top: "terrace", rim: "parapet" } as const) : {}),
          walls: { w: "wall", s: cuts("window", 1, 5, 9) },
        }),
      ),
      // La supérette et sa réserve
      room([31, 9, 9, 8], "konbini", {
        ...there,
        walls: {
          ...{ n: cuts("swing", 1, 6), e: cuts("swing", 1) },
          s: [...cuts("curtain", 0, 2), ...cuts("swing", 4)],
        },
      }),
      room([31, 4, 9, 5], "backroom", {
        ...there,
        walls: { n: cuts("swing", 3), e: "wall" },
      }),
      // Le couloir, et trois petites salles en enfilade
      room([31, 4, 2, 13], "karaoke", {
        ...{ level: 1, ...there, walls: { n: "wall", s: "wall" } },
      }),
      ...[
        booth(4, 4, "velvetr"),
        booth(8, 4, "velvetp"),
        booth(12, 5, "velvetr"),
      ],
      // La grande salle
      room([31, 4, 9, 13], "karaoke", {
        ...{ level: 2, ...there, top: "terrace", rim: "parapet" },
        walls: { n: "wall", s: "wall" },
      }),
    ],
    [
      ...SAME,
      ...[thing("accueil", 14.5, 13.4), leant("consignes", "w", 8, 15.6)],
      ...[
        thing("fauteuils", 12.6, 15.8, at(0, 180)),
        tube(11, 13),
        tube(16.6, 13),
      ],
      // Deux bassins, le mont Fuji, et les douches
      ...[thing("bassin", 12.4, 7.7), thing("bassin", 16, 7.7)],
      ...[leant("fuji", "n", 4, 15.4), leant("lavabos", "w", 8, 6.6)],
      ...[tube(11, 7), tube(16.6, 7), thing("baquet", 18.2, 6.2)],
      // Les capsules, deux rangs par étage
      ...[1, 2].flatMap((level) => [
        ...(level > 1 ? [11.6, 13.8] : [9.3, 11.5, 13.7]).map((x) =>
          leant("capsules", "n", 4, x, level),
        ),
        ...[10.6, 12.8, 15].map((x) => thing("capsules", x, 11, at(level))),
        ...[
          tube(12, 8.4, level),
          tube(17.6, 8.4, level),
          tube(13, 14.6, level),
        ],
      ]),
      ...[leant("fauteuils", "n", 4, 17.4, 2), leant("mangas", "w", 8, 8.4, 2)],
      // La supérette
      ...[thing("rayon", 33.4, 13), thing("rayon", 38, 13)],
      ...[
        leant("frigos", "n", 9, 35.5),
        thing("caisse", 35.6, 14.6, at(0, 180)),
      ],
      ...[tube(33.4, 11), tube(37.6, 11), tube(35.5, 15)],
      ...[thing("cartons", 38.8, 5.4), leant("etagere", "e", 40, 7.4)],
      ...[thing("cartons", 32, 5), tube(33, 6.6), tube(37, 6.6)],
      // Une table, un écran et un canapé par salle
      ...[6, 10, 14.6].flatMap((z) => [
        thing("table-karaoke", 36.4, z, at(1)),
        leant("tele", "e", 40, z + 0.2, 1),
        pendant("boule", 36.4, z, 1),
      ]),
      ...[leant("coussin", "s", 17, 38.4, 1), tube(32, 7, 1), tube(32, 13, 1)],
      // La scène, ses tables, son bar
      ...[leant("scene", "s", FRONT, 35.4, 2)],
      thing("micro", 35.4, 14.8, { ...at(2, 180), y: 0.4 }),
      thing("enceinte", 33, 16.2, { ...at(2, 180), y: 0.4 }),
      thing("enceinte", 37.8, 16.2, { ...at(2, 180), y: 0.4 }),
      ...[34, 37.4].map((x) => thing("table-karaoke", x, 10.6, at(2))),
      thing("comptoir-bar", 34.8, 6, at(2)),
      ...[33.4, 37.4].flatMap((x) => [
        pendant("boule", x, 7.6, 2),
        pendant("boule", x, 12, 2),
      ]),
      thing("panneau-toit", 34.8, 14, at(ROOF)),
      // Le coin sushis, la remise et l'autre ramen
      ...[leant("comptoir-sushi", "w", 0, 14.4), thing("plante", 0.8, 10.8)],
      ...[pendant("lampion", 2.5, 12), pendant("lampion", 2.5, 15)],
      ...[thing("cartons", 45, 14.6), leant("etagere", "n", 8, 44.6)],
      ...[tube(45, 10.6), tube(45, 14.4), tube(48.5, 12.5)],
      ...[
        leant("comptoir-ramen", "e", 56, 12.6),
        leant("poubelles", "n", 8, 55),
      ],
      ...[pendant("lanterne", 52.6, 10.4), pendant("lanterne", 52.6, 14.6)],
      ...[0, 1, 2].flatMap((level) => [
        tube(21, 14.8, level),
        tube(30, 14.8, level),
      ]),
      leant("drapeau-hotel", "n", FRONT, 8.4, 1),
      leant("drapeau-dos", "n", FRONT, 23.4, 1),
      leant("drapeau-chant", "n", FRONT, 39.4, 1),
      leant("drapeau-bains", "n", FRONT, 27.5, 1),
      leant("drapeau-lunettes", "n", FRONT, 43.5, 1),
      leant("drapeau-clefs", "n", FRONT, 46.5, 1),
      leant("drapeau-brochettes", "n", FRONT, 51, 1),
      leant("drapeau-disques", "n", FRONT, 55, 1),
      leant("drapeau-parapluies", "n", FRONT, 1.2, 1),
      thing("chat", 12, 13.6, at(ROOF, 200)),
    ],
    {
      flights: [...hotel.flights, ...songs.flights],
      signs: [
        board("hotel", "s", FRONT, [14, 3.4, 5]),
        board("superette", "s", FRONT, [35.5, 3.45, 5.6]),
        board("karaoke", "s", FRONT, [31.9, 1.9, 1.5], 1),
        board("concert", "s", FRONT, [32.4, 1.8, 1], 2),
        board("fleurs", "s", FRONT, [2.5, 3.3, 2.6]),
        board("e1", "s", FRONT, [53, 3.35, 2], 1),
        board("etages2", "s", FRONT, [22.5, 1.7, 0.7]),
        board("paroles", "n", FRONT, [35.4, 2.2, 3], 2),
        ...[6, 10].map((z) => board("tarif", "e", 31, [z, 1.7, 0.7], 1)),
        board("graff2", "n", BACK, [18.6, 1.6, 1.6]),
      ],
    },
  );
}

const [NORTH, SOUTH] = [north(), turned(turned(south()))];

/**
 * Karaoké-chō, refaite avec les outils de l'éditeur : l'avenue, quatre immeubles de trois
 * étages et leurs toits reliés. Le nord et le sud se répondent à un demi-tour près.
 */
export const KARAOKE_CHO: Blueprint = {
  ...{ version: 1, name: "Karaoké-chō" },
  halls: [...NORTH.halls, ...SOUTH.halls],
  flights: [...NORTH.flights!, ...SOUTH.flights!],
  things: [...NORTH.things!, ...SOUTH.things!],
  signs: [...NORTH.signs!, ...SOUTH.signs!],
  ground: { x: 0, z: 0, w: WIDE, d: DEEP },
  edges: { n: "wall", s: "wall", w: "fence", e: "fence" },
  mood: {
    ...{ hour: "night", weather: "clear", horizon: "avenue" },
    ...{ tune: "karaoke", air: "karaoke", arms: "karaoke" },
  },
  spawns: [
    { x: 1.6, z: 26 },
    { x: 54.4, z: 18 },
    { x: 1.6, z: 42.4 },
    { x: 54.75, z: 1.25 },
    { x: 6.2, z: 1.2 },
    { x: 49.8, z: 42.8 },
    { x: 8.9, z: 5.4, level: 2 },
    { x: 47.1, z: 38.6, level: 2 },
    { x: 38.4, z: 5, level: 1 },
    { x: 17.6, z: 39, level: 1 },
    { x: 30.2, z: 5.4, level: 2 },
    { x: 25.8, z: 38.6, level: 2 },
  ],
  arms: [
    { x: 28.3, z: 24, slot: 2 },
    { x: 13.8, z: 9.7, slot: 3 },
    { x: 41.8, z: 38.6, slot: 4 },
    { x: 35.4, z: 11.8, level: 1, slot: 5 },
    { x: 17.4, z: 36.4, level: 1, slot: 2 },
    { x: 13, z: 6, level: 2, slot: 3 },
    { x: 46.4, z: 30.2, level: 2, slot: 4 },
    { x: 36, z: 7.6, level: 3, slot: 5 },
    { x: 20, z: 36.4, level: 3, slot: 2 },
  ],
  kits: [
    { x: 25.8, z: 13.6, gives: "health" },
    { x: 30.2, z: 30.4, gives: "health" },
    { x: 48.5, z: 13, gives: "health" },
    { x: 7.5, z: 31, gives: "health" },
    { x: 35.4, z: 6.2, level: 2, gives: "health" },
    { x: 20.6, z: 35.4, level: 2, gives: "health" },
    { x: 20, z: 22, level: 3, gives: "armor" },
    { x: 20.8, z: 1, gives: "armor" },
    { x: 35.2, z: 43, gives: "armor" },
  ],
  areas: [
    { x: 28.3, z: 21.4, rank: 0 },
    { x: 14.8, z: 13, level: 2, rank: 1 },
    { x: 41.4, z: 30.6, level: 2, rank: 2 },
  ],
  bases: [
    { x: 6.6, z: 38.6, camp: 0 },
    { x: 49.4, z: 5.4, camp: 1 },
  ],
};
