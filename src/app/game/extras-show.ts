import type { Camera, Object3D } from "three/webgpu";
import type { Blueprint } from "../craft/blueprint";
import { type Extra, extrasOf } from "../craft/extras-at";
import { Nerves } from "../craft/startle";
import { ExtrasView } from "../render/extras/extras-view";
import { Wardrobe } from "../render/extras/wardrobe";
import type { Glow } from "../render/works/matter";
import type { Block } from "../sim/room";

type Point = { readonly x: number; readonly y: number; readonly z: number };

/** Les figurants d'une carte, et leurs modèles, chargés */
interface Troop {
  readonly all: readonly Extra[];
  readonly wardrobe: Wardrobe;
}

/** Charge ceux de cette carte ; nul, sans rien charger, si elle n'en a pas */
export async function extrasFor(
  plan: Blueprint | undefined,
  load?: (url: string) => Promise<Object3D>,
): Promise<Troop | null> {
  const all = plan ? extrasOf(plan) : [];
  if (all.length === 0) {
    return null;
  }
  const wardrobe = new Wardrobe(load);
  await wardrobe.bring(all);
  return { all, wardrobe };
}

/**
 * Les bêtes et les gens de la carte, pendant une partie. Un tir tout près leur fait peur :
 * rien n'en change la partie ni ne passe par le réseau, chaque appareil anime les siens.
 */
export class ExtrasShow {
  private readonly view: ExtrasView;
  private readonly nerves: Nerves;

  /** `blocks` : les murs, qu'un oiseau qui s'envole contourne */
  constructor(
    { all, wardrobe }: Troop,
    glow: Glow | undefined,
    blocks: readonly Block[],
  ) {
    this.view = new ExtrasView(wardrobe, { ...(glow && { glow }), blocks });
    this.view.show(all);
    this.nerves = new Nerves(all);
  }

  get root(): Object3D {
    return this.view.root;
  }

  /** Un tir, d'où il part à où il arrive ; `from` nul : seul compte l'impact */
  shot(from: Point | null, to: Point): void {
    this.nerves.shot(from, to);
  }

  blast(at: Point): void {
    this.nerves.blast(at);
  }

  /** A-t-il peur ? Pour les essais */
  scared(i: number): boolean {
    return this.nerves.isScared(i);
  }

  update(dt: number, eye: Camera): void {
    this.nerves.step(dt);
    this.view.update(dt, eye, this.nerves);
  }

  /** Une nouvelle partie commence : tout le monde a oublié */
  reset(): void {
    this.nerves.calm();
  }

  dispose(): void {
    this.view.dispose();
  }
}
