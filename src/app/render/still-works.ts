import { Group, type Mesh } from "three/webgpu";
import type { Fixtures } from "../craft/fixtures";
import type { Room } from "../sim/room";
import { createTrap } from "../sim/trap";
import { discard, disposeTree } from "./dispose";
import { TrapView } from "./trap-view";
import { TurretView } from "./turret-view";
import { type Matters, WorksView } from "./works-view";
import type { Glow, Setting } from "./works/matter";

/** Les mécanismes d'une carte au repos : dans la maquette de l'éditeur, et en visite */
export class StillWorks {
  readonly root = new Group();
  private readonly view: WorksView;
  private readonly turret: TurretView | null;
  private readonly trap: TrapView | null;

  /** `lent` : des matières prêtées, qu'il ne libère pas */
  constructor(
    private readonly fixtures: Fixtures,
    setting: Pick<Setting, "glow"> = {},
    private readonly lent?: Matters,
  ) {
    const { turret, trap } = fixtures;
    this.view = new WorksView(fixtures, setting, lent);
    this.turret = turret ? new TurretView(turret) : null;
    // (du reste de l'arène, il ne lit rien)
    const armed = createTrap({ trap } as Room);
    this.trap = armed && new TrapView(armed);
    for (const view of [this.view, this.turret, this.trap]) {
      if (view) {
        this.root.add(view.root);
      }
    }
  }

  soak(nearby: Glow["nearby"]): void {
    this.view.soak(nearby);
  }

  /** Rien de ce qui part de plus haut que `top` (m) ; les autres sont coupés dans leur matière */
  under(top: number): void {
    const { turret, trap } = this.fixtures;
    if (this.turret) {
      this.turret.root.visible = turret!.y < top;
    }
    if (this.trap) {
      this.trap.root.visible = trap!.min[1] < top;
    }
  }

  update(dt: number): void {
    this.view.update(dt, null);
  }

  dispose(): void {
    if (this.lent) {
      (this.view.root.children.slice() as Mesh[]).forEach(discard);
    }
    disposeTree(this.root);
  }
}
