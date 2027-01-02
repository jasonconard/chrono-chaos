import {
  BufferAttribute,
  BufferGeometry,
  Group,
  Mesh,
  MeshLambertNodeMaterial,
  type Node,
  type Object3D,
  type Texture,
} from "three/webgpu";
import {
  attribute,
  mix,
  positionWorld,
  texture,
  uniform,
  uv,
  vec3,
} from "three/tsl";
import { BRIGHT, shine } from "../craft/bake";
import type { Blueprint, Era, Thing } from "../craft/blueprint";
import { breaks } from "../craft/breakables";
import { isCar } from "../craft/cars";
import { shiftOf } from "../craft/build-room";
import { CRAG } from "../craft/cliffs";
import { isExtra } from "../craft/extras";
import { readKit } from "../craft/kit";
import { placardsIn } from "../craft/placards";
import { Lattice } from "../craft/lattice";
import { Nearby, Veil, changesOf, orderOf, sameShell } from "../craft/retouch";
import { eraOf } from "../craft/rims";
import { covers, erasOf, layoutOf } from "../craft/sheets";
import { soilMap } from "../craft/soil-map";
import { type Zone, squareOf } from "../craft/weld";
import type { Baked } from "../craft/workshop";
import type { Craft } from "../game/craft";
import { isLit } from "../sim/works";
import type { World } from "../sim/world";
import { CraftCrew } from "./craft-crew";
import { CraftDoors } from "./craft-doors";
import { CraftSky } from "./craft-sky";
import type { Decor } from "./decor";
import { discard, disposeTree } from "./dispose";
import { type Horizon, horizonFor } from "./horizon";
import { fetchKit, kitFiles } from "./kit-files";
import { fetchSheet } from "./kit-sheet";
import { LooseThings, type Missing, litGeometry } from "./loose-things";
import { LAMPLIGHT } from "./moods";
import { blinking } from "./blink";
import { PaintedSoils } from "./painted-soils";
import { poolsOf } from "./pools-view";
import { shadowOnly } from "./shadow-only";
import { SignsView } from "./signs-view";
import { cliffOf } from "./soils";
import type { Glow } from "./works/matter";

/** Ce qu'il reste du ciel au fond d'une pièce sans fenêtre : on y voit encore */
const INDOORS = 0.16;

/** Le nom du maillage d'ombre, à côté de ceux des carrés */
const SHADE = "ombre";

/** Un maillage soudé : ce qu'on y cache, et la carte d'où il vient */
interface Piece {
  readonly mesh: Mesh;
  readonly veil: Veil;
  readonly plan: Blueprint;
}

/** De quoi faire ou refaire un de ces maillages */
interface Part {
  readonly zone: ConstructorParameters<typeof Veil>[0];
  readonly geometry: () => BufferGeometry;
  readonly mesh: (geometry: BufferGeometry) => Mesh;
}

/**
 * Une carte faite de modules : soudée et éclairée sur l'appareil par quelques ouvriers
 * (craft/), puis dessinée d'une seule matière, un maillage par carré de 16 m.
 *
 * Pendant une visite, `retouch` montre un objet déplacé sans rien ressouder : l'ancien est
 * caché, le nouveau dessiné à part. `renew` range ensuite tout cela dans la carte refaite.
 */
export class CraftView implements Decor {
  readonly root = new Group();
  onNoise: Decor["onNoise"] = null;
  /** Sa lumière vient d'être refaite, pour ce qui n'y est pas soudé */
  onLight: ((nearby: Nearby) => void) | null = null;
  private readonly power = [
    ...([uniform(1), uniform(1), uniform(1), uniform(1)] as const),
  ] as const;
  private readonly sky: CraftSky;
  private readonly lattice: Lattice;
  private readonly painted: MeshLambertNodeMaterial;
  private readonly sand: MeshLambertNodeMaterial;
  /** La roche des flancs, s'il y en a : du relief ne vient pas sans recharger */
  private readonly crag: MeshLambertNodeMaterial | null = null;
  private readonly soils: PaintedSoils | null = null;
  private readonly maps: readonly Texture[];
  private readonly pieces = new Map<string, Piece>();
  /** Ce qui reste à remplacer, une étape par image ; chacune rend le maillage neuf */
  private steps: (() => Mesh | null)[] = [];
  /** Celui de cette image : envoyé tout de suite à la carte graphique, même hors de la vue */
  private sent: Mesh | null = null;
  private loose: LooseThings | null = null;
  /** La carte montrée, ce qui en manque dans les maillages, et ce qu'on tient */
  private plan: Blueprint;
  private missing: readonly Missing[] = [];
  private held: readonly Thing[] = [];
  private gone = false;
  /** Ce qui est écrit sur ses pancartes */
  private readonly signs = new SignsView();
  /** Les battants de saloon : ils bougent, et se dessinent à part */
  private doors: CraftDoors | null = null;

