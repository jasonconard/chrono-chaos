import { board, leant, lot, pendant, room, stamp, thing } from "./alley-parts";
import type { Module } from "./modules";
import { cuts } from "./sample-parts";
import type { Stamp } from "./stamp";

/** On entre par le sud, et le jour vient du nord ; contre une autre salle, tout s'ouvre seul */
const LONE = { s: "door", n: "window" } as const;
const lamp = (x: number, z: number, level = 0) =>
  pendant("suspension", x, z, level);

/** Trois pièces au quatrième : le salon, la cuisine et le bain */
function flat(): Stamp {
  return stamp(
    [11, 8],
    [
      room([0, 0, 6, 8], "flat", {
        walls: { s: cuts("door", 2), n: cuts("window", 1, 3), e: "wall" },
      }),
      room([6, 0, 5, 4], "kitchen", {
        walls: { n: cuts("window", 2), w: cuts("door", 1), e: "wall" },
      }),
      room([6, 4, 5, 4], "flat", {
        finish: { walls: "alley/subway", floor: "alley/hexa" },
        walls: { n: cuts("door", 0), w: "wall", s: cuts("window", 2) },
      }),
    ],
    [
      ...[leant("canape", "w", 0, 4), leant("buffet-tsf", "n", 0, 1.4)],
      ...[thing("tapis", 1.9, 4, { turn: 90 }), thing("table-nappe", 4, 5)],
      ...[thing("fauteuil", 2.8, 2.4, { turn: 330 })],
      ...[leant("horloge-parquet", "s", 8, 5.2), leant("armoire", "s", 8, 0.8)],
      ...[leant("cuisiniere", "n", 0, 7), leant("garde-manger", "n", 0, 10.3)],
      ...[thing("table-bois", 9.2, 2.3), leant("porte-manteau", "s", 8, 4.6)],
      ...[thing("baignoire", 9.9, 7.35), leant("table-toilette", "s", 8, 7)],
      ...[lamp(3, 4), lamp(8.5, 2), lamp(8.5, 6)],
    ],
  );
}

/** Une épicerie en inventaire depuis 1929 ; derrière les caisses, on joue du jazz */
function speakeasy(): Stamp {
  return stamp(
    [15, 9],
    [
      room([0, 0, 4, 9], "store", {
        finish: { facade: "alley/shop" },
        walls: { s: "door", w: cuts("window", 2, 5), e: cuts("door", 5) },
      }),
      room([4, 0, 11, 9], "speakeasy", {
        walls: { e: cuts("door", 7), n: "wall", s: "wall" },
      }),
    ],
    [
      ...[leant("casiers", "n", 0, 0.8), thing("caisses", 2.55, 0.85)],
      ...[thing("tonneaux", 0.85, 4.3), thing("caisse-poisson", 3.4, 7.7)],
      ...[thing("bidons", 0.6, 7.6)],
      ...[...lot("comptoir", 4, 0), ...lot("jazz", 11, 0, 1)],
      ...[thing("table-nappe", 7.4, 6.8), thing("table-nappe", 10, 7.2)],
      ...[thing("tabouret-bar", 6.4, 6.8), thing("tabouret-bar", 8.4, 6.8)],
      thing("tabouret-bar", 10, 6.2),
      leant("machine-sous", "s", 9, 5),
      ...[lamp(2, 2.4), lamp(2, 6.4), lamp(5.4, 6), lamp(9, 5)],
      ...[lamp(7.4, 1.5), lamp(12.6, 3.4), lamp(12.6, 8)],
    ],
    {
      gadgets: [{ id: 1, kind: "secret", x: 4, z: 6, to: "w" }],
      signs: [
        board("deli", "s", 9, [2, 3.05, 3.4]),
        board("elixir", "w", 4, [3.6, 1.7, 0.9]),
        board("artists", "e", 15, [8, 2.9, 1.7]),
        board("hush", "n", 9, [7.4, 2.4, 1.6]),
        board("exit", "w", 15, [8, 2.8, 0.8]),
      ],
    },
  );
}

