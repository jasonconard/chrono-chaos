import { Vector3 } from "three/webgpu";
import type { Arsenal } from "../render/arsenal";
import { CharacterView } from "../render/character-view";
import { DizzyStars } from "../render/dizzy-stars";
import { FighterView } from "../render/fighter-view";
import type { Stage } from "../render/stage";
import type { Fighter } from "../sim/fighter";
import type { World } from "../sim/world";

/** Ombres des adversaires : jusqu'à cette distance (m) */
const SHADE = 20;

/** Les adversaires à l'écran */
const rivals = ({ fighters, me }: World) => fighters.filter((f) => f !== me);

export class Troupe {
  readonly views: readonly FighterView[];
  /** Le joueur de cet écran : on ne le voit que dans le dernier ralenti */
  private mine: FighterView | null = null;
  private gone = false;
  private readonly stars: DizzyStars;
  private readonly head = new Vector3();

  private constructor(
    stage: Stage,
    private readonly world: World,
    bodies: readonly CharacterView[],
    arsenal: Arsenal,
  ) {
    this.views = bodies.map(
      (body, i) => new FighterView(body, rivals(world)[i]!, arsenal),
    );
    this.stars = new DizzyStars(Math.max(1, bodies.length));
    stage.scene.add(this.stars.mesh, ...this.views.map(({ root }) => root));
  }

  static async load(
    stage: Stage,
    world: World,
    arsenal: Arsenal,
  ): Promise<Troupe> {
    const bodies = await Promise.all(
      rivals(world).map(({ cast }) =>
        CharacterView.load(`assets/cast/${cast}.glb`),
      ),
    );
    const troupe = new Troupe(stage, world, bodies, arsenal);
    if (world.match) {
      // (sans faire attendre le début de la partie)
      void troupe.dress(stage, arsenal).catch(() => undefined);
    }
    return troupe;
  }

  private async dress(stage: Stage, arsenal: Arsenal): Promise<void> {
    const { me } = this.world;
    const body = await CharacterView.load(`assets/cast/${me.cast}.glb`);
    if (this.gone) {
      body.dispose();
      return;
    }
    this.mine = new FighterView(body, me, arsenal);
    this.mine.root.visible = false;
    stage.scene.add(this.mine.root);
  }

  /** Comme `of`, mais montre aussi le joueur de cet écran */
  actor(fighter: Fighter): FighterView | null {
    return fighter === this.world.me ? this.mine : this.of(fighter);
  }

  hideMine(): void {
    if (this.mine) {
      this.mine.root.visible = false;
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
  }

  update(dt: number, alpha: number): void {
    const { match, fighters } = this.world;
    const most = match?.over ? Math.max(...fighters.map((f) => f.kills)) : 0;
    this.stars.tick(dt);
    this.views.forEach((view, i) => {
      const { fighter } = view;
      const winner = match?.over ? fighter.kills === most : null;
      view.update(dt, alpha, winner);
      const { x, z } = this.world.me.body;
      const gap = Math.hypot(fighter.body.x - x, fighter.body.z - z);
      view.shade(gap < SHADE);
      const { alive, fatal, since } = fighter;
      const dizzy =
        !alive &&
        (fatal === "head" || fatal === "leg") &&
        since > 0.4 &&
        since < 2.9;
      this.stars.set(i, dizzy ? view.headAt(this.head) : null);
    });
  }

  dispose(): void {
    this.gone = true;
    this.mine?.dispose();
    this.views.forEach((view) => view.dispose());
  }
}
