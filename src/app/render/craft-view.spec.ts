// @ts-expect-error (les types de Node ne sont pas installés)
import { readFileSync } from "node:fs";
import {
  BufferGeometry,
  Mesh,
  Object3D,
  Texture,
  TextureLoader,
} from "three/webgpu";
import type { Blueprint, Thing } from "../craft/blueprint";
import { STRIDE } from "../craft/bake";
import { shiftOf } from "../craft/build-room";
import { Lattice } from "../craft/lattice";
import { moveThing, removeThing } from "../craft/things";
import { squareOf } from "../craft/weld";
import { type Assembly, type Baked, work } from "../craft/workshop";
import { type Craft, openCraft } from "../game/craft";
import type { World } from "../sim/world";
import { CraftView } from "./craft-view";

const file = readFileSync("src/assets/kit/western.glb") as Uint8Array;
const kit = new Uint8Array(file).buffer;

const things: readonly Thing[] = [
  { piece: "comptoir", x: 6, z: 5 },
  { piece: "chat", x: 5.4, z: 5, y: 1.16 },
  { piece: "lanterne", x: 8, z: 6, y: 2.6 },
  { piece: "cactus", x: 30, z: 20 },
];
const plan: Blueprint = {
  ...{ version: 1, name: "Essai", spawns: [{ x: 5, z: 7 }], arms: [] },
  halls: [{ x: 2, z: 2, w: 8, d: 6, dress: "saloon" }],
  ...{ things, ground: { x: 0, z: 0, w: 36, d: 24 } },
};
const shift = shiftOf(new Lattice(plan));

/** Soudée pour de vrai ; sa lumière est toute simple */
function bake(plan: Blueprint): Baked {
  const [made] = work({ type: "assemble", plan, kit }, () => 0) as [
    ...[Assembly, unknown],
  ];
  const light = new Float32Array(STRIDE * made.samples.count).fill(0.5);
  return { plan, made, light };
}
const base = bake(plan);
/** Tous les tableaux de cette carte, recopiés */
const copyOf = ({ made, light }: Baked) =>
  structuredClone({ zones: made.zones, shade: made.shade, light });

const eye = new Object3D();
const world = {} as World;
const step = (view: CraftView, count = 1) => {
  for (let k = 0; k < count; k++) {
    view.update(0.016, world, eye);
  }
};
const meshes = (view: CraftView) => {
  const found: Mesh[] = [];
  view.root.traverse((one) => {
    if (one instanceof Mesh) {
      found.push(one);
    }
  });
  return found;
};
/** Les objets dessinés à part : leur maillage, puis leur ombre */
const loose = (view: CraftView) => {
  const apart = meshes(view).filter(({ parent }) => {
    return parent !== view.root && parent?.parent === view.root;
  });
  const lit = (mesh: Mesh) => mesh.geometry.hasAttribute("tone");
  const shown = apart.filter(({ visible }) => visible);
  return {
    bodies: shown.filter(lit),
    shadows: shown.filter(
      (one) =>
        !lit(one) &&
        one.castShadow &&
        Object.keys(one.geometry.attributes).length === 1,
    ),
  };
};
/** Combien de triangles se voient, dans les maillages soudés */
const welded = (view: CraftView) =>
  meshes(view)
    .filter(({ parent }) => parent === view.root)
    .reduce((sum, { geometry }) => {
      const { array } = geometry.index!;
      for (let k = 0; k < array.length; k += 3) {
        sum += array[k] !== array[k + 1] ? 1 : 0;
      }
      return sum;
    }, 0);

const load = async (baked = base, more: Partial<Craft> = {}) =>
  CraftView.load({ ...openCraft("essai", baked.plan), baked, ...more });