/** « Votre argent est en lieu sûr, le nôtre » : la porte ronde est restée ouverte */
function bank(): Stamp {
  return stamp(
    [15, 12],
    [
      room([0, 4, 10, 8], "bank", {
        tall: 2,
        walls: {
          s: [...cuts("window", 1), ...cuts("arch", 4), ...cuts("window", 7)],
          e: cuts("arch", 2),
        },
        upper: { s: cuts("window", 1, 4, 7), e: cuts("window", 5) },
      }),
      room([0, 0, 10, 4], "bank", {
        walls: {
          ...{ n: cuts("window", 5), w: cuts("door", 1) },
          s: [
            { at: 0, kind: "wall", long: 2 },
            { at: 2, kind: "bars", long: 5 },
            { at: 7, kind: "none", long: 3 },
          ],
        },
      }),
      room([0, 0, 10, 4], "bank", {
        level: 1,
        finish: { floor: "alley/carpet" },
        walls: {
          ...{ n: cuts("window", 2, 6), e: cuts("door", 1) },
          s: [
            { at: 0, kind: "none", long: 2 },
            { at: 2, kind: "rail", long: 8 },
          ],
        },
      }),
      room([10, 1, 5, 9], "bank", {
        finish: { walls: "alley/subway", floor: "alley/concrete" },
        walls: { w: cuts("door", 1), ...{ s: "wall", e: "wall", n: "wall" } },
      }),
    ],
    [
      ...[thing("bureau-employe", 3.4, 2.6, { turn: 180 })],
      ...[thing("bureau-employe", 5.8, 2.6, { turn: 180 })],
      ...[leant("classeurs", "n", 0, 3.4), leant("casiers", "n", 0, 8.4)],
      ...[thing("file-attente", 4.6, 5.6), thing("buste-fondateur", 9.4, 11.4)],
      ...[leant("banc-marbre", "e", 10, 10.2), thing("tapis", 5, 9.4)],
      ...[leant("horloge-parquet", "s", 12, 3.4)],
      // (rabattue contre le mur, à côté du passage)
      leant("porte-coffre", "w", 10, 9.6),
      ...[leant("etagere-lingots", "e", 15, 3), leant("casiers", "e", 15, 4.6)],
      leant("etagere-lingots", "e", 15, 6.2),
      ...[leant("etagere-lingots", "s", 10, 13.6)],
      ...[thing("chariot-lingots", 12.4, 4.6, { turn: 90 })],
      thing("billets-perdus", 12, 7.4),
      ...[thing("bureau-directeur", 7, 1.5, { level: 1, turn: 180 })],
      ...[thing("globe", 9.4, 3.4, { level: 1 })],
      ...[leant("classeurs", "n", 0, 4.6, 1)],
      ...[lamp(3, 1.4), lamp(7.4, 1.6), lamp(5, 2, 1), lamp(12.5, 3.4)],
      ...[lamp(12.5, 7.6), thing("lustre", 5.6, 8, { y: 7.2 })],
      ...[leant("applique", "s", 12, 3.4), leant("applique", "s", 12, 6.6)],
    ],
    {
      flights: [{ x: 0, z: 4, to: "n" }],
      signs: [
        board("bank", "s", 12, [5, 3.5, 5]),
        board("bank2", "s", 12, [5, 3, 3.6]),
        board("taux", "e", 0, [10.8, 1.9, 1.1]),
      ],
    },
  );
}

