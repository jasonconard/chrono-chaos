import { vigour } from "./colossus-tale";
import { WEAPONS } from "../sim/armory";
import { pullOf, createWeapon } from "../sim/weapon";
import { emptyActions } from "../input/actions";
import { Controls } from "../input/controls";
import { GamepadSource } from "../input/gamepad";
import { GyroSource } from "../input/gyro";
import { createMotionSensor } from "../input/motion-sensors";
import { KeyboardMouseSource } from "../input/keyboard-mouse";
import { StickView, TouchButton, TouchSource } from "../input/touch";
import type { LinkInfo } from "../net/link";
import type { Party, Play, PlayState } from "../net/play";
import { Vector3 } from "three/webgpu";
import { CharacterView } from "../render/character-view";
import { disposeTree, unweave } from "../render/dispose";
import { pixelRatio } from "../render/pixel-ratio";
import { CreatedRenderer, createRenderer } from "../render/renderer-factory";
import { followZoom } from "../render/fov";
import { Stage } from "../render/stage";
import { findCover } from "../sim/cover";
import { FixedLoop, STEP } from "../sim/fixed-loop";
import { ROOM } from "../sim/room";
import { ARENAS } from "../sim/arenas";
import { MAPS, MapId, drawMap, knownMap, packedBots } from "../sim/maps";
import { boostOf } from "../sim/boosts";
import type { Fighter } from "../sim/fighter";
import {
  World,
  WorldEvent,
  createWorld,
  restart,
  type GameMode,
} from "../sim/world";
import { Award, Tally } from "../sim/feats";
import { nextWeapon } from "../sim/arsenal";
import { allied, isOut } from "../sim/score";
import { screenOf } from "../sim/screens";
import { heatOf, manning } from "../sim/turret";
import { sightIn } from "../sim/storm";
import { aimSlowdown } from "../sim/aim";
import { Blow, BlowWatch, Finale } from "./finale";
import { FrameMeter, FrameStats } from "./frame-stats";
import { conceals } from "../sim/doors";
import { cameraLook } from "./camera-look";
import { useHint } from "./use-hint";
import { ALARM, type HudBoost, HudState, sameHud } from "./hud-state";
import { LocalPlayer } from "./local-player";
import { loadCreations } from "./creations";
import type { Craft } from "./craft";
import { FREE_RULES, craftRules, crowdOf, eraOf } from "./craft-modes";
import { Ledger } from "./ledger";
import type { Loadout } from "./loadout";
import type { MatchRules } from "./match-rules";
import { gyroGain, Settings, aimGain } from "./settings";
import { perilOf } from "./peril";
import { type Blip, Radar } from "./radar";
import { Eyes } from "../render/eyes";
import { Shooting } from "./shooting";
import { type MapQuest, questWorld } from "./map-quests";
import { soloOf, trialOf } from "./solo";
import { type Result, record } from "./ligue";
import { type Outcome, aimAt, goalOf, outcomeOf } from "./medals";
import type { Trial } from "./trials";
import { type StealthTale, stealthHud, stealthTale } from "./stealth-hud";
import { WatchReader, type WatchSigns } from "./watch-signs";
import type { Pose } from "./walker";
import { Spectator } from "./spectator";
import { aimCamera } from "./vantage";
import type { Headset, HeadsetParts } from "../vr/headset";
import {
  type DeathScene,
  DeathShow,
  type Foe,
  castDeath,
  fateOf,
  showsBody,
} from "./death-show";
import { bloodOf } from "../render/blood";
import { Rank, scoreboard, standings } from "./standings";

export interface RuntimeOptions {
  canvas: HTMLCanvasElement;
  /** Reçoit les doigts et la souris : le canvas et les boutons tactiles */
  surface: HTMLElement;
  forceWebGL: boolean;
  settings: Settings;
  /** Personnage et armes choisis ; en ligne, ceux du plan */
  loadout: Loadout;
  /** Les règles en solo, bots compris. Nulles : l'entraînement, avec les cibles. */
  rules: MatchRules | null;
  /** Une épreuve de la ligue : ses règles remplacent `rules` ; nulle ailleurs */
  trial: Trial | null;
  /** Le défi d'une carte construite, au lieu d'une partie contre des bots */
  quest: MapQuest | null;
  /** Se balader seul dans cette carte, sans partie ; nulle : jouer */
  visit: MapId | null;
  /**
   * Une carte faite de modules, contre les bots ou en ligne ; nulle ailleurs. En ligne,
   * elle ne donne que l'arène : tout le reste vient de l'hôte.
   */
  craft: Craft | null;
  /** Sans score ni fin, depuis cet endroit : la visite de sa carte ; nulle ailleurs */
  free: Pose | null;
  /** Elle compte dans la fiche du joueur ; ni l'entraînement, ni les visites */
  counts: boolean;
  /** Une partie en ligne, prête à commencer */
  party: Party | null;
  /** Une image par œil, côte à côte */
  split: () => boolean;
  /**
   * Pour un casque (`mount`) : son moteur, qui survit à la partie et l'appelle à chaque image
   * (`tick`). Elle attend, et laisse la souris libre.
   */
  headset?: CreatedRenderer;
  /** Deux fois par seconde */
  onStats: (stats: FrameStats, link: LinkInfo | null) => void;
  /** Seulement quand une valeur change */
  onHud: (state: HudState) => void;
  /** À chaque mouvement du joystick : à écrire dans le DOM, pas dans un signal */
  onStick: (view: StickView | null) => void;
  /** Trente fois par seconde, quand il est dans les règles : à dessiner tout de suite */
  onRadar: (blips: readonly Blip[]) => void;
  /** De même pour ce que voient et croient les gardes, dans l'infiltration */
  onWatch: (signs: WatchSigns) => void;
  /** Un bouton tactile s'enfonce ou se relâche */
  onPress: (button: TouchButton, on: boolean) => void;
}

