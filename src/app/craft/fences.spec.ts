import { type MoveInput, createPlayer, stepPlayer } from "../sim/player";
import { castRay } from "../sim/ray";
import type { Block } from "../sim/room";
import type { Blueprint, Fence } from "./blueprint";
import { buildRoom, shiftOf } from "./build-room";
import { fenceParts, metresOf } from "./fences";
import { readKit } from "./kit";
import { kitOnDisk } from "./kit-on-disk";
import { Lattice } from "./lattice";
import { placeCut, placePieces } from "./place-pieces";
import { reliefOf } from "./relief";
import { partsOf } from "./rim-pieces";
import { weld } from "./weld";

const kit = readKit(kitOnDisk());
const plan = (fences: Fence[], more: Partial<Blueprint> = {}): Blueprint => ({
  ...{ version: 1, name: "Enclos", halls: [], spawns: [], arms: [], fences },
  ...{ ground: { x: 0, z: 0, w: 30, d: 20 }, ...more },
});
/** Une rampe de 3 m sur 8, vers l'est */
const slope: Partial<Blueprint> = {
  mounds: [{ x: 16, z: 4, w: 8, d: 8, high: 3 }],
  ramps: [{ x: 8, z: 6, w: 8, d: 4, to: "e" }],
};
const across: Fence = { x: 6, z: 8, along: "x", long: 13 };
const open = (plan: Blueprint) =>
  buildRoom(plan).blocks.filter(({ open }) => open);
const named = (plan: Blueprint) =>
  placePieces(new Lattice(plan)).filter(({ piece }) =>
    piece.startsWith("cloture-"),
  );

describe("en ville, une grille de fer", () => {
  const city = { mood: { horizon: "avenue" } } as const;
  const names = (from: Blueprint) => [
    ...new Set(placePieces(new Lattice(from)).map(({ piece }) => piece)),
  ];

  it("remplace la clôture de ranch, au bord comme dans la carte", () => {
    const seen = names(plan([across], city));
    expect(seen).toContain("grille");
    expect(seen).toContain("grille-poteau");
    expect(seen).toContain("grille-lisses:0");
    expect(seen.filter((one) => one.startsWith("cloture"))).toEqual([]);
    expect(names(plan([across]))).toContain("cloture");
  });

  it("tient dans son mètre, ne pèse pas plus, et suit la pente", () => {
    const [whole] = partsOf(kit, "grille")!;
    const wood = kit.get("cloture")![0]!;
    expect(whole!.slot).toBe("iron");
    expect(whole!.index.length).toBeLessThanOrEqual(1.5 * wood.index.length);
    const reach = (name: string, axis: number) => {
      const { places } = partsOf(kit, name)![0]!;
      const all = [...places].filter((_, k) => k % 3 === axis);
      return [Math.min(...all), Math.max(...all)] as const;
    };
    expect(reach("grille", 0)[1]).toBeCloseTo(1);
    expect(reach("grille", 1)[1]).toBeLessThan(1.3);
    expect(reach("grille-lisses:100", 1)[1]).toBeGreaterThan(1.9);
    expect(reach("grille-poteau", 0)[1]).toBeLessThan(0.1);
  });
});

