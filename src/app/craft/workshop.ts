import {
  type Cache,
  type Sampling,
  type Samples,
  bounce,
  direct,
  samplesOf,
} from "./bake";
import type { Blueprint } from "./blueprint";
import { buildRoom, shiftOf } from "./build-room";
import { readKit } from "./kit";
import { type Lamp, lampsOf } from "./lamps";
import { Lattice } from "./lattice";
import { type Placed, placePieces } from "./place-pieces";
import { Tracer } from "./tracer";
import { type Zone, terrain, weld } from "./weld";
import type { Block } from "../sim/room";

type Sun = readonly [number, number, number];

/** Ce qu'on demande à un ouvrier : souder la carte, ou éclairer un bout de ses points */
export type Job =
  | {
      readonly type: "assemble";
      readonly plan: Blueprint;
      readonly kit: ArrayBuffer;
    }
  | {
      readonly type: "scene";
      readonly blocks: readonly Block[];
      readonly samples: Samples;
      readonly lamps: readonly Lamp[];
      readonly sun: Sun;
    }
  | { readonly type: "direct"; readonly from: number; readonly to: number }
  | { readonly type: "cache"; readonly cache: Cache }
  | {
      readonly type: "bounce";
      /** Le premier passage, de `from` à `to` seulement */
      readonly first: Float32Array;
      readonly from: number;
      readonly to: number;
    };

export interface Assembly extends Sampling {
  readonly zones: readonly Zone[];
  /** Le terrain, avec sa propre matière ; le dernier de `of` */
  readonly ground: Zone;
  /** Ce qui fait de l'ombre et que les blocs ne disent pas : objets, débords, barreaux */
  readonly shade: { places: Float32Array; index: Uint32Array };
  readonly blocks: readonly Block[];
  readonly lamps: readonly Lamp[];
  /** Durées (ms) */
  readonly times: { readonly read: number; readonly weld: number };
}

/** Ce que les blocs suffisent à mettre à l'ombre */
const COVERED =
  /^(mur|facade|bande|sol|plafond|seuil|rive|poutre|escalier|parapet$|angle)/;
const casts = ({ piece }: Placed) => !COVERED.test(piece);

/** `now` : l'heure (ms), que la partie pure ne connaît pas */
export function assemble(
  plan: Blueprint,
  file: ArrayBuffer,
  now: () => number,
): Assembly {
  const start = now();
  const kit = readKit(file);
  const lattice = new Lattice(plan);
  const read = now();
  const { blocks } = buildRoom(plan, lattice);
  const placed = placePieces(lattice);
  const zones = weld(placed, kit);
  const ground = terrain(lattice);
  const shade = weld(placed.filter(casts), kit, Infinity)[0];
  const sampling = samplesOf([...zones, ground], new Tracer(blocks));
  return {
    ...{ zones, ground, blocks, ...sampling },
    shade: {
      places: shade?.places ?? new Float32Array(0),
      index: shade?.index ?? new Uint32Array(0),
    },
    lamps: lampsOf(plan, shiftOf(lattice)),
    times: { read: read - start, weld: now() - read },
  };
}

interface Scene {
  readonly tracer: Tracer;
  readonly samples: Samples;
  readonly lamps: readonly Lamp[];
  readonly sun: Sun;
}
let scene: Scene | null = null;
let cache: Cache | null = null;

/** Fait un travail, et dit quels tableaux donner sans les copier */
export function work(
  job: Job,
  now: () => number,
): [result: unknown, transfer: ArrayBuffer[]] {
  switch (job.type) {
    case "assemble": {
      const made = assemble(job.plan, job.kit, now);
      const { zones, ground, shade, samples, of } = made;
      const arrays = [
        ...[...zones, ground].flatMap((zone) => [
          ...[zone.places, zone.normals, zone.uvs, zone.colors],
          ...[zone.index, zone.loose],
        ]),
        ...[shade.places, shade.index, ...of],
        ...[samples.places, samples.normals, samples.coarse],
      ];
      return [made, arrays.map(({ buffer }) => buffer as ArrayBuffer)];
    }
    case "scene": {
      const { blocks, samples, lamps, sun } = job;
      scene = { tracer: new Tracer(blocks), samples, lamps, sun };
      return [null, []];
    }
    case "cache": {
      ({ cache } = job);
      return [null, []];
    }
    case "direct": {
      const { tracer, samples, lamps, sun } = scene!;
      const { from, to } = job;
      const out = direct(samples, tracer, lamps, sun, from, to);
      return [out, [out.buffer as ArrayBuffer]];
    }
    case "bounce": {
      const { tracer, samples } = scene!;
      const { first, from, to } = job;
      const out = bounce(samples, tracer, cache!, first, from, to, from);
      return [out, [out.buffer as ArrayBuffer]];
    }
  }
}