const IDLE = emptyActions();
const FELT: ReadonlySet<TouchButton> = new Set<TouchButton>([
  ...(["jump", "crouch", "cover"] as const),
]);

/** Champ de la caméra pendant le ralenti : un peu plus serré, comme au cinéma */
const FILM = 0.94;
/** L'infiltration recommence dès qu'on a compris qu'on est tombé (s) */
const AGAIN = 1.6;
/** Le temps de tomber, avant de suivre les survivants (s) */
const FALL = 2.2;

const tale = ({ by, who }: Blow, me: Fighter): string =>
  by === me
    ? `Vous avez eu ${who.name} !`
    : who === me
      ? `Coup fatal de ${by.name}`
      : `${by.name} élimine ${who.name}`;

const calm = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const coarse = () => window.matchMedia("(pointer: coarse)").matches;

/** Le bonus en cours, pour l'écran */
function boosting(me: Fighter): HudBoost | null {
  const kind = boostOf(me);
  return kind && { kind, left: Math.ceil(me.boosted) };
}

/**
 * Relie les contrôles, la simulation, le rendu et l'écran. Une seule boucle, hors
 * d'Angular : pas fixes pour la simulation, puis une image interpolée.
 */
export class GameRuntime {
  private readonly player: LocalPlayer;
  private readonly meter = new FrameMeter();
  private readonly loop = new FixedLoop((step) => {
    this.shooting.remember();
    this.player.tick(step);
    this.tally?.step(step);
    this.ledger?.step(step);
    this.tell();
  });
  /** Ce qui vient d'arriver dans ce pas */
  private news: WorldEvent[] = [];
  private readonly watch = new BlowWatch();
  /** Nul sans partie, dans une épreuve, ou si les règles s'en passent */
  private readonly radar: Radar | null;
  private readonly signs: WatchReader | null;
  private radarAge = 0;
  /** Compte les exploits, sauf chez un invité : l'hôte les lui donne */
  private tally: Tally | null = null;
  private awards: readonly Award[] = [];
  /** Ce que la partie ajoute à la fiche du joueur */
  private readonly ledger: Ledger | null;
  /** Le ralenti du dernier coup, avant le classement */
  private finale: Finale | null = null;
  private readonly resize = new ResizeObserver(() => this.fit());
  private readonly mouse: KeyboardMouseSource;
  private readonly gyro = new GyroSource(createMotionSensor());
  private readonly controls: Controls;
  private readonly crowd: CharacterView[] = [];
  private last: number | null = null;
  private paused = false;
  private readonly carrier = { yaw: 0, pitch: 0, speed: 0, grounded: true };
  private lastYaw = 0;
  private lastPitch = 0;
  private firing = false;
  /** De combien le champ de vision est resserré (0 : pas du tout) */
  private zoom = 0;
  /** Un appui déjà compté par le spectateur */
  private pressed = false;
  private hud: HudState | null = null;
  private shelter = false;
  private shelterAge = 0;
  private readonly net: Play | null;
  private link: LinkInfo | null = null;
  /** Éliminé en survie : la caméra suit les autres */
  private spectator: Spectator | null = null;
  /** Sa propre mort, le temps qu'il revienne */
  private dying: DeathShow | null = null;
  private lastDeath: DeathScene | null = null;
  /** Le dernier sol qu'il a eu sous les pieds */
  private readonly ground = { x: 0, y: 0, z: 0 };
  private readonly actors = { face: new Vector3(), foe: new Vector3() };
  private gore = false;
  private readonly eyes = new Eyes();
  /** Le casque, tant qu'on l'a sur la tête */
  private headset: Headset | null = null;
  /** L'écart des yeux (m) */
  private gap = 0;
  private rivals: readonly Fighter[] | null = null;
  private ranks: readonly Rank[] | null = null;
  private result: Result | null = null;
  private tried: Outcome | null = null;
  /** Une infiltration finie : son décompte */
  private tale: StealthTale | null = null;
  /** Une épreuve jouée d'avance : depuis quand (s) */
  private doomed = 0;

