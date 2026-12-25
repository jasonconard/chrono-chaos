import type { Blueprint, Choice, Hall, Thing } from "./blueprint";
import { type Fault, type Report, inspect, modesOf } from "./check";
import { housed } from "./house-list";
import { MODULES } from "./modules";
import { repair, repairAll } from "./repair";
import { SAMPLES } from "./samples";
import { place } from "./stamp";

const room = (
  x: number,
  z: number,
  w: number,
  d: number,
  more: Partial<Hall> = {},
): Hall => ({ x, z, w, d, dress: "saloon", ...more });
const plan = (
  halls: readonly Hall[] = [],
  more: Partial<Blueprint> = {},
): Blueprint => ({
  ...{ version: 1, name: "essai", halls, spawns: [], arms: [] },
  ground: { x: 0, z: 0, w: 20, d: 20 },
  ...more,
});
const kinds = ({ faults }: Report) => faults.map(({ kind }) => kind);
/** Seulement ce qui ne va pas dans le bâti */
const built = (from: Blueprint) =>
  inspect(from).faults.filter(({ kind }) =>
    ["lonely", "cramped", "lost"].includes(kind),
  );
const EVERY = [
  ...["solo", "teams", "survival", "countdown", "hourglass", "zones"],
  ...["virus", "heist", "colossus", "escort", "horde"],
].sort();

describe("contrôler une carte", () => {
  it("compte ce qui manque à un terrain nu, puis répare un à un", () => {
    let now = plan();
    const first = inspect(now);
    expect(kinds(first).sort()).toEqual([
      ...["areas", "arms", "bases", "kits", "spawns"],
    ]);
    const lack = (kind: Fault["kind"]) =>
      first.faults.find((fault) => fault.kind === kind);
    expect(lack("spawns")).toMatchObject({ have: 0, want: 8, blocks: [] });
    expect(lack("arms")).toMatchObject({ have: 0, want: 4, at: null });
    expect(lack("kits")).toMatchObject({ have: 0, want: 2 });
    expect(lack("areas")).toMatchObject({
      ...{ have: 0, want: 3, blocks: ["hourglass", "zones"] },
    });
    expect(lack("bases")).toMatchObject({ want: 2, blocks: ["heist"] });
    expect(first.modes).not.toContain("zones");
    expect(first.modes).toContain("solo");
    for (let left = 5; left > 0; left--) {
      const { faults } = inspect(now);
      expect(faults).toHaveLength(left);
      now = repair(now, faults[0]!);
    }
    const last = inspect(now);
    expect(last.faults).toEqual([]);
    expect([...last.modes].sort()).toEqual(EVERY);
  });

  it("dit ce que permet une carte, sans calculer de chemin", () => {
    const area = { x: 5, z: 5, rank: 0 } as const;
    expect(modesOf(plan())).not.toContain("hourglass");
    const one = plan([], { areas: [area] });
    expect(modesOf(one)).toContain("hourglass");
    expect(modesOf(one)).not.toContain("zones");
    // (sans la zone A, le sablier n'a pas de place)
    const other = plan([], { areas: [{ ...area, rank: 1 }] });
    expect(modesOf(other)).not.toContain("hourglass");
    const base = plan([], { bases: [{ x: 5, z: 5, camp: 0 }] });
    expect(modesOf(base)).not.toContain("heist");
    expect(modesOf(plan([], { ground: undefined }))).toEqual([]);
  });

  it("n'en demande pas trop à une petite carte", () => {
    const only = plan([room(0, 0, 5, 5)], { ground: undefined });
    const fault = inspect(only).faults.find(({ kind }) => kind === "spawns");
    expect(fault).toMatchObject({ have: 0 });
    const { want } = fault as { want: number };
    expect(want).toBeGreaterThanOrEqual(4);
    expect(want).toBeLessThan(8);
    expect(inspect(repairAll(only)).faults).toEqual([]);
  });

  it("montre huit choses au plus, sans cacher ce qui bloque un mode", () => {
    const closed = Array.from({ length: 12 }, (_, k) =>
      room(1 + 3 * (k % 6), k < 6 ? 2 : 12, 2, 4),
    );
    const report = inspect(plan(closed));
    expect(report.faults).toHaveLength(8);
    expect(kinds(report)).toContain("lonely");
    expect(kinds(report)).toContain("areas");
    expect(kinds(report)).toContain("bases");
  });

  it("ne trouve rien à redire aux trois modèles", () => {
    for (const [id, sample] of Object.entries(SAMPLES)) {
      expect(built(sample), id).toEqual([]);
      const full = repairAll(sample);
      expect(inspect(full).faults, id).toEqual([]);
      expect([...modesOf(full)].sort(), id).toEqual(EVERY);
      // (rien de ce qui était posé n'a bougé)
      expect(full.halls).toEqual(sample.halls);
      expect(full.things).toEqual(sample.things);
      expect(full.spawns.slice(0, sample.spawns.length)).toEqual(sample.spawns);
    }
  });
});

