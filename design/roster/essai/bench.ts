import {
  Color,
  DirectionalLight,
  HemisphereLight,
  MathUtils,
  PerspectiveCamera,
  Scene,
  Vector3,
} from "three/webgpu";
import { CharacterView } from "../../../src/app/render/character-view";
import { disposeTree } from "../../../src/app/render/dispose";
import { createRenderer } from "../../../src/app/render/renderer-factory";
import { Stains } from "../../../src/app/render/stains";
import type { Design } from "./catalog";
import { COMBOS } from "./combos";
import { type Created, Creator } from "./creator";

/** Une vue : le personnage, l'animation, l'instant (s), l'angle (degrés) et le cadrage */
export interface Shot {
  readonly design: number | Design;
  /** Un personnage de la troupe à la place, pour comparer */
  readonly cast?: string;
  readonly clip?: string;
  readonly once?: boolean;
  readonly at?: number;
  readonly turn?: number;
  readonly pitch?: number;
  /** Os visé, décalage vertical (m) et hauteur vue (m) */
  readonly bone?: string;
  readonly up?: number;
  readonly tall?: number;
  readonly label?: string;
  readonly stain?: boolean;
}

const canvas = document.createElement("canvas");
const scene = new Scene();
scene.background = new Color("#6d7482");
const sun = new DirectionalLight("#ffe0b8", 2.6);
sun.position.set(-2, 4, 5);
scene.add(new HemisphereLight("#fff0dc", "#8a6470", 2.1), sun);
const camera = new PerspectiveCamera(20, 1, 0.05, 40);

