import {
  Bone,
  BufferGeometry,
  Group,
  PerspectiveCamera,
  Scene,
  Skeleton,
  SkinnedMesh,
  Vector3,
  WebGPURenderer,
} from "three/webgpu";
import { Eye, Eyes, SCREEN } from "./eyes";

const head = () => {
  const camera = new PerspectiveCamera(60, 16 / 9, 0.02, 170);
  camera.position.set(3, 1.6, -2);
  camera.rotation.set(0, 0.7, 0);
  camera.updateMatrixWorld();
  return camera;
};

/** Où se voit, de -1 à 1, un point droit devant à cette distance */
const seen = (camera: PerspectiveCamera, shift: number, far: number) => {
  const eye = new Eye();
  eye.from(camera, shift);
  eye.updateMatrixWorld();
  return camera.localToWorld(new Vector3(0, 0, -far)).project(eye).x;
};

describe("les deux yeux", () => {
  it("voient au même endroit ce qui est à la surface de la télé", () => {
    expect(seen(head(), -0.035, SCREEN)).toBeCloseTo(0, 6);
    expect(seen(head(), 0.035, SCREEN)).toBeCloseTo(0, 6);
  });

  it("croisent le regard sur ce qui est près, l'écartent au loin", () => {
    const gap = (far: number) =>
      seen(head(), 0.035, far) - seen(head(), -0.035, far);
    expect(gap(1)).toBeLessThan(0);
    expect(gap(50)).toBeGreaterThan(0);
  });

  it("dessinent chacun leur moitié, puis remettent tout en place", () => {
    const scene = new Scene();
    const camera = head();
    const held = new Group();
    held.position.x = 0.2;
    camera.add(held);
    scene.add(camera);
    const [gun, bone] = [new SkinnedMesh(new BufferGeometry()), new Bone()];
    gun.add(bone);
    held.add(gun);
    held.updateWorldMatrix(true, true);
    gun.bind(new Skeleton([bone]));
    const bones: number[] = [];
    const views: number[][] = [];
    const draws: { x: number; held: number; clear: boolean; at: number[] }[] =
      [];
    const renderer = {
      domElement: { width: 1600, height: 900 },
      autoClear: true,
      getPixelRatio: () => 2,
      setViewport: (...view: number[]) => views.push(view),
      render(this: { autoClear: boolean }, _: Scene, eye: Eye) {
        bones.push(gun.skeleton.boneMatrices![12]!);
        const { x } = camera.worldToLocal(eye.position.clone());
        draws.push({
          ...{ x, held: held.position.x, clear: this.autoClear },
          at: views.at(-1)!,
        });
      },
    };
    new Eyes().render(
      ...([renderer as unknown as WebGPURenderer, scene, camera] as const),
      ...([0.07, 1, held] as const),
    );
    expect(draws.map(({ at }) => at)).toEqual([
      [0, 0, 400, 450],
      [400, 0, 400, 450],
    ]);
    expect(draws[0]!.x).toBeCloseTo(-0.035);
    expect(draws[1]!.x).toBeCloseTo(0.035);
    expect(draws.map(({ clear }) => clear)).toEqual([true, false]);
    // (l'arme suit presque l'œil : on ne la voit pas double)
    expect(draws[1]!.held - 0.2).toBeCloseTo(0.0315);
    // (et ses os aussi, à chaque œil)
    expect(Math.abs(bones[1]! - bones[0]!)).toBeCloseTo(
      0.063 * Math.cos(0.7),
      5,
    );
    expect(held.position.x).toBe(0.2);
    expect(renderer.autoClear).toBe(true);
    expect(views.at(-1)).toEqual([0, 0, 800, 450]);
  });
});
