import type { Cut, Joint, Side } from "./blueprint";
import {
  board,
  leant,
  lot,
  pendant,
  room,
  stamp,
  thing,
} from "./karaoke-parts";
import type { Module } from "./modules";
import { cuts } from "./sample-parts";
import type { Stamp } from "./stamp";

/** On entre par le sud, et le jour vient du nord ; contre une autre salle, tout s'ouvre seul */
const LONE = { s: "swing", n: "window" } as const;
const tube = (x: number, z: number, level = 0) =>
  pendant("plafonnier", x, z, level);
const paper = (x: number, z: number, level = 0) =>
  pendant("lampion", x, z, level);
const lantern = (x: number, z: number, level = 0) =>
  pendant("lanterne", x, z, level);
const ball = (x: number, z: number, level = 0) => pendant("boule", x, z, level);
/** Ce mur-là, sur tant de cases */
const run = (kind: Joint, at: number, long: number): Cut => ({
  ...{ at, kind, long },
});
/** Au-dessus d'une porte, dehors : `side` est le côté de la salle */
const over = (piece: string, side: Side, line: number, at: number, level = 0) =>
  leant(piece, OUT[side], line, at, level);
const OUT = { n: "s", s: "n", w: "e", e: "w" } as const;

/** Deux étages de bruit : on attrape en bas, on danse en haut, on ne gagne nulle part */
function games(): Stamp {
  return stamp(
    [14, 11],
    [
      room([0, 0, 14, 11], "arcade", {
        walls: {
          s: [...cuts("curtain", 1, 11), ...cuts("arch", 6)],
          ...{ n: cuts("swing", 6), w: "wall", e: cuts("swing", 9) },
        },
      }),
      room([0, 0, 14, 11], "dance", {
        level: 1,
        walls: {
          s: cuts("curtain", 2, 6, 10),
          ...{ n: cuts("window", 3, 6, 9), w: "wall", e: "wall" },
        },
      }),
    ],
    [
      ...[leant("pinces", "n", 0, 4.2), leant("pinces", "n", 0, 9.8)],
      ...[thing("bornes", 5, 5.6), thing("bornes", 9, 5.6)],
      ...[leant("gacha", "s", 11, 9.8), leant("lots", "s", 11, 4.5)],
      ...[thing("tabouret", 6, 4.8), thing("tabouret", 8, 6.4)],
      ...[thing("tabouret", 4, 6.4), thing("tabouret", 10, 4.8)],
      ...[tube(4, 3), tube(10, 3), tube(4, 8), tube(10, 8), tube(7, 5.6)],
      // En haut
      ...[leant("ecran-danse", "n", 0, 5.4, 1)],
      ...[thing("danse", 5.4, 3, { level: 1 })],
      ...[thing("danse", 9, 3, { level: 1 })],
      thing("platines", 7, 7.8, { level: 1, turn: 180 }),
      ...[leant("enceinte", "s", 11, 5, 1), leant("enceinte", "s", 11, 9, 1)],
      ...[ball(4, 3, 1), ball(10, 3, 1), ball(7, 6, 1), tube(4, 9, 1)],
      tube(10, 9, 1),
    ],
    {
      flights: [
        { x: 0, z: 3, to: "n" },
        { x: 12, z: 3, to: "n" },
      ],
      signs: [
        board("jeux", "s", 11, [7, 3.3, 4.8]),
        board("jeux-haut", "s", 11, [7, 3.45, 4.2], 1),
        board("etages", "s", 11, [4.4, 1.7, 0.7]),
        board("pinceo", "n", 0, [3.4, 2.9, 1.6]),
      ],
    },
  );
}