  private constructor(
    private readonly options: RuntimeOptions,
    private readonly gpu: CreatedRenderer,
    private readonly stage: Stage,
    private readonly world: World,
    private readonly shooting: Shooting,
  ) {
    const net = options.party?.join(world) ?? null;
    this.net = net;
    const { trial, quest, free } = options;
    const wanted = world.match && world.rules.radar;
    this.radar = wanted && !(trial ?? quest ?? free) ? new Radar() : null;
    this.signs =
      world.stealth &&
      new WatchReader(world.watch!.guards, world.stealth.lenses);
    const place = options.craft ? "own" : knownMap(world.room.id);
    this.ledger =
      options.counts && world.match
        ? new Ledger(world, (trial ?? quest) ? null : place)
        : null;
    this.tally = world.match && net?.host !== false ? new Tally(world) : null;
    this.player = new LocalPlayer(
      world,
      (event) => this.news.push(event),
      net ? (input, step, emit) => net.step(input, step, emit) : undefined,
    );
    if (net) {
      net.say = (text) => shooting.say(text);
      net.onAgain = () => this.renew();
      net.onHonour = (awards) => this.honour(awards);
    }
    const { surface, canvas, onStick } = options;
    this.mouse = new KeyboardMouseSource(surface, (locked) => {
      // (Échap libère la souris sans envoyer la touche)
      if (!locked) {
        this.pause();
      }
      this.updateHud();
    });
    this.controls = new Controls(
      [
        this.mouse,
        new TouchSource(surface, onStick, (button, on) => {
          // (les autres boutons ont déjà la vibration de leur effet)
          if (on && FELT.has(button)) {
            shooting.haptics.play("tap");
          }
          options.onPress(button, on);
        }),
        new GamepadSource(),
        this.gyro,
      ],
      coarse() ? "touch" : "keyboard",
    );
    this.apply(options.settings);
    this.controls.enable(true);
    document.addEventListener("visibilitychange", this.onHidden);
    window.addEventListener("pagehide", this.onLeave);

    this.fit();
    this.resize.observe(canvas);
    this.updateHud();
    if (options.headset) {
      this.pause();
    } else if (!coarse()) {
      void this.mouse.lock();
    }
    if (!options.headset) {
      void gpu.renderer.setAnimationLoop((now?: number) => this.tick(now));
    }
  }

  static async start(options: RuntimeOptions): Promise<GameRuntime> {
    const shared = options.headset;
    const gpu =
      shared ?? (await createRenderer(options.canvas, options.forceWebGL));
    try {
      const { party, loadout, visit, trial, craft, free, quest } = options;
      const chosen = free
        ? FREE_RULES
        : craft
          ? craftRules(options.rules, craft.plan)
          : options.rules;
      const rules = visit ? null : ((trial ?? quest)?.rules ?? chosen);
      // (l'entraînement et ses cibles restent dans la salle)
      const seed = Math.floor(Math.random() * 1e9);
      const map = party
        ? party.plan.map
        : craft
          ? eraOf(craft.plan)
          : (visit ?? trial?.map ?? loadout.map ?? drawMap(seed));
      const room =
        craft?.room ??
        (party || rules || visit
          ? ARENAS[map]
          : options.headset
            ? // (au casque, un bouton y donne toutes les armes)
              { ...ROOM, pickups: [] }
            : ROOM);
      const stage = new Stage(room);
      const born = performance.now();
      const world = createWorld(
        room,
        party
          ? { ...party.plan, me: party.me, mirror: !party.host }
          : trial
            ? trialOf(trial, loadout, seed, loadCreations())
            : quest
              ? questWorld(quest, loadout, seed, loadCreations())
              : soloOf(
                  ...([loadout, map, rules, seed, loadCreations()] as const),
                  craft
                    ? crowdOf(craft.plan)
                    : options.headset && packedBots(map),
                ),
      );
      if (free) {
        const { x, y, z, yaw, pitch } = free;
        Object.assign(world.me.body, { x, y, z, yaw, pitch });
      }
      const planned = performance.now();
      const shooting = await Shooting.load(stage, world);
      const loaded = performance.now();
      // Une première image cachée, éclair de tir compris : pas d'à-coup au premier tir
      gpu.renderer.shadowMap.enabled = true;
      if (!shared) {
        // (dans un casque, rien ne se dessine hors de ses propres images)
        gpu.renderer.render(stage.scene, stage.camera);
      }
      if (craft) {
        const { report } = craft;
        report.paths = planned - born;
        report.first = performance.now() - loaded;
        report.total = performance.now() - born + (report.blocks ?? 0);
      }
      return new GameRuntime(options, gpu, stage, world, shooting);
    } catch (error) {
      if (!shared) {
        gpu.renderer.dispose();
      }
      throw error;
    }
  }

