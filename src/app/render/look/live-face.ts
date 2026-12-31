import {
  BufferAttribute,
  type MeshPhysicalMaterial,
  type SkinnedMesh,
} from "three/webgpu";
import type { Face } from "../../sim/expression";
import { airsOf, type Move, MOVES, type Posed, type Traces } from "./airs";
import type { Size } from "./catalog";
import type { Piece } from "./fuse";
import { type Dials, dials, livingSkin } from "./skin";

/** Ce qui sait montrer un air */
export interface Showing {
  /** À chaque image ; n'alloue rien */
  show(face: Readonly<Face>): void;
}

/** Le visage d'un personnage assemblé : on lui montre un air, il le prend */
export class LiveFace implements Showing {
  constructor(
    private readonly influences: number[],
    /** Ce qui se dessine sur la peau ; nul si tout est en volume */
    readonly knobs: Dials | null,
  ) {}

  /** À chaque image ; n'alloue rien */
  show(face: Readonly<Face>): void {
    const { influences, knobs } = this;
    // (au-delà, ce sont les formes du modèle : own-shapes.ts)
    const own = Math.min(influences.length, MOVES.length);
    for (let i = 0; i < own; i++) {
      influences[i] = amount(MOVES[i]!, face);
    }
    if (!knobs) {
      return;
    }
    knobs.lidL.value = face.lidL;
    knobs.lidR.value = face.lidR;
    knobs.squint.value = face.squint;
    knobs.jaw.value = face.jaw;
    knobs.round.value = face.round;
    knobs.teeth.value = face.teeth;
    knobs.gaze.value = face.gaze;
  }
}

/** Les cils ont deux mouvements : fermer un œil, ou écarquiller les deux */
function amount(air: Move, face: Readonly<Face>): number {
  if (air === "wide") {
    return Math.max(0, -face.lidL, -face.lidR);
  }
  return air === "lidL" || air === "lidR" ? Math.max(0, face[air]) : face[air];
}

/**
 * Donne vie au visage d'un personnage : des formes de plus dans sa géométrie, et une peau qui
 * sait fermer les yeux. `pieces` : la tête et ce qu'elle porte, réunies en dernier (fuse.ts)
 */
export function enliven(
  mesh: SkinnedMesh,
  pieces: readonly Piece[],
  posed: readonly Posed[],
  traces: Traces,
  size: Size,
  /** Une tête plus grosse a des paupières plus grandes */
  grown = 1,
): LiveFace {
  const { geometry } = mesh;
  const { shifts, skin } = airsOf(pieces[0]!.geometry, posed, traces);
  const total = geometry.attributes["position"]!.count * 3;
  const start = total - skin.length;
  const whole = (part: Float32Array): BufferAttribute => {
    const values = new Float32Array(total);
    values.set(part, start);
    return new BufferAttribute(values, 3);
  };
  geometry.setAttribute("skin", whole(skin));
  geometry.morphAttributes.position = shifts.map((part) =>
    whole(part.map((one) => one * grown)),
  );
  geometry.morphTargetsRelative = true;
  mesh.updateMorphTargets();
  const knobs = dials();
  const plain = mesh.material as MeshPhysicalMaterial;
  mesh.material = livingSkin(plain, traces, pieces[0]!.tile, size, knobs);
  return new LiveFace(mesh.morphTargetInfluences!, knobs);
}
