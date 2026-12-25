import { type Blueprint, type Hall, STOREY, type Thing } from "./blueprint";
import { Lattice } from "./lattice";
import { objectOf } from "./objects";
import { CONCESSION } from "./sample-large";
import { GUSTAVE } from "./sample-small";
import { liftOf, settleThing } from "./settle-thing";

const free = { magnet: true, turn: null, lift: 0 } as const;
const precise = { ...free, magnet: false } as const;
/** Un terrain de 30 × 30, et ces salles */
const plan = (
  halls: readonly Hall[],
  more: Partial<Blueprint> = {},
): Blueprint => ({
  ...{ version: 1, name: "essai", halls, spawns: [], arms: [] },
  ground: { x: 0, z: 0, w: 30, d: 30 },
  ...more,
});
/** Une salle nue de 8 × 6, sa porte au milieu du sud */
const room: Hall = {
  ...{ x: 10, z: 10, w: 8, d: 6, dress: "saloon" },
  walls: { s: "door", n: "wall", e: "wall", w: "wall" },
};
const bare = new Lattice(plan([room]));
const at = (x: number, z: number, level = 0) => ({ x, z, level });
const without = (piece: string): Lattice =>
  new Lattice({
    ...GUSTAVE,
    things: GUSTAVE.things!.filter((one) => one.piece !== piece),
  });

describe("poser un meuble", () => {
  it("colle le comptoir au milieu du mur du bar", () => {
    const bar = without("comptoir");
    expect(settleThing(bar, "comptoir", at(9.2, 3.9), free)).toEqual({
      thing: { piece: "comptoir", x: 9, z: 3.555 },
      snap: "middle",
      guide: { from: { x: 4.175, z: 3.175 }, to: { x: 13.825, z: 3.175 } },
      refused: null,
    });
    // Sans l'aimant, il reste sous le doigt
    const still = settleThing(bar, "comptoir", at(9.2, 3.9), precise);
    expect(still).toEqual({
      ...{ thing: { piece: "comptoir", x: 9.2, z: 3.9 }, snap: null },
      ...{ guide: null, refused: null },
    });
  });

  it("tourne son dos vers le mur, quel que soit le mur", () => {
    const { thing, snap } = settleThing(bare, "canape", at(17, 12), free);
    expect(snap).toBe("wall");
    expect(thing).toEqual({ piece: "canape", x: 17.425, z: 12, turn: 270 });
    // Le piano regarde l'ouest, l'armoire l'est, le lit a sa tête au sud
    const turns = (piece: string) =>
      [at(14, 11), at(11, 13), at(12, 15), at(17, 13)].map(
        (spot) => settleThing(bare, piece, spot, free).thing.turn ?? 0,
      );
    expect(turns("piano")).toEqual([90, 180, 270, 0]);
    expect(turns("armoire")).toEqual([270, 0, 90, 180]);
    expect(turns("coffre")).toEqual([0, 90, 180, 270]);
  });

  it("garde le sens qu'on lui a donné, et colle alors ce côté-là", () => {
    const turned = { ...free, turn: 90 };
    const { thing } = settleThing(bare, "canape", at(12.4, 11), turned);
    expect(thing).toEqual({ piece: "canape", x: 12.4, z: 11.105, turn: 90 });
  });

  it("se range dans un coin quand il en est tout près", () => {
    const { thing, snap } = settleThing(bare, "coffre", at(10.9, 10.7), free);
    expect(snap).toBe("corner");
    expect(thing).toEqual({ piece: "coffre", x: 10.6, z: 10.541 });
  });

  it("loin des murs, il va de demi-case en demi-case", () => {
    const { thing, snap } = settleThing(bare, "table-jeu", at(14.2, 13.3), {
      ...free,
      turn: 100,
    });
    // (un solide ne tourne que par quarts de tour)
    expect([snap, thing]).toEqual([
      "grid",
      { piece: "table-jeu", x: 14, z: 13.5, turn: 90 },
    ]);
    const chair = { ...free, turn: 40 };
    expect(settleThing(bare, "corde", at(14, 13), chair).thing.turn).toBe(45);
  });

  it("s'adosse aussi à une façade, de dehors", () => {
    const { thing, snap } = settleThing(bare, "tonneau", at(9.2, 12.8), free);
    expect(snap).toBe("middle");
    expect(thing.x).toBeCloseTo(10 - 0.175 - 0.355, 3);
    expect(thing.turn).toBe(270);
  });
});

