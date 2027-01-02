import { LETTERS, inside } from "../sim/quests";
import { heardFrom } from "../audio/heard";
import type { Loudness } from "../audio/mix";
import { tumbling, vaulting } from "../sim/stance";
import { Vector3 } from "three/webgpu";
import type { Scenery } from "../audio/ambience";
import type { Ambience } from "../audio/ambience-player";
import { Music } from "../audio/music";
import { tuneFile } from "../audio/tunes";
import { MatchTune } from "./tune-choice";
import { SoundName, Sounds } from "../audio/sounds";
import { Haptics, Pull } from "../haptics/haptics";
import { ArcView } from "../render/arc-view";
import { Arsenal } from "../render/arsenal";
import { ArrowsView } from "../render/arrows-view";
import { BombsView } from "../render/bombs-view";
import { ALLEY_LAMPS, AlleyView } from "../render/alley-view";
import { type CarLight, CarsView } from "../render/cars-view";
import { Flames } from "../render/flames";
import { PlumeView } from "../render/plume-view";
import { CAR } from "../sim/cars";
import { CarsShow } from "./cars-show";
import { CastleView } from "../render/castle-view";
import type { Decor } from "../render/decor";
import { craftScenery, tuneOf } from "../audio/craft-scenery";
import { SCENERY } from "../audio/scenery";
import { CraftView } from "../render/craft-view";
import { DecorView } from "../render/decor-view";
import { fixturesIn } from "../craft/fixtures";
import { reactionsOf } from "../craft/reactions";
import { BOOST_NAMES } from "./boost-names";
import { craftOf } from "./craft";
import { disposeTree } from "../render/dispose";
import { Effects } from "../render/effects";
import { bloodOf } from "../render/blood";
import { FinaleView } from "../render/finale-view";
import { KARAOKE_LAMPS, KaraokeView } from "../render/karaoke-view";
import { CALM, OmenDrift } from "../render/omen";
import { DoorsView } from "../render/doors-view";
import { SlidingView } from "../render/sliding-view";
import { SLIDERS } from "../sim/karaoke-fittings";
import { SECRETS } from "../render/secret-leaves";
import { TrapView } from "../render/trap-view";
import { BeastView } from "../render/beast-view";
import { GlassView } from "../render/glass-view";
import type { FighterView } from "../render/fighter-view";
import { Gore } from "../render/gore";
import { BoostsView } from "../render/boosts-view";
import { KitsView } from "../render/kits-view";
import { HazardsView } from "../render/hazards-view";
import { HandsView } from "../render/hands-view";
import { styleOf } from "../render/hand-choice";
import { BeamsView } from "../render/beams-view";
import { PebblesView } from "../render/pebbles-view";
import { wardLine, waveLine } from "./horde-news";
import type { WardEvent } from "../sim/wards";
import { WardsView } from "../render/wards-view";
import { wet } from "../sim/perks";
import { ACID, AcidView } from "../render/acid-view";
import { HairPools } from "../render/hair-pool";
import { type GroanKind, GroanPace, throatOf } from "../audio/groans";
import { PLASMA, PlasmaView, isPlasma } from "../render/plasma-view";
import { Murk } from "../render/pools-view";
import { PickupsView } from "../render/pickups-view";
import { TurretView } from "../render/turret-view";
import { TowerView } from "../render/tower-view";
import { EscortView } from "../render/escort-view";
import { ColossusView } from "../render/colossus-view";
import { HeistView } from "../render/heist-view";
import { StealthView } from "../render/stealth-view";
import { DrillView } from "../render/drill-view";
import { QuestView } from "../render/quest-view";
import { ManorView } from "../render/manor-view";
import { PlanetView } from "../render/planet-view";
import { PropsView } from "../render/props-view";
import type { Stage } from "../render/stage";
import { TargetsView } from "../render/targets-view";
import type { Carrier } from "../render/weapon-motion";
import { createPath, traceArc } from "../sim/arc";
import { dry } from "../sim/arsenal";
import { type Fighter, voiceIn } from "../sim/fighter";
import { TOLL, prize } from "../sim/countdown";
import type { EscortEvent } from "../sim/escort";
import type { ColossusEvent } from "../sim/colossus";
import type { HeistEvent } from "../sim/heist";
import type { Dart } from "../sim/arrows";
import { allied, isOut, livesLeft } from "../sim/score";
import { breedOf, isWatchman, yokaiOf } from "../sim/cast";
import { eyeOf } from "../sim/player";
import type { Mode } from "../sim/stance";
import { boostOf } from "../sim/boosts";
import { KIT } from "../sim/kits";
import { lensOf, screenOf, seated } from "../sim/screens";
import type { Ray } from "../sim/ray";
import { stormOf } from "../sim/storm";
import { THUNDER, thunderOf } from "../sim/thunder";
import { TRAP, caught } from "../sim/trap";
import { sticks } from "../sim/quiver";
import { depthAt } from "../sim/water";
import { BOW, SLING, areaOf } from "../sim/weapon";
import { Finale, SLOW } from "./finale";
import { colossusNews, vigour } from "./colossus-tale";
import { escortNews } from "./escort-tale";
import { heistNews } from "./heist-tale";
import { perilOf } from "./peril";
import { crushedBy, springNews, trapAlert } from "./surprise-tale";
import { Chimes } from "./chimes";
import { Judge } from "./judge";
import { Sliders } from "./sliders";
import { Toys } from "./toys";
import { ScoreView } from "../render/score-view";
import { PrizesView } from "../render/prizes-view";
import { KettleShow } from "./kettle-show";
import { REPORT } from "./reports";
import { LARSEN } from "../sim/larsen";
import { LarsenView } from "../render/larsen-view";
import {
  type ShotHit,
  type World,
  type WorldEvent,
  sightOf,
} from "../sim/world";
import type { HitMark, Hurt, Notice, Part } from "./hud-state";
import { KillFeed, plain } from "./kill-feed";
import { type Board, Milestones } from "./milestones";
import { Notices } from "./notices";
import { Troupe } from "./troupe";
import { WEAPON_NAMES } from "./weapon-names";
import { whizOf } from "./whiz";
import { ExtrasShow, extrasFor } from "./extras-show";
import { ReactionsShow } from "./reactions-show";
import { StealthShow } from "./stealth-show";
import { WorksShow } from "./works-show";
import { StepsShow } from "./steps-show";
import { WidowShow } from "./widow-show";
import { SilkView } from "../render/silk-view";
import { GrudgeShow } from "./grudge-show";

/** Moment du rechargement où les douilles tombent (s) */
const EJECT = 0.42;
/** Entre deux balles qui sifflent (s) : une rafale ne doit pas tout couvrir */
const WHIZ_REST = 0.14;
/** Une balle dans le ciel : jusqu'où la suivre (m) */
const SKY = 60;
/**
 * D'où part le rayon du joueur, devant sa caméra (m) : son arme est dessinée si près de l'œil
 * que, parti du vrai canon, il se réduirait à un point au milieu du viseur
 */
const RAY_FROM = new Vector3(0.42, -0.46, -1.8);
/** Et d'une caméra par laquelle il regarde */
const UNDER_LENS = new Vector3(0.05, -0.16, -0.35);
/** Un coup armé au moins autant s'entend comme un coup fort */
const HEAVY = 0.6;

/** Les lampes d'une carte, pour éclairer ce que le jeu y pose */
const lampsOf = ({ id }: World["room"]) =>
  id === "alley" ? ALLEY_LAMPS : id === "karaoke" ? KARAOKE_LAMPS : [];

/** Ce qui éclaire ses voitures : une carte de l'éditeur a sa propre lumière, calculée avec elle */
async function carLight(
  { room }: World,
  decor: Promise<Decor> | null,
): Promise<CarLight> {
  const made = room.id === "craft" && (await decor);
  return made instanceof CraftView
    ? { glow: made.glow }
    : { lamps: lampsOf(room) };
}

/** Le décor de cette arène ; aucun à l'entraînement */
function dress({ room, siege }: World): Promise<Decor> | null {
  switch (room.id) {
    case "town":
      return DecorView.load("assets/town/town.glb");
    case "castle":
      return CastleView.load("assets/castle/castle.glb");
    case "alley":
      return AlleyView.load("assets/alley/alley.glb");
    case "tower":
      return TowerView.load(
        "assets/tower/tower.glb",
        "assets/tower/sight.json",
      );
    case "planet":
      return PlanetView.load("assets/planet/planet.glb");
    case "manor":
      return ManorView.load("assets/manor/manor.glb");
    case "karaoke":
      return KaraokeView.load("assets/karaoke/karaoke.glb", !!siege);
    case "craft":
      return CraftView.load(craftOf(room)!);
    default:
      return null;
  }
}

/** Ce que le bras force au plus. Le lance-pierre est bien plus souple que l'arc. */
const STRENGTH: Partial<Record<string, number>> = { bow: 0.85, sling: 0.5 };
const NO_PULL: Pull = { time: 1, force: 0 };

type Of<T extends WorldEvent["type"]> = Extract<WorldEvent, { type: T }>;

/** Le sol tremble jusque-là quand le lustre tombe (m) */
const SHAKEN = 9;

/** La musique, en fond : les pas et les tirs passent devant */
const QUIET = 0.45;

/**
 * Les bruits d'eau : lequel, à quel volume, jusqu'où (m). Les bots pataugent sans cesse :
 * à la portée des autres bruits, on les entendait de l'autre bout de la carte.
 */
/** L'encre de Dame Rancune, et ce que les lumières perdent quand elle arrive */
const HAIR = "#0d0914";
const GLOOM = { light: 1.15, signs: 0.5 } as const;
const WADE = ["wade", 0.6, 3.5] as const;
const PLOUF = ["plouf", 1, 5] as const;

/** Sa voix ; un mort-vivant créé prend celle d'un des six */
const throatIn = (who: Fighter) =>
  groans(who) ? throatOf(voiceIn(who), breedOf(who), who.id) : voiceIn(who);
/** Un mort-vivant, ou un yōkai */
const groans = (who: Fighter): boolean => !!who.undead || !!yokaiOf(who);

