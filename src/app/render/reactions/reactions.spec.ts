import {
  Color,
  DataTexture,
  InstancedMesh,
  Matrix4,
  Mesh,
  Quaternion,
  Vector3,
} from "three/webgpu";
import { STOREY } from "../../craft/blueprint";
import type { Reactive } from "../../craft/reactions";
import { disposeTree } from "../dispose";
import { DeadScreens } from "./dead-screens";
import { FlyingSheets, SHEETS } from "./flying-sheets";
import { LEAK, Leaks } from "./leaks";
import type { Hurt } from "./reaction";
import { RINGS, Rings } from "./rings";
import { Bits, RECIPES, type Recipe } from "./bits";
import { wallsOf } from "./cage";

const DT = 1 / 60;
const one = (more: Partial<Reactive> = {}): Reactive => ({
  ...{ kind: "screen", x: 0, y: 0, z: 0, turn: 0, scale: 1 },
  boxes: [[-0.8, 0, -0.4, 0.8, 1, 0.4]],
  ...more,
});
const HURT: Hurt = {
  ...{ x: 0, y: 0.8, z: 0.4, nx: 0, ny: 0, nz: 1 },
  light: new Color(1, 1, 1),
};

/** Où sont les copies qu'on voit */
function seen(mesh: InstancedMesh): { at: Vector3; size: Vector3 }[] {
  const matrix = new Matrix4();
  return Array.from({ length: mesh.count }, (_, i) => {
    const [at, size] = [new Vector3(), new Vector3()];
    mesh.getMatrixAt(i, matrix);
    const shown = matrix.getMaxScaleOnAxis() > 1e-6;
    matrix.decompose(at, new Quaternion(), size);
    return { at, size, shown };
  }).filter(({ shown }) => shown);
}
const run = (what: { update(dt: number): void }, seconds: number) => {
  for (let t = 0; t < seconds; t += DT) {
    what.update(DT);
  }
};
const pools = (root: { children: unknown[] }) =>
  root.children as InstancedMesh[];

describe("un écran qui éclate", () => {
  it("reste noir jusqu'à la partie suivante, juste devant le sien", () => {
    const screens = [one(), one({ x: 4, turn: 90, scale: 2 })];
    const dead = new DeadScreens(screens);
    const [mesh] = pools(dead.root) as [InstancedMesh];
    run(dead, 0.1);
    expect(mesh.visible).toBe(false);
    expect(dead.start(1, HURT)).toBe(true);
    run(dead, 60);
    expect(mesh.visible).toBe(true);
    const [black, ...others] = seen(mesh);
    expect(others).toHaveLength(0);
    // (tourné vers l'est, deux fois plus grand)
    expect(black!.at.x).toBeCloseTo(4 + 0.8, 1);
    expect(black!.at.x).toBeGreaterThan(4 + 0.8);
    expect(black!.at.y).toBeCloseTo(1);
    expect(black!.size.x).toBeCloseTo(3.2);
    // déjà cassé : une autre balle n'y change rien
    expect(dead.start(1, HURT)).toBe(false);
    expect(dead.start(0, HURT)).toBe(true);
    expect(seen(mesh)).toHaveLength(2);
    dead.clear();
    dead.update();
    expect(mesh.visible).toBe(false);
    expect(dead.start(1, HURT)).toBe(true);
  });
});

it("l'image des fissures part avec le reste", () => {
  const freed = vi.spyOn(DataTexture.prototype, "dispose");
  disposeTree(new DeadScreens([one()]).root);
  expect(freed).toHaveBeenCalledTimes(1);
  freed.mockRestore();
});

describe("une fontaine qui fuit", () => {
  it("coule du trou jusqu'au sol, puis se tarit", () => {
    const heard: number[] = [];
    const leaks = new Leaks([one({ kind: "leak" })], (_, force) =>
      heard.push(force),
    );
    const [drops, puddles] = pools(leaks.root) as [
      InstancedMesh,
      InstancedMesh,
    ];
    run(leaks, 0.1);
    expect(leaks.start(0, HURT)).toBe(true);
    run(leaks, 1.5);
    const falling = seen(drops);
    expect(falling.length).toBeGreaterThan(20);
    for (const { at } of falling) {
      // devant la fontaine, jamais derrière, ni sous le plancher
      expect(at.z).toBeGreaterThan(0.38);
      expect(at.y).toBeLessThan(0.85);
      expect(at.y).toBeGreaterThan(-0.01);
    }
    const early = seen(puddles)[0]!;
    expect(early.at.y).toBeCloseTo(0, 1);
    run(leaks, 3);
    expect(seen(puddles)[0]!.size.x).toBeGreaterThan(early.size.x);
    expect(drops.visible).toBe(true);
    run(leaks, LEAK);
    expect(drops.visible).toBe(false);
    // (on l'entend tant qu'elle coule, de moins en moins fort)
    expect(heard.length).toBeGreaterThan(5);
    expect(heard.length).toBeLessThan(11);
    expect(heard.at(-1)!).toBeLessThan(heard[0]! * 0.6);
    run(leaks, 20);
    expect(puddles.visible).toBe(false);
  });

  it("n'a que quelques jets : le plus vieux cède sa place", () => {
    const leaks = new Leaks([one({ kind: "leak" })], () => undefined);
    const { count } = pools(leaks.root)[0]!;
    for (let k = 0; k < 9; k++) {
      expect(leaks.start(0, { ...HURT, x: k * 0.1 })).toBe(true);
      run(leaks, 0.2);
    }
    expect(pools(leaks.root)[0]!.count).toBe(count);
    expect(leaks.running).toBeLessThanOrEqual(3);
    leaks.clear();
    leaks.update(DT);
    expect(leaks.running).toBe(0);
    expect(pools(leaks.root).some(({ visible }) => visible)).toBe(false);
  });
});