async function start() {
  const creator = await Creator.open("./pieces");
  const { renderer, api } = await createRenderer(canvas);
  await renderer.setAnimationLoop(() => {});
  const made = new Map<string, Promise<Created>>();

  const get = (design: number | Design): Promise<Created> => {
    const key = JSON.stringify(design);
    let created = made.get(key);
    if (!created) {
      created = creator.create(
        typeof design === "number" ? COMBOS[design]! : design,
      );
      made.set(key, created);
    }
    return created;
  };

  async function draw(shot: Shot, width: number, height: number) {
    const view = shot.cast
      ? await CharacterView.load(`/@fs${shot.cast}`)
      : await get(shot.design).then(
          // (la vue du jeu, sans passer par son chargement de fichier)
          ({ scene: made, animations }) =>
            Reflect.construct(CharacterView, [
              made,
              animations.map(halves),
            ]) as CharacterView,
        );
    const { root } = view;
    const clip = shot.clip ?? "Idle";
    if (shot.once) {
      view.act(clip);
    } else {
      view.play(clip);
    }
    view.update(shot.at ?? 1);
    root.rotation.y = MathUtils.degToRad(shot.turn ?? 25);
    scene.add(root);
    root.updateMatrixWorld(true);
    if (shot.stain) {
      const stains = new Stains(root);
      stains.add(new Vector3(0, 1.3, 0.2), new Vector3(0, 0, -1));
      stains.add(new Vector3(0.1, 0.7, 0.2), new Vector3(0, 0, -1));
    }
    const target = new Vector3(0, 0.95, 0);
    if (shot.bone) {
      root.getObjectByName(shot.bone)!.getWorldPosition(target);
    }
    target.y += shot.up ?? 0;
    const tall = shot.tall ?? 2.15;
    const away = tall / 2 / Math.tan(MathUtils.degToRad(10));
    const pitch = MathUtils.degToRad(shot.pitch ?? 6);
    camera.aspect = width / height;
    camera.position.set(
      target.x,
      target.y + Math.sin(pitch) * away,
      target.z + Math.cos(pitch) * away,
    );
    camera.lookAt(target);
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    // (three ne recalcule les os qu'une fois par image du navigateur)
    await new Promise(requestAnimationFrame);
    renderer.render(scene, camera);
    root.removeFromParent();
  }

  /** Une planche : les vues côte à côte, rendue en PNG */
  async function sheet(
    shots: Shot[],
    columns: number,
    width: number,
    height: number,
  ): Promise<string> {
    const out = document.createElement("canvas");
    out.width = columns * width;
    out.height = Math.ceil(shots.length / columns) * height;
    const pen = out.getContext("2d")!;
    pen.font = "15px sans-serif";
    for (const [i, shot] of shots.entries()) {
      await draw(shot, width, height);
      const x = (i % columns) * width;
      const y = Math.floor(i / columns) * height;
      pen.drawImage(canvas, x, y);
      pen.fillStyle = "#fff";
      pen.fillText(shot.label ?? "", x + 8, y + 20);
    }
    return out.toDataURL("image/png");
  }

  /** Assemblages répétés, pièces déjà chargées */
  async function measure(rounds: number) {
    const cold = (await Creator.open("./pieces").then((fresh) =>
      fresh.create(COMBOS[0]!),
    )).times;
    await Promise.all(COMBOS.map((design) => creator.create(design)));
    const dyes: number[] = [];
    const fuses: number[] = [];
    for (let i = 0; i < rounds; i++) {
      const one = await creator.create(COMBOS[i % COMBOS.length]!);
      dyes.push(one.times.dye);
      fuses.push(one.times.fuse);
      disposeTree(one.scene);
    }
    const middle = (list: number[]) =>
      list.sort((a, b) => a - b)[Math.floor(list.length / 2)];
    return { cold, dye: middle(dyes), fuse: middle(fuses) };
  }

  async function facts() {
    return Promise.all(
      COMBOS.map(async (design, i) => {
        const { scene: root, triangles } = await get(i);
        let meshes = 0;
        root.traverse((object) => {
          meshes += "isSkinnedMesh" in object ? 1 : 0;
        });
        const ids = [design.corps, ...Object.values(design.pieces)];
        const bytes = ids.reduce(
          (sum, id) => sum + creator.catalog.pieces[id]!.octets,
          0,
        );
        return { triangles, meshes, bytes, sommets: vertices(root) };
      }),
    );
  }

  /** La texture composée, telle quelle */
  async function texture(design: number): Promise<string> {
    const { scene: root } = await get(design);
    let url = "";
    root.traverse((object) => {
      const map = (object as { material?: { map?: { image: Pic } } }).material
        ?.map;
      if (map && !url) {
        const { data, width, height } = map.image;
        const flat = document.createElement("canvas");
        flat.width = width;
        flat.height = height;
        flat
          .getContext("2d")!
          .putImageData(
            new ImageData(new Uint8ClampedArray(data), width, height),
            0,
            0,
          );
        url = flat.toDataURL("image/png");
      }
    });
    return url;
  }

  Object.assign(window, { essai: { api, sheet, measure, facts, texture } });
}

interface Pic {
  data: Uint8Array;
  width: number;
  height: number;
}

function vertices(root: Created["scene"]): number {
  let count = 0;
  root.traverse((object) => {
    const { geometry } = object as { geometry?: import("three/webgpu").BufferGeometry };
    count += geometry?.attributes["position"]?.count ?? 0;
  });
  return count;
}

/** Comme `split` de character-view.ts, qui n'est pas exporté */
function halves(clip: import("three/webgpu").AnimationClip) {
  const legs = clip.clone();
  const arms = clip.clone();
  const isLeg = /^(root|hips|thigh|shin|foot)/;
  legs.name = `${clip.name}.legs`;
  arms.name = `${clip.name}.arms`;
  legs.tracks = clip.tracks.filter(({ name }) => isLeg.test(name));
  arms.tracks = clip.tracks.filter(({ name }) => !isLeg.test(name));
  return { name: clip.name, legs, arms };
}

start().catch((error: unknown) => {
  Object.assign(window, { rate: String(error) });
  throw error;
});