  private constructor(
    private readonly craft: Craft,
    private last: Baked,
    map: Texture,
    /** Le kit, lu à la première retouche seulement */
    private readonly kit: ArrayBuffer,
    horizon: Horizon,
    /** En visite, rien n'explose : ses voitures sont des objets comme les autres */
    private readonly visit: boolean,
  ) {
    this.plan = last.plan;
    this.lattice = new Lattice(craft.plan);
    this.sky = new CraftSky(craft.plan.mood, horizon, last.made.blocks);
    const earth = horizon.ground;
    const cliff = last.made.rock && cliffOf(eraOf(last.plan));
    this.maps = cliff ? [map, cliff] : [map];
    this.painted = this.material(
      blinking(texture(map, uv()).rgb, last.made.layout),
    );
    // (sans sol peint, la matière d'une carte ne change pas)
    const soils = soilMap(craft.plan);
    if (soils) {
      this.soils = new PaintedSoils();
      this.soils.show(soils, shiftOf(this.lattice));
    }
    this.sand = this.material(
      this.soils?.paint ?? texture(earth, positionWorld.xz.div(2)).rgb,
    );
    if (cliff) {
      this.crag = this.material(texture(cliff, uv().mul(CRAG / 2)).rgb);
    }
    this.stepsTo(last).forEach((step) => step());
    const pools = poolsOf(this.lattice.relief, shiftOf(this.lattice));
    this.root.add(this.sky.root, this.signs.root, ...(pools ? [pools] : []));
    this.label();
  }

  /**
   * `craft.baked` déjà là : ni ouvrier, ni calcul ; `eras` : des univers en plus de ceux de
   * la carte, pour y poser autre chose ensuite
   */
  static async load(
    craft: Craft,
    eras: readonly Era[] = [],
    visit = false,
  ): Promise<CraftView> {
    const { report, plan } = craft;
    const start = performance.now();
    // (une carte dont une salle a changé depuis ne peut plus servir)
    const known = craft.baked;
    const all = [...erasOf(plan), ...eras];
    const ready =
      known && sameShell(known.plan, plan) && covers(known.made.layout, all)
        ? known
        : null;
    const layout = ready?.made.layout ?? layoutOf(all);
    const [kit, map, horizon] = await Promise.all([
      fetchKit(kitFiles(layout.eras, !!plan.houses?.length)),
      fetchSheet(layout),
      horizonFor(plan),
    ]);
    report.fetch = performance.now() - start;
    const baked = ready ?? (await bake(craft, kit, layout.eras));
    const done = performance.now();
    const view = new CraftView(craft, baked, map, kit, horizon, visit);
    await view.hang(baked);
    // (sinon, le kit n'a pas à être lu)
    const { gone, fresh } = changesOf(baked.plan, plan);
    if (gone.length + fresh.length + view.missing.length > 0) {
      view.retouch(plan);
    }
    const { zones, ground, rock, samples, lamps } = baked.made;
    Object.assign(report, {
      upload: performance.now() - done,
      ...{ points: samples.count, lamps: lamps.length },
      triangles: [...zones, ground, ...(rock ? [rock] : [])].reduce(
        (sum, { index }) => sum + index.length / 3,
        0,
      ),
    });
    return view;
  }

  /** La carte affichée et sa lumière, à garder pour une autre vue : rien ici ne l'abîme */
  get baked(): Baked {
    return this.last;
  }

  /** Sa lumière, pour ce qui y bouge sans être soudé (works-view.ts) */
  get glow(): Glow {
    const { made, light } = this.last;
    return {
      nearby: new Nearby(this.lattice, made.samples, light),
      power: this.power,
      bright: this.lamplight,
    };
  }

  private get lamplight(): number {
    return BRIGHT * LAMPLIGHT[this.craft.plan.mood?.hour ?? "dusk"];
  }

  /**
   * Montre cette carte tout de suite, sans refaire sa lumière : ce qui n'y est plus
   * disparaît, ce qui est neuf se dessine à part, avec `held`, ce qu'on tient. Faux si autre
   * chose que des objets a changé, ou s'il faut un univers de plus : rien ne bouge, il faut
   * recharger. La première fois lit
   * le kit (une douzaine de ms) : à faire en arrivant, sans rien changer.
   */
  retouch(plan: Blueprint, held: readonly Thing[] = []): boolean {
    const things = [...(plan.things ?? []), ...held];
    if (
      this.gone ||
      !sameShell(plan, this.last.plan) ||
      !covers(this.last.made.layout, erasOf({ things }))
    ) {
      return false;
    }
    this.loose ??= this.loosen();
    this.held = held;
    if (plan === this.plan) {
      this.loose.show(this.missing, held);
    } else {
      this.plan = plan;
      this.arrange();
    }
    this.label();
    return true;
  }

