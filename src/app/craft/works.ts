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
  LEVELS,
  type Place,
  type Side,
  STOREY,
  SWITCHES,
} from "./blueprint";
import { shiftOf } from "./build-room";
import { dressOf } from "./dresses";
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

/** L'allure de ce qui n'est dans aucune salle : celle de la carte */
export const styleOf = (plan: Blueprint): Style => eraOf(plan);

/** Là, puis tout autour d'un plateau de deux mètres (cases) */
const BESIDE = [
  [0, 0],
  ...[-1, 0].flatMap((k) => [
    ...([
      [k, 1],
      [k, -2],
      [1, k],
      [-2, k],
    ] as const),
  ]),
] as const;

/** L'allure d'un mécanisme : celle de la salle où il est ; une porte lui tourne le dos */
export function styleAt(
  lattice: Lattice,
  { kind, x, z, level = 0, to = "n" }: Pick<Gadget, "kind" | "to"> & Place,
): Style {
  const back = kind === "door" || kind === "gate" || kind === "secret";
  const [yaw, step] = [YAW[to], back ? 0.5 : 0];
  const [i, j] = [
    Math.floor(x + step * Math.sin(yaw)),
    Math.floor(z + step * Math.cos(yaw)),
  ];
  // (une plateforme dehors est à la salle qu'elle longe)
  const around = kind === "platform" ? BESIDE : [[0, 0] as const];
  const hall = around
    .map(([a, b]) => lattice.cell(level, i + a, j + b)?.hall ?? -1)
    .map((at) => lattice.halls[at])
    .find((one) => one !== undefined);
  return hall ? (dressOf(hall).era ?? "town") : styleOf(lattice.plan);
}

/**
 * De combien montent les câbles d'une plateforme de la tour : elle file d'un étage à
 * l'autre bout sans rien au-dessus d'elle. Sinon, elle roule sur des rails.
 */
function hungAt(lattice: Lattice, from: Gadget, to: Place): number | undefined {
  const { level = 0 } = from;
  const far = Math.hypot(to.x - from.x, to.z - from.z);
  if (level < 1 || far < 1 || styleAt(lattice, from) !== "tower") {
    return undefined;
  }
  let top = level;
  for (let t = 0; t <= Math.ceil(far); t++) {
    const part = t / Math.ceil(far);
    for (const [a, b] of CORNERS) {
      const i = Math.floor(from.x + (to.x - from.x) * part + a);
      const j = Math.floor(from.z + (to.z - from.z) * part + b);
      for (let one = level; one <= LEVELS.high; one++) {
        if (lattice.roofed(one, i, j)) {
          return undefined;
        }
      }
    }
  }
  // (une terrasse est comptée comme une salle au-dessus de la sienne)
  for (const { roof, level: low, tall } of lattice.halls) {
    top = roof ? top : Math.max(top, low + tall);
  }
  return (top - level) * STOREY + DAVIT;
}
const CORNERS = [
  ...([
    [-0.9, -0.9],
    [0.9, -0.9],
    [-0.9, 0.9],
    [0.9, 0.9],
  ] as const),
] as const;
/** Les câbles dépassent un peu du dernier toit (m) */
const DAVIT = 1.2;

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
  const look = (one: Gadget) => styleAt(lattice, one);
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
        ...{ kind, along, way: [0, 0, 0], by: wired(one) },
        style: look(one),
        yaw: YAW[to],
        ...(kind === "secret" ? { wall: wallTint(lattice, one, to) } : {}),
        min: [x - i, y, z - j],
        max: [x + i, y + LEAF.high, z + j],
      });
    } else if (kind === "platform" && end) {
      const [{ x, y, z }, there] = [berth(one), berth(end)];
      const half = DECK.wide / 2;
      const hung = hungAt(lattice, one, end);
      movers.push({
        ...{ kind, style: look(one), by: wired(one) },
        ...(hung === undefined ? {} : { hung }),
        min: [x - half, y, z - half],
        max: [x + half, y + DECK.thick, z + half],
        way: [there.x - x, there.y - y, there.z - z],
      });
    } else if (kind === "portal" && end) {
      const ends = [spot(one), spot(end)] as const;
      portals.push({ style: look(one), ends, by: wired(one) });
    } else if (kind === "spring" && end) {
      const style = look(one);
      springs.push({ ...at(one), style, to: at(end), by: wired(one) });
    }
  }
  /** Les ordinateurs, et les caméras que leurs fils choisissent */
  const watching = (): Pick<WorksSpec, "screens" | "cameras"> => {
    const cameras = gadgets.filter(({ kind }) => kind === "camera");
    const cams = new Map(cameras.map(({ id }, k) => [id, k]));
    return {
      cameras: cameras.map((one) => ({
        ...spot(one, HUNG.camera),
        style: look(one),
      })),
      screens: gadgets
        .filter(({ kind }) => kind === "computer")
        .map((one) => {
          const yaw = YAW[one.to ?? "n"];
          const { x, y, z } = at(one);
          return {
            ...{ style: look(one), y, yaw: yaw + Math.PI },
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
      const up = kind === "plate" ? 0 : HUNG[kind];
      return { ...spot(one, up), kind, style: look(one) };
    }),
    ...{ movers, portals, springs },
    lamps: [lamps(1), lamps(2), lamps(3)],
    ...{ turret: only("turret"), lustre: only("lustre") },
    trap: only("ceiling"),
    ...watching(),
  };
}
