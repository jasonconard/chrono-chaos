import type { Block, Room, Spot } from "./room";
import type { Gun } from "./turret";

/** L'univers dont un mécanisme prend l'allure */
export type Style = Exclude<Room["id"], "hall" | "craft">;

export interface Point {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/**
 * Un déclencheur ; `yaw` : vers où il regarde, dos au mur. Un bouton ou une cible bascule à
 * chaque fois, une dalle commande tant qu'on est dessus.
 */
export interface SwitchSpot extends Spot {
  readonly kind: "button" | "target" | "plate";
  readonly style: Style;
}

/** Les rangs, dans `switches`, de ce qui commande quelque chose ; vide : il marche seul */
export type Wired = readonly number[];

/** Comment un mur est fait : planches couchées ou debout, pierres, ou tout lisse */
export type Laid = "lying" | "standing" | "blocks" | "smooth";

/** Une porte, une herse, un passage secret ou une plateforme : un bloc qui se déplace */
export interface MoverSpot {
  readonly kind: "door" | "gate" | "secret" | "platform";
  readonly style: Style;
  /** Fermée, ou à quai */
  readonly min: Block["min"];
  readonly max: Block["max"];
  /** Pour une plateforme : de combien elle se déplace, jusqu'à son arrivée (m) */
  readonly way: readonly [x: number, y: number, z: number];
  /** Pour une nacelle : de combien montent ses câbles ; sans eux, des rails ou des mâts (m) */
  readonly hung?: number;
  /** Pour une porte : l'axe du mur. Elle monte dans son linteau */
  readonly along?: "x" | "z";
  /** Pour une porte : vers où elle regarde, le dos à sa salle (rad) */
  readonly yaw?: number;
  /** Pour un passage secret : le mur de ce côté, ses planches couchées ou debout */
  readonly wall?: { readonly tint: string; readonly laid: Laid };
  readonly by: Wired;
}

/** Deux bouts : on entre par l'un, on sort par l'autre en regardant vers son `yaw` */
export interface PortalSpot {
  readonly style: Style;
  readonly ends: readonly [Spot, Spot];
  readonly by: Wired;
}

/** Un tremplin, au milieu de sa planche, et le point où il envoie */
export interface SpringSpot extends Point {
  readonly style: Style;
  readonly to: Point;
  readonly by: Wired;
}

/** Un ordinateur : la place devant, tournée vers l'écran, et les rangs de ses caméras */
export interface ScreenSpot extends Spot {
  readonly style: Style;
  /** Vide : les premières de l'arène */
  readonly cams: Wired;
}

/** Une caméra armée, accrochée à un mur ; `yaw` : vers où elle regarde */
export interface CameraSpot extends Spot {
  readonly style: Style;
}

/** Tous les mécanismes d'une arène */
export interface WorksSpec {
  readonly switches: readonly SwitchSpot[];
  readonly movers: readonly MoverSpot[];
  readonly portals: readonly PortalSpot[];
  readonly springs: readonly SpringSpot[];
  /** Ce qui éteint les circuits de lampes 1, 2 et 3 */
  readonly lamps: readonly [Wired, Wired, Wired];
  /** Ce qui allume la tourelle, décroche le lustre et lâche le plafond piégé */
  readonly turret?: Wired;
  readonly lustre?: Wired;
  readonly trap?: Wired;
  readonly screens?: readonly ScreenSpot[];
  readonly cameras?: readonly CameraSpot[];
}

/** Un déclencheur pendant une partie */
export interface Switch {
  readonly spot: SwitchSpot;
  on: boolean;
  /** Pour une dalle qu'on vient de quitter : le temps qu'elle tient encore (s) */
  left: number;
}

/** Un bloc dont la place change */
export type Moving = Block & {
  min: [x: number, y: number, z: number];
  max: [x: number, y: number, z: number];
  readonly sweep: Pick<Block, "min" | "max">;
};

/** Une porte ou une plateforme pendant une partie */
export interface Mover {
  readonly spot: MoverSpot;
  readonly block: Moving;
  /** Où elle en est : 0, fermée ou à quai ; 1, ouverte ou arrivée */
  k: number;
  /** Où elle va ; et ce qu'on lui demande, qu'elle fera dès que personne ne gêne */
  goal: 0 | 1;
  want: 0 | 1;
  /** Le temps avant de repartir, ou de se refermer (s) */
  rest: number;
}

/** Un ordinateur pendant une partie : qui y est assis, et ce qu'il regarde */
export interface Screen extends Gun {
  readonly spot: ScreenSpot;
  /** Le rang de la caméra à l'écran, et vers où elle est tournée */
  cam: number;
  yaw: number;
  pitch: number;
}

export interface Camera {
  readonly spot: CameraSpot;
  /** Cassée : le temps avant qu'elle revienne (s) */
  left: number;
}

export interface Works {
  readonly spec: WorksSpec;
  readonly switches: readonly Switch[];
  readonly movers: readonly Mover[];
  /** Vides en ligne : personne ne saurait qui est assis */
  readonly screens: readonly Screen[];
  readonly cameras: readonly Camera[];
}

/** Commandé : une dalle enfoncée suffit, les autres se contrarient deux à deux */
export function isCalled({ switches }: Works, by: Wired): boolean {
  let [held, odd] = [false, false];
  for (const at of by) {
    const { spot, on } = switches[at]!;
    if (spot.kind === "plate") {
      held ||= on;
    } else {
      odd = odd !== on;
    }
  }
  return held || odd;
}

/** Un téléporteur ou un tremplin : allumé sans fil, sinon quand on le commande */
export const isLive = (works: Works, by: Wired): boolean =>
  by.length === 0 || isCalled(works, by);

/** Les lampes de ce circuit (1, 2 ou 3) sont allumées */
export const isLit = (works: Works | null, circuit: 1 | 2 | 3): boolean =>
  !works || !isCalled(works, works.spec.lamps[circuit - 1]!);
