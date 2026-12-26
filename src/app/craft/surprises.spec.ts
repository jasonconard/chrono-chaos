import { type Blueprint, CLEAR, HALF, type Hall } from "./blueprint";
import { buildRoom, shiftOf } from "./build-room";
import { Lattice } from "./lattice";
import { chamberAt } from "./surprises";
import { DESK, HUNG } from "./works";

/** Une pièce de 6 × 5 m, une porte au sud et une fenêtre à l'est, au milieu d'un champ */
const cell: Hall = {
  ...{ x: 4, z: 4, w: 6, d: 5, dress: "saloon" },
  walls: { s: [{ at: 2, kind: "door" }], e: [{ at: 1, kind: "window" }] },
};
const mapOf = (more: Partial<Blueprint>, hall: Hall = cell): Blueprint => ({
  ...{ version: 1, name: "Essai", ground: { x: 0, z: 0, w: 20, d: 20 } },
  ...{ halls: [hall], spawns: [{ x: 1, z: 1 }], arms: [] },
  ...more,
});
/** Au mur du nord, il regarde le sud */
const pulley = { x: 6.5, z: 4 + HALF, to: "s" } as const;
const local = (plan: Blueprint) => {
  const lattice = new Lattice(plan);
  const [dx, dz] = shiftOf(lattice);
  return { room: buildRoom(plan, lattice), dx, dz };
};

describe("les surprises posées dans une carte", () => {
  it("le plafond piégé remplit sa pièce, une grille à chaque passage", () => {
    const { room, dx, dz } = local(
      mapOf({ gadgets: [{ id: 1, kind: "ceiling", ...pulley }] }),
    );
    const { min, max, gates, out, pulley: wheel } = room.trap!;
    expect(min).toEqual([4 + HALF + dx, 0, 4 + HALF + dz]);
    expect(max).toEqual([10 - HALF + dx, CLEAR, 9 - HALF + dz]);
    expect(gates).toHaveLength(1);
    expect(gates[0]).toMatchObject({ x: 7 + dx, y: 0, z: 9 + dz, along: "x" });
    expect(wheel).toMatchObject({ x: 6.5 + dx, y: 1.5, z: 4 + HALF + dz });
    expect(out).toBeUndefined();
  });

  it("sans fil, l'arme de la pièce le déclenche ; avec un fil, non", () => {
    const arms = [
      { x: 15, z: 15, slot: 2 },
      { x: 7, z: 6, slot: 3 },
    ] as const;
    const gadgets = [
      { id: 1, kind: "ceiling", ...pulley },
      { id: 2, kind: "plate", x: 8, z: 7 },
    ] as const;
    const free = local(mapOf({ arms, gadgets })).room;
    expect(free.pickups[free.trap!.pickup]).toMatchObject({ y: 0 });
    expect(free.trap!.pickup).toBe(1);
    const wired = local(
      mapOf({ arms, gadgets, wires: [{ from: 2, to: 1 }] }),
    ).room;
    expect(wired.trap!.pickup).toBe(-1);
    expect(wired.works!.trap).toEqual([0]);
  });

  it("il lui faut une pièce fermée, d'un étage, et sans escalier", () => {
    const at = (hall: Partial<Hall>, more: Partial<Blueprint> = {}) =>
      chamberAt(new Lattice(mapOf(more, { ...cell, ...hall })), pulley);
    expect(at({})).not.toBeNull();
    expect(at({ walls: { s: "none" } })).toBeNull();
    expect(at({ top: "open" })).toBeNull();
    expect(at({ tall: 2 })).toBeNull();
    expect(
      at({ top: "terrace" }, { flights: [{ x: 4, z: 7, to: "e" }] }),
    ).toBeNull();
    // (dehors)
    const lattice = new Lattice(mapOf({}));
    expect(chamberAt(lattice, { x: 15, z: 15 })).toBeNull();
  });

  it("le lustre pend au plafond, plus haut dans un grand hall", () => {
    const gadgets = [{ id: 1, kind: "lustre", x: 7, z: 6.5 }] as const;
    const low = local(mapOf({ gadgets }));
    const [dx, dz] = [low.dx, low.dz];
    expect(low.room.chandelier).toMatchObject({
      ...{ x: 7 + dx, z: 6.5 + dz, floor: 0, top: CLEAR },
    });
    const { hung, chain = 0 } = low.room.chandelier!;
    // (on passe dessous debout, et il reste de quoi viser la chaîne)
    expect(hung).toBeGreaterThan(2);
    expect(CLEAR - hung - chain).toBeGreaterThan(0.5);
    const high = local(mapOf({ gadgets }, { ...cell, tall: 2 }));
    expect(high.room.chandelier!.hung).toBeGreaterThan(3.5);
    // (à ciel ouvert, rien où l'accrocher)
    const none = local(mapOf({ gadgets }, { ...cell, top: "open" }));
    expect(none.room.chandelier).toBeUndefined();
  });

  it("la tourelle a son pied, un vrai bloc, et sa place derrière", () => {
    const { room, dx, dz } = local(
      mapOf({
        gadgets: [
          { id: 1, kind: "turret", x: 15, z: 15, to: "e" },
          { id: 2, kind: "button", x: 6, z: 4 - HALF, to: "n" },
        ],
        wires: [{ from: 2, to: 1 }],
      }),
    );
    const { x, y, z, yaw, gun } = room.turret!;
    expect([x - dx, y, z - dz]).toEqual([14.45, 0, 15]);
    expect(yaw).toBeCloseTo(-Math.PI / 2);
    expect(gun[0] - dx).toBeCloseTo(15.55);
    const foot = room.blocks.filter(
      ({ min, max }) =>
        min[0] < gun[0] &&
        max[0] > gun[0] &&
        min[2] < gun[2] &&
        max[2] > gun[2],
    );
    expect(foot.some(({ max }) => max[1] > 0.6 && max[1] < gun[1])).toBe(true);
    expect(room.works!.turret).toEqual([0]);
  });
});

