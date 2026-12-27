import { type Camera, Group } from "three/webgpu";
import type { Extra } from "../../craft/extras-at";
import type { Nerves } from "../../craft/startle";
import type { Block } from "../../sim/room";
import type { Glow } from "../works/matter";
import { Herd } from "./herd";
import { People } from "./people";
import { Wardrobe } from "./wardrobe";

interface Setting {
  /** La lumière de la carte : les lampes éclairent aussi les figurants */
  readonly glow?: Glow;
  /** Les murs : par où un oiseau effrayé peut s'en aller */
  readonly blocks?: readonly Block[];
  /** À redessiner : des modèles viennent d'arriver */
  readonly wake?: () => void;
}

const same = (a: Extra, b: Extra | undefined): boolean =>
  a.id === b?.id &&
  a.x === b.x &&
  a.y === b.y &&
  a.z === b.z &&
  a.turn === b.turn &&
  a.scale === b.scale;

/** Les figurants d'une carte : en jeu, pendant la visite, et dans la maquette */
export class ExtrasView {
  readonly root = new Group();
  private readonly people: People;
  private readonly herd: Herd;
  private readonly wake: () => void;
  private all: readonly Extra[] = [];
  private level: readonly [top: number, deep: number] | null = null;
  private gone = false;

  /** `wardrobe` lui appartient désormais ; déjà plein, tout se montre tout de suite */
  constructor(
    private readonly wardrobe: Wardrobe,
    { glow, blocks, wake = () => undefined }: Setting = {},
  ) {
    this.people = new People((id) => wardrobe.role(id), glow);
    this.herd = new Herd(glow, blocks);
    this.wake = wake;
    this.root.add(this.people.root, this.herd.root);
  }

  /** Montre ceux-là ; ceux dont le modèle manque arrivent dès qu'il est chargé */
  show(all: readonly Extra[]): void {
    const { wardrobe } = this;
    const ready = all.every((one) => wardrobe.has(one));
    const kept = all.length === this.all.length;
    if (ready && kept && all.every((one, i) => same(one, this.all[i]))) {
      return;
    }
    this.all = all;
    this.draw();
    if (!ready) {
      void wardrobe.bring(all).then(() => {
        if (!this.gone) {
          this.draw();
          this.wake();
        }
      });
    }
  }

  /** La lumière de la carte vient d'être refaite */
  soak(nearby: Glow["nearby"]): void {
    this.people.soak(nearby);
    this.herd.soak(nearby);
  }

  /** Pour la maquette : rien au-dessus de `top` (m), et plus sombre sous `deep` */
  under(top: number, deep: number): void {
    this.level = [top, deep];
    this.people.under(top, deep);
    this.herd.under(top, deep);
  }

  /** `nerves` : ceux de la liste montrée ; sans eux, rien ne leur fait peur */
  update(dt: number, eye: Camera, nerves: Nerves | null = null): void {
    this.people.update(dt, eye, nerves);
    this.herd.update(dt, eye, nerves);
  }

  dispose(): void {
    this.gone = true;
    this.people.dispose();
    this.herd.dispose();
    this.wardrobe.dispose();
    this.root.removeFromParent();
  }

  private draw(): void {
    const { all, wardrobe, level } = this;
    this.people.show(all);
    this.herd.show(all, wardrobe.menagerie);
    if (level) {
      this.under(...level);
    }
    wardrobe.tidy(
      new Set(all.flatMap((one) => (one.kind === "person" ? one.id : []))),
    );
  }
}