describe("une photocopieuse qui s'emballe", () => {
  it("crache une dizaine de feuilles, qui retombent autour d'elle", () => {
    const copier = one({ kind: "sheets", y: 3 });
    const sheets = new FlyingSheets([copier]);
    const [mesh] = pools(sheets.root) as [InstancedMesh];
    run(sheets, 0.1);
    expect(sheets.start(0, HURT)).toBe(true);
    // (elle finit la première fournée avant d'en faire une autre)
    expect(sheets.start(0, HURT)).toBe(false);
    run(sheets, 0.7);
    const high = Math.max(...seen(mesh).map(({ at }) => at.y));
    expect(high).toBeGreaterThan(3 + 1.1);
    expect(high).toBeLessThan(3 + 2.6);
    run(sheets, 3.4);
    const down = seen(mesh);
    expect(SHEETS).toBeGreaterThanOrEqual(8);
    expect(down).toHaveLength(SHEETS);
    for (const { at } of down) {
      expect(at.y).toBeGreaterThan(3);
      expect(at.y).toBeLessThan(3.06);
      expect(Math.hypot(at.x, at.z)).toBeLessThan(4);
      // (posées par terre, pas dans la machine)
      expect(at.z).toBeGreaterThan(0.4);
    }
    run(sheets, 12);
    expect(mesh.visible).toBe(false);
    expect(sheets.start(0, HURT)).toBe(true);
  });
});

describe("un téléphone qu'on touche", () => {
  it("sonne trois fois, puis se tait", () => {
    const heard: number[] = [];
    let time = 0;
    const phones = new Rings([one({ kind: "ring" })], (at) => {
      expect(at).toBe(0);
      heard.push(time);
    });
    const [mesh] = pools(phones.root) as [InstancedMesh];
    phones.update(DT);
    phones.update(DT);
    expect(mesh.visible).toBe(false);
    expect(phones.start(0)).toBe(true);
    // (il sonne déjà)
    expect(phones.start(0)).toBe(false);
    let lit = 0;
    for (; time < 10; time += DT) {
      phones.update(DT);
      lit += mesh.visible ? 1 : 0;
    }
    expect(heard).toHaveLength(RINGS);
    expect(RINGS).toBe(3);
    expect(heard[0]).toBeCloseTo(0, 1);
    expect(heard[2]! - heard[1]!).toBeCloseTo(heard[1]! - heard[0]!, 1);
    expect(lit).toBeGreaterThan(30);
    expect(mesh.visible).toBe(false);
    expect(phones.start(0)).toBe(true);
    phones.clear();
    run(phones, 5);
    // (la première des trois seulement : on recommence une partie)
    expect(heard).toHaveLength(RINGS + 1);
  });
});

