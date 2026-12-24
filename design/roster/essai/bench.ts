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
import { type Made, Tailor } from "../../../src/app/render/look/tailor";
import type { Look } from "../../../src/app/sim/look";

/** Une vue : le personnage, l'animation, l'instant (s), l'angle (degrés) et le cadrage */
export interface Shot {
  readonly design: number | Look;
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

declare const __RACINE__: string;

const canvas = document.createElement("canvas");
const scene = new Scene();
scene.background = new Color("#6d7482");
const sun = new DirectionalLight("#ffe0b8", 2.6);
sun.position.set(-2, 4, 5);
scene.add(new HemisphereLight("#fff0dc", "#8a6470", 2.1), sun);
const camera = new PerspectiveCamera(20, 1, 0.05, 40);

async function start() {
  // (?corps=homme : les pièces et les mélanges de ce corps)
  const body = new URLSearchParams(location.search).get("corps") ?? "femme";
  const base = `/@fs${__RACINE__}/src/assets/parts/${body}`;
  const { COMBOS } = (await import(`./combos-${body}.ts`)) as {
    COMBOS: readonly Look[];
  };
  const tailor = await Tailor.open(base);
  const { renderer, api } = await createRenderer(canvas);
  await renderer.setAnimationLoop(() => {});
  const made = new Map<string, Promise<Made>>();

  const get = (design: number | Look): Promise<Made> => {
    const key = JSON.stringify(design);
    let created = made.get(key);
    if (!created) {
      created = tailor.make(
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
          ({ scene: made, animations }) =>
            CharacterView.of(made, animations),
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

  /** Assemblages répétés, pièces déjà chargées (ms) */
  async function measure(rounds: number) {
    await Promise.all(COMBOS.map((look) => tailor.make(look)));
    const times: number[] = [];
    for (let i = 0; i < rounds; i++) {
      const from = performance.now();
      const { scene: root } = await tailor.make(COMBOS[i % COMBOS.length]!);
      times.push(performance.now() - from);
      disposeTree(root);
    }
    return times.sort((a, b) => a - b)[Math.floor(rounds / 2)];
  }

  async function facts() {
    return Promise.all(
      COMBOS.map(async (design, i) => {
        const { scene: root } = await get(i);
        let meshes = 0;
        root.traverse((object) => {
          meshes += "isSkinnedMesh" in object ? 1 : 0;
        });
        const ids = ["corps", ...Object.values(design.pieces)];
        const bytes = ids.reduce(
          (sum, id) => sum + tailor.catalog.pieces[id]!.octets,
          0,
        );
        return { triangles: corners(root) / 3, meshes, bytes, sommets: vertices(root) };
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

  Object.assign(window, { essai: { api, sheet, measure, facts, texture, COMBOS } });
}

interface Pic {
  data: Uint8Array;
  width: number;
  height: number;
}

function corners(root: Made["scene"]): number {
  let count = 0;
  root.traverse((object) => {
    const { geometry } = object as {
      geometry?: import("three/webgpu").BufferGeometry;
    };
    count += geometry?.index?.count ?? 0;
  });
  return count;
}

function vertices(root: Made["scene"]): number {
  let count = 0;
  root.traverse((object) => {
    const { geometry } = object as { geometry?: import("three/webgpu").BufferGeometry };
    count += geometry?.attributes["position"]?.count ?? 0;
  });
  return count;
}

start().catch((error: unknown) => {
  Object.assign(window, { rate: String(error) });
  throw error;
});
