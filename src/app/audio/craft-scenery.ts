import {
  type Blueprint,
  type Era,
  type Mood,
  STOREY,
  type Thing,
} from "../craft/blueprint";
import { shiftOf } from "../craft/build-room";
import { type Built, Lattice, walled } from "../craft/lattice";
import type { Hum, Place, Scenery, Sound } from "./ambience";
import { SCENERY } from "./scenery";

type Voice = Pick<Hum, "name" | "reach"> & { readonly up: number };

/** Les objets qu'on entend sans cesse : lequel, jusqu'où, et à quelle hauteur (m) */
const HUMS: Readonly<Record<string, Voice>> = {
  piano: { name: "piano", reach: 9, up: 1.2 },
  harmonium: { name: "piano", reach: 7, up: 1.2 },
  comptoir: { name: "crowd", reach: 5, up: 1.2 },
  soufflet: { name: "fire", reach: 3, up: 0.8 },
  enclume: { name: "fire", reach: 3, up: 0.8 },
  "tower/serveurs": { name: "fans", reach: 5, up: 1 },
  "tower/fontaine": { name: "brew", reach: 5, up: 0.8 },
  "tower/aquarium": { name: "brew", reach: 2, up: 1 },
  "castle/chaudron": { name: "brew", reach: 2.6, up: 0.9 },
  "castle/chaudron-siege": { name: "brew", reach: 2.6, up: 0.9 },
  "castle/fontaine": { name: "brew", reach: 5, up: 0.8 },
  // (elle est posée en hauteur ; on l'entend en passant devant)
  "castle/torche": { name: "fire", reach: 1.6, up: 0.2 },
  "manor/cheminee": { name: "fire", reach: 3.5, up: 0.5 },
  "manor/fourneau": { name: "fire", reach: 1.8, up: 0.6 },
  // (son disque ; le piano, lui, attend qu'on lui tire dessus)
  "manor/gramophone": { name: "piano", reach: 6, up: 1.2 },
  "manor/cuves": { name: "brew", reach: 3.5, up: 1.4 },
  "manor/fontaine": { name: "brew", reach: 5, up: 0.8 },
  "manor/machine": { name: "fans", reach: 3.5, up: 1 },
  "manor/ordinateur": { name: "fans", reach: 2.5, up: 1 },
  // La ruelle : sa radio, son bar, et la vapeur des égouts
  "alley/buffet-tsf": { name: "piano", reach: 4.5, up: 1.2 },
  "alley/gramophone": { name: "piano", reach: 6, up: 0.6 },
  "alley/comptoir-bar": { name: "crowd", reach: 5, up: 1.2 },
  "alley/cuisiniere": { name: "fire", reach: 1.8, up: 0.6 },
  "alley/alambic": { name: "brew", reach: 3, up: 0.8 },
  "alley/cuve-lessive": { name: "brew", reach: 2, up: 0.8 },
  "alley/plaque-egout": { name: "brew", reach: 1.4, up: 0.1 },
  // La planète : ce qui tourne encore, et ce qui n'a pas fini de brûler
  "planet/generateur": { name: "fans", reach: 4, up: 0.9 },
  "planet/ventilo": { name: "fans", reach: 2, up: -0.2 },
  "planet/reacteur": { name: "brew", reach: 3.5, up: 1.6 },
  "planet/console-brulee": { name: "fire", reach: 3, up: 0.8 },
  // Tokyo : le bar et sa rumeur, ce qui mijote, ce qui souffle, ce qui chante tout seul
  "karaoke/comptoir-bar": { name: "crowd", reach: 5, up: 1.2 },
  "karaoke/accueil": { name: "crowd", reach: 2.5, up: 1.2 },
  "karaoke/cuisine": { name: "brew", reach: 3, up: 1.2 },
  "karaoke/fourneau": { name: "fire", reach: 2.6, up: 1 },
  "karaoke/bassin": { name: "brew", reach: 3.5, up: 0.5 },
  "karaoke/plaque-egout": { name: "brew", reach: 1.4, up: 0.1 },
  "karaoke/frigos": { name: "fans", reach: 2.2, up: 1 },
  "karaoke/distributeurs": { name: "fans", reach: 1.8, up: 1 },
  "karaoke/clim": { name: "fans", reach: 4, up: 0.8 },
  "karaoke/clim-mur": { name: "fans", reach: 2, up: 0 },
  "karaoke/tele": { name: "piano", reach: 4.5, up: 1.1 },
};