  /** Où l'on est, et ce qu'on regarde ; à terre, là où l'on est tombé */
  pose(): Pose {
    const { x, y, z, yaw, pitch } = this.world.me.body;
    return { x, y, z, yaw, pitch };
  }

  /** L'image à l'écran, en JPEG (adresse `data:`) */
  photo(): string {
    // (le canvas ne se lit que juste après avoir été dessiné)
    this.draw();
    return this.options.canvas.toDataURL("image/jpeg", 0.9);
  }

  apply(settings: Settings): void {
    const { gyro, haptics, level, aim, gore, eyes } = settings;
    this.gap = eyes / 100;
    const { trial, quest } = this.options;
    this.world.level = (trial ?? quest)?.level ?? level;
    this.controls.aim = aimGain(aim);
    this.shooting.level(settings);
    this.gyro.setGain(gyroGain(gyro));
    this.shooting.haptics.on = haptics;
    this.shooting.bleed(gore);
    this.gore = gore;
  }

  pause(): void {
    if (this.paused || this.ranks) {
      return;
    }
    this.paused = true;
    this.firing = false;
    this.player.lower();
    this.shooting.pause(true);
    this.controls.enable(false);
    if (this.mouse.locked) {
      document.exitPointerLock();
    }
    this.updateHud();
  }

  resume(): void {
    if (!this.paused) {
      return;
    }
    this.paused = false;
    this.shooting.pause(false);
    this.controls.enable(true);
    if (this.controls.device === "keyboard" && !this.options.headset) {
      void this.mouse.lock();
    }
    this.updateHud();
  }

  /** La musique suivante, ou la précédente */
  retune(step: 1 | -1): void {
    this.shooting.retune(step);
    this.updateHud();
  }

  /** Le casque prend la place de l'écran et des manettes */
  mount(make: (parts: HeadsetParts) => Headset): Headset {
    const { gpu, stage, world, player, shooting } = this;
    const map = knownMap(world.room.id);
    const headset = make({
      ...{ renderer: gpu.renderer, stage, world, player },
      ...{ hands: shooting.hands, rearm: () => this.rearm() },
      map: this.options.craft?.plan.name ?? (map ? MAPS[map].name : ""),
      armed: this.options.visit === null,
      news: () => ({
        ...{ hurt: shooting.hurt, mark: shooting.mark, ranks: this.ranks },
        notice: shooting.notice?.text ?? null,
        waiting: this.net?.state ?? null,
        hud: this.hud,
      }),
    });
    this.headset = headset;
    this.controls.plug(headset.pads);
    this.last = null;
    this.resume();
    return headset;
  }

  /** Le classement ; nul tant qu'on joue */
  get ended(): readonly Rank[] | null {
    return this.ranks;
  }

  /** Où en est la partie en ligne ; nul : on joue seul */
  get online(): PlayState | null {
    return this.net?.state ?? null;
  }

  get mode(): GameMode | null {
    return this.world.match ? this.world.rules.mode : null;
  }

  /** Casque posé : en ligne, les autres doivent le savoir */
  absent(on: boolean): void {
    this.net?.away(on);
  }

  /** Un menu s'ouvre au casque : seul, tout s'arrête ; en ligne, la partie continue */
  hold(on: boolean): void {
    if (!this.net) {
      this.shooting.pause(on);
    }
  }

  /** Au stand de tir du casque : l'arme suivante, de tout l'arsenal */
  private rearm(): void {
    const { me } = this.world;
    const at = WEAPONS.indexOf(me.weapon.def);
    me.weapon = createWeapon(WEAPONS[(at + 1) % WEAPONS.length]!);
    me.bag = [];
    this.shooting.on({ type: "swap", who: me });
  }

  /** Après l'écran de fin. En ligne, l'hôte relance pour tout le monde. */
  restart(): void {
    if (this.net) {
      this.net.again();
    } else {
      restart(this.world);
      this.renew();
    }
  }

  private renew(): void {
    this.spectator = null;
    this.revive();
    this.lastDeath = null;
    this.result = this.tried = this.tale = null;
    this.doomed = 0;
    this.paused = false;
    this.shooting.pause(false);
    this.ranks = null;
    this.cutFinale();
    this.news = [];
    this.watch.clear();
    this.radar?.clear();
    this.tally?.clear();
    this.ledger?.clear();
    this.awards = [];
    this.shooting.reset();
    this.player.wake();
    this.lastYaw = this.world.me.body.yaw;
    this.controls.enable(true);
    if (this.controls.device === "keyboard" && !this.headset) {
      void this.mouse.lock();
    }
    this.updateHud();
  }

  /** Passe le ralenti du dernier coup */
  skip(): void {
    this.finale?.skip();
  }

  /** Éliminé : regarde jouer un autre survivant */
  watchNext(): void {
    this.spectator?.next();
  }

  /** Éliminé : le résultat tout de suite, sans attendre les autres */
  concede(): void {
    // (en ligne, les autres n'ont pas fini)
    if (this.spectator && !this.net) {
      this.stop();
    }
  }