/** Trois chambres sur un palier, et l'eau chaude est une rumeur */
function hotel(): Stamp {
  const chamber = (
    x: number,
    more: { w?: "wall"; e?: "wall" | ReturnType<typeof cuts> },
    walls: string,
  ) =>
    room([x, 0, 4, 5], "hotel", {
      ...{ level: 1, finish: { walls: `alley/${walls}` } },
      walls: { n: cuts("window", 1), s: cuts("door", 1), ...more },
    });
  const up = { level: 1 };
  return stamp(
    [12, 10],
    [
      room([0, 0, 12, 10], "hotel", {
        walls: {
          ...{ s: cuts("door", 9), e: cuts("door", 3), w: cuts("door", 3) },
          n: cuts("window", 1, 9),
        },
      }),
      room([0, 5, 12, 5], "hotel", {
        level: 1,
        walls: {
          ...{ w: cuts("door", 0), e: cuts("door", 0) },
          s: cuts("window", 1, 5, 9),
        },
      }),
      chamber(0, { e: "wall" }, "stripes"),
      chamber(4, { w: "wall", e: cuts("door", 3) }, "flowers"),
      chamber(8, {}, "damask"),
    ],
    [
      // L'accueil
      ...[thing("bureau-directeur", 5.4, 1.9), leant("casiers", "n", 0, 4)],
      ...[leant("boites-lettres", "n", 0, 6), thing("tapis", 5.4, 5.2)],
      ...[leant("canape", "w", 0, 1.6), leant("buffet-tsf", "e", 12, 1.6)],
      ...[thing("bagages", 7.6, 1.6, { turn: 20 })],
      ...[leant("horloge-parquet", "e", 12, 6.4)],
      ...[leant("machine-sous", "w", 0, 6.4)],
      ...[pendant("lustre", 6, 4.4), leant("applique", "e", 12, 7.6)],
      ...[lamp(1.6, 3), lamp(10.4, 3)],
      // Le palier et les chambres
      ...[lamp(2, 6.6, 1), lamp(6, 6.6, 1), lamp(10, 6.6, 1)],
      ...[lamp(2, 3, 1), lamp(6, 3, 1), lamp(10, 3, 1)],
      ...[leant("lit", "n", 0, 2, 1), leant("commode", "w", 0, 3, 1)],
      ...[leant("lit", "n", 0, 6, 1), leant("table-toilette", "w", 4, 3.4, 1)],
      ...[leant("lit", "n", 0, 10, 1), leant("armoire", "e", 12, 3.4, 1)],
      ...[
        thing("bagages", 3.2, 2.6, up),
        leant("fil-chaussettes", "e", 4, 2, 1),
      ],
      ...[thing("billets-perdus", 9, 3.6, up), thing("tapis", 6, 5.9, up)],
    ],
    {
      flights: [{ x: 3, z: 8, to: "e" }],
      signs: [
        board("hotelb", "s", 10, [10, 3.2, 3]),
        board("rules", "s", 0, [7.6, 2, 0.9]),
      ],
    },
  );
}

/** Une voiture sous le palan, et un bureau d'où le patron voit tout */
function garage(): Stamp {
  return stamp(
    [12, 11],
    [
      room([0, 3, 12, 8], "garage", {
        tall: 2,
        walls: {
          s: [...cuts("arch", 5, 7), ...cuts("window", 1)],
          ...{ w: "wall", e: cuts("door", 5) },
        },
        upper: { s: cuts("window", 1, 5, 9), e: cuts("window", 3) },
      }),
      room([0, 0, 12, 3], "garage", {
        walls: { s: "none", n: cuts("window", 5), w: "wall", e: "wall" },
      }),
      room([0, 0, 12, 3], "garage", {
        level: 1,
        finish: { floor: "alley/plank" },
        walls: {
          ...{ n: cuts("window", 2, 8), e: cuts("door", 0) },
          s: [
            { at: 0, kind: "none", long: 2 },
            { at: 2, kind: "rail", long: 10 },
          ],
        },
      }),
    ],
    [
      ...[thing("berline", 7, 6, { turn: 90 }), leant("etabli", "n", 0, 3.4)],
      ...[thing("pneus", 11.2, 0.9), thing("pneus", 3.4, 5)],
      ...[thing("fut-petrole", 11.1, 6.6), thing("flaque", 4.4, 7.6)],
      ...[thing("pompe-essence", 11.4, 4.2, { turn: 270 })],
      ...[leant("enseigne-pneu", "e", 12, 5.2), leant("velo", "n", 0, 8.4)],
      ...[thing("bureau-garage", 6, 1.4, { level: 1, turn: 180 })],
      ...[leant("banquette-auto", "n", 0, 10.4, 1)],
      ...[lamp(3, 1.8), lamp(9, 1.8), lamp(6, 1.6, 1), lamp(10, 1.6, 1)],
      ...[
        [4, 7.4],
        [9.6, 7.4],
      ].map(([x, z]) => thing("suspension", x!, z!, { y: 7.2 })),
      ...[leant("applique", "s", 11, 3.8), leant("applique", "s", 11, 10.4)],
    ],
    {
      flights: [{ x: 0, z: 3, to: "n" }],
      signs: [
        board("garage", "s", 11, [7, 3.4, 4.2]),
        board("devis", "w", 12, [9.6, 1.7, 0.9]),
      ],
    },
  );
}