/** Traduit la simulation en images, en sons et en vibrations */
export class Shooting {
  readonly haptics = new Haptics();
  mark: HitMark | null = null;
  hurt: Hurt | null = null;
  private readonly notices = new Notices();
  private readonly milestones = new Milestones();
  /** Qui a eu qui, en petit sous le score */
  readonly feed: KillFeed;
  private count = 0;
  private readonly sounds = new Sounds();
  private readonly music: Music | null;
  readonly tune: MatchTune | null;
  /** Les bruits des alentours ; nul à l'entraînement */
  private air: Ambience | null = null;
  private steps: StepsShow | null = null;
  private readonly effects = new Effects();
  /** Le projectile du dernier coup, le temps du ralenti */
  private film: FinaleView | null = null;
  /** Nul hors du mode gore */
  private gore: Gore | null = null;
  private readonly arrows: ArrowsView;
  /** Ce qui vole encore, sous l'eau ; et le voile de l'œil qui y descend */
  private readonly sunk = new Set<Dart>();
  private readonly murk: Murk | null;
  private readonly pebbles: PebblesView;
  private readonly plasma: PlasmaView;
  private readonly acid: AcidView | null;
  private readonly pools: HairPools | null;
  private readonly silks: SilkView | null;
  private readonly widows = new WidowShow({
    hang: (who) => this.groan(who, "chute"),
    tapped: (who) => this.troupe.of(who)?.tapped ?? false,
    tap: (who) => {
      const { volume, pan } = this.heard(who.body, 16);
      this.sounds.nails(volume, pan);
    },
  });
  private readonly grudge = new GrudgeShow({
    ink: ({ x, y, z }) => {
      for (let i = 0; i < 4; i++) {
        this.effects.splat({ x, y: y + 0.15 + i * 0.25, z }, HAIR);
      }
    },
    surge: (who) => {
      this.groan(who, "cri");
      this.from(who, "whoosh", 1.1);
    },
  });
  private readonly groans = new GroanPace();
  private readonly beams = new BeamsView();
  private readonly larsens = new LarsenView();
  private readonly bombs: BombsView;
  private readonly arc = new ArcView();
  private readonly path = createPath();
  private readonly pickups: PickupsView;
  private readonly kits: KitsView;
  private wards: WardsView | null = null;
  private readonly boosts: BoostsView;
  private boosted = false;
  /** Nul dans une arène sans vitres */
  private readonly glass: GlassView | null;
  /** Une par sorte de portes */
  private readonly doors: readonly DoorsView[];
  /** Nuls dans une arène sans piège, ou sans fenêtre hantée */
  private readonly trap: TrapView | null;
  private readonly monster: KettleShow | null;
  /** La porte de la supérette */
  private readonly chimes: Chimes | null;
  private readonly sliders: Sliders | null;
  private readonly slides: SlidingView | null;
  /** Ce qui répond aux balles, et les peluches qui sautent des pinces */
  private readonly toys: Toys | null;
  private prizes: PrizesView | null = null;
  private dishes: PrizesView | null = null;
  /** L'écran du karaoké, qui note les tirs */
  private readonly judge: Judge | null;
  private readonly score: ScoreView | null;
  private readonly beast: BeastView | null;
  /** Le sablier ou les zones ; nul dans les autres modes */
  private readonly quest: QuestView | null;
  /** Les butins du magot ; nul dans les autres modes */
  private readonly heist: HeistView | null;
  /** Le repère du Colosse ; nul dans les autres modes */
  private readonly giant: ColossusView | null;
  /** Le casque et le repère du protégé ; nul dans les autres modes */
  private readonly escort: EscortView | null;
  private readonly drill: DrillView | null;
  /** L'infiltration : ce qu'on en voit et ce qu'on en entend ; nuls ailleurs */
  private readonly stealth: StealthView | null;
  private readonly guards: StealthShow | null;
  /** Nulle dans une arène sans tourelle */
  private readonly turret: TurretView | null;
  /** Boutons, portes, plateformes… ; nuls dans une arène sans mécanisme */
  private readonly works: WorksShow | null;
  /** Les écrans, téléphones et fontaines de la carte ; nul s'il n'y en a pas */
  private readonly reactions: ReactionsShow | null;
  /** Les bêtes et les gens de la carte ; nul s'il n'y en a pas */
  private readonly extras: ExtrasShow | null;
  private readonly props: PropsView;
  private readonly hazards: HazardsView;
  /** Nuls dans une arène sans voitures */
  private cars: CarsView | null = null;
  private readonly garage: CarsShow | null;
  private readonly pyre: Flames | null;
  private readonly plume: PlumeView | null;
  private warmed = false;
  private readonly spot = new Vector3();
  private drawn = 0;
  private paused = false;
  private eject = 0;
  private whizRest = 0;
  /** La tempête est annoncée ; temps avant sa prochaine rafale (s) */
  private warned = false;
  private gust = 0;
  /** Karaoké-chō bascule avec les vagues de la Horde ; nul partout ailleurs */
  private readonly omens: OmenDrift | null;
  private night = 0;
  /** L'éclair déjà vu, et le temps avant son tonnerre (s) */
  private bolt = 0;
  private rumble = 0;
  /** Le prochain cran du treuil (s) */
  private notch = 0;
  private grounded = true;
  private stance: Mode = "stand";
  private bounding = false;
  private readonly rolling = new Set<Fighter>();

  private constructor(
    private readonly stage: Stage,
    private readonly world: World,
    readonly hands: HandsView,
    private readonly arsenal: Arsenal,
    private readonly targets: TargetsView,
    private readonly decor: Decor | null,
    readonly troupe: Troupe,
    extras: Awaited<ReturnType<typeof extrasFor>>,
  ) {
    this.omens =
      world.siege && world.room.id === "karaoke" ? new OmenDrift() : null;
    if (this.omens) {
      stage.haunt();
    }
    const craft = craftOf(world.room);
    this.tune = craft
      ? MatchTune.by(tuneOf(craft.plan.mood))
      : MatchTune.on(world.room.id);
    this.music = this.tune && new Music(tuneFile(this.tune.id), QUIET);
    stage.camera.add(hands.root);
    this.feed = new KillFeed(world);
    this.arrows = new ArrowsView(world.arrows, world.stuck);
    this.pickups = new PickupsView(world.pickups, arsenal);
    this.kits = new KitsView(world.kits);
    this.boosts = new BoostsView(world.boosts);
    stage.scene.add(this.kits.root, this.boosts.root);
    const bare = ["tower", "karaoke"].includes(world.room.id);
    this.glass =
      world.panes.length > 0 ? new GlassView(world.panes, bare) : null;
    if (this.glass) {
      stage.scene.add(this.glass.root);
    }
    const made = decor?.parts ?? {};
    this.doors = ([undefined, "shelf", "hearth"] as const).flatMap((kind) => {
      const some = world.doors.filter(({ secret }) => secret === kind);
      return some.length > 0
        ? new DoorsView(
            ...([some, kind && (made[kind] ?? SECRETS[kind]())] as const),
          )
        : [];
    });
    this.trap = world.trap && new TrapView(world.trap, made);
    this.chimes =
      world.room.id === "karaoke"
        ? new Chimes((at) =>
            this.air?.play({ name: "chime", ...this.heard(at) }),
          )
        : null;
    const sings = world.room.id === "karaoke";
    this.sliders = sings
      ? new Sliders(SLIDERS, (door, opens) =>
          this.at(door, opens ? "slide-open" : "slide-shut", 1),
        )
      : null;
    this.slides = this.sliders && new SlidingView(this.sliders.doors);
    if (this.slides) {
      stage.scene.add(this.slides.root);
    }
    this.toys = sings
      ? new Toys(
          (from, what) =>
            (what === "dishes" ? this.dishes : this.prizes)?.burst(
              ...([from, from.nx, from.nz, from.floor] as const),
            ),
          (at, sound, kind) => {
            this.at(at, sound, 1.3);
            if (kind === "chat-bonheur") {
              decor?.tickle?.();
            }
          },
        )
      : null;
    this.judge = sings ? new Judge(Math.random) : null;
    this.score = sings ? new ScoreView() : null;
    this.monster =
      world.kettle &&
      new KettleShow(world, {
        alert: (text, lasts) =>
          this.notices.show({ id: ++this.count, text }, lasts),
        say: (text) => this.say(text),
        // (de l'autre bout de l'avenue aussi)
        hear: (at, name) => this.at(at, name, 1.8, 40),
        jolt: () => this.haptics.play("land"),
      });
    const haunted = world.panes.some(({ haunt }) => haunt);
    this.beast = haunted ? new BeastView(made) : null;
    for (const view of [...this.doors, this.trap, this.beast]) {
      if (view) {
        stage.scene.add(view.root);
      }
    }
    const aims = world.sand !== null || world.areas.length > 0;
    this.quest = aims ? new QuestView(world) : null;
    if (this.quest) {
      stage.scene.add(this.quest.root);
    }
    this.heist = world.bags.length > 0 ? new HeistView(world) : null;
    if (this.heist) {
      stage.scene.add(this.heist.root);
    }
    this.giant = world.reign && new ColossusView(world, () => this.stomp());
    if (this.giant) {
      stage.scene.add(this.giant.root);
    }
    this.escort =
      world.escort &&
      new EscortView(world, (id) => {
        // (il clignote et disparaît avec lui)
        const view = this.troupe.views.find((v) => v.fighter.id === id);
        return view?.root.visible ? view.skull : null;
      });
    if (this.escort) {
      stage.scene.add(this.escort.root);
    }
    this.drill = world.drill && new DrillView(world, world.drill);
    if (this.drill) {
      stage.scene.add(this.drill.root);
    }
    this.stealth =
      world.stealth &&
      new StealthView(
        ...([world, world.stealth] as const),
        (who, out) => this.troupe.of(who)?.headAt(out) ?? null,
        () => this.troupe.double(),
        (who) => {
          const view = this.troupe.of(who);
          return view?.root.visible ? view.skull : null;
        },
      );
    if (this.stealth) {
      stage.scene.add(this.stealth.root);
    }
    if (world.stealth) {
      this.sounds.enlist();
    }
    this.guards =
      world.stealth &&
      new StealthShow(world, {
        from: (who, name, loud, reach) => this.from(who, name, loud, reach),
        say: (who, line, loud, reach) => {
          if (isWatchman(who.cast)) {
            const { volume, pan } = this.heard(who.body, reach);
            this.sounds.guard(who.id, who.cast, line, loud * volume, pan);
          }
        },
        lens: (at, name, loud) =>
          this.at(world.stealth!.lenses[at]!.spot, name, loud, 25),
        play: (name, loud) => this.sounds.play(name, loud),
        buzz: (name) => this.haptics.play(name),
        fall: ({ body: { x, y, z } }) => this.effects.puff(x, y + 1, z),
      });
    const { turret } = world.room;
    this.turret = turret ? new TurretView(turret) : null;
    if (this.turret) {
      stage.scene.add(this.turret.root);
    }
    const { sounds, haptics, effects } = this;
    const ear = () => troupe.focus.body;
    const fixtures = craft && fixturesIn(craft);
    const reactive = craft ? reactionsOf(craft.plan) : [];
    const lit = (world.works && fixtures) || reactive.length > 0 || extras;
    const glow = lit && decor instanceof CraftView ? decor.glow : undefined;
    this.works =
      world.works && fixtures
        ? new WorksShow(
            ...([world, world.works, fixtures] as const),
            { sounds, haptics, effects, ear },
            { glow },
          )
        : null;
    if (this.works) {
      stage.scene.add(this.works.view.root, this.works.flash.mesh);
    }
    this.reactions =
      reactive.length > 0
        ? new ReactionsShow(
            ...([reactive, { sounds, effects, ear }, glow] as const),
            world.room.blocks,
          )
        : null;
    if (this.reactions) {
      stage.scene.add(this.reactions.root);
    }
    this.extras = extras && new ExtrasShow(extras, glow, world.room.blocks);
    if (this.extras) {
      stage.scene.add(this.extras.root);
    }
    this.props = new PropsView(world.props);
    stage.scene.add(this.props.root);
    this.hazards = new HazardsView(
      ...([world.fires, world.clouds, world.mines, arsenal] as const),
    );
    stage.scene.add(this.hazards.root);
    this.garage = world.cars.length
      ? new CarsShow(world.cars, {
          hear: (at, sound, loud, reach) => this.at(at, sound, loud, reach),
          smoke: (at, pale) => this.plume?.puff(at, pale),
        })
      : null;
    this.pyre = this.garage && new Flames(this.garage.flames);
    this.plume = this.garage && new PlumeView();
    if (this.pyre && this.plume) {
      stage.scene.add(this.pyre.root, this.plume.mesh);
    }
    this.bombs = new BombsView(world.arrows, arsenal, (at) =>
      this.effects.trail(at),
    );
    stage.scene.add(this.effects.root, targets.root, this.pickups.root);
    stage.scene.add(this.bombs.root, this.arc.root, arsenal.racks.root);
    if (this.toys) {
      this.prizes = new PrizesView((name) => arsenal.part(name), Math.random);
      stage.scene.add(this.prizes.root);
      const plates = decor?.dishes;
      if (plates) {
        this.dishes = new PrizesView(
          (name) => plates[Number(name)]!.clone(),
          Math.random,
          plates.map((_, i) => String(i)),
        );
        stage.scene.add(this.dishes.root);
      }
    }
    if (this.score) {
      stage.scene.add(this.score.mesh);
    }
    this.pebbles = new PebblesView(world.arrows);
    this.plasma = new PlasmaView(world.arrows);
    this.acid = world.siege && new AcidView(world.siege.spits);
    stage.scene.add(this.arrows.mesh, this.pebbles.mesh);
    this.murk = world.room.waters ? new Murk(world.room) : null;
    if (this.murk) {
      stage.scene.add(this.murk.mesh);
    }
    stage.scene.add(this.plasma.mesh, this.beams.mesh, this.larsens.mesh);
    if (this.acid) {
      stage.scene.add(this.acid.mesh);
    }
    this.pools = HairPools.of(world.fighters);
    if (this.pools) {
      stage.scene.add(this.pools.root);
    }
    this.silks = SilkView.of(world.fighters);
    if (this.silks) {
      stage.scene.add(this.silks.root);
    }
    if (decor) {
      stage.scene.add(decor.root);
      const { id, blocks } = world.room;
      const scenery: Scenery | null = craft
        ? craftScenery(craft.plan)
        : SCENERY[id === "hall" || id === "craft" ? "town" : id];
      this.air = scenery && this.sounds.live(blocks, scenery);
      this.steps = new StepsShow(world, this.sounds, scenery?.rain === true);
      decor.onNoise = (name, x, z) =>
        this.air?.play({ name, ...this.heard({ x, z }) });
    }
  }