describe("ce qui est refusé", () => {
  const refused = (
    piece: string,
    spot: ReturnType<typeof at>,
    lattice = bare,
    options: Parameters<typeof settleThing>[3] = precise,
  ) => settleThing(lattice, piece, spot, options).refused;

  it("un solide devant la porte, des deux côtés", () => {
    expect(refused("tonneau", at(14, 15), bare, free)).toBe("door");
    expect(refused("tonneau", at(14, 17), bare, free)).toBe("door");
    expect(refused("tonneau", at(14, 14.2))).toBeNull();
    // Ce qui n'arrête personne peut y être
    expect(refused("crottin", at(14, 15))).toBeNull();
  });

  it("un solide dans un mur, dans un autre, ou hors du terrain", () => {
    expect(refused("tonneau", at(12, 10.2))).toBe("wall");
    expect(refused("tonneau", at(0.1, 20))).toBe("outside");
    expect(refused("crottin", at(-1, 20))).toBe("outside");
    const things: Thing[] = [{ piece: "tonneau", x: 12, z: 13 }];
    const full = new Lattice(plan([room], { things }));
    expect(refused("tonneau", at(12.5, 13), full)).toBe("taken");
    expect(refused("tonneau", at(12.75, 13), full)).toBeNull();
    // (trop haut pour cette salle)
    expect(refused("chateau-eau", at(14, 12.6))).toBe("taken");
    expect(refused("chateau-eau", at(4, 4))).toBeNull();
  });

  it("sur une marche, à son pied, et à son arrivée", () => {
    const upstairs: Hall = { ...room, level: 1, walls: {} };
    const flights = [{ x: 10, z: 10, to: "e" as const }];
    const lattice = new Lattice(
      plan(
        [
          { ...room, w: 12 },
          { ...upstairs, w: 12 },
        ],
        { flights },
      ),
    );
    expect(refused("tonneau", at(13, 11), lattice)).toBe("stairs");
    expect(refused("crottin", at(13, 11), lattice)).toBe("stairs");
    // En haut, la trémie, puis les deux cases où l'on arrive
    expect(refused("tonneau", at(13, 11, 1), lattice)).toBe("stairs");
    expect(refused("tonneau", at(17, 11, 1), lattice)).toBe("stairs");
    expect(refused("tonneau", at(19, 11, 1), lattice)).toBeNull();
    expect(refused("tonneau", at(17, 11), lattice)).toBeNull();
    // (il monte vers l'est : son pied est à l'ouest, hors de la salle)
    const down = new Lattice(
      plan([{ ...room, w: 12 }], { flights: [{ x: 14, z: 10, to: "e" }] }),
    );
    expect(refused("tonneau", at(12.6, 11), down)).toBe("stairs");
    expect(refused("tonneau", at(11.2, 11), down)).toBeNull();
  });

  it("au-delà du nombre d'objets qu'une carte peut garder", () => {
    const things = Array.from({ length: 2000 }, (): Thing => ({
      ...{ piece: "pierre", x: 1, z: 1 },
    }));
    const lattice = new Lattice(plan([], { things }));
    expect(refused("pierre", at(5, 5), lattice)).toBe("full");
  });
});