  private stop(): void {
    const { match } = this.world;
    if (match && !match.over) {
      match.over = true;
      this.news.push({ type: "over" });
      this.tell();
    }
  }

  /** Montre et fait entendre ce pas ; le coup qui gagne attend son ralenti */
  private tell(): void {
    const { news } = this;
    if (news.length === 0) {
      return;
    }
    this.news = [];
    news.forEach((event) => {
      this.watch.hear(event);
      this.tally?.hear(event);
      this.ledger?.hear(event);
      this.radar?.hear(event);
    });
    const { match, room } = this.world;
    const ended = match && news.some(({ type }) => type === "over");
    if (ended && this.tally) {
      this.honour(this.tally.awards());
      this.net?.honour(this.awards);
    }
    if (ended) {
      // (sans attendre le ralenti : l'hôte peut relancer avant sa fin)
      this.ledger?.finish();
    }
    // (dans un casque, la caméra est sa tête : ni ralenti, ni chute)
    const blow = ended && !this.headset ? this.watch.winner(this.world) : null;
    if (ended) {
      this.revive();
    } else {
      this.die(news);
    }
    for (const event of news) {
      const part =
        (event.type === "hurt" && event.who === blow?.who) ||
        ((event.type === "shot" || event.type === "strike") &&
          event.by === blow?.by);
      if (!blow || !(part || event.type === "over")) {
        this.shooting.on(event);
      }
    }
    if (blow) {
      this.finale = new Finale(blow, room.blocks);
      this.firing = false;
      this.shooting.open(this.finale);
      this.stage.zoom(FILM);
    }
  }

  /** Sa propre mort, ou son retour (avant les effets : sa tête va peut-être sauter) */
  private die(news: readonly WorldEvent[]): void {
    const { me } = this.world;
    if (news.some((event) => event.type === "respawn" && event.who === me)) {
      this.revive();
    }
    const fate = this.world.match && fateOf(news, me);
    if (!fate || this.headset) {
      return;
    }
    const { troupe } = this.shooting;
    const scene = castDeath(
      {
        ...fate,
        gore: this.gore,
        body: troupe.ready,
        foe: this.foe() !== null,
        calm: calm(),
        split: this.options.split(),
      },
      this.lastDeath,
      Math.random,
    );
    this.lastDeath = scene;
    const { world } = this;
    const map = knownMap(world.room.id);
    const place = this.options.craft?.plan.name ?? (map && MAPS[map].name);
    const by =
      me.killer && me.killer !== me ? `eu par ${me.killer.name}` : null;
    const caption = [place, by].filter(Boolean).join(", ");
    const death = { scene, blood: bloodOf(me).drop, caption };
    const ledge = fate.fell ? { ...this.ground } : null;
    this.dying = new DeathShow(world, death, this.player.view(1), ledge);
    if (showsBody(scene)) {
      troupe.fall(scene === "head");
    }
  }

  /** Celui qui l'a eu, s'il est encore debout quelque part */
  private foe(): Foe | null {
    const { me } = this.world;
    const { killer } = me;
    const view = killer && killer !== me && this.shooting.troupe.of(killer);
    if (!view || !killer.alive) {
      return null;
    }
    const { yaw, grown: size = 1 } = killer.body;
    return { at: view.headAt(this.actors.foe), yaw, size };
  }

  private revive(): void {
    if (this.dying) {
      this.dying = null;
      this.shooting.troupe.hideMine();
    }
  }

  /** Place la caméra pour sa mort */
  private mourn(dying: DeathShow, dt: number): void {
    const { stage, world } = this;
    const { fallen } = this.shooting.troupe;
    if (!dying.frozen) {
      dying.step(dt, {
        body: fallen?.root.position ?? world.me.body,
        face: fallen?.headAt(this.actors.face) ?? null,
        lost: fallen?.lostAt ?? null,
        foe: dying.scene === "foe" ? this.foe() : null,
      });
    }
    if (dying.camera === "watch") {
      stage.watch(dying.eye, dying.aim, dying.roll);
    }
  }

  /** Une image du ralenti */
  private film(finale: Finale, elapsed: number): void {
    const dt = Math.min(elapsed, 0.1);
    const { fire, jump } = this.paused ? IDLE : this.controls.read(dt);
    // (un nouvel appui, pas celui du tir qui vient de gagner)
    if ((fire || jump) && !this.firing) {
      finale.skip();
    }
    this.firing = fire || jump;
    // (en ligne, les autres attendent toujours de nos nouvelles)
    this.player.look(IDLE);
    this.loop.advance(elapsed);
    if (this.finale !== finale) {
      return;
    }
    const hit = finale.step(dt);
    this.stage.watch(finale.eye, finale.aim);
    this.shooting.roll(finale, hit, dt);
    if (finale.over) {
      this.cutFinale();
      this.shooting.on({ type: "over" });
      this.finish();
    }
    this.updateHud();
  }

