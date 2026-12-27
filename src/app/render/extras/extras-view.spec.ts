import {
  BoxGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  type Object3D,
  PerspectiveCamera,
  SkinnedMesh,
  Texture,
  Vector3,
} from "three/webgpu";
import { uniform } from "three/tsl";
import { BEASTS } from "../../craft/extras";
import type { Extra } from "../../craft/extras-at";
import { Nerves } from "../../craft/startle";
import { dummy } from "../alive/dummy.testing";
import { ExtrasView } from "./extras-view";
import type { Presence } from "./presence";
import { Wardrobe } from "./wardrobe";

const LIMBS = ["corps", "tete", "aile-g", "aile-d", "queue"];

/** Des fichiers pour rire : un tonneau pour chacun, et des boîtes pour les bêtes */
function files() {
  const freed: string[] = [];
  const watch = (what: string, one: { addEventListener: unknown }) =>
    (one as Texture).addEventListener("dispose", () => freed.push(what));
  const load = vi.fn(async (url: string): Promise<Object3D> => {
    if (url.includes("cast")) {
      const body = dummy();
      body.traverse((object) => {
        if (object instanceof SkinnedMesh) {
          watch(url, object.geometry);
          watch(url, object.material as Texture);
        }
      });
      return Promise.resolve(body);
    }
    const map = new Texture();
    watch(url, map);
    const material = new MeshBasicMaterial({ map });
    const parts = BEASTS.flatMap((id) =>
      LIMBS.map((limb) => {
        const mesh = new Mesh(new BoxGeometry(0.1, 0.1, 0.1), material);
        mesh.name = `${id}_${limb}`;
        watch(url, mesh.geometry);
        return mesh;
      }),
    );
    return Promise.resolve(new Group().add(...parts));
  });
  return { load, freed };
}
const spot = { x: 0, y: 0, z: 0, turn: 0, scale: 1 };
const person = (id: string, more = {}): Extra =>
  ({ kind: "person", id, ...spot, ...more }) as Extra;
const beast = (id: string, more = {}): Extra =>
  ({ kind: "beast", id, ...spot, ...more }) as Extra;
const settled = () => new Promise((done) => setTimeout(done));

const bodies = (view: ExtrasView): SkinnedMesh[] => {
  const all: SkinnedMesh[] = [];
  view.root.traverseVisible((object) => {
    if (object instanceof SkinnedMesh) {
      all.push(object);
    }
  });
  return all;
};
const draws = (view: ExtrasView): number => {
  let count = 0;
  view.root.traverseVisible((object) => {
    count += object instanceof Mesh ? 1 : 0;
  });
  return count;
};
const headOf = (view: ExtrasView, i = 0): number => {
  view.root.updateMatrixWorld(true);
  const bone = bodies(view)[i]!.skeleton.getBoneByName("head")!;
  return bone.getWorldPosition(new Vector3()).y;
};

