import {
  CircleGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  MeshStandardMaterial,
  type Object3D,
  Vector3,
} from "three/webgpu";
import { Sounds } from "../audio/sounds";
import { voiceOf } from "../audio/voices";
import { loadSettings } from "../game/settings";
import { Alive } from "../render/alive/alive";
import type { CharacterView } from "../render/character-view";
import { type GaitRun, learnGait } from "../render/gait-run";
import { Latest } from "../render/latest";
import { loadLiving, loadLook } from "../render/look/body";
import type { Catalog } from "../render/look/catalog";
import type { Showing } from "../render/look/live-face";
import { closeShops, tailorOf } from "../render/look/tailor";
import { portraitOf } from "../render/portrait";
import type { CreatedRenderer } from "../render/renderer-factory";
import type { CastId } from "../sim/cast";
import { Expression } from "../sim/expression";
import type { GaitId } from "../sim/gait";
import { GESTES, type GesteId } from "../sim/idles";
import {
  type BodyId,
  type Look,
  MOODS,
  type Mood,
  POSES,
  type Pose,
} from "../sim/look";
import { createRng } from "../sim/rng";
import type { Mirror } from "./menu/maker";
import { AWAY } from "./menu/screen";

/** Debout à gauche du panneau : en entier, ou le visage à hauteur d'yeux (rad, m) */
const PLACES = {
  far: { aside: 0.8, away: 2.1 },
  close: { aside: 0.82, away: 0.95 },
} as const;
/** Il vient et s'en va en douceur (par seconde) */
const WALK = 5;
/** Au stick, à fond (rad/s) */
const STEER = 2.6;

const chance = () => createRng(Math.random() * 2 ** 32);

/** Son personnage grandeur nature, dans l'antichambre, pendant qu'on l'habille */
export class Model implements Mirror {
  /** À accrocher à la pièce du joueur */
  readonly root = new Group();
  private readonly body = new Group();
  private readonly latest = new Latest();
  private readonly expression = new Expression(chance());
  private readonly runs = new Map<GaitId, GaitRun | null>();
  private readonly spot = new Vector3();
  private readonly neck = new Vector3();
  private view: CharacterView | null = null;
  private head: Object3D | null = null;
  private alive: Alive | null = null;
  private face: Showing | null = null;
  private gesture: GesteId | null = null;
  private pose: Pose = POSES[0];
  private mood: Mood = MOODS[0];
  private near = false;
  /** De 0, en entier, à 1, tout près */
  private closeness = 0;
  private sounds: Sounds | null = null;
  /** Change quand on s'en va : un corps en retard ne s'affiche plus */
  private stay = 0;

  constructor(private readonly gpu: CreatedRenderer) {
    const sun = new DirectionalLight("#ffe0b8", 2.6);
    sun.position.set(-2, 4, 5);
    const floor = new Mesh(
      new CircleGeometry(0.6, 40).rotateX(-Math.PI / 2),
      new MeshStandardMaterial({ color: "#1b5a76", roughness: 1 }),
    );
    // (la lumière du soleil vient de là où l'on regarde)
    this.root.add(sun, sun.target, this.body, floor);
    this.root.add(new HemisphereLight("#fff0dc", "#8a6470", 2.1));
    this.root.visible = false;
  }

  async catalog(body: BodyId): Promise<Catalog> {
    return (await tailorOf(body)).catalog;
  }

  wear(look: Look): Promise<boolean> {
    const { stay } = this;
    this.live(look.pose ?? POSES[0], look.mood ?? MOODS[0]);
    return this.latest.run(async () => {
      const { view, face } = await loadLiving(look);
      if (stay !== this.stay) {
        view.dispose();
        return;
      }
      this.strip();
      Object.assign(this, { view, face });
      this.body.add(view.root);
      view.update(0);
      this.head = view.root.getObjectByName("head") ?? null;
      if (this.alive) {
        this.alive.wear(view);
      } else {
        this.alive = new Alive(view, chance(), this.pose);
      }
      this.root.visible = true;
    });
  }

  live(pose: Pose, mood: Mood): void {
    this.pose = pose;
    this.alive?.take(pose);
    this.expression.feel(mood);
    if (mood !== this.mood) {
      this.mood = mood;
      this.expression.feel(mood, 2);
    }
  }

  run(gait: GaitId | null): void {
    const { view, runs } = this;
    if (gait && view && !runs.has(gait)) {
      runs.set(gait, learnGait(view, gait));
    }
    this.alive?.run((gait && runs.get(gait)) ?? null);
  }

  frame(close: boolean): void {
    if (close && !this.near) {
      this.body.rotation.y = 0;
    }
    this.near = close;
  }

  async portrait(look: Look): Promise<string> {
    const body = await loadLook(look);
    try {
      return await portraitOf(this.gpu, body);
    } finally {
      body.dispose();
    }
  }

  say(voice: CastId): void {
    try {
      this.sounds ??= new Sounds();
      this.sounds.level(loadSettings());
      const { hit, pitch, groans } = voiceOf(voice);
      this.sounds.say(hit[0]!, pitch, false, groans);
    } catch (error) {
      console.warn(error);
    }
  }

  close(): void {
    this.stay++;
    this.strip();
    this.alive = null;
    this.root.visible = false;
    this.body.rotation.y = 0;
    this.near = false;
    this.closeness = 0;
    this.sounds?.dispose();
    this.sounds = null;
    closeShops();
  }

  /** `panel` : le menu à côté duquel il se tient ; `steer` : le stick, de -1 à 1 */
  update(dt: number, panel: Object3D, steer: number): void {
    const { view, body, face, alive, expression } = this;
    if (!view || !alive) {
      return;
    }
    body.rotation.y += steer * STEER * dt;
    alive.update(dt);
    this.feel(alive);
    expression.update(dt);
    face?.show(expression.face);
    this.place(dt, panel);
  }

  private place(dt: number, panel: Object3D): void {
    const { root, spot, neck, head } = this;
    const share = 1 - Math.exp(-dt * WALK);
    this.closeness += ((this.near ? 1 : 0) - this.closeness) * share;
    const k = this.closeness;
    const mid = (key: "aside" | "away") =>
      PLACES.far[key] + (PLACES.close[key] - PLACES.far[key]) * k;
    const { position, rotation } = panel;
    const yaw = rotation.y + mid("aside");
    // (là où l'on était quand le panneau s'est posé : il ne suit pas la tête)
    const x = position.x + Math.sin(rotation.y) * AWAY;
    const z = position.z + Math.cos(rotation.y) * AWAY;
    spot.set(-Math.sin(yaw), 0, -Math.cos(yaw)).multiplyScalar(mid("away"));
    // (de près, c'est lui qui se met à notre hauteur : on reste assis ou debout)
    const tall = head ? head.getWorldPosition(neck).y - root.position.y : 1.5;
    root.position.set(x + spot.x, k * (position.y - tall), z + spot.z);
    root.rotation.y = yaw;
  }

  /** Le visage accompagne chaque geste, puis reprend son humeur */
  private feel({ geste, emotion }: Alive): void {
    if (geste !== this.gesture) {
      this.gesture = geste;
      if (geste && emotion !== "neutre") {
        this.expression.feel(emotion, GESTES[geste].time);
      }
    }
  }

  private strip(): void {
    this.view?.root.removeFromParent();
    this.view?.dispose();
    this.view = this.face = this.head = null;
    this.runs.clear();
  }
}