describe("ce qui s'accroche", () => {
  it("un objet mural va au mur, à sa hauteur, et se centre", () => {
    const cible = settleThing(bare, "cible", at(11.4, 11), free);
    expect(cible).toMatchObject({
      thing: { piece: "cible", x: 11.4, z: 10.175, y: 1.6 },
      ...{ snap: "wall", refused: null },
    });
    const middle = settleThing(bare, "crane-boeuf", at(14.2, 11), free);
    expect(middle).toMatchObject({
      thing: { x: 14, z: 10.297, y: 1.9 },
      ...{ snap: "middle", refused: null },
    });
  });

  it("sans mur à portée, il est refusé", () => {
    expect(settleThing(bare, "cible", at(14, 13), free).refused).toBe("wall");
    expect(settleThing(bare, "cible", at(4, 4), free).refused).toBe("wall");
  });

  it("à côté d'une fenêtre avec l'aimant, refusé devant sans lui", () => {
    const lattice = new Lattice(
      plan([{ ...room, walls: { n: [{ at: 3, kind: "window" }] } }]),
    );
    const beside = settleThing(lattice, "cible", at(13.8, 11), free);
    expect(beside.refused).toBeNull();
    expect(beside.thing.x + objectOf("cible")!.box[3]).toBeCloseTo(13, 3);
    const front = settleThing(lattice, "cible", at(13.8, 11), precise);
    expect([front.refused, front.thing.x]).toEqual(["wall", 13.8]);
    // Au-dessus du linteau, il y a de nouveau un mur
    const above = settleThing(lattice, "fers-a-cheval", at(14, 11), {
      ...{ ...free, lift: 0.8 },
    });
    expect([above.refused, above.thing.x]).toEqual([null, 14]);
  });

  it("ne dépasse ni le haut du mur ni le sol", () => {
    const y = (lift: number) =>
      settleThing(bare, "cible", at(11.4, 11), { ...free, lift }).thing.y;
    expect([y(0.4), y(9), y(-9)]).toEqual([2, 3.11, 0.29]);
  });

  describe("à la hauteur qu'on regarde", () => {
    const high = (piece: string, look: number, lattice = bare) =>
      settleThing(lattice, piece, at(12.5, 10.6), { ...free, look }).thing;
    const middle = (piece: string, look: number) => {
      const [, low, , , top] = objectOf(piece)!.box;
      return (high(piece, look).y ?? 0) + (low + top) / 2;
    };

    it("son milieu y va, par crans de 10 cm", () => {
      for (const look of [0.9, 1.4, 2.6]) {
        expect(Math.abs(middle("cible", look) - look)).toBeLessThan(0.051);
      }
      expect(high("cible", 1.13).y! * 10).toBeCloseTo(
        Math.round(high("cible", 1.13).y! * 10),
      );
    });

    it("sa hauteur habituelle l'attire ; sans l'aimant, rien ne l'attire", () => {
      const { up = 0, box } = objectOf("cible")!;
      const usual = up + (box[1] + box[4]) / 2;
      expect(high("cible", usual + 0.1).y).toBeCloseTo(up);
      const loose = { ...precise, look: usual + 0.1 };
      const { thing } = settleThing(bare, "cible", at(12.5, 10.6), loose);
      expect(thing.y).toBeCloseTo(up + 0.1);
    });

    it("sans dépasser le sol ni le haut du mur", () => {
      const [, low, , , top] = objectOf("cible")!.box;
      expect((high("cible", 0).y ?? 0) + low).toBeCloseTo(0);
      expect(high("cible", 9).y! + top).toBeLessThanOrEqual(3.6);
    });

    it("au-dessus d'une porte, mais jamais devant", () => {
      const door = at(14, 15.4);
      const over = { ...free, look: 3 };
      const above = settleThing(bare, "fers-a-cheval", door, over);
      expect(above).toMatchObject({ refused: null, thing: { x: 14 } });
      // (trop haut pour tenir au-dessus : il se range à côté)
      const beside = settleThing(bare, "roue-fortune", at(13.2, 15.4), over);
      expect(beside.refused).toBeNull();
      expect(beside.thing.x).toBeLessThan(13 - 0.6);
    });

    it("à l'étage du dessus d'un grand hall, qui a ses propres fenêtres", () => {
      const tall = new Lattice(plan([{ ...room, tall: 2 }]));
      const { level, y } = high("cible", STOREY + 1.6, tall);
      expect(level).toBe(1);
      expect(y).toBeCloseTo(high("cible", 1.6).y!);
    });
  });

  it("une toile d'araignée va dans l'angle", () => {
    const web = (x: number, z: number) => {
      const { thing, snap } = settleThing(
        ...([bare, "toile-araignee", at(x, z), free] as const),
      );
      return [snap, thing.x, thing.z, thing.turn ?? 0];
    };
    expect(web(11, 11)).toEqual(["corner", 10.175, 10.175, 0]);
    expect(web(11, 15)).toEqual(["corner", 10.175, 15.825, 90]);
    expect(web(17, 15)).toEqual(["corner", 17.825, 15.825, 180]);
    expect(web(17, 11)).toEqual(["corner", 17.825, 10.175, 270]);
    const lost = settleThing(bare, "toile-araignee", at(14, 13), free);
    expect(lost.refused).toBe("wall");
  });

  it("un lustre pend sous le plafond, même dans un hall de deux étages", () => {
    const low = settleThing(bare, "lustre-roue", at(14.2, 13.1), free);
    expect(low).toMatchObject({
      thing: { x: 14, z: 13, y: 2.3 },
      ...{ snap: "ceiling", refused: null },
    });
    const tall = new Lattice(plan([{ ...room, tall: 2 }]));
    const high = settleThing(tall, "lustre-roue", at(14, 13), free);
    expect(high).toMatchObject({ snap: "ceiling", refused: null });
    // (entier au premier étage : on le voit d'où on le pose)
    expect(high.thing.y! + 0.9).toBeCloseTo(STOREY, 3);
    const upper = settleThing(tall, "lustre-roue", at(14, 13, 1), free);
    expect(upper).toMatchObject({
      thing: { level: 1, y: 2.3 },
      ...{ snap: "ceiling", refused: null },
    });
  });

  it("à l'air libre, une lanterne se met au mur, sinon elle est refusée", () => {
    const wall = settleThing(bare, "lanterne", at(9.4, 12.2), free);
    expect([wall.refused, wall.snap]).toEqual([null, "wall"]);
    const lost = settleThing(bare, "lanterne", at(4, 4), free);
    expect(lost.refused).toBe("wall");
  });
});