  static async load(stage: Stage, world: World): Promise<Shooting> {
    const arsenal = await Arsenal.load("assets/weapons/arsenal.glb");
    const { cars, room } = world;
    const scene = dress(world);
    const [hands, targets, decor, troupe, extras, wards, parked] =
      await Promise.all([
        styleOf(world.me).then((style) =>
          HandsView.load("assets/weapons", arsenal, style),
        ),
        TargetsView.load(
          "assets/props/target.glb",
          world.drill ? [] : world.targets,
        ),
        scene,
        Troupe.load(stage, world, arsenal),
        extrasFor(craftOf(world.room)?.plan),
        world.wards && WardsView.load("assets/karaoke/ofuda.png", world.wards),
        cars.length > 0 &&
          CarsView.load(
            "assets/vehicles",
            cars,
            carLight(world, scene),
            room.blocks,
          ),
      ]);
    const made = new Shooting(
      ...([stage, world, hands, arsenal] as const),
      ...([targets, decor, troupe, extras] as const),
    );
    if (parked) {
      made.cars = parked;
      stage.scene.add(parked.root);
    }
    if (wards) {
      made.wards = wards;
      stage.scene.add(wards.root);
    }
    return made;
  }

  /** Avant chaque pas de simulation : l'image tombe entre deux */
  remember(): void {
    this.troupe.remember();
    this.works?.remember();
  }

  /** Appelé pendant un pas de simulation */
  on(event: WorldEvent): void {
    this.feed.hear(event);
    this.guards?.on(event);
    switch (event.type) {
      case "shot":
        return this.shot(event);
      case "loose":
        return this.loose(event);
      case "strike":
        return this.strike(event);
      case "hurt":
        return this.wound(event);
      case "reload":
        return this.reload(event.by);
      case "respawn":
        return this.respawn(event.who);
      case "pick":
        return this.pick(event);
      case "fetch":
        return this.fetch(event);
      case "kit":
        return this.kit(event);
      case "boost":
        return this.boost(event.who);
      case "swap":
        return this.swap(event.who);
      case "snap":
        return this.lustre("chain");
      case "crash":
        return this.lustre("crash");
      case "growl":
        return this.monster?.growl(event.by);
      case "spring":
        return this.spring(event.by);
      case "free":
        return this.unlock(event.by);
      case "slam":
        return this.slam();
      case "lunge":
        return this.lunge(event.at);
      case "expire":
        return this.expire(event);
      case "door":
        return this.door(event);
      case "offer":
      case "charm":
      case "seal":
      case "refuse":
      case "lapse":
        return this.ward(event);
      case "switch":
      case "move":
      case "warp":
      case "fling":
      case "watch":
      case "blind":
        return this.works?.on(event);
      case "shatter":
        return this.shatter(event);
      case "smash":
        return this.smash(event);
      case "ready":
        return this.ready(event);
      case "pop":
        return this.at(event.target, "pop", 0.8);
      case "gain":
        return this.gain(event);
      case "ring":
        return this.ring(event);
      case "plunge":
        return this.plunge(event);
      case "splash":
        return this.wade(event);
      case "loaded":
        return this.loaded(event.by);
      case "bounce":
        return this.bounce(event);
      case "engine":
        return this.garage?.on(event);
      case "burst":
        return this.boom(event, event.def === CAR.def);
      case "ignite":
        return this.at(this.world.fires[event.at]!, "flame", 1.4);
      case "larsen":
        return this.larsen(event.by);
      case "cloud":
        return this.at(this.world.clouds[event.at]!, "fizz", 1.2);
      case "mine":
        return this.at(this.world.mines[event.at]!, "beep", 0.8);
      case "boom":
        return this.boom(event);
      case "take":
      case "lose":
        return this.sand(event);
      case "home":
        this.at(this.world.sand!, "bull");
        return this.say("Le sablier est rentré à sa place");
      case "claim":
        return this.claim(event);
      case "infect":
        return this.infect(event);
      case "grab":
      case "spill":
      case "return":
      case "bank":
        return this.loot(event);
      case "crown":
        return this.crown(event);
      case "round":
        return this.round(event);
      case "wave":
        this.sounds.play("growl");
        return this.shout([{ text: waveLine(event) }]);
      case "stunt":
        return this.groan(event.by, event.perk === "sink" ? "sanglot" : "cri");
      case "tumble":
        // (le choc, sous le bruit de l'atterrissage)
        return this.from(event.who, "gag-foot", 0.8);
      case "silk":
        this.silks?.launch(event.by, event.to);
        return this.from(event.by, "whoosh", 1);
      case "snare":
        this.silks?.catch(event.by, event.who);
        if (event.who === this.world.me) {
          this.haptics.play("land");
          this.say("Pris dans la soie ! Un coup de lame la coupe");
        }
        return;
      case "thud":
        this.effects.splat(event.by.body, HAIR);
        return this.from(event.by, "gag-leg", 0.9);
      case "crack":
        return this.groan(event.who, "masque");
      case "howl":
        return this.from(event.by, "growl", 0.7, 30);
      case "spit":
        return this.from(event.by, "spit", 1.2);
      case "hiss": {
        const { x, z } = this.world.cats[event.at]!;
        return this.at({ x, z }, "spat", 1.6);
      }
      case "pounce":
        this.from(event.who, "yowl", 1.2);
        if (event.who === this.world.me) {
          this.haptics.play("land");
          this.say("Un chat furieux ! Glissez pour le décrocher");
        }
        return;
      case "bow":
        return this.groan(event.by, "rale");
      case "drain":
        return this.slosh(event.who);
      case "nip":
        return this.from(event.by, "whoosh", 1.2);
      case "daze":
        this.groan(event.who, "gag");
        return this.from(event.who, "gag-head", 0.8);
      case "splat":
        if (wet(event.by)) {
          return this.drip(event.x, event.y, event.z, true);
        }
        this.effects.splat(event, ACID);
        this.effects.splat(event, ACID);
        return this.at(event, "fizz", 0.8);
      case "stumble":
        this.groan(event.who, "gag");
        return this.from(event.who, "gag-leg", 0.7);
      case "calm":
        this.sounds.play("armor");
        return this.say("Vague finie : soignez-vous, faites le plein");
      case "claw":
        this.troupe.of(event.by)?.swipe();
        return this.from(event.by, "whoosh", 0.8);
      case "behead":
        return this.behead(event.who, event.by);
      case "over":
        this.sounds.breathe(voiceIn(this.world.me), 0);
        return this.sounds.play("over");
    }
  }

