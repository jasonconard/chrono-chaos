import type {
  MoverSpot,
  PortalSpot,
  SpringSpot,
  Style,
  SwitchSpot,
  WorksSpec,
} from "../sim/works";
import {
  type Blueprint,
  DECK,
  type Gadget,
  type GadgetKind,
  HALF,
  type Place,
  type Side,
  STOREY,
  SWITCHES,
} from "./blueprint";
import { shiftOf } from "./build-room";
import type { Lattice } from "./lattice";
import { eraOf } from "./rims";
import { wallTint } from "./wall-tint";

/** À quelle hauteur s'accroche ce qui va au mur (m) */
export const HUNG = {
  ...{ button: 1.25, target: 2.1, ceiling: 1.5 },
  ...{ camera: 2.7, computer: 0 },
} as const;
/** Une porte dans son passage : largeur, hauteur et épaisseur (m) */
export const LEAF = { wide: 2 - 2 * HALF, high: 2.5, thick: 0.14 } as const;
/** Le côté d'une dalle, d'un téléporteur, d'un tremplin (m) */
export const PAD = {
  ...{ plate: 1, portal: 1.2, spring: 1.1, turret: 1.8 },
} as const;

/** Un bureau contre son mur : largeur, profondeur, hauteur, et sa place du mur (m) */
export const DESK = { wide: 1.3, deep: 0.6, high: 0.78, seat: 1 } as const;

/** Où regarde ce côté (rad) : 0 au nord, vers -z */
export const YAW: Readonly<Record<Side, number>> = {
  ...{ n: 0, w: Math.PI / 2, s: Math.PI, e: -Math.PI / 2 },
};

export const isSwitch = (kind: GadgetKind): kind is SwitchSpot["kind"] =>
  (SWITCHES as readonly GadgetKind[]).includes(kind);

/** L'allure d'un mécanisme : celle de la carte, tant qu'il n'y a qu'un kit de salles */
export const styleOf = (plan: Blueprint): Style => eraOf(plan);

/** Les mécanismes d'une carte, à leur place dans l'arène ; aucun : rien du tout */
export function worksOf(
  plan: Blueprint,
  lattice: Lattice,
): WorksSpec | undefined {
  const { gadgets = [], wires = [] } = plan;
  if (gadgets.length === 0) {
    return undefined;
  }
  const [dx, dz] = shiftOf(lattice);
  const style = styleOf(plan);
  const at = ({ x, z, level = 0 }: Place, up = 0) => ({
    ...{ x: x + dx, z: z + dz },
    y: level * STOREY + (lattice.stepAt(level, x, z) ?? 0) + up,
  });
  const spot = (one: Place & { readonly to?: Side }, up = 0) => ({
    ...at(one, up),
    yaw: YAW[one.to ?? "n"],
  });
  /** Sur un sol, une plateforme est posée dessus ; au bord du vide, elle l'affleure */
  const berth = (one: Place) => {
    const { x, z, level = 0 } = one;
    const floor = lattice.cell(level, Math.floor(x), Math.floor(z))?.floor;
    return at(one, floor ? 0 : -DECK.thick);
  };
  const triggers = gadgets.filter(({ kind }) => isSwitch(kind));
  const rank = new Map(triggers.map(({ id }, k) => [id, k]));
  /** Les déclencheurs reliés à ce mécanisme, ou à ce circuit */
  const by = (match: (wire: (typeof wires)[number]) => boolean) =>
    wires.filter(match).flatMap(({ from }) => rank.get(from) ?? []);
  const wired = ({ id }: Gadget) => by((one) => "to" in one && one.to === id);
  const [movers, portals, springs]: [MoverSpot[], PortalSpot[], SpringSpot[]] =
    [[], [], []];
  for (const one of gadgets) {
    const { kind, end, to = "n" } = one;
    if (kind === "door" || kind === "gate" || kind === "secret") {
      const { x, y, z } = at(one);
      const along = to === "n" || to === "s" ? "x" : "z";
      const [a, b] = [LEAF.wide / 2, LEAF.thick / 2];
      const [i, j] = along === "x" ? [a, b] : [b, a];
      movers.push({
        ...{ kind, style, along, way: [0, 0, 0], by: wired(one) },
        yaw: YAW[to],
        ...(kind === "secret" ? { wall: wallTint(lattice, one, to) } : {}),
        min: [x - i, y, z - j],
        max: [x + i, y + LEAF.high, z + j],
      });
    } else if (kind === "platform" && end) {
      const [{ x, y, z }, there] = [berth(one), berth(end)];
      const half = DECK.wide / 2;
      movers.push({
        ...{ kind, style, by: wired(one) },
        min: [x - half, y, z - half],
        max: [x + half, y + DECK.thick, z + half],
        way: [there.x - x, there.y - y, there.z - z],
      });
    } else if (kind === "portal" && end) {
      const ends = [spot(one), spot(end)] as const;
      portals.push({ style, ends, by: wired(one) });
    } else if (kind === "spring" && end) {
      springs.push({ ...at(one), style, to: at(end), by: wired(one) });
    }
  }
  /** Les ordinateurs, et les caméras que leurs fils choisissent */
  const watching = (): Pick<WorksSpec, "screens" | "cameras"> => {
    const cameras = gadgets.filter(({ kind }) => kind === "camera");
    const cams = new Map(cameras.map(({ id }, k) => [id, k]));
    return {
      cameras: cameras.map((one) => ({ ...spot(one, HUNG.camera), style })),
      screens: gadgets
        .filter(({ kind }) => kind === "computer")
        .map((one) => {
          const yaw = YAW[one.to ?? "n"];
          const { x, y, z } = at(one);
          return {
            ...{ style, y, yaw: yaw + Math.PI },
            x: x - Math.sin(yaw) * DESK.seat,
            z: z - Math.cos(yaw) * DESK.seat,
            cams: wires.flatMap((wire) =>
              wire.from === one.id && "to" in wire
                ? (cams.get(wire.to) ?? [])
                : [],
            ),
          };
        }),
    };
  };
  /** Ce qui commande l'unique mécanisme de cette sorte */
  const only = (kind: GadgetKind) => {
    const one = gadgets.find((gadget) => gadget.kind === kind);
    return one ? wired(one) : [];
  };
  const lamps = (circuit: 1 | 2 | 3) =>
    by((one) => "lamps" in one && one.lamps === circuit);
  return {
    switches: triggers.map((one): SwitchSpot => {
      const kind = one.kind as SwitchSpot["kind"];
      return { ...spot(one, kind === "plate" ? 0 : HUNG[kind]), kind, style };
    }),
    ...{ movers, portals, springs },
    lamps: [lamps(1), lamps(2), lamps(3)],
    ...{ turret: only("turret"), lustre: only("lustre") },
    trap: only("ceiling"),
    ...watching(),
  };
}