/** La salle, la cuisine, et une seule marmite pour les deux */
function ramen(): Stamp {
  return stamp(
    [11, 8],
    [
      room([0, 0, 7, 8], "ramen", {
        walls: {
          ...{ s: [...cuts("swing", 5), ...cuts("window", 1)], n: "wall" },
          ...{ w: cuts("window", 5), e: "wall" },
        },
      }),
      room([7, 0, 4, 8], "backroom", {
        walls: { n: cuts("swing", 0), w: cuts("arch", 5), e: "wall" },
      }),
    ],
    [
      ...lot("ramen", 0.5, 0),
      ...[thing("table-ronde", 2, 6.4), thing("tabouret", 1, 6.4)],
      ...[thing("tabouret", 3, 6.4), over("rideau-ramen", "s", 8, 6)],
      ...[leant("cuisine", "e", 11, 4.6), leant("etagere", "n", 0, 9.9)],
      ...[thing("casiers", 9.9, 7.2), leant("affiche-menu", "w", 0, 3.4)],
      ...[lantern(1.6, 3.6), lantern(5.4, 3.6), lantern(3.5, 6.4)],
      ...[tube(9, 2.2), tube(8.8, 6)],
    ],
    {
      signs: [
        board("ramen", "s", 8, [2.6, 3.15, 3.6]),
        board("menuramen", "s", 8, [2, 0.6, 1.5]),
      ],
    },
  );
}

/** Le chef coupe en silence ; c'est le thon qui parle */
function sushi(): Stamp {
  return stamp(
    [9, 9],
    [
      room([0, 0, 9, 5], "sushi", {
        walls: {
          ...{ s: "none", n: cuts("window", 1, 6) },
          ...{ w: "wall", e: cuts("swing", 2) },
        },
      }),
      room([0, 5, 9, 4], "tatami", {
        walls: {
          s: [...cuts("swing", 1), ...cuts("window", 5)],
          ...{ w: "wall", e: "wall" },
        },
      }),
    ],
    [
      ...lot("sushis", 1.5, 0),
      ...[thing("table-basse", 6.4, 7), thing("coussins", 6.4, 5.8)],
      ...[thing("coussins", 6.4, 8.2, { turn: 180 })],
      over("rideau-sushis", "s", 9, 2),
      ...[paper(2.4, 3.4), paper(6.6, 3.4), paper(2, 7), paper(6.4, 7)],
    ],
    {
      signs: [
        board("menusushi", "s", 9, [6, 3, 3.2]),
        board("sushi", "s", 9, [4, 1.75, 0.42]),
      ],
    },
  );
}

/** En bas six places, en haut deux tables : le septième client monte */
function bar(): Stamp {
  return stamp(
    [8, 10],
    [
      room([0, 0, 8, 10], "bar", {
        walls: {
          s: [...cuts("swing", 5), ...cuts("window", 1)],
          ...{ n: "wall", w: "wall", e: cuts("swing", 5) },
        },
      }),
      room([0, 0, 8, 10], "bar", {
        ...{ level: 1, finish: { walls: "karaoke/asanoha" } },
        walls: {
          ...{ s: cuts("window", 1, 5), e: cuts("swing", 5) },
          ...{ n: cuts("window", 3), w: "wall" },
        },
      }),
    ],
    [
      ...lot("bar", 1.6, 0),
      ...[
        lantern(3, 3.4),
        lantern(6.4, 3.4),
        lantern(4.6, 7.4),
        thing("table-ronde", 3.6, 7.2),
        thing("tabouret", 2.6, 7.6),
        thing("tabouret", 4.6, 7.2),
      ],
      ...[thing("table-ronde", 5.6, 2, { level: 1 })],
      ...[thing("tabouret", 4.6, 2, { level: 1 })],
      ...[thing("tabouret", 6.6, 2, { level: 1 })],
      leant("coussin", "s", 10, 4.4, 1),
      ...[lantern(5.6, 2, 1), lantern(3.4, 7, 1), lantern(6.6, 7, 1)],
    ],
    {
      flights: [{ x: 0, z: 2, to: "n" }],
      signs: [
        board("neonbar", "s", 10, [2, 3.1, 2.4]),
        board("bar", "s", 10, [4.4, 2, 0.5]),
        board("tarif", "n", 10, [3.8, 1.8, 0.8]),
      ],
    },
  );
}

