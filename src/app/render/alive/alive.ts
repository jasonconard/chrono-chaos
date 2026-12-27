import { Bone, Object3D, Quaternion, Vector3 } from "three/webgpu";
import {
  type EmotionId,
  type GesteId,
  gestesFor,
  Idles,
  type PoseId,
} from "../../sim/idles";
import type { Rng } from "../../sim/rng";
import type { CharacterView } from "../character-view";
import type { GaitRun } from "../gait-run";
import { breathe, gesture, STANCES, step } from "./moves";
import { type Posture, Rig } from "./rig";

/** D'une pose à l'autre (s) */
const CHANGE = 0.8;
/** Vers une animation du .glb, et retour (s) */
const LEAVE = 0.12;
const RETURN = 0.45;
/** Sa course, dans les menus (m/s) */
const JOG = 3.6;
/** À hauteur de poitrine (m) : l'épaisseur qui permet ou non de croiser les bras */
const CHEST = 1.24;

interface Kept {
  readonly bone: Object3D;
  readonly turn: Quaternion;
  readonly place: Vector3;
}

/**
 * Un personnage qui attend, dans les menus : il tient une pose, respire, et fait un
 * geste de temps en temps. Tout est calculé pour son gabarit, sans animation à charger.
 * Il remplace `CharacterView.update` et `act` ; jamais utilisé en partie.
 */
export class Alive {
  private readonly idles: Idles;
  private view: CharacterView;
  private rig: Rig;
  /** Ce que jouent les animations du .glb, sous la pose calculée */
  private kept: Kept[];
  private time = 0;
  private from: Posture | null = null;
  private changing = 0;
  /** 1 : la pose calculée ; 0 : l'animation du .glb */
  private weight = 1;
  /** Ce qu'il reste de l'animation du .glb (s) */
  private away = 0;
  /** Sa course à part, le temps de la montrer */
  private gait: GaitRun | null = null;

  constructor(
    view: CharacterView,
    rng: Rng,
    private stance: PoseId = "detendue",
  ) {
    this.view = view;
    this.rig = new Rig(view.root);
    this.kept = keep(view);
    this.idles = new Idles(rng, this.allowed());
    this.update(0);
  }

  /** Le geste en cours, s'il y en a un */
  get geste(): GesteId | null {
    return this.away > 0 ? null : this.idles.geste;
  }

  /** Le visage qui va avec */
  get emotion(): EmotionId {
    return this.away > 0 ? "neutre" : this.idles.emotion;
  }

  get pose(): PoseId {
    return this.stance;
  }

  /** Les gestes que son gabarit permet */
  allowed(): readonly GesteId[] {
    return gestesFor({ front: this.rig.gauge.at(CHEST, 0) });
  }

  /** Un autre corps ou d'autres habits : il continue ce qu'il faisait */
  wear(view: CharacterView): void {
    this.view = view;
    this.rig = new Rig(view.root);
    this.kept = keep(view);
    this.idles.allow(this.allowed());
    this.weight = 1;
    this.away = 0;
    this.gait = null;
    this.update(0);
  }

  /** Il change de pose, un pied après l'autre */
  take(pose: PoseId): void {
    if (pose !== this.stance) {
      this.freeze();
      this.stance = pose;
    }
  }

  /** Un geste précis, tout de suite */
  play(geste: GesteId): void {
    this.freeze();
    this.idles.play(geste);
  }

  /** Une animation du .glb (`HitHead`, `Dance`…) pendant ce temps, puis il reprend sa pose */
  act(clip: string, seconds = 2.4): void {
    this.idles.stop();
    this.gait = null;
    this.view.act(clip);
    this.away = seconds;
  }

  /** Il court sur place, à sa façon (nulle : l'ordinaire), puis il reprend sa pose */
  run(gait: GaitRun | null, seconds = 2.4): void {
    this.idles.stop();
    this.gait = gait;
    this.view.play(gait?.name ?? "Run", "Run", gait ? JOG / gait.pace : 1, 1);
    this.away = seconds;
  }

  /** À la place de `CharacterView.update` */
  update(dt: number): void {
    this.time += dt;
    this.changing += dt / CHANGE;
    if (this.changing >= 1) {
      this.from = null;
    }
    this.away = Math.max(0, this.away - dt);
    if (this.away > 0) {
      this.weight = Math.max(0, this.weight - dt / LEAVE);
    } else {
      this.weight = Math.min(1, this.weight + dt / RETURN);
      this.idles.step(dt);
    }
    if (this.weight < 1) {
      this.under(dt);
    }
    if (this.weight > 0) {
      this.rig.pose(breathe(this.standing(), this.time));
      this.blend();
    }
  }

  /** La posture d'où partira le prochain changement, même au milieu d'un geste */
  private freeze(): void {
    this.from = this.standing();
    this.changing = 0;
  }

  private standing(): Posture {
    const { geste, at } = this.idles;
    const pose = STANCES[this.stance](this.time);
    const to = geste ? gesture(geste, at, pose) : pose;
    return this.from ? step(this.from, to, this.changing) : to;
  }

  /** L'animation du .glb avance ; three saute les os inchangés, d'où la remise en place */
  private under(dt: number): void {
    for (const { bone, turn, place } of this.kept) {
      bone.quaternion.copy(turn);
      bone.position.copy(place);
    }
    this.view.update(dt);
    for (const { bone, turn, place } of this.kept) {
      turn.copy(bone.quaternion);
      place.copy(bone.position);
    }
    this.gait?.poise.update(dt, this.away > 0);
  }

  private blend(): void {
    if (this.weight >= 1) {
      return;
    }
    const less = 1 - this.weight * this.weight * (3 - 2 * this.weight);
    for (const { bone, turn, place } of this.kept) {
      bone.quaternion.slerp(turn, less);
      bone.position.lerp(place, less);
    }
  }
}

function keep(view: CharacterView): Kept[] {
  view.update(0);
  const kept: Kept[] = [];
  view.root.traverse((bone) => {
    if (bone instanceof Bone) {
      kept.push({
        bone,
        turn: bone.quaternion.clone(),
        place: bone.position.clone(),
      });
    }
  });
  return kept;
}
