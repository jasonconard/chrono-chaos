import { type Object3D, Vector3 } from "three/webgpu";
import type { Arsenal } from "../render/arsenal";
import { ALLY, AlliesView, SICK } from "../render/allies-view";
import type { CharacterView } from "../render/character-view";
import { DizzyStars } from "../render/dizzy-stars";
import { FighterView, VEIL } from "../render/fighter-view";
import { rimOf } from "../render/omen";
import { loadBody } from "../render/look/body";
import { closeShops } from "../render/look/tailor";
import type { Stage } from "../render/stage";
import type { Fighter } from "../sim/fighter";
import { sided } from "../sim/quests";
import { allied, wins } from "../sim/score";
import type { World } from "../sim/world";

/** Ombres des adversaires : jusqu'à cette distance (m) */
const SHADE = 20;

const WARM = 5;

/** Les adversaires à l'écran */
const rivals = ({ fighters, me }: World) => fighters.filter((f) => f !== me);

export class Troupe {
  readonly views: readonly FighterView[];
  /** Le joueur de cet écran : on ne le voit que dans le ralenti, ou en mourant */
  private mine: FighterView | null = null;
  /** Il tombe sous nos yeux ; `inside` : la caméra est dans sa tête perdue */
  private falling: "no" | "seen" | "inside" = "no";
  /** Images où le montrer, minuscule : sa première chute ne fera pas saccader */
  private warm = 0;
  private gone = false;
  private readonly stars: DizzyStars;
  /** Les alliés, ou les contaminés ; nul dans les autres modes */
  private readonly allies: AlliesView | null;
  /** D'où l'on regarde : le joueur, ou celui qu'il suit une fois éliminé */
  focus: Fighter;
  /** Ce que la carte a perdu de lumière (0 à 1) */
  dark = 0;
  private readonly head = new Vector3();

  private constructor(
    stage: Stage,
    private readonly world: World,
    bodies: readonly CharacterView[],
    arsenal: Arsenal,
  ) {
    this.views = bodies.map(
      (body, i) =>
        new FighterView(body, rivals(world)[i]!, arsenal, world.room.blocks),
    );
    this.focus = world.me;
    const { mode } = world.rules;
    const marks = sided(mode) || mode === "virus" || mode === "horde";
    this.allies = marks ? new AlliesView(Math.max(1, bodies.length)) : null;
    if (this.allies) {
      stage.scene.add(this.allies.mesh);
    }
    this.stars = new DizzyStars(Math.max(1, bodies.length));
    stage.scene.add(this.stars.mesh, ...this.views.map(({ root }) => root));
    for (const { head } of this.views)
      if (head) stage.scene.add(...[head].flat());
  }

  static async load(
    stage: Stage,
    world: World,
    arsenal: Arsenal,
  ): Promise<Troupe> {
    const bodies = await Promise.all(
      rivals(world).map((who) => loadBody(who, world.stealth !== null)),
    );
    const troupe = new Troupe(stage, world, bodies, arsenal);
    if (world.match) {
      // (sans faire attendre le début de la partie)
      void troupe
        .dress(stage, arsenal)
        .catch(() => undefined)
        .finally(closeShops);
    }
    return troupe;
  }

  private async dress(stage: Stage, arsenal: Arsenal): Promise<void> {
    const { me } = this.world;
    const body = await loadBody(me);
    if (this.gone) {
      body.dispose();
      return;
    }
    this.mine = new FighterView(body, me, arsenal, this.world.room.blocks);
    this.mine.hide();
    stage.scene.add(this.mine.root, ...[this.mine.head ?? []].flat());
    this.warm = WARM;
  }

  /** Comme `of`, mais montre aussi le joueur de cet écran */
  actor(fighter: Fighter): FighterView | null {
    return fighter === this.world.me ? this.mine : this.of(fighter);
  }

  /** Son corps est prêt à être montré */
  get ready(): boolean {
    return this.mine !== null && this.warm === 0;
  }

  /** Une copie de son corps, pour la silhouette ; nulle tant qu'il n'est pas chargé */
  double(): CharacterView | null {
    return this.ready ? this.mine!.double() : null;
  }

  /** Le joueur qui tombe sous nos yeux */
  get fallen(): FighterView | null {
    return this.falling === "no" ? null : this.mine;
  }

  /** Il meurt : son corps prend la place de ses yeux. À appeler avant que sa tête saute. */
  fall(inside: boolean): void {
    if (this.mine) {
      this.mine.remember();
      this.mine.clean();
      this.mine.stand();
      this.falling = inside ? "inside" : "seen";
    }
  }

  hideMine(): void {
    this.falling = "no";
    this.mine?.hide();
  }

  /** `camera` : devant elle, minuscule, pour que ses matières soient prêtes */
  private showMine(dt: number, alpha: number, camera: Object3D): void {
    const { mine } = this;
    if (mine && this.warm > 0 && this.falling === "no") {
      this.warm--;
      mine.perform(true, dt);
      mine.root.scale.setScalar(1e-3);
      camera.localToWorld(mine.root.position.set(0, 0, -1));
      if (this.warm === 0) {
        mine.hide();
      }
    } else if (mine && this.falling !== "no") {
      mine.update(dt, alpha, null);
      if (mine.head && this.falling === "inside") {
        mine.head.visible = false;
      }
    }
  }

  of(fighter: Fighter): FighterView | null {
    return this.views.find((view) => view.fighter === fighter) ?? null;
  }

  /** Avant chaque pas de simulation */
  remember(): void {
    for (const view of this.views) {
      view.remember();
    }
    this.fallen?.remember();
  }

  /** Le ralenti ne les montre pas */
  hideAllies(): void {
    this.allies?.hide();
  }

  update(dt: number, alpha: number, camera: Object3D): void {
    const { match, me } = this.world;
    this.stars.tick(dt);
    this.showMine(dt, alpha, camera);
    this.views.forEach((view, i) => {
      const { fighter } = view;
      const winner = match?.over ? wins(this.world, fighter) : null;
      view.veil = allied(fighter, me) ? VEIL.ally : VEIL.foe;
      const { x, z } = this.focus.body;
      const gap = Math.hypot(fighter.body.x - x, fighter.body.z - z);
      view.moonlit = rimOf(this.dark, gap);
      view.update(dt, alpha, winner);
      view.shade(gap < SHADE);
      const { alive, fatal, since, headless } = fighter;
      const dizzy =
        !alive &&
        !headless &&
        !fighter.stays &&
        (fatal === "head" || fatal === "leg") &&
        since > 0.4 &&
        (since < 2.9 || fighter.asleep);
      this.stars.set(i, dizzy ? view.headAt(this.head) : null);
      // (au virus : qui fuir pour les sains, qui attraper pour les contaminés)
      const { mode } = this.world.rules;
      const mark =
        mode === "virus" ? fighter.sick || me.sick : allied(fighter, me);
      const shown = mark && alive && !match?.over;
      this.allies?.set(
        i,
        shown ? view.headAt(this.head) : null,
        camera,
        fighter.sick ? SICK : ALLY,
      );
    });
  }

  dispose(): void {
    this.gone = true;
    this.mine?.dispose();
    this.views.forEach((view) => view.dispose());
  }
}