describe("une carte qu'on retouche pendant la visite", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", async () => new Response(kit.slice(0)));
    vi.spyOn(TextureLoader.prototype, "loadAsync").mockImplementation(
      async () => new Texture(),
    );
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("s'ouvre déjà soudée et éclairée, sans ouvrier", async () => {
    // (jsdom n'a pas de Worker : en embaucher un échouerait)
    const view = await load();
    expect(view.baked).toBe(base);
    expect(loose(view).bodies).toHaveLength(0);
  });

  it("cache l'ancien et montre le nouveau, puis rend tout en défaisant", async () => {
    const before = copyOf(base);
    const view = await load();
    const all = welded(view);
    const moved = moveThing(plan, 0, { ...things[0]!, x: 7, turn: 90 });
    expect(view.retouch(moved)).toBe(true);
    // Le comptoir, et le chat qui dort dessus
    const { bodies, shadows } = loose(view);
    expect(bodies).toHaveLength(2);
    expect(shadows).toHaveLength(1);
    expect(bodies[0]!.position.toArray()).toEqual([
      ...[7 + shift[0], 0, 5 + shift[1]],
    ]);
    expect(bodies[0]!.rotation.y).toBeCloseTo(Math.PI / 2);
    expect(welded(view)).toBeLessThan(all);
    expect(view.retouch(plan)).toBe(true);
    expect(welded(view)).toBe(all);
    expect(loose(view).bodies).toHaveLength(0);
    expect(copyOf(base)).toEqual(before);
  });

  it("n'envoie à la carte graphique que les morceaux touchés", async () => {
    const view = await load();
    view.retouch(removeThing(plan, 3));
    const touched = meshes(view).filter(
      ({ geometry }) => (geometry.index?.updateRanges.length ?? 0) > 0,
    );
    // (son carré, et l'ombre)
    expect(touched).toHaveLength(2);
    for (const { geometry } of touched) {
      const sent = geometry.index!.updateRanges.reduce(
        (sum, { count }) => sum + count,
        0,
      );
      expect(sent).toBeLessThan(2000);
    }
  });

  it("refuse une carte dont une salle a changé, sans rien toucher", async () => {
    const view = await load();
    const all = welded(view);
    const halls = [{ ...plan.halls[0]!, w: 9 }];
    expect(view.retouch({ ...plan, halls, things: [] })).toBe(false);
    expect(welded(view)).toBe(all);
  });

  it("déplace ce qu'on tient sans rien ressouder", async () => {
    const view = await load();
    const without = removeThing(plan, 2);
    view.retouch(without, [things[2]!]);
    const made = vi.spyOn(BufferGeometry.prototype, "setAttribute");
    const before = loose(view).bodies;
    // (la lanterne, et sa chaîne)
    expect(before).toHaveLength(2);
    for (let k = 1; k <= 5; k++) {
      view.retouch(without, [{ ...things[2]!, x: 8 - k / 2, turn: 10 * k }]);
    }
    const after = loose(view).bodies;
    expect(new Set(after)).toEqual(new Set(before));
    expect(after.every(({ position }) => position.x === 5.5 + shift[0])).toBe(
      true,
    );
    expect(made).not.toHaveBeenCalled();
    // Sortie de la salle, elle n'a plus de plafond ni de chaîne
    view.retouch(without, [{ ...things[2]!, x: 20 }]);
    expect(loose(view).bodies).toHaveLength(1);
  });

  it("garde l'objet neuf jusqu'à ce que son carré arrive", async () => {
    const view = await load();
    const at = { ...things[0]!, x: 7 };
    const moved = moveThing(plan, 0, at);
    view.retouch(moved);
    const next = bake(moved);
    view.renew(next);
    expect(view.baked).toBe(next);
    expect(loose(view).bodies).toHaveLength(2);
    const [dx, dz] = shift;
    const home = meshes(view).filter(({ parent }) => parent === view.root);
    const olds = home.map(({ geometry }) => geometry);
    // Le premier carré est celui où ça a changé
    step(view);
    const swapped = home.filter(({ geometry }, k) => geometry !== olds[k]);
    expect(swapped).toHaveLength(1);
    const zone = next.made.zones.find(
      ({ square }) => square === squareOf(7 + dx, 5 + dz),
    )!;
    expect(swapped[0]!.geometry.index!.array).toBe(zone.index);
    expect(loose(view).bodies).toHaveLength(0);
    // Une étape par image, et plus rien à la fin
    step(view, 20);
    expect(home.every(({ geometry }, k) => geometry !== olds[k])).toBe(true);
    expect(loose(view).shadows).toHaveLength(0);
    expect(home.every(({ frustumCulled }) => frustumCulled)).toBe(true);
  });

  it("garde une retouche faite pendant que la lumière arrive", async () => {
    const view = await load();
    const one = moveThing(plan, 0, { ...things[0]!, x: 7 });
    view.retouch(one);
    view.renew(bake(one));
    step(view, 2);
    const two = moveThing(one, 3, { ...things[3]!, x: 28 });
    view.retouch(two);
    expect(loose(view).bodies).toHaveLength(1);
    step(view, 20);
    expect(loose(view).bodies.map(({ position }) => position.x)).toEqual([
      28 + shift[0],
    ]);
    view.renew(bake(two));
    step(view, 20);
    expect(loose(view).bodies).toHaveLength(0);
  });

  it("dix cartes de suite ne laissent rien en mémoire, et la dernière gagne", async () => {
    const view = await load();
    const count = meshes(view).length;
    const made = new Set<BufferGeometry>();
    const set = BufferGeometry.prototype.setAttribute;
    vi.spyOn(BufferGeometry.prototype, "setAttribute").mockImplementation(
      function (this: BufferGeometry, ...args) {
        made.add(this);
        return set.apply(this, args);
      },
    );
    const freed = new Set<BufferGeometry>();
    const dispose = BufferGeometry.prototype.dispose;
    vi.spyOn(BufferGeometry.prototype, "dispose").mockImplementation(function (
      this: BufferGeometry,
    ) {
      freed.add(this);
      dispose.call(this);
    });
    let now = plan;
    for (let k = 0; k < 10; k++) {
      now = moveThing(now, 0, { ...now.things![0]!, z: 4 + k / 10 });
      view.retouch(now);
      view.renew(bake(now));
      step(view, k % 3);
    }
    expect(view.baked.plan).toBe(now);
    step(view, 20);
    expect(meshes(view)).toHaveLength(count);
    const alive = new Set(meshes(view).map(({ geometry }) => geometry));
    expect(
      [...made].filter((one) => !alive.has(one) && !freed.has(one)),
    ).toEqual([]);
    view.dispose();
    expect([...alive].filter((one) => !freed.has(one))).toEqual([]);
    expect(view.retouch(plan)).toBe(false);
  });

  it("retrouve une retouche dont la lumière n'est pas encore faite", async () => {
    const moved = moveThing(plan, 3, { ...things[3]!, x: 28 });
    const view = await load(base, { plan: moved });
    expect(view.baked).toBe(base);
    expect(loose(view).bodies).toHaveLength(1);
  });
});