  /**
   * `ahead` : temps écoulé depuis le dernier pas de simulation (s) ; `keep` : part de
   * l'image gardée par le zoom
   */
  update(
    dt: number,
    ahead: number,
    alpha: number,
    by: Carrier,
    keep: number,
  ): void {
    const { me } = this.world;
    // (une canette lancée laisse la main vide)
    const bare = me.sick || (me.weapon.def.lure && dry(me.weapon));
    this.hands.show(me.alive && !bare && !screenOf(this.world, me));
    this.hands.update(dt, by, me.weapon, keep);
    this.hands.charm(dt, me);
    // (une main sur l'obstacle : l'arme se baisse)
    this.hands.root.position.y = this.hands.loose
      ? 0
      : -0.16 * vaulting(me.body.stance);
    this.flights(alpha);
    this.dunk();
    this.murk?.update(this.stage.camera);
    this.foresee();
    this.creak(me.weapon.drawn);
    this.strain(dt);
    this.pickups.update(dt);
    this.kits.update(dt);
    this.wards?.update(dt, this.world.me.charms > 0);
    this.boosts.update(dt);
    this.fizzle();
    this.glass?.update(dt);
    this.doors.forEach((view) => view.update());
    this.trap?.update(dt);
    this.beast?.update(dt);
    this.monster?.update();
    this.chimes?.update(dt, this.world.fighters);
    this.sliders?.update(dt, this.world.fighters);
    this.slides?.update();
    this.toys?.update(dt);
    this.prizes?.update(dt);
    this.dishes?.update(dt);
    this.judge?.update(dt);
    this.score?.update(dt);
    this.wind(dt);
    this.thunder(dt);
    this.notices.update(dt);
    this.feed.update(dt);
    this.turret?.update(this.world.turret, this.world, this.hands.loose);
    this.quest?.update(dt, this.stage.camera);
    this.heist?.update(dt, this.stage.camera);
    this.giant?.update(dt, this.stage.camera);
    this.drill?.update(dt, ahead, this.stage.camera);
    this.guards?.update(dt);
    this.stealth?.update(dt, this.stage.camera);
    this.works?.update(dt, alpha);
    this.reactions?.update(dt);
    this.extras?.update(dt, this.stage.camera);
    this.props.update(dt);
    this.hazards.update(dt, this.stage.camera);
    this.scorch(dt);
    const peril = perilOf({ alive: me.alive, health: vigour(me) });
    this.sounds.breathe(voiceIn(me), this.world.match?.over ? 0 : peril);
    this.mutter(dt);
    this.targets.update(ahead);
    this.troupe.update(dt, alpha, this.stage.camera);
    // (après les corps : le casque suit la tête)
    this.escort?.update(dt, this.stage.camera);
    this.bonks();
    this.fade();
    this.dusk(dt);
    this.decor?.update(dt, this.world, this.stage.camera);
    this.blow(dt);
    this.live(dt);
    if (this.eject > 0 && (this.eject -= dt) <= 0) {
      if (this.hands.loose) {
        this.hands.grips.right.getWorldPosition(this.spot);
      } else {
        this.stage.camera.localToWorld(this.spot.set(0.07, -0.12, -0.3));
      }
      this.effects.casings(this.spot);
    }
    this.whizRest = Math.max(0, this.whizRest - dt);
    this.effects.update(dt);
    this.beams.update(dt);
    this.larsens.update(dt);
    this.gore?.update(dt);
    const { mode } = me.body.stance;
    if (mode !== this.stance) {
      this.stance = mode;
      if (mode === "slide" || mode === "cover") {
        this.sounds.play(mode);
      }
    }
    for (const who of this.world.fighters) {
      const rolling = tumbling(who.body.stance);
      if (rolling && !this.rolling.has(who)) {
        this.rolling.add(who);
        this.from(who, "roll");
      } else if (!rolling) {
        this.rolling.delete(who);
      }
    }
    // (déjà en l'air : le second appui, par-dessus un obstacle, s'entend comme un saut)
    if (me.body.bounding && !this.bounding && !this.grounded) {
      this.sounds.play("jump");
    }
    this.bounding = me.body.bounding;
    if (by.grounded !== this.grounded) {
      this.grounded = by.grounded;
      // (dans l'eau, le plouf suffit ; au fond d'un lac, plus rien)
      if (!by.grounded || !me.body.wet) {
        this.sounds.play(by.grounded ? "land" : "jump");
      }
      if (by.grounded && me.alive) {
        this.haptics.play("land");
      }
    }
  }

  /** L'arène s'entend de là où l'on est */
  /** La tempête : annoncée, puis la brume, le vent et ses rafales */
  private blow(dt: number): void {
    const { near, force } = stormOf(this.world);
    if (near && !this.warned) {
      this.say("Tempête de sable en approche !");
      this.air?.play({ name: "gust", volume: 1.4, pan: -0.5 });
    }
    this.warned = near;
    this.stage.storm(force);
    if (this.air) {
      this.air.swell = 1 + force * 3.5;
    }
    this.gust = force > 0 ? this.gust - dt : 0;
    if (force > 0 && this.gust <= 0) {
      this.gust = 2.6;
      const pan = Math.sin(this.world.match!.played) * 0.7;
      this.air?.play({ name: "gust", volume: 1.6 * force + 0.4, pan });
    }
  }

  /** Le quartier bascule : les néons, la brume, les lanternes, puis la lune */
  private readonly gloomy = { ...CALM };
  private dusk(dt: number): void {
    this.pools?.update(dt);
    this.silks?.update(dt);
    this.widows.update(dt, this.world.fighters);
    this.grudge.update(dt, this.world.fighters, this.troupe.focus);
    const { omens } = this;
    if (!omens) {
      return;
    }
    this.night += dt;
    if (omens.update(dt, this.world.siege)) {
      this.air?.play({ name: "blackout", volume: 1.3, pan: 0 });
    }
    const { gloom } = this.grudge;
    const dim = this.gloomy;
    Object.assign(dim, omens.now);
    // (elle est tout près : tout baisse)
    dim.dark = omens.now.dark + gloom * GLOOM.light;
    this.stage.omen(dim, this.night);
    dim.dark = Math.min(1, omens.now.dark + gloom * GLOOM.signs);
    this.decor?.omen?.(dim, this.night);
    this.air?.haunt(omens.now);
    this.troupe.dark = omens.now.dark;
  }

  /** L'orage : l'éclair d'abord, le tonnerre un peu après */
  private thunder(dt: number): void {
    const { count, since, flash, dark } = thunderOf(this.world);
    if (!this.world.room.thunder) {
      return;
    }
    this.stage.power(dark, flash);
    this.props.power.value = 1 - dark;
    if (count !== this.bolt) {
      this.bolt = count;
      // (plus ou moins loin, et rien au milieu d'une reprise)
      this.rumble = count > 0 && since < 1 ? 0.25 + (count % 4) * 0.35 : 0;
      if (dark > 0 || count % THUNDER.cut === 2) {
        this.say("Panne de courant !");
      }
    }
    if (this.rumble > 0 && (this.rumble -= dt) <= 0) {
      const pan = Math.sin(count * 2.1) * 0.6;
      this.sounds.play("thunder", 1 - (count % 4) * 0.15, pan);
    }
  }

  /** Le treuil claque, de plus en plus vite */
  private wind(dt: number): void {
    const { trap } = this.world;
    if (trap?.mode !== "fall") {
      this.notch = 0;
      return;
    }
    this.notch -= dt;
    if (this.notch <= 0) {
      this.notch = 0.62 - 0.4 * (trap.since / TRAP.time);
      this.at(trap.spot.pulley, "winch", 1.3);
    }
  }

  private spring(by: Fighter): void {
    const { me, trap } = this.world;
    this.at(trap!.spot.pulley, "chain", 1.6);
    if (caught(trap, me)) {
      this.haptics.play("land");
      const text = trapAlert(trap!.spot);
      // (il ne s'efface qu'une fois dehors, ou le plafond arrêté)
      this.notices.show(
        { id: ++this.count, text },
        () => this.world.me.alive && caught(this.world.trap, this.world.me),
      );
    } else if (by !== me) {
      this.say(springNews(trap!.spot, by.name));
    }
  }

  private unlock(by: Fighter): void {
    this.at(this.world.trap!.spot.pulley, "clack", 1.6);
    this.say(
      by === this.world.me
        ? "Poulie bloquée : le plafond remonte"
        : `${by.name} a bloqué la poulie`,
    );
  }

  private slam(): void {
    const { min, max } = this.world.trap!.spot;
    const [x, z] = [(min[0] + max[0]) / 2, (min[2] + max[2]) / 2];
    this.at({ x, z }, "crash", 1.6);
    const { body } = this.world.me;
    if (Math.hypot(body.x - x, body.z - z) < SHAKEN) {
      this.haptics.play("land");
    }
  }

  private lunge(at: number): void {
    const pane = this.world.panes[at]!;
    this.beast?.leap(pane);
    this.at(pane, "growl", 1.6);
    if (
      Math.hypot(pane.x - this.world.me.body.x, pane.z - this.world.me.body.z) <
      5
    ) {
      this.haptics.play("hurt");
    }
  }