describe("les figurants d'une carte", () => {
  it("sans figurant, ne charge ni ne dessine rien", async () => {
    const { load } = files();
    const view = new ExtrasView(new Wardrobe(load));
    view.show([]);
    await settled();
    expect(load).not.toHaveBeenCalled();
    expect(draws(view)).toBe(0);
  });

  it("charge chaque modèle une fois ; un dessin par personne, un pour les bêtes", async () => {
    const { load } = files();
    const wake = vi.fn();
    const view = new ExtrasView(new Wardrobe(load), { wake });
    view.show([
      ...[person("lucienne"), person("johnny"), person("lucienne")],
      ...[beast("poule"), beast("chat"), beast("poule"), beast("pigeon")],
    ]);
    expect(draws(view)).toBe(0);
    await settled();
    expect(wake).toHaveBeenCalledTimes(1);
    expect(load.mock.calls.map(([url]) => url).sort()).toEqual([
      "assets/cast/johnny.glb",
      "assets/cast/lucienne.glb",
      "assets/kit/vie.glb",
    ]);
    expect(draws(view)).toBe(3 + 1);
    const [one, , two] = bodies(view);
    expect(one!.geometry).toBe(two!.geometry);
    expect(one!.skeleton).not.toBe(two!.skeleton);
  });

  it("un fichier qui manque n'empêche pas les autres", async () => {
    const { load } = files();
    const warn = vi.spyOn(console, "warn").mockReturnValue();
    const broken = (url: string) =>
      url.includes("johnny") ? Promise.reject(new Error("404")) : load(url);
    const view = new ExtrasView(new Wardrobe(broken));
    view.show([person("johnny"), person("lucienne"), beast("rat")]);
    await settled();
    expect(draws(view)).toBe(2);
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });

  it("déplacé, un corps reste le même ; retiré, il disparaît", async () => {
    const { load } = files();
    const view = new ExtrasView(new Wardrobe(load));
    view.show([person("lucienne"), person("johnny")]);
    await settled();
    const [lucienne, johnny] = bodies(view);
    view.show([person("johnny"), person("lucienne", { x: 3 })]);
    expect(bodies(view)).toEqual(expect.arrayContaining([lucienne, johnny]));
    expect(lucienne!.getWorldPosition(new Vector3()).x).toBeCloseTo(3);
    view.show([person("johnny")]);
    expect(bodies(view)).toEqual([johnny]);
    expect(load).toHaveBeenCalledTimes(2);
  });

  it("un tir tout près fait se baisser la personne, qui se relève", async () => {
    const { load } = files();
    const wardrobe = new Wardrobe(load);
    const all = [beast("rat", { x: 40 }), person("johnny")];
    await wardrobe.bring(all);
    const view = new ExtrasView(wardrobe, { blocks: [] });
    view.show(all);
    const nerves = new Nerves(all);
    const eye = new PerspectiveCamera();
    eye.position.set(0, 1.6, 4);
    const pass = (seconds: number) => {
      for (let t = 0; t < seconds; t += 1 / 60) {
        nerves.step(1 / 60);
        view.update(1 / 60, eye, nerves);
      }
    };
    pass(0.5);
    const tall = headOf(view);
    nerves.shot({ x: -5, y: 1, z: 1 }, { x: 5, y: 1, z: 1 });
    pass(1);
    expect(headOf(view)).toBeLessThan(tall - 0.3);
    pass(4);
    expect(headOf(view)).toBeGreaterThan(tall - 0.08);
  });

  it("dans la maquette, rien au-dessus de l'étage regardé", async () => {
    const { load } = files();
    const view = new ExtrasView(new Wardrobe(load));
    view.show([person("johnny"), person("lucienne", { y: 3.2 })]);
    await settled();
    view.under(3.18, -0.06);
    expect(bodies(view)).toHaveLength(1);
    const [low] = bodies(view);
    view.under(6.38, 3.14);
    expect(bodies(view)).toHaveLength(2);
    // (celui d'en dessous est dans l'ombre)
    expect(low!.material).not.toBe(bodies(view)[1]!.material);
  });

  it("les bêtes prennent la lumière de la carte, puis celle qu'on a refaite", async () => {
    const { load } = files();
    const power = [uniform(1), uniform(1), uniform(1), uniform(1)] as const;
    const old = { at: vi.fn() };
    const view = new ExtrasView(new Wardrobe(load), {
      glow: { nearby: old, power, bright: 1 },
    });
    view.show([beast("chat", { x: 3 })]);
    await settled();
    expect(old.at).toHaveBeenCalledWith(3, 0.25, 0, expect.anything());
    old.at.mockClear();
    const fresh = { at: vi.fn() };
    view.soak(fresh);
    view.show([beast("chat", { x: 5 })]);
    expect(fresh.at).toHaveBeenLastCalledWith(5, 0.25, 0, expect.anything());
    expect(old.at).not.toHaveBeenCalled();
  });

  it("les gens reçoivent la lumière des lampes, chacun à sa place", async () => {
    const { load } = files();
    const power = [uniform(1), uniform(1), uniform(1), uniform(1)] as const;
    const nearby = {
      at: vi.fn((x: number, _y: number, _z: number, out: Float32Array) => {
        out.fill(x > 1 ? 0.5 : 0);
      }),
    };
    const view = new ExtrasView(new Wardrobe(load), {
      glow: { nearby, power, bright: 1 },
    });
    view.show([person("johnny"), person("johnny", { x: 3 })]);
    await settled();
    const [dark, bright] = bodies(view);
    // (une seule matière pour deux jumeaux, et pourtant deux lumières)
    expect(dark!.material).toBe(bright!.material);
    const lit = ({ userData }: SkinnedMesh) =>
      (userData["presence"] as Presence).tone.x;
    expect(lit(dark!)).toBe(0);
    expect(lit(bright!)).toBeGreaterThan(0);
    view.dispose();
  });

  it("un visage cligne, prend peur, et deux jumeaux ont chacun le leur", async () => {
    const { load } = files();
    const stir = () => Promise.resolve({ show: () => undefined });
    const wardrobe = new Wardrobe(load, stir);
    const all = [person("johnny"), person("johnny", { x: 30 })];
    await wardrobe.bring(all);
    const view = new ExtrasView(wardrobe, { blocks: [] });
    view.show(all);
    const faces = bodies(view).map(
      ({ userData }) => (userData["presence"] as Presence).face!,
    );
    expect(faces[0]).not.toBe(faces[1]);
    const nerves = new Nerves(all);
    const eye = new PerspectiveCamera();
    eye.position.set(1.5, 1.6, 3);
    let shut = 0;
    const pass = (seconds: number) => {
      for (let t = 0; t < seconds; t += 1 / 60) {
        nerves.step(1 / 60);
        view.update(1 / 60, eye, nerves);
        shut = Math.max(shut, faces[0]!.lidL);
      }
    };
    pass(8);
    expect(shut).toBeGreaterThan(0.9);
    // (il suit des yeux celui qui passe à sa gauche)
    expect(Math.abs(faces[0]!.gaze)).toBeGreaterThan(0.2);
    nerves.shot({ x: -5, y: 1, z: 1 }, { x: 5, y: 1, z: 1 });
    pass(0.5);
    expect(faces[0]!.browUp).toBeGreaterThan(0.8);
    expect(faces[1]!.browUp).toBeLessThan(0.8);
  });

  it("libère tout, même ce qui arrive trop tard", async () => {
    const { load, freed } = files();
    const view = new ExtrasView(new Wardrobe(load));
    view.show([person("johnny"), beast("chat")]);
    await settled();
    view.dispose();
    expect(freed.filter((url) => url.includes("johnny"))).toHaveLength(2);
    expect(freed.filter((url) => url.includes("vie"))).toHaveLength(
      1 + BEASTS.length * LIMBS.length,
    );
    freed.length = 0;
    const late = new ExtrasView(new Wardrobe(load));
    late.show([person("johnny")]);
    late.dispose();
    await settled();
    expect(freed).toHaveLength(2);
  });
});