describe("sur un meuble", () => {
  const things: Thing[] = [
    { piece: "table-jeu", x: 14, z: 13 },
    { piece: "comptoir", x: 11, z: 13, turn: 90 },
  ];
  const lattice = new Lattice(plan([room], { things }));

  it("une bougie va sur la table de jeu", () => {
    const { thing, snap, refused } = settleThing(
      ...([lattice, "bougie", at(14.2, 13.1), free] as const),
    );
    expect([snap, refused]).toEqual(["top", null]);
    expect(thing).toEqual({
      ...{ piece: "bougie", x: 14.2, z: 13.1 },
      y: objectOf("table-jeu")!.table,
    });
    // Au bord, elle ne dépasse pas ; à côté, elle est par terre
    const edge = settleThing(lattice, "bougie", at(14.64, 13), free).thing;
    expect(edge.x).toBeCloseTo(14.616, 3);
    const beside = settleThing(lattice, "bougie", at(15, 12), free);
    expect([beside.snap, beside.thing.y]).toEqual(["grid", undefined]);
  });

  it("un guichet se centre sur le comptoir, dans son sens", () => {
    const { thing, snap, refused } = settleThing(
      ...([lattice, "grille-guichet", at(11.2, 12), free] as const),
    );
    expect([snap, refused, thing.turn]).toEqual(["top", null, 90]);
    expect(thing.y).toBe(1.16);
    expect(Math.abs(thing.x - 11)).toBeLessThan(0.05);
    expect(Math.abs(thing.z - 13)).toBeLessThan(0.05);
  });
});

describe("reprendre un objet", () => {
  it("retrouve de combien on l'avait monté ou descendu", () => {
    const lattice = new Lattice(GUSTAVE);
    const lift = (piece: string, by = 0) => {
      const one = GUSTAVE.things!.find((thing) => thing.piece === piece)!;
      return liftOf(lattice, by === 0 ? one : { ...one, y: one.y! + by });
    };
    expect(lift("comptoir")).toBe(0);
    expect(lift("lustre-roue")).toBe(0.05);
    expect(lift("crane-boeuf")).toBe(0.1);
    // (sur le comptoir)
    expect([lift("chat"), lift("chat", 0.08)]).toEqual([0, 0.08]);
  });

  // (200 poses en moins de 800 ms : 4 ms chacune, au pire)
  it("va vite, même sur la grande carte", { timeout: 800 }, () => {
    const lattice = new Lattice(CONCESSION);
    const pieces = ["comptoir", "lanterne", "cible", "bougie", "diligence"];
    for (let k = 0; k < 200; k++) {
      const piece = pieces[k % pieces.length]!;
      settleThing(lattice, piece, at(3 + ((k * 7) % 74), 4 + (k % 71)), free);
    }
  });
});