  private live(dt: number): void {
    const { air } = this;
    this.steps?.update(dt, this.troupe.focus);
    if (!air) {
      return;
    }
    const { x, y, z, yaw } = this.troupe.focus.body;
    air.update(dt, { x, y: y + 1.6, z, yaw });
  }

  private flights(alpha: number): void {
    this.arrows.update(alpha);
    this.pebbles.update(alpha);
    this.plasma.update(alpha);
    this.acid?.update(alpha);
    this.bombs.update(alpha);
  }

  get notice(): Notice | null {
    return this.notices.current;
  }

  say(text: string): void {
    const parts = this.feed.spot(text);
    this.notices.show({ id: ++this.count, text, parts });
  }

  /** Une grosse annonce */
  private shout(parts: readonly Part[]): void {
    const text = plain(parts);
    this.notices.show({ id: ++this.count, text, parts, big: true });
  }

  /** La fin de la partie approche */
  approach(board: Board): void {
    const news = this.milestones.step(board);
    if (news) {
      this.shout(news);
    }
  }

  /** Le mode gore se met et s'enlève en pleine partie */
  bleed(on: boolean): void {
    if (on === !!this.gore) {
      return;
    }
    if (this.gore) {
      this.stage.scene.remove(this.gore.root);
      disposeTree(this.gore.root);
      this.gore = null;
    } else {
      this.gore = new Gore(this.world.room.blocks);
      this.stage.scene.add(this.gore.root);
    }
    for (const view of this.troupe.views) {
      view.dye(on ? bloodOf(view.fighter).drop : undefined);
    }
  }

  /** Une nouvelle partie commence */
  reset(): void {
    this.troupe.focus = this.world.me;
    this.gore?.clear();
    this.glass?.show();
    this.mark = this.hurt = null;
    this.notices.clear();
    this.feed.clear();
    this.milestones.clear();
    this.troupe.views.forEach((view) => view.clean());
    this.eject = 0;
    this.arrows.clean();
    this.works?.reset();
    this.reactions?.reset();
    this.extras?.reset();
    this.hands.play("Draw", this.world.me.weapon);
  }

  level(loudness: Loudness): void {
    this.sounds.level(loudness);
    this.music?.level(loudness);
    this.music?.play(true);
  }

  /** Le morceau d'à côté : on l'entend tout de suite, même en pause */
  retune(step: 1 | -1): void {
    if (this.tune) {
      this.tune.step(step);
      this.music?.tune(tuneFile(this.tune.id));
      this.music?.hold(false);
    }
  }

  pause(on: boolean): void {
    this.paused = on;
    this.sounds.mute(on);
    this.music?.hold(on);
    if (on) {
      this.haptics.stop();
    }
  }

  dispose(): void {
    this.haptics.stop();
    this.sounds.dispose();
    this.music?.play(false);
    this.hands.dispose();
    this.pickups.dispose();
    this.kits.dispose();
    this.wards?.dispose();
    this.pools?.dispose();
    this.silks?.dispose();
    this.boosts.dispose();
    this.quest?.dispose();
    this.heist?.dispose();
    this.giant?.dispose();
    this.escort?.dispose();
    this.drill?.dispose();
    this.stealth?.dispose();
    this.reactions?.dispose();
    this.extras?.dispose();
    this.targets.dispose();
    this.troupe.dispose();
    this.hazards.dispose();
    this.cars?.dispose();
    if (this.pyre && this.plume) {
      disposeTree(this.pyre.root);
      disposeTree(this.plume.mesh);
    }
    this.arsenal.dispose();
  }

  private at(
    spot: { x: number; z: number },
    name: SoundName,
    loud = 1,
    reach?: number,
  ): void {
    const { volume, pan } = this.heard(spot, reach);
    this.sounds.play(name, Math.min(1, volume * loud), pan);
  }

  /** Les morts-vivants qui approchent râlent chacun leur tour */
  private mutter(dt: number): void {
    const { siege, match, fighters } = this.world;
    if (!siege || match?.over) {
      return;
    }
    const next = this.groans.next(dt, () => {
      const { x, z } = this.troupe.focus.body;
      return fighters
        .filter((one) => one.feral && one.alive && !one.stunt?.since)
        .map(({ id, body }) => ({
          id,
          far: Math.hypot(body.x - x, body.z - z),
        }));
    });
    const who = next && fighters.find(({ id }) => id === next.id);
    if (who) {
      this.groan(who, next.gag ? "gag" : "rale");
    }
  }

  private groan(who: Fighter, kind: GroanKind): void {
    if (!groans(who)) {
      return;
    }
    const { volume, pan } = this.heard(who.body, kind === "cri" ? 18 : 13);
    const throat = throatOf(voiceIn(who), breedOf(who), who.id);
    this.sounds.groan(who.id, throat, kind, volume, pan);
    if (kind === "cri") {
      this.groans.hush(1.8);
    }
  }

  /** Les voitures : ce qui brûle, ce qui fume, et la tôle de leur état */
  private scorch(dt: number): void {
    const { cars, garage, pyre } = this;
    if (!cars || !garage || !pyre) {
      return;
    }
    garage.update(dt);
    cars.update(garage.sways);
    this.plume?.update(dt, this.stage.camera);
    // (dessinées une fois au chargement, pour que leurs programmes soient prêts)
    pyre.root.visible = garage.lit || !this.warmed;
    this.warmed = true;
    if (pyre.root.visible) {
      pyre.update(this.stage.camera, (i) =>
        garage.flames[i]!.size > 0 ? 0 : null,
      );
    }
  }

  /** `car` : une voiture, qui a son propre bruit */
  private boom(
    { x, y, z }: { x: number; y: number; z: number },
    car = false,
  ): void {
    this.effects.blast(x, y, z);
    this.garage?.shock({ x, y, z });
    if (!car) {
      this.at({ x, z }, "blast", 1.6);
    }
    this.extras?.blast({ x, y, z });
    const deep = depthAt(this.world.room, x, y, z);
    if (deep > 0) {
      this.drip(x, y + deep, z, true);
    }
  }

  /** Une cartouche de plus dans le fusil à pompe */
  private loaded(by: Fighter): void {
    if (!by.weapon.def.shells) {
      return;
    }
    if (by === this.world.me) {
      this.sounds.play("shell");
    } else {
      this.from(by, "shell", 0.4);
    }
  }

  /** Le larsen part en avant : on le voit passer, et ceux de devant le sentent */
  private larsen(by: Fighter): void {
    const { me } = this.world;
    const { x, z, yaw } = by.body;
    this.from(by, "larsen", 1.2, 30);
    this.larsens.start(x, eyeOf(by.body, this.spot).y - 0.2, z, yaw);
    const near = Math.hypot(me.body.x - x, me.body.z - z) < LARSEN.reach;
    if (by === me || near) {
      this.haptics.play("land");
    }
  }

  private shot({ by, hit, down }: Of<"shot">): void {
    const { me } = this.world;
    const mine = by === me;
    const view = this.troupe.of(by);
    const { melee, trap } = by.weapon.def;
    const heavy = melee && by.weapon.power > HEAVY;
    const { sound: usual, flash } = REPORT[by.weapon.def.id];
    const howls = by.weapon.def.larsen;
    const sound = heavy && !howls ? "swoop" : usual;
    const lens = lensOf(this.world, by);
    if (lens) {
      this.snipe(lens, mine, sound, hit);
    } else if (mine) {
      this.hands.fire(me.weapon, flash);
      this.sounds.play(sound);
      this.hands.muzzleAt(this.spot);
    } else if (view) {
      view.fire();
      this.from(by, sound, melee ? 0.6 : 0.8);
      view.muzzleAt(this.spot);
      if (flash) {
        this.effects.flash(this.spot);
      }
      if (!melee && hit?.fighter !== me) {
        this.graze(hit ?? this.beyond(by, SKY));
      }
    }
    const good = !!hit?.target || (!!hit?.fighter && hit.fighter.safe <= 0);
    if (mine && !hit?.fighter) {
      // (un motif remplace le précédent : un seul par tir)
      this.haptics.play(down ? "down" : good ? "hit" : "shot");
    }
    const note = this.judge?.mark(by.body, good);
    if (note) {
      this.score?.show(note);
      this.at({ x: -10.1, z: 5.5 }, "tick", note >= 90 ? 1 : 0.5);
    }
    const { linger, range } = by.weapon.def;
    if (!melee && !trap) {
      // (un tir perdu dans le ciel les frôle aussi)
      const from = lens ?? eyeOf(by.body, { x: 0, y: 0, z: 0 });
      this.extras?.shot(from, hit ?? this.beyond(by, SKY));
    }
    if (linger) {
      // (dans le ciel aussi : il dénonce même un tir perdu)
      const { x, y, z } = hit ?? this.beyond(by, range);
      if (mine && !this.hands.loose) {
        this.stage.camera.localToWorld(this.spot.copy(RAY_FROM));
      }
      this.beams.shoot(this.spot, x, y, z, linger);
    }
    if (!hit || trap) {
      return;
    }
    if (melee) {
      const { volume, pan } = this.heard(hit);
      this.sounds.play(
        heavy ? "smash" : "thump",
        mine ? 1 : volume,
        mine ? 0 : pan,
      );
    } else {
      if (!linger) {
        this.effects.tracer(this.spot, hit.x, hit.y, hit.z);
      }
      if (hit.block && sticks(by.weapon.def)) {
        const { volume, pan } = this.heard(hit);
        this.sounds.play("stick", volume, pan);
      }
    }
    if (!melee) {
      this.pierce(hit);
    }
    this.land(hit, down, mine, !melee && !sticks(by.weapon.def));
    this.reactions?.hit(lens ?? eyeOf(by.body, { x: 0, y: 0, z: 0 }), hit);
    this.toys?.hit(hit);
    this.garage?.hit(hit);
    if (!hit.target && mine && hit.fighter && !good) {
      this.haptics.play("shot");
    }
  }