/** Tout y est, sauf ce qu'on était venu chercher */
function konbini(): Stamp {
  return stamp(
    [13, 8],
    [
      room([0, 0, 9, 8], "konbini", {
        walls: {
          s: [...cuts("curtain", 0, 6), ...cuts("swing", 3)],
          ...{ n: "wall", w: "wall" },
        },
      }),
      room([9, 0, 4, 8], "backroom", {
        walls: { w: cuts("swing", 4), n: cuts("swing", 1), s: "wall" },
      }),
    ],
    [
      ...lot("frigos", 0.5, 0),
      ...[thing("rayon", 1.6, 5.4), thing("rayon", 7, 5.4)],
      ...[leant("etagere", "e", 13, 3), leant("etagere", "e", 13, 5)],
      ...[thing("casiers", 10, 7.2), leant("poubelles", "s", 8, 11.8)],
      ...[tube(2.6, 2.4), tube(6.6, 2.4), tube(2.6, 6), tube(6.6, 6)],
      ...[tube(11, 2.2), tube(11, 6)],
    ],
    {
      signs: [
        board("superette", "s", 8, [4.5, 3.42, 6]),
        board("nonaff", "s", 8, [11, 1.8, 1.1]),
        board("promo", "n", 8, [4.5, 2.8, 1.8]),
      ],
    },
  );
}

/** Quatre portes, quatre chansons, un seul mur de velours entre elles */
function booths(): Stamp {
  const booth = (x: number, z: number, walls: string, door: Side) =>
    room([x, z, 5, 4], "karaoke", {
      finish: { walls: `karaoke/${walls}` },
      walls: {
        ...{ n: "wall", s: "wall", w: "wall", e: "wall" },
        [door]: cuts("swing", 1),
      },
    });
  /** (les canapés loin de la porte) */
  const seats = (x: number, z: number, sofa: number) => [
    ...[thing("table-karaoke", x + 2.5, z + 2)],
    ...[leant("canape", "w", x, sofa), leant("canape", "e", x + 5, sofa)],
    ball(x + 2.5, z + 2),
  ];
  return stamp(
    [10, 10],
    [
      booth(0, 0, "velvetr", "s"),
      booth(5, 0, "velvetp", "s"),
      room([0, 4, 10, 2], "karaoke", {
        walls: { w: "swing", e: "swing", n: "wall", s: "wall" },
      }),
      booth(0, 6, "velvetp", "n"),
      booth(5, 6, "velvetr", "n"),
    ],
    [
      ...[
        ...seats(0, 0, 1.5),
        ...seats(5, 0, 1.5),
        ...seats(0, 6, 8.5),
        ...seats(5, 6, 8.5),
      ],
      ...[tube(2.5, 5), tube(7.5, 5)],
    ],
    {
      signs: [
        board("paroles", "s", 0, [2.5, 2, 2]),
        board("paroles2", "s", 0, [7.5, 2, 2]),
        board("paroles2", "n", 10, [2.5, 2, 2]),
        board("paroles", "n", 10, [7.5, 2, 2]),
        board("karaoke-drapeau", "w", 0, [7.6, 2.2, 0.6]),
        board("neonchant", "e", 10, [5, 3.1, 1.8]),
      ],
    },
  );
}

