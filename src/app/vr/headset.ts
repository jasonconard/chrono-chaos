import {
  BoxGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  type Object3D,
  Vector3,
  type WebGPURenderer,
} from "three/webgpu";
import type { LocalPlayer, View } from "../game/local-player";
import { useHint } from "../game/use-hint";
import type { Actions } from "../input/actions";
import type { PadLike } from "../input/gamepad";
import { CharacterView } from "../render/character-view";
import { disposeTree } from "../render/dispose";
import type { Stage } from "../render/stage";
import type { World } from "../sim/world";
import { guests, places } from "./company";
import { Footing, blinded, headingOf } from "./footing";
import { Measures, type Report, crowdName, linesOf } from "./measures";
import { type Held, VrPads } from "./pads";
import type { VrPrefs } from "./prefs";
import { Veil } from "./veil";
import { Wrist } from "./wrist";

/** Assez pour un Quest 3, et ce qu'on veut tenir */
const RATE = 72;
/** Ce que la visite sait montrer : ni la tourelle, ni les écrans des caméras */
const USES: ReadonlySet<string | null> = new Set([
  ...["Ouvrir", "Fermer", "Appuyer"],
]);
/** Le panneau, au-dessus de la main (m) ; elle est levée devant soi à moins de tant (m) */
const PANEL = { up: 0.13, reach: 0.65, facing: 0.8 } as const;

export interface HeadsetParts {
  readonly renderer: WebGPURenderer;
  readonly stage: Stage;
  readonly world: World;
  readonly player: LocalPlayer;
  /** L'arme à l'écran : on ne la voit pas pendant la visite */
  readonly held: Object3D;
  readonly map: string;
  /** On en sort : plus aucune image n'est pour lui */
  onEnd(): void;
}

/** Une manette, très simple : une poignée et un anneau */
function handle(): Group {
  const root = new Group();
  const dark = new MeshBasicMaterial({ color: 0x3a3340 });
  const light = new MeshBasicMaterial({ color: 0xffc94d });
  const grip = new Mesh(new BoxGeometry(0.032, 0.036, 0.11), dark);
  const top = new Mesh(new BoxGeometry(0.046, 0.022, 0.05), light);
  top.position.set(0, 0.018, -0.06);
  root.add(grip, top);
  root.visible = false;
  return root;
}

/** Le jeu vu dans un casque : il place les yeux et les mains, le jeu garde ses règles */
export class Headset {
  readonly pads: VrPads;
  /** Se résout quand on a quitté le casque */
  readonly closed: Promise<Report>;
  private readonly footing: Footing;
  private readonly rig = new Group();
  private readonly hands = { left: handle(), right: handle() };
  private readonly veil = new Veil();
  private readonly wrist = new Wrist();
  private readonly measures: Measures;
  private readonly held: { left: PadLike | null; right: PadLike | null } = {
    ...{ left: null, right: null },
  };
  private readonly head = new Vector3(0, 1.6, 0);
  private readonly gaze = new Vector3(0, 0, -1);
  private readonly to = new Vector3();
  /** Le cap et le regard donnés au jeu à la dernière image ; nul : pas encore */
  private faced: number | null = null;
  private moving = false;
  private away = true;
  private friends: CharacterView[] = [];
  private inviting = false;
  private ended = false;

  private constructor(
    private readonly session: XRSession,
    private readonly prefs: VrPrefs,
    private readonly parts: HeadsetParts,
  ) {
    const { stage, held, map } = parts;
    this.pads = new VrPads(() => this.look(), prefs.smooth);
    this.pads.mayUse = () => USES.has(useHint(parts.world));
    this.footing = new Footing(prefs.seated);
    this.measures = new Measures(map, session.frameRate ?? RATE);
    const { rig, hands, veil, wrist } = this;
    rig.add(stage.camera, hands.left, hands.right, wrist.mesh);
    stage.scene.add(rig, veil.mesh);
    held.removeFromParent();
    this.closed = new Promise((resolve) => {
      session.addEventListener(
        "end",
        () => {
          this.close();
          resolve(this.measures.report());
        },
        { once: true },
      );
    });
  }