/** « Le Baiser du comptable » : muet, mais il n'en pense pas moins */
function cinema(): Stamp {
  const row = (z: number) =>
    [4, 6.6].map((x) => thing("banquette-auto", x + 0.4, z, { turn: 180 }));
  return stamp(
    [10, 17],
    [
      room([0, 0, 10, 13], "cinema", {
        ...{ tall: 2 as const, top: "flat" as const },
        walls: { n: "wall", w: cuts("door", 3), e: cuts("door", 3) },
      }),
      room([0, 13, 10, 4], "cinema", {
        walls: { n: "none", s: cuts("door", 2, 6), w: "wall", e: "wall" },
      }),
      room([0, 13, 10, 4], "cinema", {
        level: 1,
        walls: {
          s: cuts("window", 2, 6),
          n: [
            { at: 0, kind: "none", long: 2 },
            { at: 2, kind: "rail", long: 8 },
          ],
          ...{ w: cuts("door", 1), e: cuts("door", 1) },
        },
      }),
    ],
    [
      leant("scene", "n", 0, 5),
      ...[thing("piano", 3.2, 1.1, { y: 0.45 })],
      ...[thing("micro", 5.6, 2.5, { y: 0.45 })],
      ...[...row(6), ...row(8), ...row(10)],
      ...[leant("machine-sous", "e", 10, 15.4), thing("file-attente", 5, 14.2)],
      ...[leant("canape", "e", 10, 15.4, 1)],
      ...[thing("caisses", 5, 15.9, { level: 1 })],
      ...[lamp(3, 15), lamp(7.4, 15), lamp(5, 15, 1)],
      ...[thing("lustre", 5, 9, { y: 7.2 })],
      ...[thing("suspension", 5, 3, { y: 7.2 })],
      ...[leant("applique", "e", 10, 7.4), leant("applique", "w", 0, 1.6)],
    ],
    {
      flights: [{ x: 0, z: 7, to: "s" }],
      signs: [
        board("marquee", "s", 17, [5, 3.9, 4.6]),
        board("bijou", "s", 0, [5, 4.6, 5]),
        board("poster2", "s", 17, [5, 1.6, 0.9]),
      ],
    },
  );
}

/** Au fond de l'impasse, l'escalier de secours mène au toit de la réserve */
function lane(): Stamp {
  return stamp(
    [6, 14],
    [
      // (sans toit, même si l'on y jette une planche)
      room([0, 3, 6, 11], "lane", {
        ...{ top: "open", walls: { s: "arch", w: "wall", e: "wall" } },
      }),
      room([0, 0, 6, 3], "store", {
        ...{ top: "terrace" as const, rim: "parapet" as const },
        walls: { s: cuts("door", 3), n: cuts("door", 3) },
      }),
    ],
    [
      ...[leant("benne", "e", 6, 6.8), thing("poubelles", 5.1, 8.7)],
      ...[thing("chat", 4.4, 7.4, { turn: 250 }), thing("gamelles", 3.8, 8.6)],
      ...[
        thing("caisses", 5.1, 11.6, { turn: 90 }),
        thing("flaque", 3.4, 10.6),
      ],
      ...[thing("plaque-egout", 2.9, 12.6), thing("rat", 4.2, 12.8)],
      ...[leant("tuyaux", "w", 0, 12), leant("applique", "e", 6, 8.4)],
      ...[leant("applique", "w", 0, 10.6), leant("applique", "e", 6, 12.6)],
      ...[leant("lessive", "w", 0, 1.4), lamp(3, 1.4)],
      thing("caisse-poisson", 5.4, 0.6),
    ],
    {
      flights: [{ x: 0, z: 3, to: "n" }],
      signs: [
        board("impasse", "s", 3, [4, 2.95, 1.1]),
        board("cross", "e", 0, [10.2, 1.7, 1.1]),
      ],
    },
  );
}

/** On s'y bat à l'abri d'une verrière, d'un rang de mitrons ou du château d'eau */
function rooftop(): Stamp {
  return stamp(
    [14, 9],
    [
      room([4, 0, 10, 9], "roof", {
        walls: {
          ...{ n: "parapet", s: "parapet" },
          e: [
            { at: 0, kind: "parapet", long: 6 },
            { at: 6, kind: "none", long: 2 },
            { at: 8, kind: "parapet", long: 1 },
          ],
        },
      }),
      room([0, 4, 4, 5], "roof", {
        walls: {
          ...{ e: "none", s: "parapet" },
          w: [
            { at: 0, kind: "parapet", long: 2 },
            { at: 2, kind: "none", long: 2 },
            { at: 4, kind: "parapet", long: 1 },
          ],
        },
      }),
      // (la cabane du gardien, qui dort)
      room([0, 0, 4, 4], "store", {
        walls: { s: cuts("door", 1), e: cuts("door", 1), w: "window" },
      }),
    ],
    [
      ...[
        thing("verriere", 7.6, 5.6, { turn: 90 }),
        thing("mitrons", 8.8, 0.6),
      ],
      ...[thing("chateau-eau", 11.9, 2.1), thing("lanterneau", 10.6, 6.9)],
      ...[thing("aeration", 6.4, 1), thing("transat", 2.6, 7.8, { turn: 30 })],
      ...[thing("tourelle", 6.1, 7.9), thing("antenne", 4.9, 0.9)],
      ...[thing("pigeon", 9.6, 8.6, { turn: 160 })],
      ...[leant("lit-camp", "w", 0, 1.2), lamp(2, 2)],
      ...[leant("applique", "n", 4, 3.4), leant("applique", "w", 4, 3.5)],
    ],
    { signs: [board("cross", "e", 4, [0.6, 1.8, 0.8])] },
  );
}