/** La grande salle : deux étages de haut, un balcon, et le micro qui grésille */
function stage(): Stamp {
  return stamp(
    [14, 12],
    [
      room([0, 0, 14, 9], "karaoke", {
        tall: 2,
        walls: { n: "wall", w: cuts("swing", 6), e: cuts("swing", 6) },
      }),
      room([0, 9, 14, 3], "karaoke", {
        walls: { n: "none", s: cuts("swing", 2, 10), w: "wall", e: "wall" },
      }),
      room([0, 9, 14, 3], "karaoke", {
        ...{ level: 1, finish: { walls: "karaoke/velvetp" } },
        walls: {
          s: cuts("window", 2, 6, 10),
          n: [run("none", 0, 2), run("rail", 2, 10), run("none", 12, 2)],
          ...{ w: "wall", e: "wall" },
        },
      }),
    ],
    [
      leant("scene", "n", 0, 7),
      thing("micro", 7, 2.2, { y: 0.4 }),
      thing("enceinte", 4.4, 0.8, { y: 0.4 }),
      thing("enceinte", 9.6, 0.8, { y: 0.4 }),
      ...[4.6, 9.4].map((x) => thing("canape", x, 6, { turn: 180 })),
      thing("table-karaoke", 7, 6),
      ...[leant("accueil", "s", 12, 7), leant("canape", "s", 12, 7, 1)],
      ...[4, 7, 10].map((x) => thing("boule", x, 4.4, { y: 7.2 })),
      ...[tube(3, 10.6), tube(11, 10.6), tube(3, 10.6, 1), tube(11, 10.6, 1)],
      ...[leant("neon-rose", "w", 0, 1.6), leant("neon-bleu", "e", 14, 1.6)],
    ],
    {
      flights: [
        { x: 0, z: 3, to: "s" },
        { x: 12, z: 3, to: "s" },
      ],
      signs: [
        board("paroles", "s", 0, [7, 3.4, 4]),
        board("karaoke", "s", 12, [7, 2.2, 1.5], 1),
        board("concert", "s", 12, [5.4, 1.7, 0.8]),
        board("tarif", "s", 12, [8.6, 1.7, 0.9]),
      ],
    },
  );
}

/** Quinze ronfleurs, zéro mur : on se couche tôt, on se lève sourd */
function capsules(): Stamp {
  return stamp(
    [12, 8],
    [
      room([0, 0, 8, 8], "capsule", {
        walls: { n: "wall", s: "wall", w: cuts("swing", 3) },
      }),
      room([8, 0, 4, 8], "capsule", {
        finish: { walls: "karaoke/slat", floor: "karaoke/hinoki" },
        walls: {
          s: cuts("swing", 1),
          n: cuts("window", 1),
          w: cuts("arch", 3),
        },
      }),
    ],
    [
      ...[1.4, 3.6, 5.8].map((x) => leant("capsules", "n", 0, x)),
      ...[1.4, 3.6, 5.8].map((x) => leant("capsules", "s", 8, x)),
      ...[leant("accueil", "e", 12, 3), leant("consignes", "e", 12, 6)],
      ...[tube(2, 4), tube(6, 4), tube(10, 2.4), tube(10, 6)],
    ],
    {
      signs: [
        board("hotel", "s", 8, [4.2, 3.2, 5.4]),
        board("reglement", "e", 8, [1.6, 1.8, 1]),
        board("cadran", "w", 12, [3, 2.6, 0.7]),
      ],
    },
  );
}

/** « Entrez, l'eau ne mord pas. Elle cuit. » */
function baths(): Stamp {
  return stamp(
    [12, 9],
    [
      room([0, 0, 8, 9], "baths", {
        walls: { n: "wall", w: cuts("window", 2, 5), s: cuts("swing", 5) },
      }),
      room([8, 0, 4, 9], "baths", {
        finish: { walls: "karaoke/slat", floor: "karaoke/tatami" },
        walls: {
          w: cuts("swing", 6),
          s: cuts("swing", 1),
          n: cuts("swing", 1),
        },
      }),
    ],
    [
      ...[thing("bassin", 2.4, 2.2), thing("bassin", 2.4, 6)],
      ...[leant("douches", "e", 8, 2), leant("douches", "e", 8, 4.4)],
      thing("baquet", 4.7, 4),
      ...[leant("lavabos", "e", 12, 2.4), leant("consignes", "e", 12, 5)],
      ...[thing("banc", 10, 4.4, { turn: 90 })],
      ...[over("rideau-bains", "s", 9, 10)],
      ...[tube(2.4, 4.2), tube(6, 2.4), tube(6, 7), tube(10, 2.2)],
      tube(10, 7),
    ],
    {
      signs: [
        board("bain", "s", 0, [3, 2.2, 4.6]),
        board("bains", "s", 9, [8.4, 1.8, 0.5]),
        board("etages2", "s", 9, [11.4, 1.7, 0.6]),
      ],
    },
  );
}