/** Les bêtes, et ce qui goutte, sonne ou grince de temps en temps ; la poule emprunte la voix de l'oie du château */
const BEASTS: Readonly<Record<string, Omit<Sound, "place">>> = {
  cheval: { name: "horse", reach: 16, loud: 0.6, every: [50, 95] },
  poule: { name: "goose", reach: 6, loud: 0.35, every: [30, 65] },
  "castle/oie": { name: "goose", reach: 7, loud: 0.45, every: [25, 60] },
  "castle/cheval": { name: "horse", reach: 16, loud: 0.6, every: [50, 95] },
  "castle/vache-blason": { name: "cow", reach: 11, loud: 0.6, every: [35, 75] },
  "castle/flaque": { name: "drip", reach: 4.5, loud: 0.7, every: [5, 13] },
  // La villa : ses horloges, sa grille, et tout ce qui goutte
  "manor/grande-horloge": {
    ...{ name: "bell", reach: 18, loud: 0.55, every: [60, 110] },
  },
  "manor/horloge-parquet": {
    ...{ name: "bell", reach: 9, loud: 0.3, every: [70, 130] },
  },
  "manor/grille-portail": {
    ...{ name: "sign", reach: 10, loud: 0.4, every: [25, 50] },
  },
  "manor/puits": { name: "drip", reach: 5, loud: 0.6, every: [6, 15] },
  "manor/evier": { name: "drip", reach: 4, loud: 0.5, every: [5, 13] },
  "manor/baignoire": { name: "drip", reach: 4, loud: 0.5, every: [6, 16] },
  // La ruelle : l'eau de la pluie, l'horloge de la rue, le fer qui grince
  "alley/flaque": { name: "drip", reach: 4.5, loud: 0.7, every: [5, 13] },
  "alley/baignoire": { name: "drip", reach: 4, loud: 0.5, every: [6, 16] },
  "alley/chateau-eau": { name: "drip", reach: 5, loud: 0.6, every: [6, 15] },
  "alley/horloge": { name: "bell", reach: 18, loud: 0.5, every: [60, 110] },
  "alley/horloge-parquet": {
    ...{ name: "bell", reach: 9, loud: 0.3, every: [70, 130] },
  },
  "planet/citerne": { name: "drip", reach: 4, loud: 0.5, every: [6, 15] },
  "planet/panneau": { name: "sign", reach: 8, loud: 0.4, every: [25, 50] },
  "planet/mat": { name: "sign", reach: 8, loud: 0.35, every: [30, 60] },
  "karaoke/flaque": { name: "drip", reach: 4.5, loud: 0.7, every: [5, 13] },
  "karaoke/douches": { name: "drip", reach: 4, loud: 0.6, every: [4, 11] },
  "karaoke/lavabos": { name: "drip", reach: 3, loud: 0.4, every: [7, 18] },
  "karaoke/citerne": { name: "drip", reach: 4, loud: 0.5, every: [6, 15] },
  "karaoke/panneau-toit": {
    ...{ name: "sign", reach: 8, loud: 0.4, every: [25, 50] },
  },
  "alley/girouette-chat": {
    ...{ name: "sign", reach: 8, loud: 0.4, every: [25, 50] },
  },
};

/** La musique d'une carte faite de modules ; nulle : le silence */
export const tuneOf = ({ tune = "town" }: Mood = {}): Era | null =>
  tune === "none" ? null : tune;

/**
 * Ce qu'on entend sur une carte faite de modules : de la carte officielle choisie, les
 * bruits de partout seulement ; puis ses objets, là où ils sont. Nul : rien du tout.
 */
export function craftScenery(
  plan: Blueprint,
  lattice = new Lattice(plan),
): Scenery | null {
  const { air = "town", weather } = plan.mood ?? {};
  if (air === "none") {
    return null;
  }
  const things = plan.things ?? [];
  const every: readonly Sound[] = SCENERY[air].sounds;
  return {
    hums: humsOf(things, lattice),
    sounds: [
      ...every.filter(({ place }) => !place),
      ...beastsOf(things, lattice),
    ],
    ...(weather === "rain" ? { rain: true } : {}),
  };
}

/** Une boucle par sorte et par salle : ses murs l'étouffent */
function humsOf(things: readonly Thing[], lattice: Lattice): Hum[] {
  const found = new Map<string, Hum & { from: Place[] }>();
  for (const thing of things) {
    const voice = HUMS[thing.piece];
    if (!voice) {
      continue;
    }
    const { name, reach, up } = voice;
    const at = lattice.cell(
      ...([
        thing.level ?? 0,
        Math.floor(thing.x),
        Math.floor(thing.z),
      ] as const),
    )?.hall;
    const hall = at === undefined ? undefined : lattice.halls[at];
    const shut = !!hall && closed(hall, lattice);
    const key = `${name} ${reach} ${shut ? at : ""}`;
    const hum = found.get(key) ?? {
      ...{ name, reach, from: [] },
      ...(shut ? { room: roomOf(hall, lattice) } : {}),
    };
    hum.from.push(placeOf(thing, lattice, up));
    found.set(key, hum);
  }
  return [...found.values()];
}

/** Plus il y en a, plus chacune se tait longtemps */
function beastsOf(things: readonly Thing[], lattice: Lattice): Sound[] {
  return Object.entries(BEASTS).flatMap(([piece, beast]) => {
    const herd = things.filter((thing) => thing.piece === piece);
    const [min, max] = beast.every;
    return herd.map((thing) => ({
      ...beast,
      every: [min * herd.length, max * herd.length] as const,
      place: placeOf(thing, lattice, 1.2),
    }));
  });
}

function placeOf(
  { x, z, y = 0, level = 0 }: Thing,
  lattice: Lattice,
  up: number,
): Place {
  const [dx, dz] = shiftOf(lattice);
  return { x: x + dx, y: level * STOREY + y + up, z: z + dz };
}

function roomOf(
  { x, z, w, d, level, tall }: Built,
  lattice: Lattice,
): NonNullable<Hum["room"]> {
  const [dx, dz] = shiftOf(lattice);
  return {
    min: [x + dx, level * STOREY, z + dz],
    max: [x + w + dx, (level + tall) * STOREY, z + d + dz],
  };
}

/** Une vraie salle, avec un toit et des murs ; ni un porche, ni une cour */
function closed(
  { x, z, w, d, level, top, roof }: Built,
  lattice: Lattice,
): boolean {
  if (roof || top === "open") {
    return false;
  }
  let walls = 0;
  for (let i = x; i < x + w; i++) {
    for (const j of [z, z + d]) {
      walls += +walled(lattice.edge(level, "x", i, j).kind);
    }
  }
  for (let j = z; j < z + d; j++) {
    for (const i of [x, x + w]) {
      walls += +walled(lattice.edge(level, "z", i, j).kind);
    }
  }
  return walls > 1.2 * (w + d);
}
