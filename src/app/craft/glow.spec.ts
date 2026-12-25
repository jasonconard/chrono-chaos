import { type Blueprint, type Hall, STOREY, type Thing } from "./blueprint";
import { shiftOf } from "./build-room";
import { landOf } from "./cliffs";
import { glowOf } from "./glow";
import { readKit } from "./kit";
import { kitOnDisk } from "./kit-on-disk";
import { Lattice } from "./lattice";
import { modelOf } from "./model";
import { placePieces } from "./place-pieces";
import { SAMPLES } from "./samples";
import { weld } from "./weld";

const kit = readKit(kitOnDisk());
const lamp = (x: number, z: number, more: Partial<Thing> = {}): Thing => ({
  ...{ piece: "lanterne", x, z, y: 2.6 },
  ...more,
});

/** La lumière du sol autour d'un point de la carte ; ou, au pied des murs, de ceux qui regardent au sud */
function lit(plan: Partial<Blueprint> & Pick<Blueprint, "halls">) {
  const lattice = new Lattice({
    ...{ version: 1, name: "Essai", spawns: [], arms: [] },
    ...{ ground: { x: 0, z: 0, w: 30, d: 20 } },
    ...plan,
  });
  const { ground, rock } = landOf(lattice);
  const land = rock ? [ground, rock] : [ground];
  const zones = [...weld(placePieces(lattice), kit), ...land];
  const glow = glowOf(zones, lattice);
  const [dx, dz] = shiftOf(lattice);
  return (x: number, z: number, level = 0, walls = false): number => {
    let most = -1;
    zones.forEach(({ count, places, normals }, at) => {
      for (let i = 0; i < count; i++) {
        const up = places[3 * i + 1]! - level * STOREY;
        const near =
          Math.abs(places[3 * i]! - dx - x) < 0.6 &&
          Math.abs(places[3 * i + 2]! - dz - z) < 0.6 &&
          (walls ? up > 0.1 && up < 1.2 : Math.abs(up) < 0.1);
        if (near && normals[4 * i + (walls ? 2 : 1)]! > 100) {
          most = Math.max(most, glow[at]![3 * i]!);
        }
      }
    });
    expect(most).toBeGreaterThanOrEqual(0);
    return most;
  };
}

const LEFT: Hall = { x: 4, z: 4, w: 6, d: 6, dress: "saloon" };
const RIGHT: Hall = { ...LEFT, x: 10, walls: { w: "wall" } };

