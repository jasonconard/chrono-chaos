import { Group, type Material } from "three/webgpu";
import type { Fixtures } from "../craft/fixtures";
import type { Act, Play } from "./works/act";
import { MoverAct, PortalAct, SpringAct, SwitchAct } from "./works/acts";
import { CameraAct } from "./works/camera";
import { Cast, FADE } from "./works/cast";
import { DeskAct, camsFor } from "./works/desk";
import { FootAct } from "./works/foot";
import { LustreAct } from "./works/lustre";
import { type Glow, type Setting, worksMatter } from "./works/matter";
import { Pools, type SheetMatter, sheetMatter } from "./works/portal";

/** Les deux matières d'une vue ; la maquette, refaite à chaque geste, garde les siennes */
export interface Matters {
  readonly solid: Material;
  readonly sheet: SheetMatter;
}

export const mattersOf = (setting: Setting): Matters => ({
  solid: worksMatter(setting),
  sheet: sheetMatter(setting.cut),
});

/**
 * Les mécanismes d'une carte : tout ce qui est solide en un seul maillage (works/rig.ts), et
 * les nappes des téléporteurs en un second. Une partie donne leur état ; sans elle, ils sont
 * au repos : c'est ce que montrent la maquette de l'éditeur et la visite.
 */
export class WorksView {
  readonly root = new Group();
  /** Une porte ou une plateforme arrive au bout de sa course */
  onStop: ((at: number) => void) | null = null;
  private readonly cast = new Cast();
  private readonly pools: Pools;
  private readonly portals: readonly PortalAct[];
  private readonly springs: readonly SpringAct[];
  private readonly acts: readonly Act[];

  /** `glow` : en jeu, la lumière de la carte */
  constructor(
    { works, style, turret, chandelier }: Omit<Fixtures, "trap">,
    { glow }: Pick<Setting, "glow"> = {},
    { solid, sheet }: Matters = mattersOf({ glow }),
  ) {
    const { cast } = this;
    const { cameras = [], screens = [] } = works;
    this.pools = new Pools(works.portals, sheet);
    const stop = (at: number) => this.onStop?.(at);
    this.portals = works.portals.map(
      (spot, at) => new PortalAct(cast, this.pools, spot, at),
    );
    this.springs = works.springs.map((spot) => new SpringAct(cast, spot));
    this.acts = [
      ...works.switches.map((spot, at) => new SwitchAct(cast, spot, at)),
      ...works.movers.map((spot, at) => new MoverAct(cast, spot, at, stop)),
      ...this.portals,
      ...this.springs,
      ...(turret ? [new FootAct(cast, turret, style, works.turret)] : []),
      ...hung(cast, chandelier, style),
      ...screens.map(
        (spot) => new DeskAct(cast, spot, camsFor(spot, cameras.length)),
      ),
      ...cameras.map((spot, at) => new CameraAct(cast, spot, at)),
    ];
    this.root.add(cast.weld(solid), this.pools.mesh);
    // (assez pour que chaque lampe ait fini de s'allumer)
    this.update(FADE, null);
    if (glow) {
      this.soak(glow.nearby);
    }
  }

  /** La lumière de la carte, à cette place, sur chaque pièce ; à redonner quand elle change */
  soak(nearby: Glow["nearby"]): void {
    this.cast.soak(nearby);
  }

  /** Avant chaque pas de la simulation : l'image tombe entre deux pas */
  remember(play: Play): void {
    for (const act of this.acts) {
      act.remember?.(play);
    }
  }

  /** `alpha` : la part du pas en cours, comme pour les corps ; 1, là où en est la partie */
  update(dt: number, play: Play | null, alpha = 1): void {
    for (const act of this.acts) {
      act.update(dt, play, alpha);
    }
    for (const portal of this.portals) {
      if (portal.lit) {
        this.pools.turn(dt);
        break;
      }
    }
  }

  /** Quelqu'un vient de partir de ce tremplin */
  fling(at: number): void {
    this.springs[at]?.fling();
  }

  /** Quelqu'un vient de passer par ce téléporteur */
  warp(at: number): void {
    this.portals[at]?.warp();
  }
}

/** Le lustre d'une carte pend d'un plafond ; celui du château a sa propre vue */
const hung = (
  cast: Cast,
  spot: Fixtures["chandelier"],
  style: Fixtures["style"],
): readonly Act[] =>
  spot?.chain !== undefined && spot.top !== undefined
    ? [
        new LustreAct(
          cast,
          { ...spot, chain: spot.chain, top: spot.top },
          style,
        ),
      ]
    : [];