  /**
   * Remplace les maillages par ceux-ci, un carré par image, et refait la dernière retouche.
   * Une carte dont les salles ont changé depuis arrive trop tard : on l'ignore, comme celle
   * qui attend une autre image.
   */
  renew(baked: Baked): void {
    const [now, next] = [this.last, baked].map(({ made }) => made.layout);
    if (
      this.gone ||
      !sameShell(baked.plan, this.last.plan) ||
      now!.eras.join() !== next!.eras.join()
    ) {
      return;
    }
    // (les étapes d'un `renew` pas fini n'ont encore rien créé)
    this.steps = this.stepsTo(baked);
    this.last = baked;
  }

  private async hang({ plan, made, light }: Baked): Promise<void> {
    const { samples } = made;
    const doors = await CraftDoors.load(
      ...([plan, samples, light, this.painted, made.layout] as const),
    );
    doors.onPush = (x, z) => this.onNoise?.("doors", x, z);
    this.root.add(doors.root);
    this.doors = doors;
  }

  update(dt: number, world: World, eye: Object3D): void {
    this.doors?.update(dt, world.fighters);
    this.sky.update(dt, world, eye);
    this.craft.power.forEach((on, k) => {
      const lit = k === 0 || isLit(world.works, k as 1 | 2 | 3) ? on : 0;
      const now = this.power[k]!;
      now.value += (lit - now.value) * 0.2;
    });
    if (this.sent) {
      this.sent.frustumCulled = true;
    }
    this.sent = this.steps.shift()?.() ?? null;
    if (this.sent) {
      this.sent.frustumCulled = false;
    }
  }

  dispose(): void {
    this.gone = true;
    this.steps = [];
    this.loose?.dispose();
    this.sky.dispose();
    this.signs.dispose();
    disposeTree(this.root);
    const { painted, sand, crag, soils, maps } = this;
    [painted, sand, crag, soils, ...maps].forEach((one) => one?.dispose());
  }

  /** Tout ce qu'il faut remplacer pour montrer cette carte, une étape par maillage */
  private stepsTo({ plan, made, light }: Baked): (() => Mesh | null)[] {
    const { zones, ground, rock, shade, of, samples } = made;
    const land = rock ? [ground, rock] : [ground];
    const matterOf = (zone: Zone): MeshLambertNodeMaterial => {
      const own = zone === ground ? this.sand : zone === rock && this.crag;
      return own || this.painted;
    };
    const lit = (matter: MeshLambertNodeMaterial) => (from: BufferGeometry) => {
      const mesh = new Mesh(from, matter);
      mesh.receiveShadow = true;
      return mesh;
    };
    const parts = new Map<string, Part>();
    [...zones, ...land].forEach((zone, i) => {
      if (zone.count > 0) {
        parts.set(zone.square, {
          zone,
          geometry: () =>
            litGeometry(zone, shine(zone, of[i]!, light), zone.index),
          mesh: lit(matterOf(zone)),
        });
      }
    });
    if (shade.index.length > 0) {
      const geometry = () => {
        const outline = new BufferGeometry();
        outline.setAttribute("position", new BufferAttribute(shade.places, 3));
        return outline.setIndex(new BufferAttribute(shade.index, 1));
      };
      parts.set(SHADE, { zone: shade, geometry, mesh: shadowOnly });
    }
    const { gone, fresh } = changesOf(this.last.plan, plan);
    const [dx, dz] = shiftOf(this.lattice);
    const changed = [
      ...gone.map((at) => this.last.plan.things![at]!),
      ...fresh,
    ].map(({ x, z }) => ({ x: x + dx, z: z + dz }));
    const keys = new Set([...this.pieces.keys(), ...parts.keys()]);
    return [
      ...orderOf(keys, changed).map(
        (key) => () => this.swap(key, parts.get(key), plan),
      ),
      // (où les objets neufs prennent leur lumière)
      () => {
        if (this.loose || this.onLight) {
          const nearby = new Nearby(this.lattice, samples, light);
          this.onLight?.(nearby);
          if (this.loose) {
            this.loose.nearby = nearby;
            this.loose.show(this.missing, this.held);
          }
        }
        this.doors?.shine(samples, light);
        return null;
      },
    ];
  }

