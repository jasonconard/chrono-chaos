import {
  BufferAttribute,
  BufferGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  MeshLambertNodeMaterial,
  type Node,
  PerspectiveCamera,
  Scene,
  type Texture,
  Vector3,
  Vector4,
} from "three/webgpu";
import {
  attribute,
  float,
  mix,
  positionGeometry,
  positionWorld,
  step,
  texture,
  transformNormalToView,
  uniform,
  uv,
  varying,
  vec3,
} from "three/tsl";
import { BRIGHT } from "../craft/bake";
import {
  type Horizon,
  FREE_WALL,
  type Side,
  STOREY,
  type Thing,
} from "../craft/blueprint";
import { LOW } from "../craft/caps";
import { CRAG } from "../craft/cliffs";
import { type Extra, extrasIn } from "../craft/extras-at";
import type { Model } from "../craft/model";
import type { Ray } from "../craft/pick";
import { MOST_PLACARDS, type Placard, placardsIn } from "../craft/placards";
import type { Relief } from "../craft/relief";
import { layoutOf } from "../craft/sheets";
import type { Zone } from "../craft/weld";
import { CarriedView } from "./carried-view";
import { Coats } from "./coats";
import { discard, disposeTree } from "./dispose";
import { ExtrasView } from "./extras/extras-view";
import { Wardrobe } from "./extras/wardrobe";
import { fetchSheet } from "./kit-sheet";
import { type Carried, type Ghost, Marks, type Volume } from "./marks";
import { type Hour, MODEL_LIGHTS } from "./moods";
import { FOV, Orbit } from "./orbit";
import { PaintedSoils } from "./painted-soils";
import { pixelRatio } from "./pixel-ratio";
import { poolMatter, poolsOf } from "./pools-view";
import { type CreatedRenderer, createRenderer } from "./renderer-factory";
import { PHOTO, postcard } from "./snapshot";
import { SignsView } from "./signs-view";
import { cliffOf, soilOf } from "./soils";
import { StillWorks } from "./still-works";
import { type Matters, mattersOf } from "./works-view";

export type { Carried, Ghost, Volume } from "./marks";

/** Un mur descend ou remonte en un quart de seconde */
const FALL = 14;
/** Les étages d'en dessous restent dans l'ombre de celui qu'on regarde */
const DEEP = 0.5;
/** Un sable plus soutenu que les planchers : les salles s'en détachent */
const EARTH = new Vector3(0.84, 0.65, 0.47);
/** Les sols des autres horizons gardent leur couleur, un peu assombrie */
const SOIL = new Vector3(0.74, 0.76, 0.8);
/** Et leur roche aussi */
const CLIFF = vec3(0.86, 0.86, 0.9);
/** Une carte western : la planche qu'il faut presque toujours */
const PLAIN = layoutOf(["town"]);
/** Les creux tirent vers le bleu du ciel */
const COOL = vec3(0.86, 0.92, 1.12);

const coarse = () => window.matchMedia("(pointer: coarse)").matches;

/**
 * La maquette de l'éditeur, vue de haut. Elle ne se redessine que si quelque chose a
 * changé. Les murs qui cachent une salle sont coupés par la carte graphique, d'après ce
 * que la caméra a devant elle : tourner la vue ne refait aucun maillage.
 */