/** Trois mètres de large, douze lanternes, et l'odeur de tout ce qui grille */
function lane(): Stamp {
  return stamp(
    [6, 14],
    [
      room([0, 3, 6, 11], "lane", {
        ...{ top: "open", walls: { s: "arch", w: "wall", e: "wall" } },
      }),
      room([0, 0, 6, 3], "backroom", {
        ...{ top: "terrace" as const, rim: "parapet" as const },
        walls: { s: cuts("swing", 3), n: cuts("swing", 3) },
      }),
    ],
    [
      ...[leant("distributeurs", "e", 6, 10.4), leant("bambou", "w", 0, 12.6)],
      ...[thing("casiers", 5.2, 7.4, { turn: 90 }), thing("flaque", 3, 9)],
      ...[thing("chat", 4.6, 5.6, { turn: 240 }), thing("plaque-egout", 3, 12)],
      ...[thing("lampadaire", 5.4, 12.8, { turn: 270 })],
      ...[leant("neon-rose", "e", 6, 7.6), leant("neon-bleu", "w", 0, 11)],
      ...[leant("etagere", "e", 6, 1.5), tube(3, 1.5)],
    ],
    {
      flights: [{ x: 0, z: 3, to: "n" }],
      signs: [
        board("noren1", "s", 3, [2.6, 1.6, 0.9]),
        board("graff2", "w", 6, [5, 1.7, 1.8]),
        board("grillades", "w", 6, [8.8, 2.4, 0.5]),
        board("ronfleurs", "e", 0, [9.6, 2.2, 0.5]),
      ],
    },
  );
}

/** Le meilleur courant d'air du quartier souffle des climatiseurs */
function rooftop(): Stamp {
  return stamp(
    [14, 9],
    [
      room([4, 0, 10, 9], "roof", {
        walls: {
          ...{ n: "parapet", s: "parapet" },
          e: [run("parapet", 0, 6), run("none", 6, 2), run("parapet", 8, 1)],
        },
      }),
      room([0, 4, 4, 5], "roof", {
        walls: {
          ...{ e: "none", s: "parapet" },
          w: [run("parapet", 0, 2), run("none", 2, 2), run("parapet", 4, 1)],
        },
      }),
      // (la cabane de l'ascenseur, en panne depuis l'ouverture)
      room([0, 0, 4, 4], "backroom", {
        walls: { s: cuts("swing", 1), e: cuts("swing", 1), w: "window" },
      }),
    ],
    [
      ...[thing("clim", 6.4, 5.2), thing("clim", 9, 5.2)],
      ...[thing("panneau-toit", 8, 0.9), thing("citerne", 12.2, 1.8)],
      ...[thing("cheminee", 11.6, 5), thing("antenne", 5, 0.9)],
      ...[thing("banc", 2.4, 8.2), leant("etagere", "n", 0, 2), tube(2, 2)],
      ...[thing("lampadaire", 13.2, 8.2), thing("lampadaire", 0.7, 8.3)],
      thing("plante", 9.6, 8),
    ],
    { signs: [board("graff1", "e", 4, [0.9, 1.5, 0.9])] },
  );
}

