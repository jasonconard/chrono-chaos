import { Group, Vector3, type WebGPURenderer } from "three/webgpu";
import type { LocalPlayer, View } from "../game/local-player";
import { useHint } from "../game/use-hint";
import { type Actions, emptyActions } from "../input/actions";
import type { HitMark, HudState, Hurt } from "../game/hud-state";
import { perilOf } from "../game/peril";
import type { Blip } from "../game/radar";
import type { Rank } from "../game/standings";
import type { WatchSigns } from "../game/watch-signs";
import { SIZE as RADAR_SIZE, paintBlips, paintWatch } from "../hud/radar-paint";
import { SIZE as WARY_SIZE, isWatched, paintWary } from "../hud/wary-paint";
import { CharacterView } from "../render/character-view";
import { disposeTree } from "../render/dispose";
import type { PlayState } from "../net/play";
import type { Stage } from "../render/stage";
import { vigour } from "../game/colossus-tale";
import type { Weapon } from "../sim/weapon";
import type { World } from "../sim/world";
import { guests, places } from "./company";
import { cameraPage, fallenPage, toastOf, waitPage, wristPage } from "./board";
import { Dial, dialFace } from "./dial";
import { Footing, blinded } from "./footing";
import { Measures, type Report, crowdName, linesOf } from "./measures";
import { Monitor } from "./monitor";
import { VrPads } from "./pads";
import type { VrPrefs } from "./prefs";
import { ASIDE, type Post, Seat } from "./seat";
import { Veil } from "./veil";
import { type Wearer, shake } from "./wearer";
import { type Arms, Wielder } from "./wielder";
import { Wrist } from "./wrist";