  /** Un tir d'une caméra : l'éclair et le bruit sont à elle, pas à celui qui est assis */
  private snipe(
    { x, y, z, dx, dy, dz }: Ray,
    mine: boolean,
    sound: SoundName,
    hit: ShotHit | null,
  ): void {
    if (mine) {
      // (le tracé part de sous l'œil : dans l'axe, on ne le verrait pas)
      this.sounds.play(sound);
      this.stage.camera.localToWorld(this.spot.copy(UNDER_LENS));
      return;
    }
    this.at({ x, z }, sound, 0.8);
    this.effects.flash(this.spot.set(x, y, z));
    if (hit?.fighter !== this.world.me) {
      const end = { x: x + dx * SKY, y: y + dy * SKY, z: z + dz * SKY };
      this.graze(hit ?? end);
    }
  }

  /** Le bout d'un tir parti dans le ciel, depuis `spot` */
  private beyond(by: Fighter, far: number) {
    const { x, y, z } = this.spot;
    const { dx, dy, dz } = sightOf(by);
    return { x: x + dx * far, y: y + dy * far, z: z + dz * far };
  }

  /** Un tir manqué de peu siffle à l'oreille, du côté où il passe */
  private graze(to: { x: number; y: number; z: number }): void {
    const { me } = this.world;
    if (!me.alive || this.whizRest > 0) {
      return;
    }
    const ear = eyeOf(me.body, { x: 0, y: 0, z: 0 });
    const near = whizOf(this.spot, to, ear);
    if (near.volume > 0) {
      this.whizRest = WHIZ_REST;
      this.sounds.play("whiz", near.volume, this.heard(near).pan * 1.6);
    }
  }

  /** Où tomberait la bombe qu'il s'apprête à lancer */
  private foresee(): void {
    const { world, path } = this;
    const { me } = world;
    traceArc(world, me, path);
    const { def } = me.weapon;
    const seen = def.hold === "rifle" || this.hands.loose;
    const muzzle = seen ? this.hands.tipAt(this.spot) : null;
    const zone = def.lure ? 0.45 : areaOf(def);
    this.arc.update(path, this.stage.camera, zone, muzzle);
  }

  /** L'arme du joueur se tend : elle grince, puis un signal à fond */
  private creak(drawn: number): void {
    if (drawn > 0 && this.drawn === 0) {
      const { def } = this.world.me.weapon;
      if (areaOf(def) === 0 && !def.windup && !def.scope) {
        this.sounds.play(def === SLING ? "stretch" : "draw");
      }
    } else if (drawn === 1 && this.drawn < 1) {
      this.sounds.play("taut");
      this.haptics.play("taut");
    }
    this.drawn = drawn;
  }

  /** Le bras du joueur force de plus en plus, dans la main qui tient le téléphone */
  private strain(dt: number): void {
    const { me, match } = this.world;
    const { def, drawn } = me.weapon;
    const force = STRENGTH[def.id];
    const pulls = me.alive && !this.paused && !match?.over && force;
    this.haptics.pull(
      pulls ? drawn : 0,
      pulls && def.charge ? { time: def.charge.time, force } : NO_PULL,
      dt,
    );
  }

  private loose({ by, arrow }: Of<"loose">): void {
    const view = this.troupe.of(by);
    const pebble = arrow.def === SLING;
    const soft = arrow.def.id === "plush" || arrow.def.lure === true;
    const bomb = areaOf(arrow.def) > 0 || soft;
    const { sound, flash } = REPORT[arrow.def.id];
    const gun = !!arrow.def.flight;
    const name = gun ? sound : bomb ? "whoosh" : pebble ? "snap" : "loose";
    if (by === this.world.me) {
      this.hands.tipAt(this.spot);
      this.hands.fire(by.weapon, flash);
      this.sounds.play(name, 0.5 + arrow.power * 0.5);
      this.haptics.play("loose");
    } else if (view) {
      view.muzzleAt(this.spot);
      view.fire();
      this.from(by, name, 0.8);
      if (flash) {
        this.effects.flash(this.spot);
      }
    }
    const views = bomb
      ? this.bombs
      : isPlasma(arrow.def)
        ? this.plasma
        : pebble
          ? this.pebbles
          : this.arrows;
    views.launch(arrow, this.spot);
  }

  /** Une grenade ou une bille repart d'un mur */
  private bounce({ arrow, x, y, z }: Of<"bounce">): void {
    if (isPlasma(arrow.def)) {
      this.effects.splat(this.spot.set(x, y, z), PLASMA);
      this.at({ x, z }, "bubble");
    } else if (arrow.def.id === "plush") {
      this.at({ x, z }, "squeak");
    } else if (arrow.def.lure) {
      this.at({ x, z }, "tin", 0.6);
    } else {
      this.at({ x, z }, "bounce");
    }
  }

  private strike({ by, arrow, hit, down }: Of<"strike">): void {
    const mine = by === this.world.me;
    const { blast } = arrow.def;
    if (isPlasma(arrow.def)) {
      this.effects.splat(hit, PLASMA);
      if (hit.block) {
        this.at(hit, "sizzle");
      }
    } else if (blast) {
      const { volume, pan } = this.heard(hit);
      this.effects.blast(hit.x, hit.y, hit.z);
      this.sounds.play("blast", Math.min(1, volume * 1.6), pan);
    } else if (arrow.def.lure) {
      this.at(hit, "tin", 1.4, 20);
    } else if (arrow.def.id === "plush") {
      this.at(hit, "squeak", 1.2);
      this.effects.puff(hit.x, hit.y, hit.z);
    } else if (hit.block && !arrow.def.fire) {
      const { volume, pan } = this.heard(hit);
      this.sounds.play(arrow.def === BOW ? "stick" : "clack", volume, pan);
    }
    const deep = depthAt(this.world.room, hit.x, hit.y, hit.z);
    if (deep > 0 && (blast || !this.sunk.has(arrow))) {
      this.drip(hit.x, hit.y + deep, hit.z, !!blast);
    }
    this.land(hit, down, mine);
    this.reactions?.hit(null, hit);
    this.toys?.hit(hit);
    this.garage?.hit(hit);
    if (blast) {
      this.extras?.blast(hit);
    } else {
      this.extras?.shot(null, hit);
    }
    if (mine && hit.target) {
      this.haptics.play("strike");
    }
  }

  /** Une balle ou une flèche arrive : éclats, tache, et cible qui sonne */
  private land(hit: ShotHit, down: boolean, mine: boolean, mark = true): void {
    const { fighter, target, bull } = hit;
    // (dans un casque, ses propres gouttes lui passeraient devant les yeux)
    const close = fighter === this.world.me && this.hands.loose;
    if (this.gore && fighter) {
      if (fighter.safe <= 0 && !close) {
        this.gore.spray(hit, bloodOf(fighter));
      }
    } else if (fighter !== this.world.me) {
      this.effects.impact(hit, mark);
    }
    if (fighter && fighter.safe <= 0) {
      this.troupe.actor(fighter)?.stain(hit);
    }
    if (mine && target) {
      this.mark = { id: ++this.count, bull, down };
      this.sounds.play(bull ? "bull" : "knock");
      if (down) {
        this.sounds.play("down");
      }
    }
  }

  /** Un tir qui finit au fond de l'eau l'a percée plus tôt, entre le canon et là */
  private pierce({ x, y, z }: ShotHit): void {
    const deep = depthAt(this.world.room, x, y, z);
    const { x: ox, y: oy, z: oz } = this.spot;
    if (deep > 0 && oy > y + deep) {
      const back = deep / (oy - y);
      this.effects.splash(
        ...([x + (ox - x) * back, y + deep] as const),
        ...([z + (oz - z) * back, false] as const),
      );
    }
  }

  private door({ by, at }: Of<"door">): void {
    const { volume, pan } = this.heard(this.world.doors[at]!);
    this.sounds.play("door", volume, pan);
    if (by === this.world.me) {
      this.haptics.play("swap");
    }
  }

  /** Un talisman : ramassé, collé, refusé, ou brûlé */
  private ward(event: Exclude<WardEvent, { type: "beg" }>): void {
    const { me, siege, wards } = this.world;
    const line = wardLine(event, me, siege?.wave ?? 0);
    if (line) {
      this.say(line);
    }
    if (event.type === "offer") {
      return this.sounds.play("charm", 0.5);
    }
    if (event.type === "charm") {
      if (event.who !== me) {
        return this.from(event.who, "charm", 0.7);
      }
      this.haptics.play("pick");
      return this.sounds.play("charm");
    }
    if (event.type !== "lapse" && event.by === me) {
      this.haptics.play("swap");
    }
    this.at(wards!.spots[event.at]!, event.type, 1);
  }

  private shatter({ at, dx, dz }: Of<"shatter">): void {
    this.glass?.burst(at, dx, dz);
    const { volume, pan } = this.heard(this.world.panes[at]!);
    this.sounds.play("glass", volume, pan);
  }

  /** Un écran, une plante ou une bouteille vole en éclats */
  private smash({ at, dx, dz }: Of<"smash">): void {
    this.props.burst(at, dx, dz);
    const { volume, pan } = this.heard(this.world.props[at]!);
    this.sounds.play("glass", volume * 0.6, pan);
  }

  /** Un défi : trois, deux, un, partez */
  private ready({ count }: Of<"ready">): void {
    this.sounds.play(count > 0 ? "tick" : "point");
    this.shout([{ text: count > 0 ? `${count}…` : "Partez !" }]);
    if (count === 0) {
      this.haptics.play("tap");
    }
  }

  private gain({ points, times, friend }: Of<"gain">): void {
    if (friend) {
      this.sounds.play("hurt", 0.6);
      this.say(`Oups, un passant ! −${-points}`);
      return;
    }
    this.sounds.play("tick", 0.5);
    this.say(times > 1 ? `+${points} (×${times})` : `+${points}`);
  }

  /** Un anneau passé */
  private ring({ left }: Of<"ring">): void {
    this.sounds.play(left > 0 ? "point" : "over");
    this.haptics.play("tap");
    if (left > 0) {
      const text = left === 1 ? "Dernier anneau !" : `Encore ${left} anneaux`;
      this.shout([{ text }]);
    }
  }

  /** Un pas dans l'eau, ou une chute */
  private wade({ who, hard }: Of<"splash">): void {
    const { x, y, z } = who.body;
    const deep = depthAt(this.world.room, x, y, z);
    this.effects.splash(x, y + deep, z, hard);
    const [name, loud, reach] = hard ? PLOUF : WADE;
    this.from(who, name, loud, reach);
  }