describe("une clôture posée", () => {
  it("fait un poteau par mètre, et un seul là où deux se rejoignent", () => {
    const corner: Fence[] = [
      { x: 4, z: 4, along: "x", long: 5 },
      { x: 4, z: 4, along: "z", long: 3 },
      { x: 9, z: 4, along: "x", long: 2 },
    ];
    const pieces = named(plan(corner));
    const count = (name: string) =>
      pieces.filter(({ piece }) => piece === name).length;
    expect(count("cloture-poteau")).toBe(8 + 3);
    expect(count("cloture-lisses:0")).toBe(5 + 3 + 2);
    // Elle ressemble à celle du bord : les mêmes morceaux
    const whole = kit.get("cloture")![0]!.index.length;
    const parts = ["cloture-poteau", "cloture-lisses:0"].map(
      (name) => fenceParts(kit, name)![0]!.index.length,
    );
    expect(parts[0]! + parts[1]!).toBe(whole);
  });

  it("suit la pente, du même pas que le sol", () => {
    const sloped = plan([across], slope);
    const relief = reliefOf(sloped);
    const [dx, dz] = shiftOf(new Lattice(sloped));
    const zones = weld(named(sloped), kit);
    let [low, high] = [Infinity, -Infinity];
    for (const { places, count } of zones) {
      for (let i = 0; i < count; i++) {
        const [x, y, z] = places.subarray(3 * i, 3 * i + 3);
        const over = y! - relief.heightAt(x! - dx, z! - dz);
        // (un poteau est droit : ses bords s'écartent un peu)
        expect(over).toBeGreaterThan(-0.05);
        expect(over).toBeLessThan(1.25);
        [low, high] = [Math.min(low, y!), Math.max(high, y!)];
      }
    }
    expect(low).toBeCloseTo(0);
    expect(high).toBeCloseTo(4.2);
  });

  it("saute d'un coup en haut d'une falaise", () => {
    const cliff = plan([{ x: 14, z: 5, along: "x", long: 4 }], slope);
    const heights = metresOf(new Lattice(cliff)).map(({ from, to }) => [
      from,
      to,
    ]);
    expect(heights).toEqual([
      ...[
        [0, 0],
        [0, 0],
      ],
      ...[
        [3, 3],
        [3, 3],
      ],
    ]);
  });

  it("se voit de haut au rez-de-chaussée, même sur un plateau, mais pas d'une cave", () => {
    const mesa = plan([{ x: 4, z: 4, along: "x", long: 4 }], {
      mounds: [{ x: 2, z: 2, w: 10, d: 8, high: 3.8 }],
    });
    const seen = (level: number) =>
      placeCut(new Lattice(mesa), level).filter(({ piece }) =>
        piece.startsWith("cloture-"),
      ).length;
    expect(seen(0)).toBe(9);
    expect(seen(-1)).toBe(0);
  });

  it("n'entre ni dans une salle ni dans un bâtiment", () => {
    const halls = [{ x: 6, z: 4, w: 4, d: 6, dress: "saloon" }];
    const built = plan([{ x: 2, z: 7, along: "x", long: 14 }], { halls });
    const metres = metresOf(new Lattice(built)).map(({ x }) => x);
    expect(metres).toEqual([2, 3, 4, 5, 10, 11, 12, 13, 14, 15]);
  });

  describe("arrête un corps, pas une balle", () => {
    const still: MoveInput = {
      ...{ moveX: 0, moveY: 0, yaw: 0, pitch: 0, jump: false },
    };
    /** Marche au nord depuis ce point de la grille ; saute, si on veut */
    const walk = (plan: Blueprint, x: number, z: number, jump = false) => {
      const { blocks } = buildRoom(plan);
      const [dx, dz] = shiftOf(new Lattice(plan));
      const y = reliefOf(plan).heightAt(x, z);
      const p = createPlayer({ x: x + dx, y, z: z + dz, yaw: 0 });
      for (let i = 0; i < 90; i++) {
        const go = { ...still, moveY: 1, jump: jump && i === 20 };
        stepPlayer(p, go, blocks, 1 / 60);
      }
      return p.z - dz;
    };

    it.each([
      ["à plat", plan([across]), 12],
      ["en pente", plan([across], slope), 12],
      ["en haut", plan([across], slope), 18],
    ])("%s", (_, plan, x) => {
      expect(walk(plan, x, 9.6)).toBeGreaterThan(8);
      expect(walk(plan, x, 9.6, true)).toBeLessThan(7.9);
      const { blocks } = buildRoom(plan);
      const [dx, dz] = shiftOf(new Lattice(plan));
      const y = reliefOf(plan).heightAt(x, 9.6) + 0.8;
      const ray = { x: x + dx, y, z: 9.6 + dz, dx: 0, dy: 0, dz: -1 };
      const solid = (block: Block) => !block.edge;
      const hit = castRay(ray, blocks.filter(solid), [], 4);
      expect(hit).toBeNull();
    });
  });

  it("ne fait qu'un bloc par bout droit et plat", () => {
    expect(open(plan([across]))).toHaveLength(1);
    // (sur la rampe, il s'en fait plus : on la chevauche de partout)
    const sloped = open(plan([across], slope));
    expect(sloped.length).toBeGreaterThan(8);
    expect(sloped.length).toBeLessThan(24);
  });
});