  private cutFinale(): void {
    if (this.finale) {
      this.finale = null;
      this.zoom = 0;
      this.stage.zoom(1);
      this.shooting.close();
    }
  }

  /** Les succès arrivent, parfois après le classement */
  private honour(awards: readonly Award[]): void {
    this.awards = awards;
    this.ledger?.honour(awards);
    if (this.ranks) {
      this.ranks = standings(this.world, awards);
      this.updateHud();
    }
  }

  /** La partie est finie : le classement, et les commandes rendues aux menus */
  private finish(): void {
    this.ranks = standings(this.world, this.awards);
    const { trial, quest } = this.options;
    if (trial) {
      this.result = record(trial, outcomeOf(this.world, trial.measure));
      this.tale = stealthTale(this.world);
    } else if (quest) {
      this.tried = outcomeOf(this.world, quest.measure);
    }
    this.firing = false;
    // (dans le casque, les manettes servent encore à rejouer ou à sortir)
    if (!this.headset) {
      this.controls.enable(false);
    }
    if (this.mouse.locked) {
      document.exitPointerLock();
    }
  }

  /** Banc d'essai : `count` personnages de plus, en rangs autour de la salle */
  addCrowd(count: number): number {
    const [first] = this.shooting.troupe.views;
    for (let i = 0; first && i < count; i++) {
      const extra = first.body.copy();
      const n = this.crowd.length;
      const ring = 1 + Math.floor(n / 16);
      const a = ((n % 16) + ring * 0.5) * (Math.PI / 8);
      const r = 3.6 + ring * 0.8;
      extra.root.position.set(Math.sin(a) * r, 0, Math.cos(a) * r);
      extra.root.rotation.y = a + Math.PI;
      extra.update(n * 0.37);
      this.stage.scene.add(extra.root);
      this.crowd.push(extra);
    }
    return this.crowd.length;
  }

  dispose(): void {
    document.removeEventListener("visibilitychange", this.onHidden);
    window.removeEventListener("pagehide", this.onLeave);
    this.headset?.close();
    this.headset = null;
    this.resize.disconnect();
    this.ledger?.leave();
    this.net?.leave();
    this.controls.dispose();
    this.crowd.forEach((extra) => extra.dispose());
    if (this.options.headset) {
      unweave(this.stage.scene);
    }
    this.shooting.dispose();
    this.stage.scene.children.slice().forEach((child) => disposeTree(child));
    if (!this.options.headset) {
      void this.gpu.renderer.setAnimationLoop(null);
      this.gpu.renderer.dispose();
    }
  }

  /** Page fermée : les autres le savent tout de suite */
  private readonly onLeave = () => {
    this.ledger?.leave();
    this.net?.leave();
  };

  private readonly onHidden = () => {
    // (dans le casque, la page est cachée ; c'est lui qui dit si l'on regarde)
    if (this.headset) {
      return;
    }
    this.net?.away(document.hidden);
    if (document.hidden) {
      this.ledger?.leave();
      this.pause();
      if (this.paused) {
        // (déjà en pause, on écoutait peut-être un morceau)
        this.shooting.pause(true);
      }
    }
  };

  /** Une image */
  tick(now = performance.now()): void {
    const elapsed = this.last === null ? 0 : (now - this.last) / 1000;
    this.last = now;
    const start = performance.now();
    // (en ligne, la partie continue pendant le menu)
    if (!this.paused || this.net) {
      this.play(elapsed);
    }
    this.draw();
    this.headset?.measure(elapsed);
    const busy = (performance.now() - start) / 1000;
    const summary = this.meter.frame(elapsed, busy);
    if (summary) {
      const { drawCalls, triangles } = this.gpu.renderer.info.render;
      const { api } = this.gpu;
      void this.net?.info().then((link) => (this.link = link));
      const stats = { ...summary, drawCalls, triangles, api };
      this.options.onStats(stats, this.link);
    }
  }