export class ScaleModel {
  /** La vue a changé : replacer les poignées. Appelé juste avant de dessiner */
  onView: () => void = () => undefined;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(FOV, 1, 1, 300);
  private readonly marks = new Marks();
  private readonly resize = new ResizeObserver(() => this.fit());
  private body = new Group();
  private readonly held: CarriedView;
  /** Les matières de ses murs et de ses objets, selon les univers mélangés */
  private readonly coats = new Coats((map) =>
    this.material(texture(map, uv()).rgb),
  );
  /** La dernière maquette demandée : une autre a pu arriver pendant qu'une image se chargeait */
  private turn = 0;
  private readonly sand: MeshLambertNodeMaterial;
  private readonly water = poolMatter(true);
  private readonly crag: MeshLambertNodeMaterial;
  /** Ses sols peints, et leur matière, à partir du premier coup de pinceau */
  private patches: {
    readonly soils: PaintedSoils;
    readonly matter: MeshLambertNodeMaterial;
  } | null = null;
  /** Ses mécanismes, au repos ; `key` : ceux pour qui ils sont faits */
  private works: { readonly view: StillWorks; readonly key: string } | null =
    null;
  /** Ce qui est écrit sur ses pancartes, et sur celle qu'on tient */
  private readonly signs = new SignsView(
    (sheet) => this.material(sheet.rgb),
    () => this.wake(),
  );
  private written: readonly Placard[] = [];
  private lent: readonly Placard[] = [];
  /** Leurs matières, à partir du premier */
  private fittings: Matters | null = null;
  /** Ses bêtes et ses gens, immobiles, avec ceux qu'on tient ; nuls jusqu'au premier */
  private extras: ExtrasView | null = null;
  private settled: readonly Extra[] = [];
  private lifted: readonly Thing[] = [];
  private shift: readonly [number, number] = [0, 0];
  /** Rien d'eux au-dessus de l'étage regardé (m) */
  private readonly top = uniform(0);
  /** La matière du terrain suit l'horizon de la carte (soils.ts) */
  private horizon: Horizon = "town";
  private readonly soil = texture(soilOf("town"), positionWorld.xz.div(2));
  private readonly cliff = texture(cliffOf("town"), uv().mul(CRAG / 2));
  private readonly tint = uniform(EARTH.clone());
  /** Où en est la coupe, par côté : nord, sud, ouest, est (0 : entier, 1 : coupé) */
  private readonly cut = uniform(new Vector4());
  private readonly floor = uniform(0);
  private readonly shade = uniform(1);
  /** Plus bas que cela, on est sous l'étage regardé : une fosse est encore du terrain */
  private readonly deep = uniform(0);
  /** Combien les lampes ressortent, selon l'heure */
  private readonly lamps = uniform(0);
  private readonly sun = new DirectionalLight();
  private readonly sky = new HemisphereLight();
  private frame = 0;
  private last = 0;
  private moved = true;
  private gone = false;

  /** `forceWebGL` : le mode de secours, pour l'essayer */
  static async start(
    canvas: HTMLCanvasElement,
    orbit: Orbit,
    forceWebGL = false,
  ): Promise<ScaleModel> {
    const [gpu, map] = await Promise.all([
      ...([createRenderer(canvas, forceWebGL), fetchSheet(PLAIN)] as const),
    ]);
    return new ScaleModel(canvas, orbit, gpu, map);
  }

