import type { Bone, Object3D } from "three/webgpu";
import { GESTES, type GesteId, gestesFor } from "../../sim/idles";
import { COWER, STANCES, breathe, cower, gesture, mix } from "../alive/moves";
import { type Posture, Rig } from "../alive/rig";
import type { Manner } from "./manners";
import { Reel, postureOf } from "./reel";

/** Postures par seconde : entre deux, on glisse de l'une à l'autre */
const RATE = 12;
/** La pose tenue, avant de se répéter (s) : quatre respirations ; et ce qu'il faut pour la refermer */
const STAND = 14.4;
const CLOSE = 1.6;
/** À hauteur de poitrine (m) : l'épaisseur qui permet ou non de croiser les bras (alive.ts) */
const CHEST = 1.24;

/** Tout ce qu'un figurant sait faire, calculé une fois pour son gabarit */
export interface Repertoire {
  readonly bones: readonly string[];
  readonly stand: Reel;
  readonly cower: Reel;
  readonly gestes: ReadonlyMap<GesteId, Reel>;
}

/** Ses os, dans l'ordre des postures ; `hips` : le seul qui se déplace */
export function bonesIn(
  root: Object3D,
  names: readonly string[],
): { readonly bones: readonly Bone[]; readonly hips: Bone } {
  const found = new Map<string, Bone>();
  root.traverse((object) => {
    if ((object as Partial<Bone>).isBone) {
      found.set(object.name, object as Bone);
    }
  });
  const bones = names.map((name) => found.get(name)!);
  return { bones, hips: found.get("hips")! };
}

/**
 * Répète d'avance les poses et les gestes des menus (alive/) : en jeu, il ne reste qu'à lire
 * des tableaux. Laisse le corps dans sa dernière posture.
 */
export function rehearse(root: Object3D, manner: Manner): Repertoire {
  const rig = new Rig(root);
  const names = Object.keys(rig.bones);
  const { bones, hips } = bonesIn(root, names);
  const stride = postureOf(bones).length;
  const film = (
    seconds: number,
    loops: boolean,
    at: (time: number) => Posture,
  ): Reel => {
    const count = Math.round(seconds * RATE) + (loops ? 0 : 1);
    const frames = new Float32Array(count * stride);
    for (let i = 0; i < count; i++) {
      rig.pose(at((i * seconds) / (loops ? count : count - 1)));
      bones.forEach(({ quaternion }, k) =>
        quaternion.toArray(frames, i * stride + 4 * k),
      );
      hips.position.toArray(frames, i * stride + 4 * bones.length);
    }
    return new Reel(frames, stride, seconds, loops);
  };
  const still = STANCES[manner.pose];
  const standing = (t: number) => {
    // (la fin rejoint le début, sans quoi il sursauterait à chaque tour)
    const close = Math.max(0, (t - STAND + CLOSE) / CLOSE);
    return breathe(mix(still(t), still(t - STAND), close), t);
  };
  const able = gestesFor({ front: rig.gauge.at(CHEST, 0) });
  const gestes = manner.gestes.filter((id) => able.includes(id));
  return {
    bones: names,
    gestes: new Map(
      gestes.map((id) => [
        id,
        film(GESTES[id].time, false, (t) =>
          breathe(gesture(id, t, still(t)), t),
        ),
      ]),
    ),
    cower: film(COWER, true, (t) => cower(t, manner.robed)),
    stand: film(STAND, true, standing),
  };
}
