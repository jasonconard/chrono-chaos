import {
  type BufferGeometry,
  Color,
  DirectionalLight,
  HemisphereLight,
  MathUtils,
  PerspectiveCamera,
  Scene,
  Vector3,
} from "three/webgpu";
import { CharacterView } from "../../../src/app/render/character-view";
import { liven } from "../../../src/app/render/look/troupe-face";
import type { FaceSheet, SolidSheet } from "../../../src/app/render/look/flat-face";
import { disposeTree } from "../../../src/app/render/dispose";
import { createRenderer } from "../../../src/app/render/renderer-factory";
import { Stains } from "../../../src/app/render/stains";
import { type Made, Tailor } from "../../../src/app/render/look/tailor";
import { isOnFace, piecesFor, type Tile } from "../../../src/app/render/look/catalog";
import { type BodyId, isOptional, type Look, readLook, type Slot, SLOTS } from "../../../src/app/sim/look";

import { learnGait } from "../../../src/app/render/gait-run";
import type { GaitId } from "../../../src/app/sim/gait";
import { Expression, type Face } from "../../../src/app/sim/expression";
import type { EmotionId } from "../../../src/app/sim/idles";

/** Une vue : le personnage, l'animation, l'instant (s), l'angle (degrés) et le cadrage */
export interface Shot {
  readonly design: number | Look;
  /** Un personnage de la troupe à la place, pour comparer */
  readonly cast?: string;
  readonly clip?: string;
  /** Une façon de courir (sim/gait.ts), à la place de l'animation */
  readonly gait?: GaitId;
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
  /** Un visage vivant : l'émotion, et ce qu'on y change */
  readonly emotion?: EmotionId;
  readonly face?: Partial<Face>;
}

/** Vignettes : angle, plongée, os visé, décalage et hauteur vue ; vrai : recadré sur la pièce */
const FRAMES: Record<Slot, readonly [number, number, string | null, number, number, boolean]> = {
  visage: [22, 3, "head", 0.075, 0.31, false],
  yeux: [0, 0, "head", 0.118, 0.145, false],
  sourcils: [0, 0, "head", 0.132, 0.145, false],
  nez: [48, 2, "head", 0.087, 0.1, false],
  bouche: [0, 0, "head", 0.042, 0.095, false],
  barbe: [28, 0, "head", 0.025, 0.31, false],
  coiffure: [32, 6, "head", 0.0, 1.0, true],
  chapeau: [28, 8, "head", 0.15, 0.9, true],
  haut: [20, 6, null, 1.25, 1.5, true],
  bas: [24, 6, null, 0.6, 1.6, true],
  tenue: [22, 5, null, 0.85, 2.1, true],
  jambes: [24, 6, null, 0.55, 1.4, true],
  chaussures: [42, 24, null, 0.12, 0.9, true],
};
const SHOWN = { peau: "#dfab87", cheveux: "#7a4a2c", iris: "#5a7f56", levres: "#b0605a", paupieres: "#b58272" };

