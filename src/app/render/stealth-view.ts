import {
  BufferGeometry,
  CanvasTexture,
  DoubleSide,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  MeshLambertMaterial,
  Object3D,
  OctahedronGeometry,
  type PerspectiveCamera,
  PlaneGeometry,
  RingGeometry,
  SRGBColorSpace,
  Sprite,
  SpriteMaterial,
  type Texture,
  Vector3,
} from "three/webgpu";
import { eyeIn } from "./eye-in";
import { color, float, normalView, positionViewDirection } from "three/tsl";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { ARENAS } from "../sim/arenas";
import type { Fighter } from "../sim/fighter";
import type { Block } from "../sim/room";
import { STEALTH, type Stealth, shutBlocks } from "../sim/stealth";
import { type Ghost, ghostsOf } from "../sim/watch";
import type { World } from "../sim/world";
import { canModel } from "./can-model";
import type { CharacterView } from "./character-view";
import { disposeTree } from "./dispose";
import { HeadgearView } from "./headgear-view";
import { LensView } from "./lens-view";
import { shutShape } from "./shut-shapes";

const CYAN = "#35e0ff";
/** Relire ce qu'ils croient (s) ; la silhouette glisse d'un endroit à l'autre */
const PONDER = 0.2;
const GLIDE = 7;
/** Plus près, ils savent où vous êtes : pas de double dans vos jambes (m) */
const HERE = 1.6;
/** Les canettes se voient de loin : plus grosses que nature */
const BIG = 1.7;
/** L'étiquette de la silhouette (m) */
const LABEL = [1.71, 0.24] as const;
/** Les signes au-dessus des têtes, jusqu'à cette distance (m) */
const FAR = 32;

/** Ce que l'infiltration ajoute au décor : fermetures, canettes, coffre, silhouette, signes */
export class StealthView {
  readonly root = new Group();
  private readonly cans: InstancedMesh;
  private readonly rings: InstancedMesh;
  private readonly gem: Mesh;
  private readonly eyes: LensView;
  /** Nul le temps d'arriver */
  private gear: HeadgearView | null = null;
  private gone = false;
  private readonly ghost = new Group();
  private readonly label = sprite("Ils vous croient ici", CYAN);
  private body: CharacterView | null = null;
  private readonly signs: readonly Mesh[];
  private readonly looks: Readonly<Record<string, MeshBasicMaterial>>;
  private readonly dummy = new Object3D();
  private readonly spot = new Vector3();
  private readonly found: Ghost[] = [];
  private age = PONDER;
  private time = 0;

  constructor(
    private readonly world: World,
    private readonly stealth: Stealth,
    /** La tête d'un garde, à l'écran */
    private readonly headOf: (who: Fighter, out: Vector3) => Vector3 | null,
    /** Une copie de mon personnage, dès qu'il est chargé */
    private readonly double: () => CharacterView | null,
    /** Le crâne d'un garde, s'il se voit */
    skullOf: (who: Fighter) => Object3D | null,
  ) {
    const { plan, cans } = stealth;
    this.root.add(...closures(world, stealth));
    this.eyes = new LensView(stealth.lenses, world.room.blocks);
    this.root.add(this.eyes.root);
    HeadgearView.load(world, skullOf).then(
      (gear) => {
        if (this.gone) {
          gear.dispose();
          return;
        }
        this.gear = gear;
        this.root.add(gear.root);
      },
      (error: unknown) => console.error(error),
    );
    const model = canModel();
    this.cans = new InstancedMesh(
      ...([model.geometry, model.material, cans.length] as const),
    );
    this.rings = new InstancedMesh(
      new RingGeometry(0.2, 0.26, 24).rotateX(-Math.PI / 2),
      over(CYAN, 0.7, true),
      cans.length,
    );
    for (const mesh of [this.cans, this.rings]) {
      mesh.frustumCulled = false;
    }
    this.cans.castShadow = true;
    this.gem = new Mesh(
      new OctahedronGeometry(0.13).scale(1, 1.5, 1),
      over("#ffd23a", 0.95),
    );
    this.gem.position.set(plan.goal.x, plan.goal.y + 1.75, plan.goal.z);
    this.gem.renderOrder = 6;
    this.ghost.add(this.label);
    this.label.position.y = 2.15;
    this.ghost.visible = false;
    this.looks = {
      calm: mark("?", "#ffd42a"),
      curious: mark("?", "#ffd42a"),
      search: mark("?", "#ff9d3a"),
      alert: mark("!", "#ff5a48"),
    };
    const board = new PlaneGeometry(0.5, 0.5);
    this.signs = world.watch!.guards.map(() => {
      const sign = new Mesh(board, this.looks["curious"]);
      sign.renderOrder = 7;
      sign.visible = false;
      return sign;
    });
    this.root.add(this.cans, this.rings, this.gem, this.ghost, ...this.signs);
  }

