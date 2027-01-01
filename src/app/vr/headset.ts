import {
  BoxGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  Vector3,
  type WebGPURenderer,
} from "three/webgpu";
import type { LocalPlayer, View } from "../game/local-player";
import { useHint } from "../game/use-hint";
import { type Actions, emptyActions } from "../input/actions";
import type { HitMark, Hurt } from "../game/hud-state";
import { perilOf } from "../game/peril";
import type { Rank } from "../game/standings";
import type { PadLike } from "../input/gamepad";
import { CharacterView } from "../render/character-view";
import { disposeTree } from "../render/dispose";
import type { Stage } from "../render/stage";
import { vigour } from "../game/colossus-tale";
import type { Weapon } from "../sim/weapon";
import type { World } from "../sim/world";
import { guests, places } from "./company";
import { endPage, fallenPage, wristPage } from "./board";
import { Footing, blinded, headingOf } from "./footing";
import { Measures, type Report, crowdName, linesOf } from "./measures";
import { type Held, VrPads } from "./pads";
import type { VrPrefs } from "./prefs";
import { Veil } from "./veil";
import { type Arms, Wielder } from "./wielder";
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
  /** L'arme à l'écran : dans la main droite, ou cachée pendant la visite */
  readonly hands: Arms;
  /** Pour jouer, ou en visite */
  readonly armed: boolean;
  readonly map: string;
  /** Le dernier coup reçu, et le classement quand la partie est finie */
  news(): {
    readonly hurt: Hurt | null;
    readonly mark: HitMark | null;
    readonly ranks: readonly Rank[] | null;
  };
  /** L'arme suivante de tout l'arsenal, au stand de tir */
  rearm(): void;
  /** Une autre partie, les mêmes règles */
  again(): void;
  /** On en sort : plus aucune image n'est pour lui */
  onEnd(): void;
}

/** Le grand panneau : sa largeur, à quelle distance, et plus bas que les yeux (m) */
const BOARD = { wide: 1.3, far: 1.7, down: 0.05 } as const;
/** À terre, on voit encore un peu ce qui se passe */
const FAINT = 0.7;
/** La partie finie, on ne la relance pas d'un appui en cours (s) */
const PAUSE = 1.5;
const CALM: Readonly<Actions> = emptyActions();
/** Tendue ou armée à fond */
const TAUT = { force: 0.35, time: 40 } as const;
/** Une arme dans la main gauche : le panneau attend qu'on la ramène vers soi (m) */
const NEAR = 0.4;
/** Un coup reçu, dans les deux mains */
const OUCH = { force: 1, time: 160 } as const;
/** Le recul dans la main : force (0 à 1) et durée (ms) */
const KNOCK = { force: 0.8, time: 70 } as const;

interface Shaking {
  readonly hapticActuators?: readonly {
    pulse?(force: number, time: number): Promise<unknown>;
  }[];
}