  /** Ce qui vole tombe dans l'eau : un petit plouf à la surface */
  private dunk(): void {
    const { room, arrows } = this.world;
    if (!room.waters) {
      return;
    }
    for (const arrow of arrows) {
      const { live, x, y, z } = arrow;
      const deep = live ? depthAt(room, x, y, z) : 0;
      if (deep === 0) {
        this.sunk.delete(arrow);
      } else if (!this.sunk.has(arrow)) {
        this.sunk.add(arrow);
        this.drip(x, y + deep, z);
      }
    }
  }

  /** La coupelle du kappa se renverse : une gerbe, puis il se plaint */
  private slosh(who: Fighter): void {
    const { x, y, z } = this.troupe.of(who)?.headAt(this.spout) ?? who.body;
    this.drip(x, y + 0.1, z, true);
    this.groan(who, "gag");
  }
  private readonly spout = new Vector3();

  private drip(x: number, y: number, z: number, hard = false): void {
    this.effects.splash(x, y, z, hard);
    const [name, , reach] = hard ? PLOUF : WADE;
    this.at({ x, z }, name, 0.6, reach);
  }

  /** Tombé dans le vide, poussé ou non ; ou noyé (`wet`) */
  private plunge(event: Of<"plunge">): void {
    const { who, by, wet } = event;
    const { me } = this.world;
    const mine = who === me;
    const { volume, pan } = this.heard(who.body);
    const cry = { dead: true, mine };
    if (wet) {
      this.sounds.play("drown", mine ? 0.8 : volume, pan);
    } else {
      this.sounds.cry(who.id, throatIn(who), cry, mine ? 0.8 : volume, pan);
    }
    if (mine) {
      this.sounds.play("die");
      this.haptics.play("die");
      this.announce(this.feed.joke(event), this.farewell());
    } else if (by === me) {
      this.mark = { id: ++this.count, bull: false, down: true };
      this.sounds.play("point");
      this.haptics.play("down");
      this.announce(this.feed.joke(event), " !");
    }
  }

  /** Le lustre du château : sa chaîne lâche, puis il s'écrase */
  private lustre(sound: "chain" | "crash"): void {
    const { me, chandelier } = this.world;
    if (!chandelier) {
      return;
    }
    const { volume, pan } = this.heard(chandelier);
    // (on doit l'entendre venir)
    this.sounds.play(sound, Math.min(1, volume * 1.6), pan);
    const { x, z } = me.body;
    if (
      sound === "crash" &&
      Math.hypot(x - chandelier.x, z - chandelier.z) < SHAKEN
    ) {
      this.haptics.play("land");
    }
  }

  /** Le bouchon saute : la tête s'envole, et le corps ne s'en remet pas tout de suite */
  private behead(who: Fighter, by: Fighter): void {
    const { x, y, z } = who.body;
    this.effects.puff(x, y + 1.5, z);
    this.gore?.spray({ x, y: y + 1.5, z, nx: 0, ny: 1, nz: 0 }, bloodOf(who));
    this.troupe.actor(who)?.behead(by.body);
    this.from(who, "pop", 1.3);
  }

  /** Un yōkai vaincu part en encre et en papiers */
  private fade(): void {
    for (const { inked, fighter } of this.troupe.views) {
      if (inked) {
        const { x, y, z } = fighter.body;
        this.effects.ink(x, y, z);
        this.from(fighter, "fizz", 0.9);
      }
    }
  }

  private bonks(): void {
    const { fallen } = this.troupe;
    if (fallen && fallen.knock > 0) {
      this.bonk(fallen, fallen.knock);
    }
    for (const view of this.troupe.views) {
      if (view.knock > 0) {
        this.bonk(view, view.knock);
      }
    }
  }

  /** Cette tête perdue touche quelque chose, à `force` m/s */
  private bonk({ fighter, lostAt }: FighterView, force: number): void {
    this.at(lostAt, "skull", Math.min(1, force / 5));
    this.gore?.dab(lostAt, bloodOf(fighter));
  }

  private wound(event: Of<"hurt">): void {
    const { who, by, zone, dead, crush, burn, cat } = event;
    const { me } = this.world;
    if (burn && !dead && who !== me) {
      // (brûler se voit déjà bien assez)
      return;
    }
    if (dead) {
      const { x, y, z } = who.body;
      this.gore?.pool(x, y + 0.9, z, bloodOf(who));
    }
    if (who === me) {
      const { body } = me;
      const x = by.body.x - body.x;
      const z = by.body.z - body.z;
      // 0 : devant ; positif vers la droite
      const angle = by === me ? 0 : body.yaw - Math.atan2(-x, -z);
      this.hurt = { id: ++this.count, angle };
      this.sounds.play(dead ? "die" : "hurt");
      this.sounds.cry(me.id, throatIn(me), { dead, mine: true }, 0.8);
      this.haptics.play(dead ? "die" : "hurt");
      if (dead) {
        const fell = crushedBy(this.world, me);
        const flat =
          by === me
            ? fell === "le plafond"
              ? "Le plafond a eu le dernier mot !"
              : "Vous avez pris votre lustre sur la tête !"
            : `Écrasé par ${fell} de ${by.name}`;
        const parts = crush
          ? this.feed.spot(flat)
          : cat
            ? [{ text: "Un chat a eu votre peau !" }]
            : this.feed.joke(event);
        const gain = this.timed ? -TOLL : undefined;
        this.announce(parts, this.farewell(), gain);
      }
      return;
    }
    this.from(who, dead ? `fall-${zone}` : `gag-${zone}`);
    const { volume, pan } = this.heard(who.body);
    const mine = by === me;
    // (le sien s'entend toujours, même de loin)
    this.sounds.play("splash", mine ? Math.max(0.7, volume) : volume, pan);
    // (le râle de celui qu'on abat s'entend toujours)
    const near = mine && groans(who) ? Math.max(0.6, volume) : volume;
    // (une balle étouffée ne laisse pas le temps de crier)
    const hushed = dead && mine && me.weapon.def.hush;
    if (!hushed) {
      this.sounds.cry(who.id, throatIn(who), { dead, mine }, near, pan);
    }
    if (by === me) {
      this.mark = { id: ++this.count, bull: zone === "head", down: dead };
      const ally = allied(who, me);
      this.sounds.play(dead && !ally ? "point" : "tick");
      this.haptics.play(dead ? "down" : "hit");
      if (dead) {
        const parts = crush
          ? this.feed.spot(
              `${who.name} : aplati par ${crushedBy(this.world, who)}`,
            )
          : ally
            ? this.feed.spot(`Aïe ! ${who.name} était avec vous`)
            : this.feed.joke(event);
        const lost = this.timed ? " Hors jeu" : " Plus de vies";
        const gone = isOut(this.world, who) ? lost : "";
        const gain =
          this.timed && !isOut(this.world, me)
            ? prize(this.world.rules, zone, crush)
            : undefined;
        this.announce(parts, ` !${gone}`, gain);
      }
    } else if (dead && isOut(this.world, who)) {
      this.say(
        this.timed
          ? `${who.name} est hors jeu`
          : `${who.name} n'a plus de vies`,
      );
    }
  }

  /** Le sablier change de mains */
  private sand({ type, who }: Of<"take"> | Of<"lose">): void {
    const mine = who === this.world.me;
    const took = type === "take";
    if (mine) {
      this.sounds.play(took ? "armor" : "clack");
      if (took) {
        this.haptics.play("pick");
        this.say("Le sablier est à vous !");
      }
      return;
    }
    this.at(who.body, took ? "armor" : "clack", 1.4);
    this.say(
      took ? `${who.name} prend le sablier` : "Le sablier est à terre !",
    );
  }

  private claim({ at, camp }: Of<"claim">): void {
    const { me } = this.world;
    const ours = camp === me.camp;
    this.sounds.play(ours ? "point" : "knock");
    if (ours && inside(me, this.world.areas[at]!)) {
      this.haptics.play("pick");
    }
    const zone = `Zone ${LETTERS[at]}`;
    this.say(ours ? `${zone} : elle est à nous !` : `${zone} : perdue`);
  }

  /** Un butin change de mains, tombe, ou rentre */
  private loot(event: HeistEvent): void {
    const { me } = this.world;
    const { type, who } = event;
    const { text, good } = heistNews(event, this.world);
    this.say(text);
    if (who) {
      const loud = who === me || type === "bank" ? 1 : 0;
      const { volume, pan } = this.heard(who.body);
      this.sounds.play("coins", Math.max(loud, volume), loud ? 0 : pan);
      this.heist?.spray(who.body);
    }
    if (who === me) {
      this.haptics.play("pick");
    }
    // (de loin aussi, on doit savoir si c'est bon ou mauvais pour nous)
    this.sounds.play(
      type === "bank" ? (good ? "point" : "down") : good ? "armor" : "knock",
      type === "spill" ? 0.5 : 0.8,
    );
  }

  /** Quelqu'un devient immense : on le voit, on l'entend de partout, on sait qui */
  private crown(event: ColossusEvent): void {
    const { who } = event;
    const mine = who === this.world.me;
    const { volume, pan } = this.heard(who.body);
    this.sounds.play("rise", mine ? 1 : Math.max(0.45, volume), mine ? 0 : pan);
    const { x, y, z } = who.body;
    for (const lift of mine ? [] : [0, 0.9, 1.8]) {
      this.effects.puff(x, y + lift, z);
    }
    if (mine) {
      this.haptics.play("down");
    }
    this.say(colossusNews(event, this.world));
  }

  /** Une manche se prépare, commence ou finit */
  private round(event: EscortEvent): void {
    const { text, good } = escortNews(event, this.world);
    this.say(text);
    if (event.step === "ready") {
      // (les vitres de la première manche sont remises)
      this.glass?.show();
    } else {
      this.sounds.play("referee");
    }
    if (event.step === "fell" || event.step === "held") {
      this.sounds.play(good ? "coins" : "crash", 0.7);
    }
  }

  private stomp(): void {
    const { who } = this.world.reign!;
    this.from(who!, "stomp", who === this.world.me ? 0.35 : 1);
  }