  update(dt: number, camera: PerspectiveCamera): void {
    this.time += dt;
    const { stealth, world } = this;
    const { stage, plan } = stealth;
    const live = !world.match?.over;
    this.place();
    this.eyes.update(dt);
    this.gear?.update(dt);
    this.gem.visible = live && stage === plan.stages.length - 1;
    this.gem.rotation.y = this.time * 2;
    this.haunt(dt, live, camera);
    world.watch!.guards.forEach((guard, i) => {
      const sign = this.signs[i]!;
      const { fighter, mood } = guard;
      const near = Math.abs(fighter.body.y - world.me.body.y) < STEALTH.floor;
      const head =
        live && near && fighter.alive && mood !== "calm"
          ? this.headOf(fighter, this.spot)
          : null;
      const far = head?.distanceTo(eyeIn(camera)) ?? Infinity;
      sign.visible = far < FAR;
      if (head && sign.visible) {
        const size = Math.max(0.4, far * 0.13);
        sign.material = this.looks[mood]!;
        sign.position.set(head.x, head.y + 0.36 + size * 0.24, head.z);
        camera.getWorldQuaternion(sign.quaternion);
        // (il apparaît d'un bond)
        const pop = 1 + 0.8 * Math.max(0, 1 - guard.since / 0.25);
        sign.scale.setScalar(size * pop);
      }
    });
  }

  /** Les canettes tournent là où elles sont, tant qu'on ne les a pas prises */
  private place(): void {
    const { dummy, time } = this;
    this.stealth.cans.forEach(({ x, y, z, taken }, i) => {
      dummy.position.set(x, y + 0.3 + Math.sin(time * 2.4 + i) * 0.04, z);
      dummy.rotation.set(0.25, time * 1.6 + i, 0);
      dummy.scale.setScalar(taken ? 0 : BIG);
      dummy.updateMatrix();
      this.cans.setMatrixAt(i, dummy.matrix);
      dummy.position.y = y + 0.03;
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(taken ? 0 : 1);
      dummy.updateMatrix();
      this.rings.setMatrixAt(i, dummy.matrix);
    });
    this.cans.instanceMatrix.needsUpdate = true;
    this.rings.instanceMatrix.needsUpdate = true;
  }

  /** La silhouette, là où le plus inquiet d'entre eux vous croit */
  private haunt(dt: number, live: boolean, eye: PerspectiveCamera): void {
    const { ghost, world } = this;
    this.age += dt;
    if (this.age >= PONDER) {
      this.age = 0;
      ghostsOf(world, this.found);
    }
    this.body ??= this.dress();
    const [first] = this.found;
    const { x, y, z } = world.me.body;
    const off = first
      ? Math.hypot(first.x - x, first.z - z) + Math.abs(first.y - y)
      : 0;
    const shown = live && world.me.alive && first !== undefined && off > HERE;
    if (first && shown) {
      this.spot.set(first.x, first.y, first.z);
      if (ghost.visible && ghost.position.distanceTo(this.spot) < 6) {
        ghost.position.lerp(this.spot, 1 - Math.exp(-GLIDE * dt));
      } else {
        ghost.position.copy(this.spot);
      }
      this.body?.update(dt);
      // (se lit encore de l'autre bout de l'avenue)
      const size = Math.max(1, ghost.position.distanceTo(eye.position) * 0.1);
      this.label.scale.set(LABEL[0] * size, LABEL[1] * size, 1);
    }
    ghost.visible = shown;
  }

  private dress(): CharacterView | null {
    const body = this.double();
    if (!body) {
      return null;
    }
    // (creux au milieu, net au bord : un reflet, pas un vrai corps)
    const glass = new MeshBasicNodeMaterial({
      ...{ transparent: true, depthTest: false, depthWrite: false, fog: false },
    });
    const edge = float(1).sub(
      normalView.dot(positionViewDirection).abs().clamp(0, 1),
    );
    glass.colorNode = color(CYAN);
    glass.opacityNode = edge.pow(1.7).mul(0.85).add(0.16);
    body.root.traverse((object) => {
      if (object instanceof Mesh) {
        object.material = glass;
        object.castShadow = object.receiveShadow = false;
        object.renderOrder = 5;
      }
    });
    body.root.visible = true;
    body.root.position.set(0, 0, 0);
    body.play("Idle");
    this.ghost.add(body.root);
    return body;
  }

  dispose(): void {
    this.gone = true;
    disposeTree(this.root);
  }
}