  private play(elapsed: number): void {
    if (this.finale) {
      this.film(this.finale, elapsed);
      return;
    }
    const { headset } = this;
    const actions =
      this.paused || headset?.still
        ? IDLE
        : this.controls.read(Math.min(elapsed, 0.1));
    if (headset) {
      headset.steer(actions, elapsed);
      // (casque posé : la carte attend avec lui)
      // (en ligne, elle n'attend personne)
      const wait = headset.still || headset.asking;
      elapsed = wait && !this.net ? 0 : elapsed;
    } else {
      // (l'image grossie, le regard ralentit d'autant)
      this.player.look(actions, this.slowdown() * (1 - this.zoom), elapsed);
    }
    this.firing = actions.fire;
    if (actions.pause) {
      this.pause();
      return;
    }
    if (this.options.trial ?? this.options.quest) {
      this.giveUp(elapsed);
    } else {
      this.watchOthers(actions.fire, actions.jump);
    }
    const alpha = this.loop.advance(elapsed);
    if (this.finale) {
      return;
    }
    const view = this.player.view(alpha);
    const { yaw, pitch } = view;
    if (headset) {
      headset.place({ ...view }, elapsed);
    } else {
      // (à sa place de l'image d'avant ; elle suit les corps une fois qu'ils ont bougé)
      aimCamera(this.stage, view, this.spectator, this.dying);
    }
    const animated = Math.min(elapsed, 0.1);
    const { weapon } = this.world.me;
    const zoom = this.world.match?.over
      ? 0
      : ((pullOf(weapon.def) as { zoom?: number } | undefined)?.zoom ?? 0);
    // (dans un casque, resserrer la vue donnerait la nausée)
    this.zoom = headset
      ? 0
      : followZoom(this.zoom, weapon.drawn * zoom, animated);
    this.stage.zoom(1 - this.zoom);
    for (const extra of this.crowd) {
      extra.update(animated);
    }
    const { body: player } = this.world.me;
    this.carrier.yaw = yaw - this.lastYaw;
    this.carrier.pitch = pitch - this.lastPitch;
    // (l'arme ne se balance pas pendant une glissade)
    const sliding = player.stance.mode === "slide";
    this.carrier.speed = sliding ? 0 : Math.hypot(player.vx, player.vz);
    this.carrier.grounded = player.grounded;
    this.lastYaw = yaw;
    this.lastPitch = pitch;
    this.shooting.update(
      ...([animated, alpha * STEP, alpha, this.carrier] as const),
      1 - this.zoom,
    );
    if (this.dying) {
      this.mourn(this.dying, animated);
    } else if (this.world.me.alive) {
      const { grounded, x, y, z } = player;
      if (grounded) {
        Object.assign(this.ground, { x, y, z });
      }
    }
    if (this.spectator) {
      const { spectator, stage } = this;
      const { troupe } = this.shooting;
      spectator.step(animated, troupe.of(spectator.who)?.root.position);
      troupe.focus = spectator.who;
      stage.watch(spectator.eye, spectator.aim);
    }
    this.radarAge += animated;
    if (this.radar && this.radarAge > 1 / 31) {
      const who = this.spectator?.who ?? this.world.me;
      this.options.onRadar(this.radar.step(this.world, who, this.radarAge));
      this.radarAge = 0;
    } else if (this.signs && this.radarAge > 1 / 31) {
      this.options.onWatch(this.signs.step(this.world, this.radarAge));
      this.radarAge = 0;
    }
    // (dix fois par seconde suffisent pour allumer un bouton)
    this.shelterAge += animated;
    if (this.shelterAge > 0.1) {
      this.shelterAge = 0;
      this.shelter = findCover(player, this.world.room.blocks) !== null;
    }
    if (this.world.match?.over && !this.ranks) {
      this.finish();
    }
    this.updateHud();
  }

  /** Une épreuve s'arrête avec le joueur : plus rien ne peut changer son score */
  private giveUp(elapsed: number): void {
    const { me, rules, stealth } = this.world;
    if (stealth) {
      if (!me.alive && me.since > AGAIN) {
        this.restart();
      }
      return;
    }
    const done = isOut(this.world, me) || (rules.mode === "virus" && me.sick);
    this.doomed = done ? this.doomed + elapsed : 0;
    if (this.doomed > FALL) {
      this.stop();
    }
  }

  /** Une fois éliminé, tirer change de vue, sauter mène au résultat */
  private watchOthers(fire: boolean, jump: boolean): void {
    const { world, spectator } = this;
    const { me, match } = world;
    if (!spectator) {
      if (match && !match.over && isOut(world, me) && me.since > FALL) {
        this.revive();
        this.spectator = new Spectator(world);
        this.pressed = true;
      }
      return;
    }
    if (me.alive) {
      // (relevé par la fin d'une vague)
      this.spectator = null;
      this.shooting.troupe.focus = me;
      return;
    }
    if (!this.pressed && fire) {
      this.watchNext();
    } else if (!this.pressed && jump) {
      this.concede();
    }
    this.pressed = fire || jump;
  }

  /** Aide à la visée : au doigt et à la manette seulement */
  private slowdown(): number {
    if (this.controls.device === "keyboard") {
      return 1;
    }
    const { yaw, pitch, ...eye } = this.player.view(1);
    const { targets, room, fighters, me, doors } = this.world;
    this.rivals ??= fighters.filter(
      (fighter) => fighter !== me && !allied(fighter, me),
    );
    // (derrière une porte fermée, l'aide ne trahit personne)
    const seen = doors.some(({ open }) => !open)
      ? this.rivals.filter(({ body }) => {
          const y = body.y + 1.2;
          return !conceals(doors, eye, { x: body.x, y, z: body.z });
        })
      : this.rivals;
    // (ni ceux que la tempête cache)
    const sight = sightIn(this.world);
    const clear =
      sight === Infinity
        ? seen
        : seen.filter(
            ({ body }) => Math.hypot(body.x - eye.x, body.z - eye.z) < sight,
          );
    return aimSlowdown(eye, yaw, pitch, targets, room.blocks, clear);
  }