/** Assez pour un Quest 3, et ce qu'on veut tenir */
export const RATE = 72;
/** Ce que fait la visite, les mains vides : ni tourelle, ni écrans des caméras */
const CALM_USES: ReadonlySet<string | null> = new Set([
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
  /**
   * Le dernier coup reçu, le classement quand la partie est finie, ce qui s'annonce, et ce
   * qu'on attend en ligne
   */
  news(): {
    readonly hurt: Hurt | null;
    readonly mark: HitMark | null;
    readonly ranks: readonly Rank[] | null;
    readonly notice: string | null;
    readonly waiting: PlayState | null;
    /** Ce que montrerait l'écran */
    readonly hud: HudState | null;
  };
  /** L'arme suivante de tout l'arsenal, au stand de tir */
  rearm(): void;
}

/** Le grand panneau : sa largeur, à quelle distance, et plus bas que les yeux (m) */
const BOARD = { wide: 1.3, far: 1.7, down: 0.05 } as const;
/** À terre, on voit encore un peu ce qui se passe */
const FAINT = 0.7;
/** Menu ouvert, on voit encore où l'on est */
const DIM = 0.45;
/** Une annonce : sa largeur, sa distance, et plus bas que les yeux (m) ; elle suit sans hâte */
const TOAST = { wide: 0.9, far: 1.6, down: 0.42, pace: 4 } as const;
const CALM: Readonly<Actions> = emptyActions();
/** Tendue ou armée à fond */
const TAUT = { force: 0.35, time: 40 } as const;
/** Un geste possible, ou ce que pensent les gardes : lu, ça s'efface (s) */
const READ = 5;
/** Le radar, à gauche de la main gauche et un peu plus bas (m) */
const RADAR = { wide: 0.17, side: 0.18, down: 0.02 } as const;
/** D'où l'on est vu : un cercle autour du regard (m) */
const WARY = { wide: 1, far: 1.5 } as const;
/** L'écran d'une caméra, et ce qui s’écrit au-dessus (m) */
const CAMERA = { far: 1.5, over: 0.53, wide: 1 } as const;
/** Une arme dans la main gauche : le panneau attend qu'on la ramène vers soi (m) */
const NEAR = 0.4;
/** Un coup reçu, dans les deux mains */
const OUCH = { force: 1, time: 160 } as const;
/** Le recul dans la main : force (0 à 1) et durée (ms) */
const KNOCK = { force: 0.8, time: 70 } as const;

/** Le jeu vu dans un casque : il place les yeux et les mains, le jeu garde ses règles */
export class Headset {
  readonly pads: VrPads;
  /** La pièce du joueur, posée dans la carte : un menu s'y accroche */
  readonly rig = new Group();
  /** Un menu est ouvert : les mains pointent, et ne jouent plus */
  asking = false;
  private readonly footing: Footing;
  private readonly toast = new Wrist(TOAST.wide, true, { w: 900, h: 92 });
  private readonly veil = new Veil();
  private readonly wrist = new Wrist();
  private readonly board = new Wrist(BOARD.wide, true, { w: 800, h: 270 });
  private readonly radar = new Dial(RADAR.wide, RADAR_SIZE);
  private readonly wary = new Dial(WARY.wide, WARY_SIZE);
  private readonly seat: Seat;
  /** Assis à l'image d'avant : se lever ne tourne pas la pièce */
  private sat: Post | null = null;
  /** L'écran des caméras, fabriqué quand on s'en sert */
  private monitor: Monitor | null = null;
  private readonly label = new Wrist(CAMERA.wide, true, { w: 1000, h: 140 });
  /** La phrase sous le regard, et depuis quand (s) */
  private said: string | null = null;
  private told = 0;
  private readonly measures: Measures;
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
  /** Ses vrais genoux sont pliés, ou il finit de se relever */
  private knelt = false;
  private sunk = 0;
  /** Le cap et le regard donnés au jeu à la dernière image ; nul : pas encore */
  private faced: number | null = null;
  private moving = false;
  private friends: CharacterView[] = [];
  private inviting = false;
  private ended = false;

  constructor(
    private readonly wearer: Wearer,
    private prefs: VrPrefs,
    private readonly parts: HeadsetParts,
  ) {
    const { stage, hands: arms, armed, map } = parts;
    this.pads = new VrPads(() => wearer.held, prefs.smooth, armed);
    this.pads.mayUse = () => {
      const hint = useHint(parts.world);
      return armed ? hint !== null : CALM_USES.has(hint);
    };
    this.seat = new Seat(parts.world, parts.player);
    parts.player.stays = true;
    this.footing = new Footing(prefs.seated);
    this.measures = new Measures(map, wearer.session.frameRate ?? RATE);
    if (parts.world.match) {
      this.measures.crowd(parts.world.fighters.length - 1);
    }
    const { rig, veil, wrist } = this;
    const { left, right } = wearer.hands;
    rig.add(stage.camera, left, right, wrist.mesh);
    rig.add(this.board.mesh, this.toast.mesh, this.label.mesh);
    rig.add(this.radar.mesh, this.wary.mesh);
    this.hurt = parts.news().hurt?.id ?? 0;
    stage.scene.add(rig, veil.mesh);
    this.wielder = new Wielder(arms, parts.world, wearer.palms);
    if (armed) {
      // (toujours affichée : sa lumière ne doit jamais s'éteindre)
      arms.loosen(true);
      rig.add(arms.root);
      stage.scene.add(this.wielder.dot);
    } else {
      arms.root.removeFromParent();
    }
  }

  /** Le casque est posé, ou son menu ouvert */
  get still(): boolean {
    return this.wearer.still;
  }

  /** Ses réglages ont changé en route */
  refit(prefs: VrPrefs): void {
    if (prefs.seated !== this.prefs.seated) {
      this.footing.sit(prefs.seated);
    }
    this.pads.glide(prefs.smooth);
    this.prefs = prefs;
  }

  /** Le casque a changé d'origine */
  recenter(): void {
    this.footing.recenter();
  }

  report(): Report {
    return this.measures.report();
  }

  /** Qui l'on entend autour de soi */
  blips(blips: readonly Blip[]): void {
    this.radar.show((pen) => {
      paintBlips(pen, blips);
      dialFace(pen, RADAR_SIZE);
    });
  }

  /** L'infiltration : ce que voient les gardes, et de quel côté ils nous voient */
  watch(signs: WatchSigns): void {
    this.radar.show((pen) => {
      paintWatch(pen, signs);
      dialFace(pen, RADAR_SIZE);
    });
    this.wary.show(isWatched(signs) ? (pen) => paintWary(pen, signs) : null);
  }

  /** Avant la simulation : où il regarde, et les pas qu'il a faits dans sa pièce */
  steer(actions: Readonly<Actions>, elapsed: number): void {
    const { footing, pads, wearer } = this;
    const { player, world } = this.parts;
    if (wearer.away) {
      player.look(CALM);
      return;
    }
    const { ranks } = this.parts.news();
    if (ranks || this.asking) {
      actions = CALM;
    }
    const { yaw, pitch, head } = wearer;
    const heading = player.heading();
    const post = this.seat.find();
    const was = this.sat;
    this.sat = post;
    if (this.faced === null) {
      footing.yaw = heading - yaw;
    } else if (post ?? was) {
      // (le cap est celui du canon ; en s'asseyant dos au poste, on se retourne vers lui)
      const off = this.seat.front - footing.yaw - yaw;
      const aside = off - Math.PI * 2 * Math.round(off / (Math.PI * 2));
      footing.yaw += post && !was && Math.abs(aside) > ASIDE ? aside : 0;
    } else if (Math.abs(heading - this.faced) > 1e-3) {
      // (un téléporteur l'a tourné vers sa sortie)
      footing.yaw += heading - this.faced;
      footing.gather();
    }
    footing.yaw += pads.turned();
    footing.track(head);
    pads.low = this.parts.armed && footing.low;
    if (post) {
      // (assis : la tête bouge, le corps reste)
    } else if (world.me.alive) {
      player.shift((body) => footing.walk(body, world.room.blocks));
    } else {
      footing.gather();
    }
    const steps = Math.hypot(actions.moveX, actions.moveY) > 0.02;
    // (un bond vers un garde emporte aussi la vue)
    this.moving = (steps && !post) || !!world.stealth?.lunge;
    this.parts.hands.stow(this.asking || post !== null);
    if (this.parts.armed && !ranks && !this.asking && !post) {
      actions = this.wield(actions, elapsed);
    }
    player.look(actions);
    this.faced = footing.yaw + yaw;
    if (post) {
      const held = this.asking || ranks !== null || !wearer.held.right;
      this.seat.point(wearer.palms.right.ray, footing.yaw, held);
      const { ray, mouth } = this.seat;
      this.wielder.sit(ray, mouth, this.rig);
      player.point(ray);
    } else {
      player.face(this.faced, pitch);
    }
    if (pads.called()) {
      void this.invite();
    }
    this.friends.forEach((friend) => friend.update(Math.min(elapsed, 0.1)));
  }

  /** Après la simulation : la pièce se pose autour de ces yeux */
  place(eye: Readonly<View>, elapsed: number): void {
    const { rig, veil, wrist, prefs, wearer } = this;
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
    const head = rig.localToWorld(this.to.copy(wearer.head));
    const lost =
      wearer.away || (me.alive && blinded(me.body, head, room.blocks));
    const { ranks } = this.parts.news();
    const dark = me.alive && !ranks ? 0 : FAINT;
    const dim = lost ? 1 : Math.max(dark, this.asking ? DIM : 0);
    const peril = perilOf({ alive: me.alive, health: vigour(me) });
    veil.update(elapsed, prefs.vignette && this.moving, dim, peril);
    this.present(elapsed, ranks !== null);
    this.announce(elapsed);
    this.film(elapsed);
    this.look(elapsed);
    const { mesh } = wrist;
    const { left } = wearer.hands;
    mesh.position.copy(left.position).y += PANEL.up;
    const reach = this.to.copy(mesh.position).sub(wearer.head);
    const far = reach.length();
    const seen = reach.dot(wearer.gaze) / Math.max(far, 1e-3) > PANEL.facing;
    const most = this.wielder.busy ? NEAR : PANEL.reach;
    mesh.lookAt(rig.localToWorld(this.to.copy(wearer.head)));
    const shown = wearer.tracked && !this.asking && far < most && seen;
    wrist.update(elapsed, shown, () => this.write());
  }

  /** Le grand panneau, posé devant soi quand il arrive : il ne suit pas la tête */
  private present(elapsed: number, over: boolean): void {
    const { board, rig, to, wearer } = this;
    const { head, gaze } = wearer;
    const { world, news } = this.parts;
    const { mesh } = board;
    const wait = waitPage(news().waiting);
    const fallen = world.match !== null && !world.me.alive;
    const shown = !over && !this.asking && (wait !== null || fallen);
    if (shown && !mesh.visible) {
      const k = BOARD.far / (Math.hypot(gaze.x, gaze.z) || 1);
      mesh.position.set(
        ...([head.x + gaze.x * k, head.y - BOARD.down] as const),
        head.z + gaze.z * k,
      );
      mesh.lookAt(rig.localToWorld(to.copy(head)));
    }
    board.update(
      elapsed,
      shown,
      () => wait ?? fallenPage(world, news().waiting === null, news().notice),
    );
  }

  /** Ce que le jeu annonce, sous le regard ; il le suit avec un temps de retard */
  private announce(elapsed: number): void {
    const { toast, rig, to, wearer } = this;
    const { head, yaw } = wearer;
    const { mesh } = toast;
    const { notice, hud, ranks } = this.parts.news();
    const line = toastOf(notice, ranks ? null : hud);
    this.told = line === this.said ? this.told + elapsed : 0;
    if (line !== this.said) {
      this.said = line;
      toast.refresh();
    }
    // (à terre, le grand panneau la dit)
    const fresh = line !== null && (line === notice || this.told < READ);
    const shown = fresh && !this.asking && !this.board.mesh.visible;
    to.set(-Math.sin(yaw), 0, -Math.cos(yaw)).multiplyScalar(TOAST.far);
    to.add(head).y -= TOAST.down;
    const k = mesh.visible ? 1 - Math.exp(-TOAST.pace * elapsed) : 1;
    mesh.position.lerp(to, k);
    mesh.lookAt(rig.localToWorld(to.copy(head)));
    toast.update(elapsed, shown, () => ({ title: line ?? "", lines: [] }));
  }

  /** Le radar près de la main gauche, et les regards autour du sien */
  private look(elapsed: number): void {
    const { radar, wary, rig, to, wearer } = this;
    const { head, yaw, gaze, hands } = wearer;
    const { world, news } = this.parts;
    const playing =
      world.me.alive && !this.asking && !news().ranks && this.sat !== "screen";
    const { position } = radar.mesh;
    position.copy(hands.left.position).y -= RADAR.down;
    position.x -= Math.cos(yaw) * RADAR.side;
    position.z += Math.sin(yaw) * RADAR.side;
    radar.mesh.lookAt(rig.localToWorld(to.copy(head)));
    radar.update(elapsed, playing && wearer.tracked);
    wary.mesh.position.copy(gaze).multiplyScalar(WARY.far).add(head);
    wary.mesh.lookAt(rig.localToWorld(to.copy(head)));
    wary.update(elapsed, playing);
  }

  /** Devant l'ordinateur : l'image de la caméra, sur un écran qui ne suit pas la tête */
  private film(elapsed: number): void {
    const { rig, to, wearer, seat, label, veil } = this;
    const { renderer, stage, news } = this.parts;
    const lens = seat.lens();
    const shown = lens !== null && !this.asking;
    label.update(elapsed, shown, () => cameraPage(news().hud ?? {}));
    if (!shown) {
      if (this.monitor) {
        this.monitor.root.visible = false;
      }
      return;
    }
    if (!this.monitor) {
      this.monitor = new Monitor();
      rig.add(this.monitor.root);
    }
    const { root } = this.monitor;
    if (!root.visible) {
      root.visible = true;
      const { x, y, z } = wearer.head;
      const { yaw } = wearer;
      const [dx, dz] = [
        -Math.sin(yaw) * CAMERA.far,
        -Math.cos(yaw) * CAMERA.far,
      ];
      root.position.set(x + dx, y, z + dz);
      label.mesh.position.set(x + dx, y + CAMERA.over, z + dz);
      for (const one of [root, label.mesh]) {
        one.lookAt(rig.localToWorld(to.copy(wearer.head)));
      }
    }
    this.monitor.film(renderer, stage.scene, lens, [
      ...[rig, veil.mesh, this.wielder.dot],
    ]);
  }

  /** Touché : du rouge du côté d'où ça vient, et les deux manettes */
  private ache(): void {
    const { hurt } = this.parts.news();
    if (!hurt || hurt.id === this.hurt) {
      return;
    }
    this.hurt = hurt.id;
    this.veil.hit(hurt.angle);
    shake(this.wearer.held.left, OUCH);
    shake(this.wearer.held.right, OUCH);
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
    const { wielder, pads, wearer } = this;
    const { hands, held } = wearer;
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
      wielder.aim(this.rig, wearer.gaze);
      player.point(wielder.ray, wielder.pull);
    }
    return next;
  }

  /** Ce que sentent les mains : le recul, la corde à fond, la lame qui touche */
  private buzz(): void {
    const { parts } = this;
    const { held } = this.wearer;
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
    this.measures.rate = this.wearer.session.frameRate ?? RATE;
    const { renderer, world } = this.parts;
    const { drawCalls, triangles } = renderer.info.render;
    this.measures.frame(elapsed, world.me.body);
    this.measures.scene(drawCalls, triangles);
  }

  private write() {
    const run = this.measures.now();
    const { length } = this.friends;
    const wait = this.inviting ? "Ils arrivent…" : "On mesure…";
    if (this.parts.armed) {
      return wristPage(this.parts.world, run, this.parts.news().hud);
    }
    return {
      title: this.parts.map,
      lines: [
        ...[this.inviting ? wait : crowdName(length)],
        ...(run ? linesOf(run) : [wait]),
        ...[length ? "X : les renvoyer" : "X : du monde", "Y : menu"],
      ],
    };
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
  close(): void {
    this.ended = true;
    const { stage, hands, player } = this.parts;
    const { left, right } = this.wearer.hands;
    // (les mains servent encore ailleurs)
    this.rig.remove(left, right);
    stage.scene.add(stage.camera);
    stage.camera.scale.setScalar(1);
    hands.loosen(false);
    stage.camera.add(hands.root);
    player.point(null);
    player.stays = false;
    this.monitor?.dispose();
    this.friends.forEach((friend) => friend.dispose());
    this.friends = [];
    disposeTree(this.rig);
    disposeTree(this.veil.mesh);
    disposeTree(this.wielder.dot);
    this.pads.dispose();
  }
}