/** Les rideaux, grilles et portes, d'un seul dessin, et leurs écriteaux */
function closures(world: World, { plan }: Stealth): Mesh[] {
  const { id } = world.room;
  const free: readonly Block[] =
    id in ARENAS ? ARENAS[id as keyof typeof ARENAS].blocks : [];
  const shapes: BufferGeometry[] = [];
  const papers: BufferGeometry[] = [];
  shutBlocks(plan.shuts, free).forEach(({ min, max }, i) => {
    const { kind } = plan.shuts[i]!;
    const along = max[0] - min[0] > max[2] - min[2];
    const wide = along ? max[0] - min[0] : max[2] - min[2];
    const high = max[1] - min[1];
    const [x, z] = [(min[0] + max[0]) / 2, (min[2] + max[2]) / 2];
    const turn = along ? 0 : Math.PI / 2;
    const put = <T extends BufferGeometry>(shape: T): T => {
      shape.rotateY(turn).translate(x, min[1], z);
      return shape;
    };
    shapes.push(put(shutShape({ kind, wide, high })));
    papers.push(...[1, -1].map((side) => put(paper(kind === "curtain", side))));
  });
  const made = new Mesh(
    mergeGeometries(shapes),
    new MeshLambertMaterial({ vertexColors: true }),
  );
  made.castShadow = made.receiveShadow = true;
  const notes = new Mesh(
    mergeGeometries(papers),
    new MeshLambertMaterial({ map: notices() }),
  );
  return [made, notes];
}

/** Un écriteau de 60 cm, de ce côté-là ; il prend la moitié gauche de la planche, ou la droite */
function paper(closed: boolean, side: number): BufferGeometry {
  const sheet = new PlaneGeometry(0.62, 0.31);
  const uv = sheet.getAttribute("uv");
  for (let i = 0; i < uv.count; i++) {
    uv.setX(i, uv.getX(i) / 2 + (closed ? 0 : 0.5));
  }
  if (side < 0) {
    sheet.rotateY(Math.PI);
  }
  return sheet.translate(0, 1.5, side * 0.1);
}

/** « Fermé aujourd'hui », et « entrée interdite » */
function notices(): Texture {
  const board = new OffscreenCanvas(512, 128);
  const pen = board.getContext("2d")!;
  const write = (x: number, paper: string, ink: string, text: string) => {
    pen.fillStyle = paper;
    pen.fillRect(x, 0, 256, 128);
    pen.strokeStyle = ink;
    pen.lineWidth = 7;
    pen.strokeRect(x + 9, 9, 238, 110);
    pen.fillStyle = ink;
    pen.font = '700 54px "Hiragino Sans", "Noto Sans JP", sans-serif';
    pen.textAlign = "center";
    pen.textBaseline = "middle";
    pen.fillText(text, x + 128, 68, 214);
  };
  write(0, "#f3efe4", "#1c2a4a", "本日休業");
  write(256, "#d8262c", "#ffffff", "立入禁止");
  return colored(board);
}

function colored(board: OffscreenCanvas): Texture {
  const map = new CanvasTexture(board);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

/** Un « ? » ou un « ! », cerné de sombre, visible à travers les murs */
function mark(text: string, tone: string): MeshBasicMaterial {
  const board = new OffscreenCanvas(128, 128);
  const pen = board.getContext("2d")!;
  pen.font = '700 118px "Chakra Petch", "Arial Narrow", sans-serif';
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  pen.lineJoin = "round";
  pen.lineWidth = 18;
  pen.strokeStyle = "#04101c";
  pen.strokeText(text, 64, 68);
  pen.fillStyle = tone;
  pen.fillText(text, 64, 68);
  return new MeshBasicMaterial({
    ...{ map: colored(board), transparent: true, fog: false },
    ...{ depthTest: false, depthWrite: false },
  });
}

/** Une étiquette toujours tournée vers soi */
function sprite(text: string, tone: string): Sprite {
  const board = new OffscreenCanvas(512, 72);
  const pen = board.getContext("2d")!;
  pen.fillStyle = "#04101ccc";
  pen.fillRect(0, 0, 512, 72);
  pen.fillStyle = tone;
  pen.font = '700 44px "Chakra Petch", "Arial Narrow", sans-serif';
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  pen.fillText(text, 256, 38, 490);
  const label = new Sprite(
    new SpriteMaterial({
      ...{ map: colored(board), transparent: true, fog: false },
      ...{ depthTest: false, depthWrite: false },
    }),
  );
  label.renderOrder = 6;
  return label;
}

const over = (tone: string, opacity: number, hides = false) =>
  new MeshBasicMaterial({
    ...{ color: tone, opacity, transparent: true, fog: false },
    ...{ depthTest: hides, depthWrite: false, side: DoubleSide },
  });