  private draw(): void {
    // (la photo de sa chute est prise)
    if (this.dying?.frozen) {
      return;
    }
    const { scene, camera } = this.stage;
    if (this.options.split() && !this.headset) {
      this.eyes.render(
        ...([this.gpu.renderer, scene, camera, this.gap] as const),
        ...([1 - this.zoom, this.shooting.hands.root] as const),
      );
    } else {
      this.gpu.renderer.render(scene, camera);
    }
  }

  private updateHud(): void {
    const { me, match, downs } = this.world;
    const board = scoreboard(this.world);
    const { drawn, def } = me.weapon;
    const { id } = def;
    const pull = pullOf(def);
    // (la tourelle, ou l'ordinateur et ses caméras : ce canon-là chauffe)
    const seat = manning(this.world, me)
      ? this.world.turret
      : screenOf(this.world, me);
    // (éliminé, on suit le chrono de celui qu'on regarde)
    const { clock } = this.spectator?.who ?? me;
    const timed = board.mode === "countdown" && match !== null;
    const left = Math.ceil(timed ? clock : (board.left ?? match?.left ?? 0));
    if (timed && me.alive && left <= ALARM && left < (this.hud?.left ?? 0)) {
      this.shooting.tick(left);
    }
    if (match && !match.over) {
      this.shooting.approach({ ...board, left });
    }
    const next: HudState = {
      paused: this.paused,
      tune: this.shooting.tune?.id ?? null,
      online: this.net?.state ?? null,
      device: this.controls.device,
      locked: this.mouse.locked,
      walks: this.mouse.walking,
      firing: this.firing && !pull,
      weapon: id,
      other: me.sick || seat ? null : (nextWeapon(me)?.def.id ?? null),
      draw: drawn === 0 ? "none" : drawn < 1 ? "pull" : "full",
      drawTime: pull?.time ?? 0,
      alive: me.alive,
      stance: me.body.stance.mode,
      shelter: this.shelter && !seat,
      door: useHint(this.world),
      heat: seat && Math.round(heatOf(seat) * 100),
      camera: steady(this.hud?.camera, cameraLook(this.world, me)),
      health: vigour(me),
      armor: Math.ceil(me.armor),
      charms: me.charms,
      boost: steady(this.hud?.boost ?? null, boosting(me)),
      peril: perilOf({ alive: me.alive, health: vigour(me) }),
      ammo: me.weapon.ammo,
      spare: me.weapon.spare,
      melee: me.sick || def.melee === true || seat !== null,
      sick: me.sick,
      magazine: me.weapon.def.magazine,
      reloading: me.weapon.reloading > 0,
      ...board,
      left,
      zones: steady(this.hud?.zones, board.zones),
      quest: board.quest,
      unit: board.unit,
      score: match ? board.score : downs,
      goal: match ? board.goal : null,
      played: Math.floor(match?.played ?? 0),
      mark: this.shooting.mark,
      hurt: this.shooting.hurt,
      notice: this.shooting.notice,
      line: this.shooting.feed.line,
      aim: this.aim(),
      result: this.result,
      tried: this.tried,
      watching: this.spectator?.who.name ?? null,
      ranks: this.ranks,
      stealth: steady(this.hud?.stealth, stealthHud(this.world)),
      tale: this.tale,
      radar: this.radar !== null,
      death: this.dying?.death ?? null,
      finale: this.finale && tale(this.finale.blow, me),
    };
    if (!this.hud || !sameHud(this.hud, next)) {
      this.hud = next;
      this.options.onHud(next);
    }
  }

  /** La médaille à viser ; le même objet tant qu'elle ne change pas */
  private aim(): HudState["aim"] {
    const { trial, quest } = this.options;
    const goals = trial ?? (quest?.rival ? quest : null);
    if (!goals || this.world.match?.over) {
      return null;
    }
    const { score } = outcomeOf(this.world, goals.measure);
    const medal = aimAt(goals, score);
    const old = this.hud?.aim;
    return medal === old?.medal
      ? old
      : medal && { medal, line: goalOf(goals, medal) };
  }

  private fit(): void {
    const { clientWidth, clientHeight: h } = this.options.canvas;
    // (serrée de moitié par la page, l'image double retrouve la largeur de l'écran)
    const w = clientWidth / (this.options.split() ? 2 : 1);
    // (dans le casque, c'est lui qui fixe la taille des images)
    if (w === 0 || h === 0 || this.options.headset) {
      return;
    }
    const { renderer } = this.gpu;
    renderer.setPixelRatio(pixelRatio(devicePixelRatio, coarse()));
    renderer.setSize(w, h, false);
    this.stage.fit(w / h);
  }
}

/** Le même tableau tant que rien n'y change : le HUD ne se redessine pas */
const steady = <T>(old: T, next: T): T =>
  JSON.stringify(old) === JSON.stringify(next) ? old : next;