  /** Remplace un maillage sur place : la carte graphique garde tout ce qu'elle a préparé */
  private swap(
    key: string,
    part: Part | undefined,
    plan: Blueprint,
  ): Mesh | null {
    const old = this.pieces.get(key);
    let mesh = old?.mesh ?? null;
    if (!part) {
      this.pieces.delete(key);
      discard(mesh!);
      mesh = null;
    } else {
      const geometry = part.geometry();
      if (mesh) {
        mesh.geometry.dispose();
        mesh.geometry = geometry;
      } else {
        this.root.add((mesh = part.mesh(geometry)));
      }
      this.pieces.set(key, { mesh, plan, veil: new Veil(part.zone) });
    }
    this.arrange();
    return mesh;
  }

  /** Cache ce qui n'est plus dans la carte montrée, et dessine à part ce qui y manque */
  private arrange(): void {
    const { pieces, plan } = this;
    const [dx, dz] = shiftOf(this.lattice);
    // (pendant un `renew`, les maillages viennent de deux cartes)
    const plans = new Set([...pieces.values()].map((piece) => piece.plan));
    const gone = new Map(
      [...plans].map((from) => [from, new Set(changesOf(from, plan).gone)]),
    );
    const known = new Map(
      [...plans].map((from) => [from, new Set(from.things)]),
    );
    pieces.forEach(({ mesh, veil, plan }) => {
      const index = mesh.geometry.index!;
      veil.hide(gone.get(plan)!, (first, count) => {
        index.addUpdateRange(first, count);
        index.needsUpdate = true;
      });
      index.array = veil.index;
    });
    const lacks = (key: string, thing: Thing): boolean => {
      const from = pieces.get(key)?.plan;
      return !from || !known.get(from)!.has(thing);
    };
    this.missing = (plan.things ?? []).flatMap((thing) => {
      // (ce qui se casse ou qui vit n'est jamais soudé : props-view.ts, extras/)
      if (breaks(thing) || isExtra(thing)) {
        return [];
      }
      // (une voiture non plus : cars-view.ts ; son ombre, si, avec celles des murs)
      const car = isCar(thing);
      if (car && !this.visit) {
        return [];
      }
      const body = car || lacks(squareOf(thing.x + dx, thing.z + dz), thing);
      const shadow = lacks(SHADE, thing);
      return body || shadow ? { thing, body, shadow } : [];
    });
    this.loose?.show(this.missing, this.held);
  }

  /** Le texte des pancartes, et de celle qu'on tient */
  private label(): void {
    const things = [...this.held, ...(this.plan.things ?? [])];
    this.signs.show(placardsIn(things, shiftOf(this.lattice)));
  }

  private loosen(): LooseThings {
    const { made, light } = this.last;
    const loose = new LooseThings(
      ...([readKit(this.kit), this.lattice, this.painted] as const),
      new Nearby(this.lattice, made.samples, light),
      made.layout,
    );
    this.root.add(loose.root);
    return loose;
  }

  /**
   * La matière reçoit le vrai soleil et son ombre. Le ciel, lui, est réduit à ce que le
   * sommet en voit (`aoNode` ne touche que la lumière ambiante), et les lampes
   * s'ajoutent par circuit : en éteindre un ne coûte qu'un nombre.
   */
  private material(paint: Node<"vec3">): MeshLambertNodeMaterial {
    const material = new MeshLambertNodeMaterial();
    const kept = attribute<"vec4">("color", "vec4");
    const lamp = attribute<"vec4">("lamp", "vec4");
    const tone = attribute<"vec4">("tone", "vec4");
    const color = this.sky.soak(paint.mul(kept.rgb));
    const [one, two, three, four] = this.power;
    const glow = lamp.x
      .mul(lamp.x)
      .mul(one)
      .add(lamp.y.mul(lamp.y).mul(two))
      .add(lamp.z.mul(lamp.z).mul(three))
      .add(lamp.w.mul(lamp.w).mul(four));
    material.colorNode = color;
    material.aoNode = mix(INDOORS, 1, kept.a);
    material.emissiveNode = color
      .mul(vec3(tone.rgb))
      .mul(glow.mul(this.lamplight));
    return material;
  }
}

/** Soude et éclaire cette carte, pour y jouer tout de suite ; les ouvriers repartent */
async function bake(
  { plan, report }: Craft,
  kit: ArrayBuffer,
  eras: readonly Era[],
): Promise<Baked> {
  const crew = new CraftCrew();
  try {
    const start = performance.now();
    const baked = await crew.bake(plan, kit, eras);
    const { read, weld } = baked.made.times;
    const light = performance.now() - start - read - weld;
    Object.assign(report, { read, weld, light, workers: crew.size });
    return baked;
  } finally {
    crew.dismiss();
  }
}