  private infect({ who, by }: Of<"infect">): void {
    const { me } = this.world;
    const mine = who === me;
    const { volume, pan } = this.heard(who.body);
    const near = mine || by === me ? 1 : volume;
    this.sounds.play("fizz", near, mine ? 0 : pan);
    const cry = { dead: false, mine: mine || by === me };
    this.sounds.cry(who.id, throatIn(who), cry, near, mine ? 0 : pan);
    if (mine) {
      this.haptics.play("die");
      this.say(`${by.name} vous a passé le virus !`);
    } else if (by === me) {
      this.sounds.play("point");
      this.haptics.play("down");
      this.say(`${who.name} a le virus, grâce à vous !`);
    } else {
      const left = this.world.fighters.filter((f) => !f.sick);
      this.say(
        left.length === 1 && left[0] === me
          ? "Il ne reste que vous !"
          : `${who.name} a le virus`,
      );
    }
  }

  private get timed(): boolean {
    return this.world.rules.mode === "countdown";
  }

  /** Les dernières secondes de mon chrono */
  tick(left: number): void {
    this.sounds.play(left % 2 ? "tic" : "tac");
  }

  /** Son chrono est à zéro */
  private expire({ who }: Of<"expire">): void {
    const mine = who === this.world.me;
    const dead = { dead: true, mine };
    if (mine) {
      this.sounds.play("die");
      this.sounds.cry(who.id, throatIn(who), dead, 0.8);
      this.haptics.play("die");
      this.say("Temps écoulé ! Hors jeu");
      return;
    }
    this.from(who, "fall-leg");
    const { volume, pan } = this.heard(who.body);
    this.sounds.cry(who.id, throatIn(who), dead, volume, pan);
    this.say(`${who.name} n'a plus de temps`);
  }

  /** Un coup qui le concerne, en grand */
  private announce(parts: readonly Part[], end: string, gain?: number): void {
    const all = [...parts, { text: end }];
    const notice = { id: ++this.count, text: plain(all), parts: all };
    this.notices.show(gain === undefined ? notice : { ...notice, gain });
  }

  /** Quand on peut être éliminé, ce qu'il reste après une chute */
  private farewell(): string {
    if (this.timed) {
      return isOut(this.world, this.world.me) ? " · Hors jeu !" : "";
    }
    const left = livesLeft(this.world, this.world.me);
    if (left === Infinity) {
      return "";
    }
    const last = left === 1 ? "Dernière vie !" : `Encore ${left} vies`;
    return ` · ${left === 0 ? "Éliminé !" : last}`;
  }

  private reload(by: Fighter): void {
    const mine = by === this.world.me;
    const { charge, trap, hold } = by.weapon.def;
    if (seated(this.world, by)) {
      // (il n'y a rien à recharger : elle s'est bloquée)
      const lens = mine ? null : lensOf(this.world, by);
      if (lens) {
        this.at(lens, "fizz");
      } else {
        this.from(by, "fizz");
      }
      if (mine) {
        this.haptics.play("reload");
        this.say("Surchauffe !");
      }
      return;
    }
    if (charge || trap) {
      if (mine && areaOf(by.weapon.def) === 0) {
        this.hands.play("Reload", by.weapon);
        this.sounds.play("nock");
      }
    } else if (mine) {
      this.hands.play("Reload", by.weapon);
      const revolvers = hold === "pair" || by.weapon.def.id === "revolver";
      this.sounds.play(revolvers ? "reload" : "rack");
      this.haptics.play("reload");
      this.eject = revolvers ? EJECT : 0;
    } else {
      this.from(by, "reload", 0.5);
    }
  }

  private pick({ who, at, hand }: Of<"pick">): void {
    const { gives, loot } = this.world.pickups[at]!;
    if (who === this.world.me && !hand) {
      this.sounds.play("pick");
      this.haptics.play("pick");
      const armed = loot && who.bag.some(({ def }) => def === gives);
      this.say(
        `${WEAPON_NAMES[gives.id]} : ${armed ? "récupéré" : "munitions"}`,
      );
    } else if (who === this.world.me) {
      this.hands.pick(who.weapon);
      this.sounds.play("pick");
      this.haptics.play("pick");
      this.eject = 0;
      const { id, charge, windup, scope, trap } = who.weapon.def;
      const how = charge
        ? " Tenir le tir, puis relâcher"
        : windup
          ? " Tenir le tir : coup fort"
          : scope
            ? " Tenir le tir pour viser, relâcher pour tirer"
            : trap
              ? " Tirer face à un mur pour la poser"
              : "";
      this.say(`${WEAPON_NAMES[id]} !${how}`);
    } else {
      this.from(who, "pick", 0.7);
    }
  }

  /** Une flèche ou un carreau repris dans le décor */
  private fetch({ who, def, hand }: Of<"fetch">): void {
    if (who !== this.world.me) {
      return this.from(who, "pick", 0.4);
    }
    if (hand) {
      this.hands.pick(who.weapon);
    }
    this.sounds.play("pick", 0.7);
    this.haptics.play("pick");
    const what = def === BOW ? "flèche" : "carreau";
    this.say(`${WEAPON_NAMES[def.id]} : +1 ${what}`);
  }

  private kit({ who, at }: Of<"kit">): void {
    const heals = this.world.kits[at]!.gives === "health";
    const sound = heals ? "heal" : "armor";
    if (who === this.world.me) {
      this.sounds.play(sound);
      this.haptics.play("pick");
      this.say(heals ? `Soin : +${KIT.heal}` : "Armure enfilée !");
    } else {
      this.from(who, sound, 0.6);
    }
  }

  private boost(who: Fighter): void {
    if (who === this.world.me) {
      this.sounds.play("boost");
      this.haptics.play("pick");
      this.say(`${BOOST_NAMES[who.boost!].name} !`);
    } else {
      this.from(who, "boost", 0.7);
    }
  }

  /** Le sien s'épuise : un petit bruit le dit */
  private fizzle(): void {
    const now = boostOf(this.world.me) !== null;
    if (this.boosted && !now && this.world.me.alive) {
      this.sounds.play("faded");
    }
    this.boosted = now;
  }

  private swap(who: Fighter): void {
    if (who === this.world.me) {
      this.hands.play("Draw", who.weapon);
      this.sounds.play("swap");
      if (who.bag.length > 0 && who.bag.every(dry)) {
        this.say("Plus de munitions !");
      }
      this.haptics.play("swap");
      this.eject = 0;
    }
  }

  private respawn(who: Fighter): void {
    const { x, y, z } = who.body;
    if (who === this.world.me) {
      this.hands.play("Draw", who.weapon);
      this.eject = 0;
    } else {
      this.troupe.of(who)?.clean();
      this.effects.puff(x, y, z);
      this.from(who, "pop");
    }
  }

  /** Le dernier coup se rejoue : tout le monde est figé, la victime debout */
  open({ blow }: Finale): void {
    const { by, who, def } = blow;
    this.troupe.hideAllies();
    this.haptics.stop();
    this.hands.show(false);
    this.arc.root.visible = false;
    for (const one of [by, who]) {
      const actor = this.troupe.actor(one);
      actor?.dye(this.gore ? bloodOf(one).drop : undefined);
      actor?.clean();
      actor?.stand();
    }
    this.beams.clear();
    this.larsens.clear();
    this.prizes?.clear();
    this.dishes?.clear();
    // (celle qui vient de toucher ne se voit plus que dans le ralenti)
    this.flights(1);
    this.sounds.play(REPORT[def.id].sound);
    if (def.melee) {
      this.troupe.actor(by)?.fire();
    } else {
      this.sounds.play("whoosh", 0.8);
      this.film = new FinaleView(def, this.arsenal);
      this.stage.scene.add(this.film.root);
    }
  }

  /** Une image du ralenti. `hit` : le coup porte à cet instant */
  roll(finale: Finale, hit: boolean, dt: number): void {
    const { blow, landed, shot, way } = finale;
    this.film?.update(shot, way, dt);
    if (hit) {
      this.cut();
      blow.events.forEach((event) => this.replay(event));
    }
    // (avant le choc, seul le projectile bouge)
    const slow = dt * (landed ? SLOW : 0.03);
    this.effects.update(slow);
    this.scorch(slow);
    this.gore?.update(slow);
    // (les feuilles en l'air et les figurants ralentissent avec le reste)
    this.reactions?.update(slow);
    this.extras?.update(slow, this.stage.camera);
    // (filmé d'une autre pièce, le décor doit s'y dessiner)
    this.decor?.update(slow, this.world, this.stage.camera);
    if (landed) {
      const fallen = this.troupe.actor(blow.who);
      fallen?.perform(false, slow);
      if (fallen?.knock) {
        this.bonk(fallen, fallen.knock);
      }
    }
    if (blow.def.melee) {
      this.troupe.actor(blow.by)?.perform(true, dt * SLOW);
    }
  }

  /** Fin du ralenti, ou passé */
  close(): void {
    this.cut();
    this.troupe.hideMine();
    this.arc.root.visible = true;
  }

  private cut(): void {
    if (this.film) {
      this.stage.scene.remove(this.film.root);
      disposeTree(this.film.root);
      this.film = null;
    }
  }

  /** L'arrivée du coup, sans refaire le bruit du départ */
  private replay(event: WorldEvent): void {
    if (event.type !== "shot") {
      this.on(event);
    } else if (event.hit) {
      const { melee } = event.by.weapon.def;
      this.sounds.play(melee ? "smash" : "thump");
      this.land(event.hit, event.down, event.by === this.world.me, false);
    }
  }

  /** Un son placé dans l'espace : plus faible au loin, à gauche ou à droite */
  private from(who: Fighter, name: SoundName, loud = 1, reach?: number): void {
    const { volume, pan } = this.heard(who.body, reach);
    this.sounds.play(name, loud * volume, pan);
  }

  private heard(
    at: { x: number; z: number },
    reach?: number,
  ): { volume: number; pan: number } {
    // (sans compter les étages : `at` est parfois un corps entier)
    const { x, z } = at;
    return heardFrom(this.troupe.focus.body, { x, z }, reach);
  }
}
