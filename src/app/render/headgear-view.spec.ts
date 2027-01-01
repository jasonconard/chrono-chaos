import {
  BoxGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  Vector3,
} from "three/webgpu";
import { HEIST } from "../game/trials";
import { trialOf } from "../game/solo";
import { ARENAS } from "../sim/arenas";
import { DEFAULT_SET } from "../sim/armory";
import { createWorld } from "../sim/world";
import type { Loadout } from "../game/loadout";
import { HeadgearView, gearOf } from "./headgear-view";

const SEAT = new Vector3(0, 0.2, 0.02);
const models = () => {
  const root = new Group();
  for (const name of ["casquette", "casque", "casque-chef"]) {
    const mesh = new Mesh(new BoxGeometry(), new MeshBasicMaterial());
    mesh.name = name;
    mesh.position.copy(SEAT);
    root.add(mesh);
  }
  return root;
};
const loadout = { cast: "jun", set: DEFAULT_SET } as unknown as Loadout;

describe("les coiffes des gardes", () => {
  const world = createWorld(ARENAS.karaoke, trialOf(HEIST, loadout, 1));
  const { guards } = world.watch!;
  const skull = new Object3D();
  skull.position.set(3, 1.6, -2);
  skull.rotation.y = Math.PI / 2;
  skull.scale.setScalar(1.04);
  const view = new HeadgearView(world, () => skull, models());
  const named = () => view.root.children.map(({ name }) => name);

  it("une casquette pour tous, sauf les deux casqués ; le chef a le sien", () => {
    expect(named()).toEqual([
      ...["casquette", "casquette", "casquette", "casquette", "casque"],
      ...["casquette", "casque-chef"],
    ]);
    expect(gearOf("kenji", true)).toBe("casque");
  });

  it("suivent la tête, à sa taille", () => {
    view.update(1 / 60);
    const [hat] = view.root.children;
    expect(hat!.visible).toBe(true);
    expect(hat!.scale.x).toBeCloseTo(1.04);
    const { x, y, z } = hat!.position;
    expect([x, y, z]).toEqual([
      ...[3 + 0.02 * 1.04, 1.6 + 0.2 * 1.04, -2].map((n) =>
        expect.closeTo(n, 5),
      ),
    ]);
  });

  it("touché, le casque tombe et reste par terre ; la casquette ne bouge pas", () => {
    const chief = guards[6]!;
    const [hat, helmet] = [view.root.children[0]!, view.root.children[6]!];
    const before = hat.position.clone();
    chief.helmet = false;
    for (let t = 0; t < 4; t += 1 / 60) {
      view.update(1 / 60);
    }
    expect(hat.position.distanceTo(before)).toBe(0);
    expect(helmet.visible).toBe(true);
    expect(helmet.position.y - chief.fighter.body.y).toBeCloseTo(0.13, 2);
    // (on recommence : il est de nouveau sur sa tête)
    chief.helmet = true;
    view.update(1 / 60);
    expect(helmet.position.y).toBeGreaterThan(1.6);
  });
});