declare const __RACINE__: string;
declare const __PIECES__: string;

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
  // (PIECES=… : des pièces d'essai, ailleurs que dans le dépôt)
  const base = `/@fs${__PIECES__ || `${__RACINE__}/src/assets/parts`}/${body}`;
  const listed = (await import(`./combos-${body}.ts`)) as {
    COMBOS: readonly Look[];
  };
  // (un mélange qui ne donne que son visage a les traits de ce visage, comme en jeu)
  const COMBOS = listed.COMBOS.map((look) => readLook(look) ?? look);
  const tailor = await Tailor.open(base);
  const { renderer, api } = await createRenderer(canvas, new URLSearchParams(location.search).get("rendu") === "webgl2");
  await renderer.setAnimationLoop(() => {});
  const made = new Map<string, Promise<Made>>();

  const get = (design: number | Look, alive = false): Promise<Made> => {
    const key = JSON.stringify([design, alive]);
    let created = made.get(key);
    if (!created) {
      created = tailor.make(
        typeof design === "number" ? COMBOS[design]! : design,
        alive,
      );
      made.set(key, created);
    }
    return created;
  };

  /** Un personnage de la troupe, son visage vivant si une émotion est demandée */
  async function member(file: string, { emotion, face }: Shot) {
    const view = await CharacterView.load(`/@fs${file}`);
    const id = /([^/]+)\.glb$/.exec(file)![1]!;
    sheets ??= fetch(`/@fs${__RACINE__}/src/assets/cast/visages.json`).then((answer) => answer.json());
    const sheet = emotion && (await sheets)[id];
    if (sheet) {
      liven(view.root, sheet).show({ ...new Expression(() => 0.5, emotion).face, ...face });
    }
    return view;
  }
  let sheets: Promise<Record<string, FaceSheet | SolidSheet>> | null = null;

  async function draw(shot: Shot, width: number, height: number) {
    const view = shot.cast
      ? await member(shot.cast, shot)
      : await get(shot.design, !!shot.emotion).then(
          ({ scene: made, animations, face }) => {
            face?.show({ ...new Expression(() => 0.5, shot.emotion).face, ...shot.face });
            return CharacterView.of(made, animations);
          },
        );
    const { root } = view;
    const clip = shot.clip ?? "Idle";
    const gait = shot.gait && learnGait(view, shot.gait);
    if (gait) {
      view.play(gait.name);
    } else if (shot.once) {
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
    if (shot.cast) {
      view.dispose();
    }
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
  async function measure(rounds: number, alive = false) {
    await Promise.all(COMBOS.map((look) => tailor.make(look)));
    const times: number[] = [];
    for (let i = 0; i < rounds; i++) {
      const from = performance.now();
      const { scene: root } = await tailor.make(COMBOS[i % COMBOS.length]!, alive);
      times.push(performance.now() - from);
      disposeTree(root);
    }
    return times.sort((a, b) => a - b)[Math.floor(rounds / 2)];
  }

  /** Deux visages à la fois, chacun le sien ; et le temps d'une image vivante (ms, sans la carte graphique) */
  async function duo(rounds = 200) {
    const pair = await Promise.all([0, 1].map((i) => tailor.make(COMBOS[i]!, true)));
    const faces = [new Expression(() => 0.5, "joie"), new Expression(() => 0.5, "dormeur")];
    pair.forEach(({ scene: root, face }, i) => {
      face!.show(faces[i]!.face);
      root.position.x = i ? 0.17 : -0.17;
      scene.add(root);
    });
    camera.aspect = 2;
    camera.position.set(0, 1.72, 1.6);
    camera.lookAt(0, 1.68, 0);
    camera.updateProjectionMatrix();
    renderer.setSize(900, 450, false);
    await new Promise(requestAnimationFrame);
    renderer.render(scene, camera);
    const picture = document.createElement("canvas");
    [picture.width, picture.height] = [900, 450];
    picture.getContext("2d")!.drawImage(canvas, 0, 0);
    const from = performance.now();
    for (let i = 0; i < rounds; i++) {
      pair.forEach(({ face }, k) => {
        faces[k]!.update(1 / 60);
        face!.show(faces[k]!.face);
      });
    }
    const time = (performance.now() - from) / rounds;
    pair.forEach(({ scene: root }) => root.removeFromParent());
    return { url: picture.toDataURL("image/png"), time };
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
          (sum, id) => sum + (tailor.catalog.pieces[id]?.octets ?? 0),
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

  /**
   * Une pièce seule, au repos, sur fond transparent, recadrée au plus juste. La
   * coiffure est posée sur une tête unie. Le fond se déduit de deux rendus, noir et blanc.
   */
  async function portrait(id: string, side: number): Promise<string> {
    const { catalog } = tailor;
    const slot = catalog.pieces[id]!.famille as Slot;
    const first = (one: Slot) =>
      // (une coiffure qui montre les oreilles, sinon le visage les perd)
      piecesFor(catalog, one).find((piece) => catalog.pieces[piece]!.oreilles) ??
      piecesFor(catalog, one)[0];
    const pieces = Object.fromEntries(
      SLOTS.filter((one) => !isOptional(one) && first(one)).map((one) => [one, first(one)!]),
    );
    if (slot === "jambes") {
      // (un bas qui les découvre, sinon elles ne sont pas cousues)
      const skirt = piecesFor(catalog, "bas").find((piece) => catalog.pieces[piece]!.jambes);
      if (skirt) pieces["bas"] = skirt;
    }
    const { scene: root } = await tailor.make({
      body: body as BodyId,
      pieces: { ...pieces, [slot]: id },
      colors: SHOWN,
      fabrics: {},
    });
    // (un trait se montre sur une tête neutre)
    keep(root, slot === "coiffure" ? ["coiffure", "visage"] : [isOnFace(slot) ? "visage" : slot]);
    if (slot === "coiffure") plain(root, catalog.tuiles.visage!, catalog.texture[0]);
    const [turn, pitch, bone, up, tall, tight] =
      // (le bec dépasse d'une bouche : de plus loin)
      id === "bouche-bec" ? [0, 0, "head", 0.055, 0.2, false] as const : FRAMES[slot];
    root.rotation.y = MathUtils.degToRad(turn);
    scene.add(root);
    root.updateMatrixWorld(true);
    const target = new Vector3(0, 0, 0);
    if (bone) root.getObjectByName(bone)!.getWorldPosition(target);
    target.y += up;
    if (slot === "nez") {
      // (de près, c'est le bout du nez qui doit rester au milieu, pas l'axe de la tête)
      target.x += Math.sin(MathUtils.degToRad(turn)) * 0.115;
      target.z += Math.cos(MathUtils.degToRad(turn)) * 0.115;
    }
    const away = tall / 2 / Math.tan(MathUtils.degToRad(10));
    camera.aspect = 1;
    camera.position.set(target.x, target.y + Math.sin(MathUtils.degToRad(pitch)) * away, target.z + Math.cos(MathUtils.degToRad(pitch)) * away);
    camera.lookAt(target);
    camera.updateProjectionMatrix();
    const n = 1200;
    renderer.setSize(n, n, false);
    const back = scene.background;
    const shots: ImageData[] = [];
    for (const color of ["#000000", "#ffffff"]) {
      scene.background = new Color(color);
      await new Promise(requestAnimationFrame);
      renderer.render(scene, camera);
      const flat = new OffscreenCanvas(n, n).getContext("2d")!;
      flat.drawImage(canvas, 0, 0);
      shots.push(flat.getImageData(0, 0, n, n));
    }
    scene.background = back;
    root.removeFromParent();
    const [black, white] = shots as [ImageData, ImageData];
    const box = [n, n, 0, 0] as [number, number, number, number];
    for (let i = 0; i < n * n; i++) {
      const alpha = 255 - (white.data[i * 4 + 1]! - black.data[i * 4 + 1]!);
      for (let k = 0; k < 3; k++) {
        black.data[i * 4 + k] = alpha ? Math.min(255, (black.data[i * 4 + k]! * 255) / alpha) : 0;
      }
      black.data[i * 4 + 3] = alpha;
      if (alpha > 40) {
        const x = i % n;
        const y = Math.floor(i / n);
        box[0] = Math.min(box[0], x);
        box[1] = Math.min(box[1], y);
        box[2] = Math.max(box[2], x);
        box[3] = Math.max(box[3], y);
      }
    }
    const whole = new OffscreenCanvas(n, n);
    whole.getContext("2d")!.putImageData(black, 0, 0);
    const [x0, y0, x1, y1] = tight ? box : [0, 0, n, n];
    const wide = Math.max(x1 - x0, y1 - y0) * (tight ? 1.06 : 1);
    const small = document.createElement("canvas");
    small.width = small.height = side;
    const pen = small.getContext("2d")!;
    pen.imageSmoothingQuality = "high";
    pen.drawImage(whole, (x0 + x1 - wide) / 2, (y0 + y1 - wide) / 2, wide, wide, 0, 0, side, side);
    return small.toDataURL("image/webp", 0.86);
  }

  /** Ne garde que les triangles des familles demandées : chacune a sa place dans la texture */
  function keep(root: Made["scene"], slots: Slot[]) {
    const { tuiles, texture: [wide, high] } = tailor.catalog;
    root.traverse((object) => {
      const { geometry } = object as { geometry?: BufferGeometry };
      if (!geometry?.index) return;
      const uv = geometry.attributes["uv"]!;
      const inside = (v: number) =>
        slots.some((slot) => {
          const [x, y, w, h] = tuiles[slot]!;
          const [u, t] = [uv.getX(v) * wide, uv.getY(v) * high];
          return u > x && u < x + w && t > y && t < y + h;
        });
      const kept: number[] = [];
      const { array } = geometry.index;
      for (let i = 0; i < array.length; i += 3) {
        if (inside(array[i]!)) kept.push(array[i]!, array[i + 1]!, array[i + 2]!);
      }
      geometry.setIndex(kept);
    });
  }

  /** Une tête unie, qui ne détourne pas de la coiffure */
  function plain(root: Made["scene"], [x, y, w, h]: Tile, size: number) {
    root.traverse((object) => {
      const map = (object as { material?: { map?: { image: Pic } } }).material?.map;
      if (!map) return;
      for (let j = y; j < y + h; j++) {
        for (let i = x; i < x + w; i++) map.image.data.set([190, 180, 176], (j * size + i) * 4);
      }
    });
  }

  const ids = () => Object.keys(tailor.catalog.pieces).filter((id) => tailor.catalog.pieces[id]!.famille !== "mains");

  Object.assign(window, { essai: { portrait, ids, pieces: tailor.catalog.pieces, api, sheet, duo, measure, facts, texture, COMBOS } });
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