describe("une salle où l'on n'entre pas", () => {
  /** Signalée, puis réparée d'un coup */
  const fixed = (from: Blueprint, hall: number) => {
    const { faults } = inspect(from);
    const fault = faults.find(
      (one) => one.kind === "lonely" && one.hall === hall,
    );
    expect(fault, JSON.stringify(faults)).toBeDefined();
    const after = repair(from, fault!);
    expect(built(after)).toEqual([]);
    return after;
  };

  it("s'ouvre dehors", () => {
    const from = plan([room(5, 5, 6, 6)]);
    const { at } = built(from)[0]!;
    expect(at).toEqual({ x: 8, z: 8 });
    const { halls, flights } = fixed(from, 0);
    expect(JSON.stringify(halls[0]!.walls)).toContain("door");
    expect(flights ?? []).toEqual([]);
  });

  it("s'ouvre plutôt sur sa voisine, qui l'avait murée", () => {
    const from = plan([
      room(2, 5, 6, 6, { walls: { s: "door", e: "wall" } }),
      room(8, 5, 6, 6, { walls: { w: "wall" } }),
    ]);
    const { halls } = fixed(from, 1);
    expect(JSON.stringify(halls[1]!.walls)).toMatch(/"w":\[.*door/);
  });

  it("ne perce pas derrière un meuble", () => {
    const from = plan([room(5, 5, 6, 3)], {
      things: [
        { piece: "comptoir", x: 8, z: 7.4 },
        { piece: "comptoir", x: 8, z: 8.6 },
      ],
    });
    fixed(from, 0);
  });

  it("retire ce qui bouche sa porte", () => {
    const from = plan([room(5, 5, 6, 6, { walls: { s: "door" } })], {
      things: [
        { piece: "comptoir", x: 8, z: 10.3 },
        { piece: "chat", x: 8, z: 10.3, y: 1.24 },
        { piece: "tonneau", x: 6, z: 6 },
      ],
    });
    const { things, halls } = fixed(from, 0);
    // (le chat était sur le comptoir)
    expect(things!.map(({ piece }) => piece)).toEqual(["tonneau"]);
    expect(halls).toEqual(from.halls);
  });

  it("reçoit un escalier, à la cave comme à l'étage", () => {
    const cellar = plan([room(4, 4, 10, 6, { level: -1, dress: "cellar" })]);
    expect(fixed(cellar, 0).flights).toHaveLength(1);
    const loft = plan([
      room(4, 4, 10, 8, { walls: { s: "door" } }),
      room(4, 4, 10, 8, { level: 1 }),
    ]);
    expect(fixed(loft, 1).flights).toHaveLength(1);
  });

  it("passe par une autre salle fermée s'il le faut", () => {
    // (la petite est au milieu de la cave, sous terre)
    const from = plan([
      room(3, 3, 10, 6, { level: -1, dress: "cellar" }),
      room(13, 3, 4, 4, {
        ...{ level: -1, dress: "cellar" },
        walls: { w: "wall" },
      }),
    ]);
    const { flights, halls } = fixed(from, 1);
    expect(flights).toHaveLength(1);
    expect(JSON.stringify(halls[1]!.walls)).toContain("door");
  });

  it("reste comme elle est quand rien ne tient", () => {
    // (une cave trop courte pour un escalier)
    const from = plan([room(4, 4, 4, 4, { level: -1, dress: "cellar" })]);
    const fault = inspect(from).faults.find(({ kind }) => kind === "lonely")!;
    expect(repair(from, fault)).toBe(from);
    expect(kinds(inspect(repairAll(from)))).toEqual(["lonely"]);
  });
});

describe("une salle encombrée", () => {
  it("se dégage : un comptoir en travers d'un couloir", () => {
    const things: Thing[] = [
      { piece: "comptoir", x: 8, z: 6, turn: 90 },
      { piece: "chat", x: 8, z: 6, y: 1.24 },
      { piece: "tonneau", x: 2, z: 2 },
    ];
    // (une seule porte, à l'ouest)
    const from = plan([room(5, 5, 9, 2, { walls: { w: "door" } })], { things });
    const [fault] = built(from);
    expect(fault).toMatchObject({ kind: "cramped", hall: 0 });
    expect(fault!.at).toEqual({ x: 9.5, z: 6 });
    const after = repair(from, fault!);
    expect(built(after)).toEqual([]);
    expect(after.things!.map(({ piece }) => piece)).toEqual(["tonneau"]);
  });

  it("n'est pas une petite salle meublée", () => {
    const from = plan([room(5, 5, 4, 4, { walls: { s: "door" } })], {
      things: [
        { piece: "lit", x: 6, z: 6.4 },
        { piece: "armoire", x: 8.4, z: 6, turn: 180 },
      ],
    });
    expect(built(from)).toEqual([]);
  });
});

describe("un point où l'on n'arrive pas", () => {
  const cellar = room(4, 4, 4, 4, { level: -1, dress: "cellar" });

  it("se déplace au plus près", () => {
    const from = plan([cellar], {
      spawns: [
        { x: 15, z: 15 },
        { x: 6, z: 6, level: -1 },
      ],
    });
    const fault = built(from).find(({ kind }) => kind === "lost");
    const pick: Choice = { kind: "spawn", at: 1 };
    expect(fault).toMatchObject({ pick, at: { x: 6, z: 6, level: -1 } });
    const after = repair(from, fault!);
    expect(after.spawns[0]).toEqual(from.spawns[0]);
    const { x, z, level = 0 } = after.spawns[1]!;
    expect(level).toBe(0);
    expect(Math.hypot(x - 6, z - 6)).toBeLessThan(1.5);
    expect(built(after).map(({ kind }) => kind)).toEqual(["lonely"]);
  });

  it("ne concerne pas un point le long de la clôture", () => {
    const from = plan([], {
      spawns: [
        { x: 1, z: 10 },
        { x: 19, z: 19 },
      ],
      arms: [{ x: 0.75, z: 0.75, slot: 2 }],
    });
    expect(built(from)).toEqual([]);
  });

  it("concerne un départ dans un meuble, même si l'on passe à côté", () => {
    const from = plan([], {
      things: [{ piece: "tonneau", x: 10, z: 10 }],
      spawns: [{ x: 10, z: 10 }],
    });
    const [fault] = built(from);
    expect(fault).toMatchObject({ pick: { kind: "spawn", at: 0 } });
    expect(built(repair(from, fault!))).toEqual([]);
  });

  it("vaut pour un soin sous un comptoir, pas pour une arme à côté", () => {
    const things = [14, 14.8, 15.6, 16.4].map((z) => ({
      ...{ piece: "comptoir", x: 10, z },
    }));
    const from = plan([], {
      things,
      arms: [{ x: 10, z: 17.4, slot: 2 }],
      kits: [{ x: 10, z: 15.2, gives: "health" }],
    });
    const faults = built(from);
    expect(faults).toHaveLength(1);
    expect(faults[0]).toMatchObject({ pick: { kind: "kit", at: 0 } });
    const after = repair(from, faults[0]!);
    expect(built(after)).toEqual([]);
    expect(after.kits![0]).toMatchObject({ gives: "health" });
  });
});

describe("les places que « Réparer » choisit", () => {
  const { grande, moyenne } = SAMPLES;
  const far = (a: { x: number; z: number }, b: { x: number; z: number }) =>
    Math.hypot(a.x - b.x, a.z - b.z);

  it("met A au centre, et B et C loin d'elle et l'une de l'autre", () => {
    for (const from of [plan(), moyenne, grande]) {
      const { areas, ground } = repair(from, {
        ...{ kind: "areas", have: 0, want: 3 },
      });
      const [a, b, c] = [...areas!].sort((one, two) => one.rank - two.rank);
      const { w, d } = ground!;
      const size = Math.min(w, d);
      expect(far(a!, { x: w / 2, z: d / 2 })).toBeLessThan(size / 3);
      expect(far(a!, b!)).toBeGreaterThan(size / 3);
      expect(far(a!, c!)).toBeGreaterThan(size / 3);
      expect(far(b!, c!)).toBeGreaterThan(size / 2);
    }
  });

  it("met les bases aux deux bouts, à la même distance des départs", () => {
    for (const from of [moyenne, grande]) {
      const { bases, spawns, ground } = repair(from, {
        ...{ kind: "bases", have: 0, want: 2 },
      });
      const [one, two] = bases!;
      expect([one!.camp, two!.camp]).toEqual([0, 1]);
      const { w, d } = ground!;
      expect(far(one!, two!)).toBeGreaterThan(Math.min(w, d) * 0.7);
      // (les départs de chaque camp : les plus proches de sa base)
      const mean = (base: typeof one, other: typeof one) => {
        const mine = [...spawns]
          .sort(
            (a, b) =>
              far(a, base!) - far(a, other!) - far(b, base!) + far(b, other!),
          )
          .slice(0, Math.ceil(spawns.length / 2));
        const sum = mine.reduce((total, spot) => total + far(spot, base!), 0);
        return sum / mine.length;
      };
      expect(Math.abs(mean(one, two) - mean(two, one))).toBeLessThan(4);
    }
  });

  it("garde ce qui est posé, et complète autour", () => {
    const mine = { x: 3, z: 3, rank: 1 } as const;
    const { areas } = repair(plan([], { areas: [mine] }), {
      ...{ kind: "areas", have: 1, want: 3 },
    });
    expect(areas![0]).toEqual(mine);
    expect(areas!.map(({ rank }) => rank).sort()).toEqual([0, 1, 2]);
    const base = { x: 2, z: 2, camp: 1 } as const;
    const { bases } = repair(plan([], { bases: [base] }), {
      ...{ kind: "bases", have: 1, want: 2 },
    });
    expect(bases![0]).toEqual(base);
    expect(bases![1]!.camp).toBe(0);
    expect(far(bases![1]!, base)).toBeGreaterThan(15);
  });

  it("répare une carte faite des huit modules", () => {
    let from = plan([], { ground: { x: 0, z: 0, w: 40, d: 30 } });
    const spots: Readonly<Record<string, readonly [number, number]>> = {
      ...{ petite: [2, 2], grande: [8, 2], couloir: [2, 12] },
      ...{ angle: [12, 12], hall: [20, 2], cour: [30, 12], cave: [30, 2] },
    };
    for (const { id, stamp, sunk } of MODULES) {
      const [x, z] = spots[id] ?? [];
      if (x !== undefined && z !== undefined) {
        const done = place(from, stamp, { x, z, level: sunk ? -1 : 0 });
        from = (done as { plan: Blueprint }).plan;
      }
    }
    const full = repairAll(from);
    expect(inspect(full).faults).toEqual([]);
    expect([...inspect(full).modes].sort()).toEqual(EVERY);
  });
});

describe("une porte au bord du vide", () => {
  /** Une salle à `gap` mètres du bord sud, et sa porte de ce côté-là */
  const edge = (gap: number, more: Partial<Blueprint> = {}): Blueprint =>
    plan([room(6, 14 - gap, 6, 6, { walls: { s: "door", n: "door" } })], {
      edges: { s: "void" },
      ...more,
    });
  const ledges = (from: Blueprint) =>
    inspect(from).faults.filter(({ kind }) => kind === "ledge");

  it("est signalée, et plus dès que le bord est une clôture", () => {
    // (la porte est au milieu du côté sud, deux cases de large)
    expect(ledges(edge(1))).toEqual([
      {
        ...{ kind: "ledge", pick: { kind: "hall", at: 0 } },
        ...{ blocks: [], at: { x: 9, z: 19 } },
      },
    ]);
    for (const rim of ["fence", "wall", "rocks"] as const) {
      expect(ledges(edge(1, { edges: { s: rim } }))).toEqual([]);
    }
    expect(ledges(edge(1, { edges: { n: "void" } }))).toEqual([]);
    expect(ledges(edge(1, { edges: undefined }))).toEqual([]);
  });

  it("ne l'est plus à deux mètres, sauf si elle ouvre le long du bord", () => {
    expect(ledges(edge(2))).toEqual([]);
    const beside = (at: number) =>
      edge(6, {
        halls: [
          room(0, 4, 6, 6, { walls: { s: [{ at, kind: "arch" }] } }),
          room(10, 4, 6, 6, { walls: { s: "window", n: "door" } }),
        ],
        edges: { w: "void" },
      });
    expect(ledges(beside(0))).toMatchObject([{ at: { x: 1, z: 10 } }]);
    expect(ledges(beside(2))).toEqual([]);
  });

  it("ne compte pas derrière un porche : au bord, il a toujours sa balustrade", () => {
    const porch = (s: "none" | "rail") =>
      edge(0, {
        halls: [
          room(6, 13, 6, 6, { walls: { s: "door" } }),
          room(6, 19, 6, 1, {
            ...{ dress: "porch", top: "flat" },
            walls: { s, w: "rail", e: "rail" },
          }),
        ],
      });
    expect(ledges(porch("none"))).toEqual([]);
    expect(ledges(porch("rail"))).toEqual([]);
  });

  it("montre le bâtiment dont la porte donne dans le vide", () => {
    const forge = (z: number, turn?: 1 | 2 | 3): Blueprint =>
      plan([], {
        ground: { x: 0, z: 0, w: 40, d: 40 },
        houses: [{ id: "sheriff", x: 10, z, ...(turn ? { turn } : {}) }],
        edges: { n: "void", s: "void" },
      });
    const { rect } = housed(forge(0).houses![0]!);
    const down = 40 - rect.d;
    // (dans un sens ou dans l'autre, une de ses façades regarde le vide)
    const found = [forge(0), forge(down)].flatMap(ledges);
    expect(found.length).toBeGreaterThan(0);
    for (const one of found) {
      expect(one).toMatchObject({ pick: { kind: "house", at: 0 } });
    }
    expect(ledges(forge(12))).toEqual([]);
    const fenced = { edges: { n: "fence", s: "fence" } } as const;
    expect(ledges({ ...forge(0), ...fenced })).toEqual([]);
    expect(ledges({ ...forge(down), ...fenced })).toEqual([]);
  });

  it("ne se répare pas toute seule", () => {
    const from = edge(1);
    expect(repair(from, ledges(from)[0]!)).toBe(from);
    const done = repairAll(from);
    expect(kinds(inspect(done))).toEqual(["ledge"]);
    expect(done.edges).toEqual(from.edges);
    expect(done.halls[0]).toEqual(from.halls[0]);
  });
});