describe("la lumière de la maquette", () => {
  it("éclaire le fond d'une fosse et le dessus d'une butte", () => {
    const light = lit({
      halls: [LEFT],
      mounds: [
        { x: 14, z: 4, w: 6, d: 6, high: -3 },
        { x: 22, z: 4, w: 6, d: 6, high: 3 },
      ],
      things: [lamp(17, 7, { y: -1 }), lamp(25, 7, { y: 5 })],
    });
    expect(light(17, 7, -3 / STOREY)).toBeGreaterThan(60);
    expect(light(25, 7, 3 / STOREY)).toBeGreaterThan(60);
  });

  it("rend trois octets par sommet, tous éteints sans lampe", () => {
    const lattice = new Lattice({
      ...{ version: 1, name: "Essai", spawns: [], arms: [], halls: [LEFT] },
    });
    const zones = weld(placePieces(lattice), kit);
    const glow = glowOf(zones, lattice);
    expect(glow.map(({ length }) => length)).toEqual(
      zones.map(({ count }) => 3 * count),
    );
    expect(glow.every((one) => one.every((v) => v === 0))).toBe(true);
  });

  it("éclaire la salle de la lampe, pas celle derrière le mur", () => {
    const at = lit({ halls: [LEFT, RIGHT], things: [lamp(8, 7)] });
    expect(at(8, 7)).toBeGreaterThan(100);
    expect(at(5, 7)).toBeGreaterThan(20);
    // (à 3 m de la lampe, comme le coin d'avant, mais de l'autre côté)
    expect(at(11.5, 7)).toBe(0);
    // Dehors, au pied du mur
    expect(at(8, 3)).toBe(0);
  });

  it("déborde un peu par une ouverture, sans aller au fond", () => {
    const door: Hall = { ...RIGHT, walls: { w: [{ at: 2, kind: "arch" }] } };
    const at = lit({ halls: [LEFT, door], things: [lamp(8, 7)] });
    expect(at(11, 7)).toBeGreaterThan(15);
    expect(at(11, 7)).toBeLessThan(at(8, 7) * 0.7);
    expect(at(14.5, 7)).toBe(0);
  });

  it("ne traverse pas un plancher, mais remplit un grand hall", () => {
    const above: Hall = { ...LEFT, level: 1 };
    const floors = lit({ halls: [LEFT, above], things: [lamp(7, 7)] });
    expect(floors(7, 7)).toBeGreaterThan(100);
    expect(floors(7, 7, 1)).toBe(0);
    const chandelier = lamp(7, 7, { piece: "lustre-roue", y: 4.4 });
    const hall = lit({ halls: [{ ...LEFT, tall: 2 }], things: [chandelier] });
    expect(hall(7, 7)).toBeGreaterThan(60);
  });

  it("éclaire la rue sans entrer dans les murs", () => {
    const at = lit({ halls: [LEFT], things: [lamp(11, 7, { y: 2 })] });
    expect(at(12, 7)).toBeGreaterThan(100);
    expect(at(9, 7)).toBe(0);
  });

  it("ne contourne pas la terrasse d'un porche pour l'éclairer d'en haut", () => {
    const porch: Hall = {
      ...{ x: 4, z: 10, w: 6, d: 3, dress: "porch", top: "terrace" },
      ...{ rim: "rail", walls: { s: "none", w: "none", e: "none" } },
    };
    const halls = [LEFT, { ...LEFT, level: 1 }, porch];
    const at = lit({ halls, things: [lamp(7, 11.5)] });
    expect(at(7, 11.5)).toBeGreaterThan(100);
    // (la rue devant, elle, est éclairée)
    expect(at(7, 14)).toBeGreaterThan(40);
    expect(at(5.3, 10.2, 0, true)).toBeGreaterThan(50);
    expect(at(5.3, 10.2, 1, true)).toBe(0);
  });

  it("va avec chaque maillage de la maquette, terrain compris", () => {
    const model = modelOf(SAMPLES.moyenne, kit, { level: 0, roofs: false });
    const all = [...model.zones, ...(model.ground ? [model.ground] : [])];
    expect(model.glow!.map(({ length }) => length)).toEqual(
      all.map(({ count }) => 3 * count),
    );
    expect(model.glow!.some((one) => one.some((v) => v > 150))).toBe(true);
  });

  it("éteint les lampes d'une salle de plateau qu'on ne montre pas", () => {
    const brightest = (thing: Thing, level: number) => {
      const plan: Blueprint = {
        ...{ version: 1, name: "Plateau", spawns: [], arms: [] },
        ground: { x: 0, z: 0, w: 24, d: 24 },
        mounds: [{ x: 4, z: 4, w: 16, d: 16, high: STOREY }],
        halls: [{ ...LEFT, x: 8, z: 8, level: 1 }],
        things: [thing],
      };
      const { glow, zones } = modelOf(plan, kit, { level, roofs: false });
      return glow!
        .slice(zones.length)
        .reduce((most, one) => one.reduce((a, b) => Math.max(a, b), most), 0);
    };
    const inside = lamp(11, 9, { level: 1 });
    expect(brightest(inside, 0)).toBe(0);
    // (dehors, sur le plateau, elle se voit, et son sol aussi)
    expect(brightest(lamp(6, 6, { level: 1 }), 0)).toBeGreaterThan(100);
  });

  it("dit l'heure de la carte, et le soir sans réglage", () => {
    const shown = { level: 0, roofs: false };
    const night = { ...SAMPLES.petite, mood: { hour: "night" } } as const;
    expect(modelOf(SAMPLES.petite, kit, shown).hour).toBe("dusk");
    expect(modelOf(night, kit, shown).hour).toBe("night");
  });

  it("reste dans un bâtiment, sauf par ses portes", () => {
    const houses = [{ id: "saloon", x: 8, z: 4 }] as const;
    const down = lit({ halls: [], houses, things: [lamp(14, 9)] });
    expect(down(14, 9)).toBeGreaterThan(100);
    expect(down(11, 9)).toBeGreaterThan(10);
    // Derrière le mur du fond ; devant la porte de la rue, un peu
    expect(down(12, 5)).toBe(0);
    expect(down(14.5, 14)).toBeGreaterThan(0);
    expect(down(14.5, 14)).toBeLessThan(down(14, 9) / 2);
    // Une lampe de l'étage n'éclaire pas la salle du bas
    const up = lit({ halls: [], houses, things: [lamp(18, 11, { level: 1 })] });
    expect(up(18, 11)).toBe(0);
  });
});