  /** La session vient d'être ouverte, dans l'appui sur le bouton */
  static async open(
    session: XRSession,
    prefs: VrPrefs,
    parts: HeadsetParts,
  ): Promise<Headset> {
    const { xr } = parts.renderer;
    if (session.supportedFrameRates?.includes(RATE)) {
      await session.updateTargetFrameRate(RATE).catch(() => undefined);
    }
    // (avant three : à la fin, il redessine aussitôt, et l'image ne doit plus être la nôtre)
    const headset = new Headset(session, prefs, parts);
    xr.enabled = true;
    await xr.setSession(session as never);
    xr.getReferenceSpace()?.addEventListener("reset", () =>
      headset.footing.recenter(),
    );
    return headset;
  }

  /** On est ailleurs : le menu du casque est ouvert, ou il n'est plus sur la tête */
  get still(): boolean {
    return this.session.visibilityState !== "visible" || this.away;
  }

  /** Avant la simulation : où il regarde, et les pas qu'il a faits dans sa pièce */
  steer(actions: Readonly<Actions>, elapsed: number): void {
    const { footing, pads } = this;
    const { player, world } = this.parts;
    const frame = this.parts.renderer.xr.getFrame() as XRFrame | null;
    const space = this.parts.renderer.xr.getReferenceSpace();
    const pose = (space && frame?.getViewerPose(space as never)) ?? null;
    this.away = pose === null;
    if (!pose) {
      player.look(actions);
      return;
    }
    const { position, orientation } = pose.transform;
    const { yaw, pitch } = headingOf(orientation);
    const heading = player.heading();
    if (this.faced === null) {
      footing.yaw = heading - yaw;
    } else if (Math.abs(heading - this.faced) > 1e-3) {
      // (un téléporteur l'a tourné vers sa sortie)
      footing.yaw += heading - this.faced;
      footing.gather();
    }
    footing.yaw += pads.turned();
    footing.track(position);
    this.head.set(position.x, position.y, position.z);
    this.gaze.set(
      ...([-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch)] as const),
      -Math.cos(yaw) * Math.cos(pitch),
    );
    if (world.me.alive) {
      player.shift((body) => footing.walk(body, world.room.blocks));
    } else {
      footing.gather();
    }
    this.moving = Math.hypot(actions.moveX, actions.moveY) > 0.02;
    player.look(actions);
    this.faced = footing.yaw + yaw;
    player.face(this.faced, pitch);
    this.grip(frame!, space as never);
    if (pads.leaving) {
      this.leave();
    }
    if (pads.called()) {
      void this.invite();
    }
    this.friends.forEach((friend) => friend.update(Math.min(elapsed, 0.1)));
  }

  /** Après la simulation : la pièce se pose autour de ces yeux */
  place(eye: Readonly<View>, elapsed: number): void {
    const { rig, footing, veil, wrist, prefs, hands } = this;
    const { x, y, z } = footing.place(eye);
    rig.position.set(x, y, z);
    rig.rotation.y = footing.yaw;
    rig.updateMatrixWorld();
    const { me, room } = this.parts.world;
    const head = rig.localToWorld(this.to.copy(this.head));
    const lost = this.away || !me.alive || blinded(me.body, head, room.blocks);
    veil.update(elapsed, prefs.vignette && this.moving, lost);
    const { mesh } = wrist;
    const { left } = hands;
    mesh.position.copy(left.position).y += PANEL.up;
    const reach = this.to.copy(mesh.position).sub(this.head);
    const far = reach.length();
    const seen = reach.dot(this.gaze) / Math.max(far, 1e-3) > PANEL.facing;
    mesh.lookAt(rig.localToWorld(this.to.copy(this.head)));
    wrist.update(elapsed, left.visible && far < PANEL.reach && seen, () =>
      this.write(),
    );
  }

  /** Après l'image : ce qu'elle a coûté */
  measure(elapsed: number): void {
    // (ni l'arrivée du monde, ni le casque posé, ne sont des retards)
    if (this.still || this.inviting) {
      this.measures.rest();
      return;
    }
    const { renderer, world } = this.parts;
    const { drawCalls, triangles } = renderer.info.render;
    this.measures.frame(elapsed, world.me.body);
    this.measures.scene(drawCalls, triangles);
  }

  leave(): void {
    if (!this.ended) {
      this.ended = true;
      void this.session.end().catch(() => undefined);
    }
  }

  private write() {
    const run = this.measures.now();
    const { length } = this.friends;
    const wait = this.inviting ? "Ils arrivent…" : "On mesure…";
    return {
      title: this.parts.map,
      lines: [
        ...[this.inviting ? wait : crowdName(length)],
        ...(run ? linesOf(run) : [wait]),
        ...[length ? "X : les renvoyer" : "X : du monde", "Y tenu : sortir"],
      ],
    };
  }

  /** Les manettes du moment, par main */
  private look(): Held {
    const { held } = this;
    held.left = held.right = null;
    for (const { handedness, gamepad } of this.session.inputSources) {
      if (gamepad && handedness !== "none") {
        held[handedness] = gamepad;
      }
    }
    return held;
  }

  /** Les mains, dans la pièce */
  private grip(frame: XRFrame, space: XRReferenceSpace): void {
    const { left, right } = this.hands;
    left.visible = right.visible = false;
    for (const { handedness, gripSpace } of this.session.inputSources) {
      const pose = gripSpace && frame.getPose(gripSpace, space);
      if (pose && handedness !== "none") {
        const { position: p, orientation: q } = pose.transform;
        const hand = this.hands[handedness];
        hand.position.set(p.x, p.y, p.z);
        hand.quaternion.set(q.x, q.y, q.z, q.w);
        hand.visible = true;
      }
    }
  }

  /** Du monde autour de lui, pour mesurer ; ou plus personne */
  private async invite(): Promise<void> {
    if (this.inviting) {
      return;
    }
    const { stage, world } = this.parts;
    if (this.friends.length > 0) {
      this.friends.forEach((friend) => friend.dispose());
      this.friends = [];
      this.measures.crowd(0);
      return;
    }
    this.inviting = true;
    const { x, y, z } = world.me.body;
    const spots = places(world.room.blocks, { x, y, z });
    try {
      const all = await Promise.allSettled(
        guests()
          .slice(0, spots.length)
          .map((id) => CharacterView.load(`assets/cast/${id}.glb`)),
      );
      const friends = all.flatMap((one) =>
        one.status === "fulfilled" ? one.value : [],
      );
      if (this.ended) {
        friends.forEach((friend) => friend.dispose());
        return;
      }
      friends.forEach((friend, i) => {
        const spot = spots[i]!;
        friend.root.position.set(spot.x, spot.y, spot.z);
        friend.root.rotation.y = Math.atan2(x - spot.x, z - spot.z);
        // (pas tous au même moment de leur animation)
        friend.update(i * 0.37);
        stage.scene.add(friend.root);
      });
      this.friends = friends;
      this.measures.crowd(friends.length);
    } finally {
      this.inviting = false;
    }
  }

  /** Tout revient comme avant le casque */
  private close(): void {
    this.ended = true;
    const { stage, held, renderer, onEnd } = this.parts;
    onEnd();
    renderer.xr.enabled = false;
    stage.scene.add(stage.camera);
    stage.camera.scale.setScalar(1);
    stage.camera.add(held);
    this.friends.forEach((friend) => friend.dispose());
    this.friends = [];
    disposeTree(this.rig);
    disposeTree(this.veil.mesh);
    this.pads.dispose();
  }
}