describe("ce qui s'échappe d'un objet du château", () => {
  const start = (recipe: Recipe) => {
    const bits = new Bits([one()], recipe);
    const [mesh] = pools(bits.root) as [InstancedMesh];
    return { bits, mesh, ok: () => bits.start(0, HURT) };
  };

  it("des boulons giclent, tombent par terre, puis disparaissent", () => {
    const { bits, mesh, ok } = start(RECIPES.clang);
    run(bits, 0.1);
    expect(mesh.visible).toBe(false);
    expect(ok()).toBe(true);
    run(bits, 0.15);
    const flying = seen(mesh);
    expect(flying.length).toBeGreaterThanOrEqual(4);
    expect(Math.max(...flying.map(({ at }) => at.y))).toBeGreaterThan(0.3);
    run(bits, 1.6);
    for (const { at } of seen(mesh)) {
      expect(at.y).toBeLessThan(0.1);
      expect(at.y).toBeGreaterThanOrEqual(0);
    }
    run(bits, 3);
    expect(mesh.visible).toBe(false);
    expect(seen(mesh)).toHaveLength(0);
  });

  it("des plumes tombent moins vite que des boulons", () => {
    const low = (recipe: Recipe) => {
      const { bits, mesh, ok } = start(recipe);
      ok();
      run(bits, 0.75);
      return Math.min(...seen(mesh).map(({ at }) => at.y));
    };
    expect(low(RECIPES.cluck)).toBeGreaterThan(low(RECIPES.clang) + 0.15);
  });

  it("d'un objet accroché au mur, elles tombent jusqu'au plancher de son étage", () => {
    for (const floor of [-STOREY, 0, STOREY]) {
      const bits = new Bits([one({ y: floor + 1.9 })], RECIPES.cluck);
      const [mesh] = pools(bits.root) as [InstancedMesh];
      bits.start(0, { ...HURT, y: floor + 2 });
      run(bits, 4);
      const landed = seen(mesh).map(({ at }) => at.y - floor);
      expect(landed.length).toBeGreaterThan(5);
      expect(Math.max(...landed)).toBeLessThan(0.1);
      expect(Math.min(...landed)).toBeGreaterThanOrEqual(0);
    }
  });

  it("des bulles montent du haut du chaudron, une après l'autre", () => {
    const { bits, mesh, ok } = start(RECIPES.brew);
    ok();
    run(bits, 0.3);
    const some = seen(mesh).length;
    run(bits, 0.6);
    expect(seen(mesh).length).toBeGreaterThan(some);
    expect(Math.min(...seen(mesh).map(({ at }) => at.y))).toBeGreaterThan(0.9);
  });

  it("à la villa : des rouages tombent, des notes de musique s'envolent", () => {
    const heights = (recipe: Recipe, after = 1.5) => {
      const { bits, mesh, ok } = start(recipe);
      ok();
      run(bits, after);
      return seen(mesh).map(({ at }) => at.y);
    };
    expect(Math.max(...heights(RECIPES.chime))).toBeLessThan(0.1);
    expect(Math.min(...heights(RECIPES.chord))).toBeGreaterThan(1);
    expect(Math.min(...heights(RECIPES.quack))).toBeGreaterThan(1);
    // (une feuille descend en se balançant, comme une plume)
    const leaves = heights(RECIPES.leaves, 0.75);
    expect(Math.max(...leaves)).toBeGreaterThan(0.1);
    expect(leaves.length).toBeGreaterThan(8);
  });

  it("un seul fantôme, qui monte plus haut qu'une tête et s'efface", () => {
    const { bits, mesh, ok } = start(RECIPES.ghost);
    ok();
    run(bits, 1.5);
    const [ghost, ...others] = seen(mesh);
    expect(others).toHaveLength(0);
    expect(ghost!.at.y).toBeGreaterThan(1.4);
    // (il ne repart pas tant qu'il est là)
    expect(ok()).toBe(false);
    run(bits, 3);
    expect(seen(mesh)).toHaveLength(0);
    expect(ok()).toBe(true);
    bits.clear();
    expect(seen(mesh)).toHaveLength(0);
  });
});

it("tout est préparé d'avance : une réaction ne crée ni maillage ni matière", () => {
  const spots = [one()];
  const views = [
    ...[
      new DeadScreens(spots),
      new Leaks(spots, () => undefined),
      new FlyingSheets(spots),
    ],
    new Rings(spots, () => undefined),
  ];
  for (const view of views) {
    const list = () =>
      (view.root.children as Mesh[]).flatMap(({ geometry, material }) => [
        ...[geometry, material],
      ]);
    const before = list();
    // (dessinée une fois au départ : son programme est prêt)
    expect(view.root.children.every(({ visible }) => visible)).toBe(true);
    view.start(0, HURT);
    run(view, 1);
    expect(list()).toEqual(before);
    for (const child of view.root.children) {
      expect(child.frustumCulled).toBe(false);
    }
  }
});

describe("un mur tout près", () => {
  // (à 60 cm devant l'objet, et jusqu'au plafond)
  const wall = { look: "wall", min: [-3, 0, 1], max: [3, 3.8, 1.35] } as const;
  const walls = wallsOf([wall]);
  const farthest = (what: {
    root: { children: unknown[] };
    update(dt: number): void;
  }) => {
    let far = -Infinity;
    for (let t = 0; t < 3; t += DT) {
      what.update(DT);
      for (const { at } of seen(pools(what.root)[0]!)) {
        far = Math.max(far, at.z);
      }
    }
    return far;
  };

  it("les feuilles ne le traversent pas", () => {
    const open = new FlyingSheets([one()]);
    open.start(0, HURT);
    expect(farthest(open)).toBeGreaterThan(1.35);
    const shut = new FlyingSheets([one()], walls);
    shut.start(0, HURT);
    expect(farthest(shut)).toBeLessThan(1);
  });

  it("ni les gouttes, ni les boulons", () => {
    const tap = { ...HURT, z: 0.8 };
    const leak = new Leaks([one()], () => undefined, walls);
    leak.start(0, tap);
    expect(farthest(leak)).toBeLessThan(1);
    const bolts = new Bits([one()], RECIPES.clang, walls);
    bolts.start(0, HURT);
    expect(farthest(bolts)).toBeLessThan(1);
  });
});