describe("l'ordinateur et ses caméras dans une carte", () => {
  const desk = { id: 1, kind: "computer", ...pulley } as const;
  const cams = [
    { id: 2, kind: "camera", x: 4 + HALF, z: 6, to: "e" },
    { id: 3, kind: "camera", x: 8, z: 4 - HALF, to: "n" },
  ] as const;

  it("la place est devant le bureau, tournée vers le mur", () => {
    const { room, dx, dz } = local(mapOf({ gadgets: [desk, ...cams] }));
    const { screens, cameras } = room.works!;
    const [screen] = screens!;
    expect(screen!.x - dx).toBeCloseTo(6.5);
    expect(screen!.z - dz).toBeCloseTo(4 + HALF + DESK.seat);
    // (vers le nord)
    expect(Math.cos(screen!.yaw)).toBeCloseTo(1);
    expect(screen!.cams).toEqual([]);
    expect(cameras).toHaveLength(2);
    expect(cameras![1]).toMatchObject({ x: 8 + dx, y: HUNG.camera, yaw: 0 });
    // Le bureau est un vrai meuble : on s'y cogne, et la place reste libre
    const solid = (z: number) =>
      room.blocks.some(
        ({ min, max }) =>
          min[0] < 6.5 + dx &&
          max[0] > 6.5 + dx &&
          min[2] < z + dz &&
          max[2] > z + dz &&
          max[1] > 0.5 &&
          min[1] < 0.5,
      );
    expect(solid(4.5)).toBe(true);
    expect(solid(4 + HALF + DESK.seat)).toBe(false);
  });

  it("ses fils choisissent ses caméras, et leur ordre", () => {
    const { room } = local(
      mapOf({
        gadgets: [desk, ...cams],
        wires: [
          { from: 1, to: 3 },
          { from: 1, to: 2 },
        ],
      }),
    );
    expect(room.works!.screens![0]!.cams).toEqual([1, 0]);
  });
});
