import { type Object3D, PerspectiveCamera } from "three/webgpu";
import type { Blueprint, Era, Thing } from "../craft/blueprint";
import { breaks } from "../craft/breakables";
import { extrasIn } from "../craft/extras-at";
import { fixturesIn } from "../craft/fixtures";
import type { Craft } from "../game/craft";
import type { Pane } from "../sim/glass";
import { type World, createWorld } from "../sim/world";
import { Arsenal } from "./arsenal";
import { CraftView } from "./craft-view";
import { disposeTree } from "./dispose";
import { ExtrasView } from "./extras/extras-view";
import { Wardrobe } from "./extras/wardrobe";
import { GlassView } from "./glass-view";
import { KitsView } from "./kits-view";
import { type Carried, Marks } from "./marks";
import { PickupsView } from "./pickups-view";
import { PropsView } from "./props-view";
import type { CreatedRenderer } from "./renderer-factory";
import { PHOTO, postcard } from "./snapshot";
import { verticalFov } from "./fov";
import { Stage } from "./stage";
import { StillWorks } from "./still-works";

const fragileIn = ({ things = [] }: Blueprint): readonly Thing[] =>
  things.filter(breaks);

/** Une carte vue du dedans, telle qu'en jeu, et ce qu'on est en train d'y retoucher */
export class VisitScene {
  readonly stage: Stage;
  world: World;
  private readonly marks = new Marks();
  private readonly kits: KitsView;
  private readonly glass: GlassView | null;
  private readonly pickups: PickupsView | null;
  private props: PropsView;
  /** Ses boutons, ses portes…, au repos ; nuls si elle n'en a pas */
  private works: StillWorks | null = null;
  /** Ses bêtes et ses gens, avec celui qu'on tient ; nuls jusqu'au premier */
  private extras: ExtrasView | null = null;

  private constructor(
    private craft: Craft,
    readonly view: CraftView,
    private readonly arsenal: Arsenal | null,
    private readonly wardrobe: Wardrobe,
    private readonly shift: readonly [number, number],
  ) {
    const { room, plan } = craft;
    this.stage = new Stage(room);
    this.world = createWorld(room);
    const { kits, pickups, panes, props } = this.world;
    this.kits = new KitsView(kits);
    this.glass = panes.length > 0 ? new GlassView(panes as Pane[]) : null;
    this.pickups = arsenal && new PickupsView(pickups, arsenal);
    this.props = new PropsView(props);
    this.fragile = fragileIn(plan);
    this.marks.root.position.set(shift[0], 0, shift[1]);
    this.add(this.view, this.kits, this.glass, this.pickups);
    this.add(this.props, this.marks, arsenal?.racks);
    this.rig();
    this.people(plan, []);
  }

  /** Ce qui se casse, tel que montré */
  private fragile: readonly Thing[];

  static async open(
    craft: Craft,
    shift: readonly [number, number],
    /** Des univers en plus des siens, pour y poser autre chose */
    eras: readonly Era[] = [],
  ): Promise<VisitScene> {
    const wardrobe = new Wardrobe();
    // (les armes et les figurants ne se chargent que s'il y en a à montrer)
    const [view, arsenal] = await Promise.all([
      CraftView.load(craft, eras, true),
      craft.plan.arms.length > 0
        ? Arsenal.load("assets/weapons/arsenal.glb")
        : null,
      wardrobe.bring(extrasIn(craft.plan.things ?? [], shift)),
    ]);
    return new VisitScene(craft, view, arsenal, wardrobe, shift);
  }

  /** Faux : la carte a trop changé pour être retouchée, il faut la rouvrir */
  retouch(craft: Craft, held: readonly Thing[]): boolean {
    if (!this.view.retouch(craft.plan, held)) {
      return false;
    }
    if (craft.room !== this.world.room) {
      const before = JSON.stringify(fixturesIn(this.craft));
      this.world = createWorld(craft.room);
      this.craft = craft;
      // (les fils peuvent changer sans que rien d'autre ne bouge)
      if (JSON.stringify(fixturesIn(craft)) !== before) {
        this.rig();
      }
    }
    this.people(craft.plan, held);
    const fragile = fragileIn(craft.plan);
    const same = fragile.every((one, k) => one === this.fragile[k]);
    if (!same || fragile.length !== this.fragile.length) {
      this.fragile = fragile;
      disposeTree(this.props.root);
      this.props = new PropsView(this.world.props);
      this.add(this.props);
    }
    return true;
  }

  /** Ce qu'on vise, ou ce qu'on tient ; nul : rien */
  mark(marks: Carried | null): void {
    this.marks.carried(marks);
  }

  update(dt: number): void {
    this.view.update(dt, this.world, this.stage.camera);
    this.kits.update(dt);
    this.glass?.update(dt);
    this.pickups?.update(dt);
    this.props.update(dt);
    this.works?.update(dt);
    this.extras?.update(dt, this.stage.camera);
  }

  /** Ce qu'on a sous les yeux, sans le cadre de ce qu'on vise */
  async photo(gpu: CreatedRenderer): Promise<string> {
    const { scene, camera } = this.stage;
    const aspect = PHOTO.width / PHOTO.height;
    const eye = new PerspectiveCamera(verticalFov(aspect), aspect);
    eye.near = camera.near;
    eye.far = camera.far;
    eye.updateProjectionMatrix();
    camera.matrixWorld.decompose(eye.position, eye.quaternion, eye.scale);
    this.marks.root.visible = false;
    try {
      const shot = postcard(gpu, scene, eye);
      // (l'image est dessinée tout de suite, puis lue)
      this.marks.root.visible = true;
      return await shot;
    } finally {
      this.marks.root.visible = true;
    }
  }

  dispose(): void {
    this.view.dispose();
    this.marks.dispose();
    this.extras?.dispose();
    this.arsenal?.dispose();
    this.stage.scene.children.slice().forEach((child) => disposeTree(child));
  }

  private rig(): void {
    const fixtures = fixturesIn(this.craft);
    this.works?.dispose();
    this.works = fixtures
      ? new StillWorks(fixtures, { glow: this.view.glow })
      : null;
    this.add(this.works);
    this.listen();
  }

  /** Les figurants de la carte, et ceux qu'on tient */
  private people({ things = [] }: Blueprint, held: readonly Thing[]): void {
    const all = extrasIn([...things, ...held], this.shift);
    if (!this.extras && all.length > 0) {
      const { glow } = this.view;
      this.extras = new ExtrasView(this.wardrobe, { glow });
      this.add(this.extras);
      this.listen();
    }
    this.extras?.show(all);
  }

  /** La lumière refaite va aussi à ce qui n'est pas soudé à la carte */
  private listen(): void {
    if (this.works || this.extras) {
      this.view.onLight = (nearby) => {
        this.works?.soak(nearby);
        this.extras?.soak(nearby);
      };
    }
  }

  private add(
    ...views: readonly ({ readonly root: Object3D } | null | undefined)[]
  ): void {
    for (const view of views) {
      if (view) {
        this.stage.scene.add(view.root);
      }
    }
  }
}
