import {
  type Cache,
  type Sampling,
  type Samples,
  bounce,
  direct,
  samplesOf,
} from "./bake";
import { type Blueprint, STOREY } from "./blueprint";
import { buildRoom, shiftOf } from "./build-room";
import { type Fault, inspect } from "./check";
import { dressOf } from "./dresses";
import { type Kit, readKit } from "./kit";
import { type Lamp, lampsOf } from "./lamps";
import { Lattice } from "./lattice";
import { type Shown, modelOf } from "./model";
import { type Placed, placePieces } from "./place-pieces";
import { repair, repairAll } from "./repair";
import { Tracer } from "./tracer";
import { type Zone, terrain, weld } from "./weld";
import type { Block } from "../sim/room";

type Sun = readonly [number, number, number];

/** Ce qu'on demande à un ouvrier : souder la carte, éclairer un bout de ses points, ou la maquette de l'éditeur et son contrôle */
export type Job =
  | {
      readonly type: "model";
      readonly plan: Blueprint;
      readonly shown: Shown;
      /** La première fois seulement : l'ouvrier le garde */
      readonly kit?: ArrayBuffer;
    }
  | {
      readonly type: "inspect";
      readonly plan: Blueprint;
    }
  | {
      readonly type: "repair";
      readonly plan: Blueprint;
      /** Nul : tout ce qui peut l'être */
      readonly fault: Fault | null;
    }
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

/** Une carte soudée et éclairée : ce qu'il faut pour la dessiner, sans rien recalculer */
export interface Baked {
  readonly plan: Blueprint;
  readonly made: Assembly;
  /** La lumière de chaque point (bake.ts) */
  readonly light: Float32Array;
}

/** Les blocs suffisent à leur ombre, ou bien elle ne se verrait pas */
const COVERED = new RegExp(
  "^(mur|facade|bande|sol|plafond|seuil|rive|poutre|escalier|parapet$|angle" +
    "|corniche|volets|faitage|frise|lanterne|chaine|panneau)",
);

/** Ce qui fait de l'ombre au soleil : tout se redessine à chaque image, on trie */
function casts(lattice: Lattice, { piece, dress, x, y, z }: Placed): boolean {
  if (COVERED.test(piece)) {
    return false;
  }
  const level = Math.floor(y / STOREY + 1e-3);
  const [i, j] = [Math.floor(x), Math.floor(z)];
  const cell = lattice.cell(level, i, j);
  const hall = cell && lattice.halls[cell.hall];
  // (un meuble dans une salle fermée : le soleil n'y entre que par les fenêtres)
  const inside =
    hall && !dressOf(hall).outside && lattice.roofed(level, i, j) && !dress;
  return !inside;
}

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
  const shade = weld(
    placed.filter((one) => casts(lattice, one)),
    kit,
    Infinity,
  )[0];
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
let kit: Kit | null = null;

/** Les tableaux de ces maillages, à donner sans les copier */
const buffersOf = (zones: readonly Zone[]) =>
  zones.flatMap((zone) => [
    ...[zone.places, zone.normals, zone.uvs, zone.colors],
    ...[zone.index, zone.loose],
  ]);

/** Fait un travail, et dit quels tableaux donner sans les copier */
export function work(
  job: Job,
  now: () => number,
): [result: unknown, transfer: ArrayBuffer[]] {
  switch (job.type) {
    case "model": {
      if (job.kit) {
        kit = readKit(job.kit);
      }
      const model = modelOf(job.plan, kit!, job.shown);
      const { zones, ground } = model;
      const arrays = buffersOf(ground ? [...zones, ground] : zones);
      return [model, arrays.map(({ buffer }) => buffer as ArrayBuffer)];
    }
    case "inspect":
      return [inspect(job.plan), []];
    case "repair": {
      const { plan, fault } = job;
      const next = fault ? repair(plan, fault) : repairAll(plan);
      // (rien à changer : la même carte, recopiée, aurait l'air d'une autre)
      return [next === plan ? null : next, []];
    }
    case "assemble": {
      const made = assemble(job.plan, job.kit, now);
      const { zones, ground, shade, samples, of } = made;
      const arrays = [
        ...buffersOf([...zones, ground]),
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