/** Les salles de Bourbon Alley, dans l'ordre de la bande */
export const ALLEY_MODULES: readonly Module[] = [
  {
    ...{ id: "alley/petite", name: "Petite" },
    stamp: stamp(
      [4, 4],
      [room([0, 0, 4, 4], "flat", { walls: LONE })],
      [lamp(2, 2)],
    ),
  },
  {
    ...{ id: "alley/grande", name: "Grande" },
    // (assez longue pour un escalier)
    stamp: stamp(
      [10, 8],
      [
        room([0, 0, 10, 8], "hotel", {
          walls: { s: "door", n: cuts("window", 1, 7) },
        }),
      ],
      [pendant("lustre", 5, 4), lamp(1.8, 4), lamp(8.2, 4)],
    ),
  },
  {
    ...{ id: "alley/couloir", name: "Couloir" },
    stamp: stamp(
      [6, 2],
      [room([0, 0, 6, 2], "hotel", { walls: { w: "door", e: "door" } })],
      [lamp(1.5, 1), lamp(4.5, 1)],
    ),
  },
  {
    ...{ id: "alley/angle", name: "Angle" },
    stamp: stamp(
      [5, 5],
      [
        room([0, 0, 5, 2], "hotel", { walls: { e: "door" } }),
        room([0, 2, 2, 3], "hotel", { walls: { n: "none", s: "door" } }),
      ],
      [lamp(3, 1), lamp(1, 3.4)],
    ),
  },
  {
    ...{ id: "alley/escalier", name: "Escalier" },
    stamp: stamp([2, 6], [], [], { flights: [{ x: 0, z: 0, to: "n" }] }),
  },
  { ...{ id: "alley/appartement", name: "Appartement" }, stamp: flat() },
  { ...{ id: "alley/bar", name: "Bar caché" }, stamp: speakeasy() },
  { ...{ id: "alley/banque", name: "Banque" }, stamp: bank() },
  { ...{ id: "alley/hotel", name: "Hôtel" }, stamp: hotel() },
  { ...{ id: "alley/garage", name: "Garage" }, stamp: garage() },
  { ...{ id: "alley/cinema", name: "Cinéma" }, stamp: cinema() },
  {
    ...{ id: "alley/cour", name: "Cour" },
    stamp: stamp(
      [9, 8],
      [room([0, 0, 9, 8], "lane", { walls: { s: "arch", n: "arch" } })],
      [
        ...[thing("poubelles", 0.9, 0.9), thing("caisses", 7.4, 0.9)],
        ...[thing("table-echecs", 2.2, 5.8), thing("caisse-assise", 1.4, 5.8)],
        ...[thing("caisse-assise", 3, 5.8), thing("flaque", 5, 4.4)],
        ...[thing("reverbere", 8.3, 7.3), thing("chat", 7.4, 5, { turn: 300 })],
        ...[thing("reverbere", 0.6, 3.4), thing("herbes", 8.5, 2.6)],
      ],
    ),
  },
  { ...{ id: "alley/ruelle", name: "Ruelle" }, stamp: lane() },
  { ...{ id: "alley/toit", name: "Toit" }, stamp: rooftop() },
  {
    ...{ id: "alley/cave", name: "Cave", sunk: true },
    stamp: stamp(
      [10, 7],
      [room([0, 0, 10, 7], "cellar")],
      [
        ...lot("alambic", 0, 0),
        ...[thing("cercueil", 7.6, 1.3), leant("futs-couches", "e", 10, 2)],
        ...[lamp(2.4, 3), lamp(7.4, 3.2), leant("applique", "s", 7, 1.2)],
      ],
      { flights: [{ x: 2, z: 5, to: "e" }] },
    ),
  },
];
