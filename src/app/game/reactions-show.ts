import { Color, Group, Vector3 } from "three/webgpu";
import { type Ear, heardFrom } from "../audio/heard";
import type { ReactionSound } from "../audio/reaction-sounds";
import type { Sounds } from "../audio/sounds";
import { type Reactive, type ReactionKind, touched } from "../craft/reactions";
import { disposeTree } from "../render/dispose";
import type { Effects } from "../render/effects";
import { Bits, RECIPES } from "../render/reactions/bits";
import { DeadScreens } from "../render/reactions/dead-screens";
import { FlyingSheets } from "../render/reactions/flying-sheets";
import { Leaks } from "../render/reactions/leaks";
import { lightIn } from "../render/reactions/light";
import type { Reaction } from "../render/reactions/reaction";
import { Rings } from "../render/reactions/rings";
import type { Glow } from "../render/works/matter";
import type { ShotHit } from "../sim/trace";

type Point = { readonly x: number; readonly y: number; readonly z: number };

interface Stagehands {
  readonly sounds: Pick<Sounds, "play">;
  readonly effects: Pick<Effects, "splat" | "splash" | "smoke">;
  /** Celui qu'on suit : d'où l'on entend */
  readonly ear: () => Ear;
}

const SPARKS = ["#9fe0ff", "#dff3f7", "#ffd98a"] as const;

/**
 * Les objets qui réagissent aux balles : un écran éclate, une fontaine fuit… Rien n'en
 * change la partie ni ne passe par le réseau : chaque appareil le joue pour lui, dès qu'il
 * voit arriver un tir, le sien ou celui d'un autre.
 */
export class ReactionsShow {
  readonly root = new Group();
  private readonly views: Readonly<Record<ReactionKind, Reaction>>;
  private readonly list: readonly Reaction[];
  private readonly light = new Color();
  private readonly spot = new Vector3();

  /** `glow` : la lumière de la carte, pour ce qui vole et ce qui coule */
  constructor(
    private readonly all: readonly Reactive[],
    private readonly hands: Stagehands,
    private readonly glow?: Glow,
  ) {
    this.views = {
      screen: new DeadScreens(all),
      leak: new Leaks(all, (at, force) => this.play(at, "leak", force * 0.8)),
      sheets: new FlyingSheets(all),
      ring: new Rings(all, (at) => this.play(at, "ring", 0.9)),
      ...{ clang: new Bits(all, RECIPES.clang) },
      ...{ cluck: new Bits(all, RECIPES.cluck) },
      ...{ brew: new Bits(all, RECIPES.brew) },
      ...{ ghost: new Bits(all, RECIPES.ghost) },
      ...{ chime: new Bits(all, RECIPES.chime) },
      ...{ chord: new Bits(all, RECIPES.chord) },
      ...{ quack: new Bits(all, RECIPES.quack) },
      ...{ leaves: new Bits(all, RECIPES.leaves) },
    };
    this.list = Object.values(this.views);
    for (const { root } of this.list) {
      this.root.add(root);
    }
  }

  /** Un tir arrive là ; `from` : d'où il part, s'il va tout droit */
  hit(from: Point | null, hit: ShotHit): void {
    const touch = touched(this.all, from, hit);
    if (!touch) {
      return;
    }
    const { at, x, y, z } = touch;
    const { nx, ny, nz } = hit;
    // (la lumière se lit un peu devant l'objet, pas dedans)
    this.spot.set(x + nx * 0.4, y + ny * 0.4, z + nz * 0.4);
    const light = lightIn(this.glow, this.spot, this.light);
    const { kind } = this.all[at]!;
    if (this.views[kind].start(at, { x, y, z, nx, ny, nz, light })) {
      this.accompany(kind, at, this.spot.set(x, y, z));
    }
  }

  update(dt: number): void {
    for (const view of this.list) {
      view.update(dt);
    }
  }

  /** Une nouvelle partie : les écrans se rallument, tout le reste s'arrête */
  reset(): void {
    this.list.forEach((view) => view.clear());
  }

  dispose(): void {
    disposeTree(this.root);
  }

  /** Les éclats et le bruit du coup lui-même */
  private accompany(kind: ReactionKind, at: number, spot: Vector3): void {
    const { effects } = this.hands;
    switch (kind) {
      case "screen":
        SPARKS.forEach((tone) => effects.splat(spot, tone));
        effects.smoke(spot);
        return this.play(at, "implode", 1.2);
      case "leak":
        return effects.splash(spot.x, spot.y, spot.z, false);
      case "sheets":
        return this.play(at, "copies", 0.9);
      case "clang":
        effects.splat(spot, SPARKS[2]);
        return this.play(at, "clang", 1);
      case "cluck":
      case "brew":
      case "ghost":
      case "chime":
      case "chord":
      case "quack":
      case "leaves":
        return this.play(at, kind, 0.9);
      case "ring":
        return;
    }
  }

  private play(at: number, name: ReactionSound, loud: number): void {
    const { volume, pan } = heardFrom(this.hands.ear(), this.all[at]!);
    this.hands.sounds.play(name, Math.min(1, volume * loud), pan);
  }
}