/** Les salles de Karaoké-chō, dans l'ordre de la bande */
export const KARAOKE_MODULES: readonly Module[] = [
  {
    ...{ id: "karaoke/petite", name: "Petite" },
    stamp: stamp(
      [4, 4],
      [room([0, 0, 4, 4], "tatami", { walls: LONE })],
      [paper(2, 2)],
    ),
  },
  {
    ...{ id: "karaoke/grande", name: "Grande" },
    // (assez longue pour un escalier)
    stamp: stamp(
      [10, 8],
      [
        room([0, 0, 10, 8], "arcade", {
          walls: { s: "swing", n: cuts("curtain", 1, 7) },
        }),
      ],
      [tube(2.4, 4), tube(5, 2), tube(5, 6), tube(7.6, 4)],
    ),
  },
  {
    ...{ id: "karaoke/couloir", name: "Couloir" },
    stamp: stamp(
      [6, 2],
      [room([0, 0, 6, 2], "capsule", { walls: { w: "swing", e: "swing" } })],
      [tube(1.5, 1), tube(4.5, 1)],
    ),
  },
  {
    ...{ id: "karaoke/angle", name: "Angle" },
    stamp: stamp(
      [5, 5],
      [
        room([0, 0, 5, 2], "capsule", { walls: { e: "swing" } }),
        room([0, 2, 2, 3], "capsule", { walls: { n: "none", s: "swing" } }),
      ],
      [tube(3, 1), tube(1, 3.4)],
    ),
  },
  {
    ...{ id: "karaoke/escalier", name: "Escalier" },
    stamp: stamp([2, 6], [], [], { flights: [{ x: 0, z: 0, to: "n" }] }),
  },
  { ...{ id: "karaoke/jeux", name: "Jeux, danse" }, stamp: games() },
  { ...{ id: "karaoke/ramen", name: "Ramen" }, stamp: ramen() },
  { ...{ id: "karaoke/sushis", name: "Sushis" }, stamp: sushi() },
  { ...{ id: "karaoke/bar", name: "Bar étroit" }, stamp: bar() },
  { ...{ id: "karaoke/superette", name: "Supérette" }, stamp: konbini() },
  { ...{ id: "karaoke/salons", name: "Salons" }, stamp: booths() },
  { ...{ id: "karaoke/scene", name: "Scène" }, stamp: stage() },
  { ...{ id: "karaoke/capsules", name: "Capsules" }, stamp: capsules() },
  { ...{ id: "karaoke/bains", name: "Bains" }, stamp: baths() },
  {
    ...{ id: "karaoke/cour", name: "Cour" },
    stamp: stamp(
      [9, 8],
      [room([0, 0, 9, 8], "lane", { walls: { s: "arch", n: "arch" } })],
      [
        ...[thing("echoppe", 1.7, 5.4, { turn: 90 }), thing("bac", 1.4, 0.8)],
        ...[thing("tabouret", 3.2, 4.8), thing("tabouret", 3.2, 6)],
        ...[thing("casiers", 7.8, 1), thing("flaque", 5, 4.4)],
        ...[thing("lampadaire", 8.3, 7.3, { turn: 180 })],
        ...[thing("lampadaire", 0.6, 2.4), thing("pots", 7.8, 4)],
        thing("chat", 6.6, 6.4, { turn: 300 }),
      ],
    ),
  },
  { ...{ id: "karaoke/ruelle", name: "Ruelle" }, stamp: lane() },
  { ...{ id: "karaoke/toit", name: "Toit" }, stamp: rooftop() },
  {
    ...{ id: "karaoke/cave", name: "Réserve", sunk: true },
    stamp: stamp(
      [10, 7],
      [room([0, 0, 10, 7], "backroom")],
      [
        ...lot("reserve", 0, 0),
        ...[leant("cuisine", "n", 0, 7.8), thing("cartons", 9, 3)],
        ...[tube(2.4, 3), tube(7.4, 3)],
      ],
      { flights: [{ x: 2, z: 5, to: "e" }] },
    ),
  },
];