  private constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly orbit: Orbit,
    private readonly gpu: CreatedRenderer,
    map: Texture,
  ) {
    this.coats.put(PLAIN, map);
    this.sand = this.material(this.soil.rgb.mul(this.tint));
    this.crag = this.material(this.cliff.rgb.mul(CLIFF));
    this.held = new CarriedView(this.coats, geometryOf, () => this.wake());
    this.scene.add(this.sky, this.sun, this.body);
    this.scene.add(this.held.root, this.marks.root, this.signs.root);
    this.light("dusk");
    orbit.onMove = () => {
      this.moved = true;
      this.wake();
    };
    this.resize.observe(canvas);
    this.fit();
  }

  /**
   * Remplace la maquette ; l'ancienne reste à l'écran jusque-là. `relief` : pour ses eaux.
   * Tout de suite, sauf s'il faut l'image d'un univers de plus.
   */
  async show(model: Model, relief?: Relief): Promise<void> {
    const turn = ++this.turn;
    const { layout } = model;
    const coat = this.coats.get(layout) ?? (await this.coats.fetch(layout));
    if (this.gone || turn !== this.turn) {
      return;
    }
    const { zones, ground, rock, shift, shown, hour, horizon, glow } = model;
    const body = new Group();
    // (tout se compte dans le repère de la carte : rien ne saute quand elle grandit)
    body.position.set(-shift[0], 0, -shift[1]);
    zones.forEach((zone, i) =>
      body.add(new Mesh(geometryOf(zone, glow?.[i]), coat.matter)),
    );
    // (dans l'ordre de `glow` : les carrés, le terrain, puis sa roche)
    const land = [
      ...(ground ? [{ zone: ground, matter: this.earth(model.soils) }] : []),
      ...(rock ? [{ zone: rock, matter: this.crag }] : []),
    ];
    land.forEach(({ zone, matter }, i) =>
      body.add(new Mesh(geometryOf(zone, glow?.[zones.length + i]), matter)),
    );
    const pools = ground && relief && poolsOf(relief, shift, this.water);
    if (pools) {
      body.add(pools);
    }
    this.light(hour ?? "dusk");
    this.lay(horizon ?? "town");
    const first = this.body.children.length === 0;
    this.clear();
    this.body = body;
    this.scene.add(body);
    this.held.base = layout;
    this.coats.keep([layout, ...this.held.worn]);
    this.floor.value = shown.level * STOREY;
    this.deep.value =
      (shown.level === 0 ? model.low : shown.level * STOREY) - 0.06;
    this.shade.value = shown.roofs ? 1 : DEEP;
    // (juste sous le plancher suivant : un téléporteur peut y être posé)
    this.top.value = shown.roofs ? 999 : (shown.level + 1) * STOREY - 0.02;
    this.equip(model);
    this.written = model.placards;
    this.label();
    this.settled = model.extras ?? [];
    this.shift = shift;
    this.populate();
    if (this.orbit.level !== shown.level) {
      this.orbit.level = shown.level;
    }
    if (first) {
      this.settle(1);
    }
    this.wake();
  }

  ghost(ghost: Ghost | null): void {
    this.marks.ghost(ghost);
    this.wake();
  }

  /** Les objets qu'on tient, là où ils se poseraient ; `marks` : leur contour */
  carry(things: readonly Thing[], marks: Carried | null): void {
    this.held.show(things);
    this.lent = placardsIn(things, [0, 0]);
    this.label();
    this.lifted = things;
    this.populate();
    this.marks.carried(marks);
    this.wake();
  }

  /** La salle choisie, et le côté qu'on règle */
  picked(rect: Volume | null, side?: Side): void {
    this.marks.picked(rect, side);
    this.wake();
  }

  /** Des pixels de la vue au repère de la carte */
  ray(x: number, y: number): Ray {
    return this.orbit.ray(x, y);
  }

  project(x: number, y: number, z: number): [number, number] {
    return this.orbit.project(x, y, z);
  }

  /** Toute la carte telle qu'on la voit, sans ce qu'on est en train d'y faire */
  async photo(): Promise<string> {
    const camera = this.camera.clone();
    const view = new Orbit(this.orbit.bounds);
    view.state.yaw = this.orbit.state.yaw;
    view.level = this.orbit.level;
    view.resize(PHOTO.width, PHOTO.height);
    // (les coins du terrain peuvent sortir : on veut voir les salles)
    view.zoom(1.35);
    place(camera, view);
    this.marks.root.visible = false;
    try {
      const shot = postcard(this.gpu, this.scene, camera);
      // (l'image est dessinée tout de suite, puis lue : on peut remettre les marques)
      this.marks.root.visible = true;
      return await shot;
    } finally {
      this.marks.root.visible = true;
      this.wake();
    }
  }

  dispose(): void {
    this.gone = true;
    cancelAnimationFrame(this.frame);
    this.resize.disconnect();
    this.orbit.onMove = () => undefined;
    this.marks.dispose();
    this.held.dispose();
    this.signs.dispose();
    this.extras?.dispose();
    this.clear();
    disposeTree(this.scene);
    this.fittings?.solid.dispose();
    this.fittings?.sheet.material.dispose();
    this.patches?.soils.dispose();
    this.patches?.matter.dispose();
    this.coats.dispose();
    const { sand, crag, water, soil, cliff } = this;
    [sand, crag, water, soil.value, cliff.value].forEach((one) =>
      one.dispose(),
    );
    this.gpu.renderer.dispose();
  }

  /** Le ciel de la maquette suit l'heure de la carte */
  private light(hour: Hour): void {
    const { sky, sun, from, lamps } = MODEL_LIGHTS[hour];
    this.sky.color.set(sky[0]);
    this.sky.groundColor.set(sky[1]);
    this.sky.intensity = sky[2];
    this.sun.color.set(sun[0]);
    this.sun.intensity = sun[1];
    this.sun.position.set(...from);
    this.lamps.value = lamps;
  }

  /** La matière du terrain : celle de l'horizon, ou les sols peints */
  private earth(map: Model["soils"]): MeshLambertNodeMaterial {
    if (!map) {
      return this.sand;
    }
    if (!this.patches) {
      const soils = new PaintedSoils();
      const sandy = soils.soil.lessThan(0.5);
      const tint = sandy.select(vec3(...EARTH), vec3(...SOIL));
      const matter = this.material(soils.paint.mul(tint));
      this.patches = { soils, matter };
    }
    // (la maquette est posée dans le repère de la carte)
    this.patches.soils.show(map, [0, 0]);
    return this.patches.matter;
  }

  /** Change le sol, si la carte change d'horizon */
  private lay(horizon: Horizon): void {
    if (horizon !== this.horizon) {
      this.horizon = horizon;
      this.soil.value.dispose();
      this.soil.value = soilOf(horizon);
      this.cliff.value.dispose();
      this.cliff.value = cliffOf(horizon);
      this.tint.value.copy(horizon === "town" ? EARTH : SOIL);
    }
  }

  /** Ne refait les mécanismes que s'ils ont changé */
  private equip({ fixtures, shift }: Model): void {
    const key = fixtures ? JSON.stringify(fixtures) : "";
    if (key !== (this.works?.key ?? "")) {
      this.works?.view.dispose();
      this.works = null;
      if (fixtures) {
        const { top, deep, shade } = this;
        this.fittings ??= mattersOf({ cut: { top, deep, shade } });
        this.works = { view: new StillWorks(fixtures, {}, this.fittings), key };
        this.scene.add(this.works.view.root);
      }
    }
    this.works?.view.root.position.set(-shift[0], 0, -shift[1]);
    this.works?.view.under(this.top.value);
  }

  private label(): void {
    this.signs.show([...this.lent, ...this.written].slice(0, MOST_PLACARDS));
  }

  /** Montre les figurants de la carte, et ceux qu'on tient, là où ils se poseraient */
  private populate(): void {
    const { settled, lifted, shift, top, deep, shade } = this;
    const all = [...settled, ...extrasIn(lifted, shift)];
    if (!this.extras && all.length > 0) {
      const wake = () => this.wake();
      this.extras = new ExtrasView(new Wardrobe(), { wake });
      this.scene.add(this.extras.root);
    }
    this.extras?.root.position.set(-shift[0], 0, -shift[1]);
    this.extras?.show(all);
    this.extras?.under(top.value, shade.value < 1 ? deep.value : -Infinity);
  }

  private clear(): void {
    ([...this.body.children] as Mesh[]).forEach(discard);
    this.body.removeFromParent();
  }

  private wake(): void {
    if (this.frame === 0 && !this.gone) {
      this.frame = requestAnimationFrame((time) => this.draw(time));
    }
  }

  private draw(time: number): void {
    this.frame = 0;
    const dt = Math.min(0.05, (time - this.last) / 1000);
    this.last = time;
    const still = this.settle(1 - Math.exp(-FALL * dt));
    place(this.camera, this.orbit);
    if (this.moved) {
      this.moved = false;
      this.onView();
    }
    this.gpu.renderer.render(this.scene, this.camera);
    if (!still) {
      this.wake();
    }
  }

  /** Rapproche la coupe de ce que la vue demande ; vrai quand elle y est */
  private settle(share: number): boolean {
    const ahead = this.orbit.ahead();
    const now = this.cut.value.toArray();
    let still = true;
    now.forEach((value, k) => {
      const goal = (ahead >> k) & 1;
      const next = value + (goal - value) * share;
      const close = Math.abs(goal - next) < 0.01;
      now[k] = close ? goal : next;
      still &&= close;
    });
    this.cut.value.fromArray(now);
    return still;
  }

  private fit(): void {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    if (w === 0 || h === 0) {
      return;
    }
    const { renderer } = this.gpu;
    renderer.setPixelRatio(pixelRatio(devicePixelRatio, coarse()));
    renderer.setSize(w, h, false);
    this.orbit.resize(w, h);
    this.wake();
  }

  /**
   * Une lumière simple, et la coupe : le quatrième octet de la normale (caps.ts) dit de
   * quels côtés d'un mur il y a une salle. On coupe si la caméra a l'un d'eux devant elle.
   */
  private material(paint: Node<"vec3">): MeshLambertNodeMaterial {
    const material = new MeshLambertNodeMaterial();
    const facing = attribute<"vec4">("facing", "vec4");
    const flags = facing.w.mul(127).round();
    const bit = (k: number) =>
      flags
        .div(2 ** k)
        .floor()
        .mod(2);
    const { x, y, z, w } = this.cut;
    const cut = bit(0)
      .mul(x)
      .max(bit(1).mul(y))
      .max(bit(2).mul(z))
      .max(bit(3).mul(w));
    const [drop, gone] = [bit(4), bit(5)];
    const fall = cut.mul(FREE_WALL - LOW);
    material.positionNode = vec3(
      positionGeometry.x,
      positionGeometry.y.sub(drop.mul(fall)),
      positionGeometry.z,
    );
    // Rien n'est caché tant que ce mur est entier ; son dessus, lui, descend avec la coupe
    const whole = float(1).sub(step(0.001, cut));
    const limit = varying(
      this.floor
        .add(FREE_WALL)
        .sub(fall)
        .add(whole.add(drop).mul(99))
        .sub(gone.mul(float(1).sub(whole)).mul(99)),
    );
    material.maskNode = positionWorld.y.lessThan(limit);
    material.normalNode = varying(
      transformNormalToView(facing.xyz),
    ).normalize();
    const deep = step(positionWorld.y, this.deep);
    const kept = attribute<"vec4">("color", "vec4");
    const seen = paint
      .mul(kept.rgb)
      .mul(float(1).sub(deep.mul(float(1).sub(this.shade))));
    material.colorNode = seen.mul(kept.a).mul(mix(COOL, vec3(1), kept.a));
    // (rangée en racine : glow.ts)
    const glow = attribute<"vec3">("glow", "vec3");
    material.emissiveNode = seen
      .mul(glow.mul(glow))
      .mul(this.lamps.mul(BRIGHT));
    return material;
  }
}

function place(camera: PerspectiveCamera, orbit: Orbit): void {
  const { eye, aim } = orbit.pose();
  camera.position.set(...eye);
  camera.lookAt(...aim);
  camera.near = Math.max(0.5, orbit.state.far * 0.15);
  camera.far = orbit.state.far * 2 + 90;
  // (les barres cachent des bords : on vise le milieu du reste)
  const [w, h] = orbit.size;
  const [cx, cy] = orbit.middle;
  camera.setViewOffset(w, h, w / 2 - cx, h / 2 - cy, w, h);
}

/** `glow` : la lumière de ses lampes, trois octets par sommet */
function geometryOf(
  zone: Zone,
  glow: Uint8Array = new Uint8Array(3 * zone.count),
): BufferGeometry {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(zone.places, 3));
  geometry.setAttribute("facing", new BufferAttribute(zone.normals, 4, true));
  geometry.setAttribute("uv", new BufferAttribute(zone.uvs, 2, true));
  geometry.setAttribute("color", new BufferAttribute(zone.colors, 4, true));
  geometry.setAttribute("glow", new BufferAttribute(glow, 3, true));
  geometry.setIndex(new BufferAttribute(zone.index, 1));
  return geometry;
}