function shake(
  pad: PadLike | null,
  { force, time }: { readonly force: number; readonly time: number },
): void {
  const { hapticActuators } = (pad ?? {}) as Shaking;
  void hapticActuators?.[0]?.pulse?.(force, time).catch(() => undefined);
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
  private readonly board = new Wrist(BOARD.wide, true);
  private readonly measures: Measures;
  private readonly held: { left: PadLike | null; right: PadLike | null } = {
    ...{ left: null, right: null },
  };
  private readonly head = new Vector3(0, 1.6, 0);
  private readonly gaze = new Vector3(0, 0, -1);
  private readonly to = new Vector3();
  private readonly wielder: Wielder;
  /** L'œil du jeu à la dernière image */
  private readonly stood = { x: 0, y: 0, z: 0 };
  /** Aucune image encore : on ne sait pas où est la main dans la carte */
  private placed = false;
  private ammo = 0;
  private weapon: Weapon | null = null;
  private taut = false;
  /** Le dernier coup porté déjà senti */
  private mark = 0;
  /** Le dernier coup reçu déjà montré */
  private hurt = 0;
  /** Depuis quand la partie est finie (s) */
  private over = 0;
  /** Ses vrais genoux sont pliés, ou il finit de se relever */
  private knelt = false;
  private sunk = 0;
  /** Le cap et le regard donnés au jeu à la dernière image ; nul : pas encore */
  private faced: number | null = null;
  private moving = false;
  /** Le casque voit la main gauche */
  private tracked = false;
  private away = true;
  private friends: CharacterView[] = [];
  private inviting = false;
  private ended = false;

  private constructor(
    private readonly session: XRSession,
    private readonly prefs: VrPrefs,
    private readonly parts: HeadsetParts,
  ) {
    const { stage, hands: arms, armed, map } = parts;
    this.pads = new VrPads(() => this.look(), prefs.smooth, armed);
    this.pads.mayUse = () => USES.has(useHint(parts.world));
    this.footing = new Footing(prefs.seated);
    this.measures = new Measures(map, session.frameRate ?? RATE);
    if (parts.world.match) {
      this.measures.crowd(parts.world.fighters.length - 1);
    }
    const { rig, hands, veil, wrist } = this;
    rig.add(stage.camera, hands.left, hands.right, wrist.mesh);
    rig.add(this.board.mesh);
    this.hurt = parts.news().hurt?.id ?? 0;
    stage.scene.add(rig, veil.mesh);
    this.wielder = new Wielder(arms, parts.world);
    if (armed) {
      // (toujours affichée : sa lumière ne doit jamais s'éteindre)
      arms.loosen(true);
      rig.add(arms.root);
      stage.scene.add(this.wielder.dot);
    } else {
      arms.root.removeFromParent();
    }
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
    // (avant three : à la fin, il redessine aussitôt, et l'image ne doit plus être la nôtre)
    const headset = new Headset(session, prefs, parts);
    xr.enabled = true;
    await xr.setSession(session as never);
    xr.getReferenceSpace()?.addEventListener("reset", () =>
      headset.footing.recenter(),
    );
    // (ne jamais l'attendre, ni la demander avant : le Quest peut ne pas répondre, et resterait
    // sur ses trois points)
    if (session.supportedFrameRates?.includes(RATE)) {
      session.updateTargetFrameRate(RATE).catch(() => undefined);
    }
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
    const { ranks } = this.parts.news();
    this.over = ranks ? this.over + elapsed : 0;
    if (this.over > PAUSE && actions.jump) {
      this.over = 0;
      this.parts.again();
    }
    if (ranks) {
      actions = CALM;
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
    pads.low = this.parts.armed && footing.low;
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
    this.grip(frame!, space as never);
    if (this.parts.armed && !ranks) {
      actions = this.wield(actions, elapsed);
    }
    player.look(actions);
    this.faced = footing.yaw + yaw;
    player.face(this.faced, pitch);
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
    const { rig, veil, wrist, prefs, hands } = this;
    const { me, room } = this.parts.world;
    // (à terre, la vue ne tombe pas : on aurait la nausée)
    if (me.alive || !this.placed) {
      this.knelt = this.pads.low || (this.knelt && eye.drop > 0.01);
      this.sunk = this.knelt ? eye.drop : 0;
      Object.assign(this.stood, { x: eye.x, y: eye.y, z: eye.z });
    }
    this.placed = true;
    this.settle();
    this.buzz();
    this.ache();
    const head = rig.localToWorld(this.to.copy(this.head));
    const lost = this.away || (me.alive && blinded(me.body, head, room.blocks));
    const { ranks } = this.parts.news();
    const dim = lost ? 1 : me.alive && !ranks ? 0 : FAINT;
    const peril = perilOf({ alive: me.alive, health: vigour(me) });
    veil.update(elapsed, prefs.vignette && this.moving, dim, peril);
    this.present(elapsed, ranks);
    const { mesh } = wrist;
    const { left } = hands;
    mesh.position.copy(left.position).y += PANEL.up;
    const reach = this.to.copy(mesh.position).sub(this.head);
    const far = reach.length();
    const seen = reach.dot(this.gaze) / Math.max(far, 1e-3) > PANEL.facing;
    const most = this.wielder.busy ? NEAR : PANEL.reach;
    mesh.lookAt(rig.localToWorld(this.to.copy(this.head)));
    wrist.update(elapsed, this.tracked && far < most && seen, () =>
      this.write(),
    );
  }

  /** Le grand panneau, posé devant soi quand il arrive : il ne suit pas la tête */
  private present(elapsed: number, ranks: readonly Rank[] | null): void {
    const { board, rig, head, gaze, to } = this;
    const { world } = this.parts;
    const { mesh } = board;
    const shown = ranks !== null || (world.match !== null && !world.me.alive);
    if (shown && !mesh.visible) {
      const flat = Math.hypot(gaze.x, gaze.z) || 1;
      const k = BOARD.far / flat;
      mesh.position.set(
        ...([head.x + gaze.x * k, head.y - BOARD.down] as const),
        head.z + gaze.z * k,
      );
      mesh.lookAt(rig.localToWorld(to.copy(head)));
    }
    board.update(elapsed, shown, () =>
      ranks ? endPage(ranks) : fallenPage(world),
    );
  }

  /** Touché : du rouge du côté d'où ça vient, et les deux manettes */
  private ache(): void {
    const { hurt } = this.parts.news();
    if (!hurt || hurt.id === this.hurt) {
      return;
    }
    this.hurt = hurt.id;
    this.veil.hit(hurt.angle);
    shake(this.held.left, OUCH);
    shake(this.held.right, OUCH);
  }

  /** Pose la pièce autour des yeux du jeu */
  private settle(): void {
    const { rig, footing, stood } = this;
    const { x, y, z } = footing.place(stood, this.sunk);
    rig.position.set(x, y, z);
    rig.rotation.y = footing.yaw;
    rig.updateMatrixWorld();
  }

  /** L'arme suit les mains, avant même que l'image la montre ; rend ce que dit leur geste */
  private wield(
    actions: Readonly<Actions>,
    elapsed: number,
  ): Readonly<Actions> {
    const { wielder, hands, held, pads } = this;
    const { player, world, rearm } = this.parts;
    if (!world.match && actions.switchWeapon) {
      rearm();
    }
    // (casque posé, ou menu ouvert : une gâchette encore tenue ne compte pas)
    const left = this.still ? null : held.left;
    const next = wielder.step(
      ...([elapsed, left, held.right, actions] as const),
      pads.mayUse(),
    );
    hands.left.visible &&= !wielder.busy;
    hands.right.visible &&= !wielder.hidden;
    if (this.placed) {
      // (la pièce vient peut-être de tourner d'un cran)
      this.settle();
      wielder.aim(this.rig, this.gaze);
      player.point(wielder.ray, wielder.pull);
    }
    return next;
  }

  /** Ce que sentent les mains : le recul, la corde à fond, la lame qui touche */
  private buzz(): void {
    const { held, parts } = this;
    const { weapon } = parts.world.me;
    const { def, ammo, drawn } = weapon;
    const { mark } = parts.news();
    if (!parts.armed) {
      return;
    }
    if (weapon === this.weapon && ammo < this.ammo) {
      const left = def.hold === "bow" || def.hold === "sling";
      shake(left || parts.hands.turn === "L" ? held.left : held.right, KNOCK);
    }
    if (drawn === 1 && !this.taut) {
      shake(held.right, TAUT);
    }
    if (mark && mark.id !== this.mark && def.melee) {
      shake(held.right, KNOCK);
    }
    this.mark = mark?.id ?? this.mark;
    this.taut = drawn === 1;
    this.weapon = weapon;
    this.ammo = ammo;
  }

  /** Après l'image : ce qu'elle a coûté */
  measure(elapsed: number): void {
    // (ni l'arrivée du monde, ni le casque posé, ne sont des retards)
    if (this.still || this.inviting) {
      this.measures.rest();
      return;
    }
    // (la fréquence demandée arrive un peu après l'entrée)
    this.measures.rate = this.session.frameRate ?? RATE;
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
    if (this.parts.armed) {
      return wristPage(this.parts.world, run);
    }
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
    this.tracked = false;
    for (const source of this.session.inputSources) {
      const { handedness, gripSpace, targetRaySpace } = source;
      const pose = gripSpace && frame.getPose(gripSpace, space);
      if (pose && handedness !== "none") {
        const { position: p, orientation: q } = pose.transform;
        const hand = this.hands[handedness];
        hand.position.set(p.x, p.y, p.z);
        hand.quaternion.set(q.x, q.y, q.z, q.w);
        hand.visible = true;
        this.tracked ||= handedness === "left";
        const palm = this.wielder.palms[handedness];
        const ray = frame.getPose(targetRaySpace, space);
        const way = ray?.transform.orientation ?? q;
        // (la poignée dans la paume, le canon là où la manette pointe)
        palm.at.copy(hand.position);
        palm.grip.copy(hand.quaternion);
        palm.ray.set(way.x, way.y, way.z, way.w);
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
    const { stage, hands, renderer, player, onEnd } = this.parts;
    onEnd();
    renderer.xr.enabled = false;
    stage.scene.add(stage.camera);
    stage.camera.scale.setScalar(1);
    hands.loosen(false);
    stage.camera.add(hands.root);
    player.point(null);
    this.friends.forEach((friend) => friend.dispose());
    this.friends = [];
    disposeTree(this.rig);
    disposeTree(this.veil.mesh);
    disposeTree(this.wielder.dot);
    this.pads.dispose();
  }
}
