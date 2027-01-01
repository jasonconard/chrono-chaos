import type { Ray } from "./ray";
import {
  type Escort,
  type EscortEvent,
  type VipRule,
  createEscort,
  echoEscort,
  escortSpots,
  hushed,
  resetEscort,
  stepEscort,
} from "./escort";
import {
  type ColossusEvent,
  type Reign,
  createReign,
  echoReign,
  resetReign,
  stepReign,
  stretch,
} from "./colossus";
import { aimed } from "./aimed";
import type { Undead } from "./cast";
import { ARMS, WeaponSet } from "./armory";
import { LAST, dry, equip, give, nextWeapon } from "./arsenal";
import { Arrow, Dart, createArrows, loose, stepArrows } from "./arrows";
import { createBrain, driveBot, resetBrain } from "./bot";
import {
  Chandelier,
  createChandelier,
  hangUp,
  stepChandelier,
  tryChain,
} from "./chandelier";
import {
  type Car,
  type CarEvent,
  createCars,
  mendCars,
  shootCars,
  stepCars,
} from "./cars";
import { Kettle, calm, createKettle, stepKettle, tryKettle } from "./kettle";
import { larsen } from "./larsen";
import { runClocks, settle } from "./countdown";
import {
  Bag,
  HeistEvent,
  createBags,
  homeSpots,
  ownSpots,
  loaded,
  echoHeist,
  stepHeist,
  tidy,
} from "./heist";
import {
  HORDE,
  HordeEvent,
  Siege,
  bounty,
  createSiege,
  echoSiege,
  groping,
  resetSiege,
  severs,
  stepSiege,
  strideOf,
} from "./horde";
import { Stuck, createStuck, gather, plant } from "./quiver";
import {
  Pane,
  createPanes,
  crossGlass,
  holdBack,
  mendPanes,
  shootGlass,
} from "./glass";
import {
  Door,
  block,
  createDoors,
  doorAt,
  hideSecrets,
  resetDoors,
  setDoor,
  stepDoors,
} from "./doors";
import { Prop, createProps, mendProps, shootProps } from "./props";
import { watchVoid } from "./abyss";
import {
  Cat,
  CatEvent,
  createCats,
  provoke,
  resetCats,
  stepCats,
} from "./cats";
import { hamper, watchWater } from "./water";
import {
  Cloud,
  Fire,
  createClouds,
  createFires,
  puff,
  stepHazards,
} from "./hazards";
import { Mine, createMines, shootMines, stepMines } from "./mines";
import {
  type Camp,
  CAST,
  CastId,
  FIGHT,
  Fighter,
  createFighter,
  revive,
  stepFighter,
} from "./fighter";
import { type Custom, undeadOf } from "./look";
import {
  BOOST,
  Boost,
  boostSpots,
  createBoosts,
  has,
  reachesBoost,
  resetBoosts,
  useBoost,
} from "./boosts";
import { type Handicap, balance } from "./handicap";
import { Kit, absorb, createKits, reachesKit, useKit } from "./kits";
import type { Level } from "./level";
import { dashOf, guard, steady, sting, topple, topples } from "./perks";
import type { Nav } from "./nav";
import { navIn } from "./nav-in";
import {
  type WardEvent,
  type Wards,
  createWards,
  resetWards,
  stepWards,
  stick,
  wardAt,
  wardGuards,
} from "./wards";
import { WEAVE } from "./stunt";
import { driveGuard } from "./guard";
import {
  type Watch,
  type WatchEvent,
  type WatchPlan,
  busyBut,
  createWatch,
  guardOf,
  hearWatch,
  resetWatch,
  stepWatch,
} from "./watch";
import { watchFalls } from "./falls";
import { Web } from "./web";
import { MOVE, MoveInput, Player, eyeOf, heftIn, stepPlayer } from "./player";
import { Pickup, createLoot, drop, reaches, stepPickup, take } from "./pickups";
import {
  Area,
  QUEST,
  QuestEvent,
  Sand,
  createAreas,
  createSand,
  paceOf,
  resetQuests,
  sided,
  stepQuests,
  timely,
} from "./quests";
import { Rng, createRng } from "./rng";
import type { Room, Spot } from "./room";
import { allied, isOut, settled, spares } from "./score";
import { Hideout, findHideouts } from "./hideouts";
import { Nooks } from "./nooks";
import {
  Turret,
  createTurret,
  dismount,
  manning,
  mount,
  pinInput,
  sit,
  stepTurret,
  turretNear,
  vacate,
} from "./turret";
import {
  type Stealth,
  type StealthEvent,
  closed,
  createStealth,
  hearStealth,
  drowse,
  juggle,
  knock,
  HUSH,
  pierce,
  resetStealth,
  stepLunge,
} from "./stealth";
import { sightIn } from "./storm";
import { hitLenses, stepLenses } from "./watchers";
import {
  Drill,
  DrillEvent,
  DrillPlan,
  backTo,
  cardsOf,
  createDrill,
  extrasOf,
  hearDrill,
  holdDrill,
  resetDrill,
  stepDrill,
} from "./drill";
import {
  Strain,
  Twists,
  createStrain,
  type Seat,
  seatsOf,
  stepTwists,
  unload,
} from "./twists";
import { Dread, stepHaunts } from "./haunt";
import {
  Trap,
  createTrap,
  pen,
  pickTrap,
  resetTrap,
  stepTrap,
  tryPulley,
} from "./trap";
import { clearShot, pullTrigger, standUp, tumbling } from "./stance";
import { TARGET, Target, createTarget, hitTarget, stepTarget } from "./targets";
import type { ShotHit } from "./trace";
import { createWorks, leafAt, resetWorks, setLeaf, stepMovers } from "./movers";
import { stepPads } from "./pads";
import { buttonAt, setSwitch, shootSwitches, stepSwitches } from "./switches";
import {
  attend,
  lensOf,
  screenOf,
  shootCameras,
  sitDown,
  standFrom,
  stepScreens,
} from "./screens";
import { type Works, isLive } from "./works";
import {
  FISTS,
  WeaponDef,
  damageAt,
  flightOf,
  heft,
  lower,
  pullOf,
  stepWeapon,
} from "./weapon";
import { Side, ZONES, Zone } from "./zones";

/** Tout ce qu'un joueur peut demander pour un pas */
export interface PlayerInput extends MoveInput {
  fire: boolean;
  reload: boolean;
  /** Passer à l'arme suivante */
  swap?: boolean;
  /** Ouvrir ou fermer la porte d'à côté */
  use?: boolean;
  /** Où pointe l'arme ; sans elle, là où il regarde */
  aim?: Ray | null;
  /** La corde, tendue par de vraies mains (0 à 1) ; sans elle, le temps la tend */
  pull?: number | null;
}

export interface Match {
  readonly goal: number;
  /** Temps restant (s) ; infini dans une partie sans limite */
  left: number;
  /** Temps écoulé (s) */
  played: number;
  over: boolean;
}

export interface World {
  readonly room: Room;
  readonly fighters: readonly Fighter[];
  /** Le camp et la place de chacun, s'il y a des camps */
  readonly seats: readonly Seat[];
  /** Le joueur de cet écran */
  readonly me: Fighter;
  /** Vides pendant une partie */
  readonly targets: readonly Target[];
  readonly pickups: readonly Pickup[];
  readonly kits: readonly Kit[];
  readonly boosts: readonly Boost[];
  /** Le lustre du château ; nul ailleurs */
  readonly chandelier: Chandelier | null;
  readonly kettle: Kettle | null;
  readonly cars: readonly Car[];
  readonly panes: readonly Pane[];
  readonly doors: readonly Door[];
  readonly props: readonly Prop[];
  /** Les chats de Bourbon Alley ; vide ailleurs, et en ligne */
  readonly cats: readonly Cat[];
  /** Nulle dans les cartes sans tourelle, et en ligne */
  readonly turret: Turret | null;
  /** La pièce piégée ; nulle ailleurs */
  readonly trap: Trap | null;
  /** Boutons, portes, plateformes… (works.ts) ; nuls dans les cartes qui n'en ont pas */
  readonly works: Works | null;
  /** Les fenêtres qui éclatent au passage (haunt.ts) */
  readonly dread: Dread;
  readonly fires: readonly Fire[];
  readonly clouds: readonly Cloud[];
  readonly mines: readonly Mine[];
  /** Flèches et carreaux plantés, réutilisés sans fin */
  readonly stuck: readonly Stuck[];
  /** Nul hors du mode « Le sablier » */
  readonly sand: Sand | null;
  /** Vide hors du mode « Zones » ; les points de chaque camp */
  readonly areas: readonly Area[];
  readonly tally: [number, number];
  /** Le sac de chaque camp ; vide hors du mode « Magot » */
  readonly bags: readonly Bag[];
  /** Le règne du géant ; nul hors du mode « Le Colosse » */
  readonly reign: Reign | null;
  /** Les deux manches ; nul hors de la protection rapprochée */
  readonly escort: Escort | null;
  /** Les vagues ; nul hors du mode « Horde » */
  readonly siege: Siege | null;
  /** Les talismans de la horde ; nuls ailleurs */
  readonly wards: Wards | null;
  /** Les murs et les plafonds où court Veuve Filandre ; nul si elle n'est pas là */
  readonly web: Web | null;
  /** Réutilisées sans fin */
  readonly arrows: readonly Arrow[];
  /** Cibles abattues */
  downs: number;
  /** Nulle à l'entraînement */
  readonly match: Match | null;
  readonly rules: Rules;
  /** Les chemins des bots, cherchés à la première demande */
  readonly nav: Nav;
  /** Où les bots peuvent se couvrir */
  readonly hideouts: readonly Hideout[];
  /** Les coins de la carte, pour les balades des robots ; nul sans adversaires */
  readonly nooks: Nooks | null;
  readonly rng: Rng;
  /** Les règles tordues d'une épreuve ; nulles ailleurs, et toujours en ligne */
  readonly twists: Twists | null;
  readonly strain: Strain;
  /** Le défi en cours ; nul dans un match */
  readonly drill: Drill | null;
  /** Les gardes et ce qu'ils croient (watch.ts) ; nuls hors de l'infiltration */
  readonly watch: Watch | null;
  /** Le défi d'infiltration (stealth.ts) ; nul ailleurs */
  readonly stealth: Stealth | null;
  /** Copie d'une partie calculée ailleurs : l'hôte décide des coups et du score */
  readonly mirror: boolean;
  /** Peut changer en pleine partie */
  level: Level;
}

export type { ShotHit } from "./trace";

/** Ce qui se voit ou s'entend. Le rendu et le son écoutent, sans rien décider. */
export type WorldEvent =
  | { type: "shot"; by: Fighter; hit: ShotHit | null; down: boolean }
  /** Une flèche part, puis touche. L'objet `arrow` est réutilisé ensuite. */
  | { type: "loose"; by: Fighter; arrow: Arrow }
  | {
      type: "strike";
      by: Fighter;
      arrow: Dart;
      hit: ShotHit;
      down: boolean;
    }
  | { type: "reload"; by: Fighter }
  | { type: "loaded"; by: Fighter }
  /** La détente pressée, chargeur vide */
  | { type: "click"; by: Fighter }
  | {
      type: "hurt";
      who: Fighter;
      by: Fighter;
      zone: Zone;
      side: Side;
      dead: boolean;
      /** Écrasé par le lustre, pas par une arme */
      crush?: boolean;
      /** Brûlé : aucun geste, aucun coup à montrer */
      burn?: boolean;
      /** Un coup de griffe d'un chat dérangé (cats.ts) */
      cat?: boolean;
      /** Tombé de trop haut (falls.ts) */
      fall?: boolean;
    }
  /** Il touche le sol, assez fort pour se faire mal */
  | { type: "tumble"; who: Fighter; speed: number }
  /** Une grenade rebondit, puis explose toute seule */
  | {
      type: "bounce";
      by: Fighter;
      arrow: Dart;
      x: number;
      y: number;
      z: number;
    }
  | {
      type: "burst";
      by: Fighter;
      def: WeaponDef;
      x: number;
      y: number;
      z: number;
    }
  /** Du feu prend au sol, un nuage se répand : `at`, lequel */
  | { type: "ignite"; by: Fighter; at: number }
  | { type: "cloud"; by: Fighter; at: number }
  /** Une mine laser est posée, puis saute */
  | { type: "mine"; by: Fighter; at: number }
  | {
      type: "boom";
      by: Fighter;
      at: number;
      def: WeaponDef;
      x: number;
      y: number;
      z: number;
    }
  /** La chaîne du lustre cède, puis il s'écrase */
  | { type: "snap"; by: Fighter }
  /** Le monstre de l'enseigne se réveille (kettle.ts) */
  | { type: "growl"; by: Fighter }
  /** Le larsen du micro (larsen.ts) */
  | { type: "larsen"; by: Fighter }
  /** Assis à un ordinateur, il regarde par cette caméra ; -1 : il se lève */
  | { type: "watch"; who: Fighter; at: number }
  /** Un tir casse une caméra */
  | { type: "blind"; at: number; by: Fighter }
  | { type: "crash" }
  /** Un piège se referme, est bloqué d'un tir, ou écrase */
  | { type: "spring"; by: Fighter }
  | { type: "free"; by: Fighter }
  | { type: "slam" }
  /** Une bête bondit par cette vitre */
  | { type: "lunge"; at: number }
  /** Une flèche plantée là est reprise ; `hand` : son arme passe dans sa main */
  | {
      type: "fetch";
      who: Fighter;
      def: WeaponDef;
      x: number;
      y: number;
      z: number;
      hand: boolean;
    }
  /** Une vitre éclate : laquelle, et vers où partent les morceaux */
  | { type: "shatter"; at: number; dx: number; dz: number; by?: Fighter }
  /** Une porte s'ouvre ou se ferme */
  | { type: "door"; by: Fighter; at: number; open: boolean }
  /** Un déclencheur bascule ; une porte ou une plateforme se met en route */
  | { type: "switch"; by: Fighter; at: number; on: boolean }
  | { type: "move"; at: number; goal: 0 | 1 }
  /** Téléporté, entré par le bout `from` ; lancé par un tremplin */
  | { type: "warp"; who: Fighter; at: number; from: 0 | 1 }
  | { type: "fling"; who: Fighter; at: number }
  /** Un petit objet se casse */
  | { type: "smash"; at: number; dx: number; dz: number; by?: Fighter }
  /** Tombé dans le vide, ou noyé (`wet`) ; `by` : celui qui l'a touché juste avant */
  | { type: "plunge"; who: Fighter; by: Fighter | null; wet?: boolean }
  /** Un pas dans l'eau ; `hard` : il y est tombé */
  | { type: "splash"; who: Fighter; hard: boolean }
  | { type: "swap"; who: Fighter }
  /** Il s'installe à la tourelle, ou la quitte */
  | { type: "seat"; who: Fighter; on: boolean }
  | { type: "respawn"; who: Fighter }
  /** `at` : laquelle des armes à ramasser ; `hand` : elle passe dans sa main */
  | { type: "pick"; who: Fighter; at: number; hand: boolean }
  /** Un soin ou une armure ramassés */
  | { type: "kit"; who: Fighter; at: number }
  | { type: "boost"; who: Fighter; at: number }
  /** L'arme d'un vaincu tombe à cette place */
  | { type: "drop"; at: number }
  /** Compte à rebours : son temps est écoulé, il tombe pour de bon */
  | { type: "expire"; who: Fighter }
  | QuestEvent
  | CarEvent
  | CatEvent
  | HordeEvent
  | WardEvent
  | HeistEvent
  | ColossusEvent
  | EscortEvent
  | DrillEvent
  | WatchEvent
  | StealthEvent
  | { type: "over" };

type Emit = (event: WorldEvent) => void;

export type GameMode =
  | "solo"
  | "teams"
  | "survival"
  | "countdown"
  /** Un sablier à garder, des zones à tenir, un virus à fuir */
  | "hourglass"
  | "zones"
  | "virus"
  /** Seul contre des vagues de morts-vivants */
  | "horde"
  /** Voler le sac de l'autre camp */
  | "heist"
  /** Un géant contre tous ; qui l'abat prend sa place */
  | "colossus"
  /** Deux manches : tenir son protégé en vie plus longtemps que l'autre camp */
  | "escort";

/** Les règles d'une partie */
export interface Rules {
  readonly mode: GameMode;
  /** Points à atteindre, à soi seul ou par camp ; sans effet quand on est éliminé */
  readonly goal: number;
  /** Le sablier et les zones : les points à atteindre */
  readonly points: number;
  /** Le magot : les sacs à ramener */
  readonly bags: number;
  /** La protection rapprochée : la durée d'une manche (s), et qui est le protégé */
  readonly round: number;
  readonly vip: VipRule;
  /** Durée (s) ; infinie : sans limite. Sans effet en compte à rebours */
  readonly time: number;
  /** Chaque coup au but tue */
  readonly lethal: boolean;
  /** Des soins et des armures sur la carte */
  readonly kits: boolean;
  /** Des bonus de quelques secondes sur la carte */
  readonly boosts: boolean;
  /** En équipe : on peut blesser les siens */
  readonly friendly: boolean;
  /** Le radar : ce qu'on entend autour de soi (game/radar.ts) */
  readonly radar: boolean;
  /** En survie et en horde : combien de fois on peut tomber */
  readonly lives: number;
  /** En compte à rebours : le temps de départ, et le gain par victime (s) */
  readonly clock: number;
  readonly bonus: number;
}

/** Les règles conseillées, et celles des parties en ligne */
export const RULES: Rules = {
  ...{ mode: "solo", goal: 10, time: 180, lethal: false, kits: true },
  boosts: false,
  ...{ friendly: false, lives: 3, clock: 90, bonus: 20, points: 60 },
  ...{ bags: 3, round: 120, vip: "draw", radar: true },
};

/** Qui entre en jeu : son nom, son corps, et son apparence s'il a été créé */
export interface Persona {
  readonly name: string;
  readonly cast: CastId;
  readonly made?: Custom | null;
  readonly undead?: Undead | null;
  /** Seulement pour un joueur */
  readonly handicap?: Handicap;
}

export interface WorldOptions {
  /** Sans bot : l'entraînement, avec les cibles */
  readonly bots?: readonly (CastId | Persona)[];
  readonly seed?: number;
  /** En ligne : tous les joueurs, dans le même ordre pour tous, et ma place */
  readonly humans?: readonly Persona[];
  readonly me?: number;
  readonly mirror?: boolean;
  /** Les armes de la carte ; sans lui, celles prévues par l'arène */
  readonly set?: WeaponSet | null;
  readonly rules?: Partial<Rules>;
  /** Le camp choisi par chaque joueur ; sans lui, un sur deux. Les bots équilibrent. */
  readonly camps?: readonly Camp[];
  /** Sans effet à plusieurs */
  readonly twists?: Twists;
  /** Un défi, seul : stand de tir, casse-tout ou course */
  readonly drill?: DrillPlan;
  /** Les bots montent la garde au lieu de se battre */
  readonly watch?: WatchPlan;
}

/** Lui donne l'apparence d'un personnage créé, mort-vivant compris */
function dress(fighter: Fighter, made: Custom | null): Fighter {
  fighter.made = made;
  fighter.undead = made ? undeadOf(made.look) : fighter.undead;
  return fighter;
}

const ALONE: readonly Persona[] = [{ name: "Vous", cast: "cowboy" }];

export function createWorld(arena: Room, options: WorldOptions = {}): World {
  const { humans: people = ALONE } = options;
  const online = options.mirror === true || people.length > 1;
  const sneaky = options.drill?.kind === "stealth" ? options.drill : null;
  const from = sneaky ? closed(arena, sneaky) : arena;
  const works = createWorks(from.works, online);
  // (ce qui bouge n'appartient qu'à cette partie)
  const room = works
    ? { ...from, blocks: [...from.blocks, ...works.movers.map((m) => m.block)] }
    : from;
  const { bots = [], seed = 1, humans = ALONE, mirror = false } = options;
  const { set = null } = options;
  const rules = { ...RULES, ...options.rules };
  // (ni les sains, ni ceux que le Colosse poursuit, ne sont là pour se tirer dessus)
  rules.friendly &&= sided(rules.mode);
  const [first, ...others] = (set ?? []).map((id) => ARMS[id]);
  const rng = createRng(seed);
  const twists = (!mirror && humans.length === 1 && options.twists) || null;
  const alone = sneaky ? humans.length : humans.length + bots.length;
  const plan = (!mirror && alone === 1 && options.drill) || null;
  const seats = seatsOf(
    ...([humans.length + bots.length, twists?.allies] as const),
    options.camps,
  );
  const place = (i: number) => plan?.start ?? startOf(room, rules, seats[i]!);
  const own = sneaky ? FISTS : twists?.only ? ARMS[twists.only] : first;
  const players = humans.map(({ name, cast, made = null, handicap }, i) => {
    const player = createFighter(i, name, cast, place(i), null, own);
    player.handicap = handicap ?? null;
    return dress(player, made);
  });
  const rivals = bots.map((one, i) => {
    const id = players.length + i;
    const brain = mirror ? null : createBrain(createRng(seed * 31 + i));
    const { name, cast, made, undead }: Persona =
      typeof one === "string" ? { name: CAST[one].name, cast: one } : one;
    const bot = createFighter(id, name, cast, place(id), brain, first);
    bot.human = false;
    dress(bot, made ?? null);
    bot.undead = undead ?? bot.undead;
    return bot;
  });
  const fighters = [...players, ...rivals];
  const me = fighters[options.me ?? 0]!;
  for (const fighter of fighters) {
    fighter.remote = fighter !== me && (mirror || fighter.human);
  }
  const versus = fighters.length > 1;
  if (sided(rules.mode)) {
    fighters.forEach((fighter, i) => {
      [fighter.camp] = seats[i]!;
    });
  }
  fighters.forEach((fighter) => (fighter.clock = clockOf(rules)));
  // (le plus long à préparer, et inutile à qui se promène seul)
  let paths: Nav | null = null;
  const wards = createWards({ room, rules });
  const nav = () => (paths ??= navIn(room, works, wardGuards(wards)));
  // (seulement quand elle est de la partie)
  const webbed =
    rules.mode === "horde" && fighters.some(({ cast }) => cast === "filandre");
  const props = createProps([
    ...(room.props ?? []),
    ...extrasOf(plan, room.blocks),
  ]);
  const world: World = {
    watch: mirror
      ? null
      : createWatch(sneaky?.watch ?? options.watch, fighters, nav),
    stealth: sneaky && plan && createStealth(sneaky, nav(), rivals),
    ...{ room, me, rng, rules, fighters, seats, mirror, downs: 0 },
    ...{ twists, strain: createStrain() },
    drill: plan && createDrill(plan, props, nav()),
    pickups: [
      // (un défi se joue avec l'arme donnée)
      ...(sneaky?.gun
        ? [{ ...sneaky.gun, gives: HUSH, wait: 0, loot: false, left: 0 }]
        : []),
      ...(plan ? [] : room.pickups).map((spot, i) => ({
        ...{ ...spot, wait: 0, loot: false, left: 0 },
        gives: others[i % others.length] ?? spot.gives,
      })),
      ...createLoot(),
    ],
    kits: rules.kits && !plan ? createKits(room) : [],
    boosts:
      rules.boosts && !plan
        ? createBoosts(room.boosts ?? boostSpots(room, nav()))
        : [],
    chandelier: createChandelier(room),
    kettle: createKettle(room),
    cars: createCars(room),
    panes: createPanes(room.panes),
    doors: createDoors(room.doors),
    props,
    cats: createCats(room),
    turret: createTurret(room.turret),
    trap: plan ? null : createTrap(room),
    works,
    dread: { rest: 0 },
    fires: createFires(),
    clouds: createClouds(),
    mines: createMines(),
    arrows: createArrows(),
    stuck: createStuck(),
    sand: createSand(rules, room),
    areas: createAreas(rules, room),
    tally: [0, 0],
    bags: createBags(rules.mode, room),
    reign: createReign(rules.mode),
    escort: createEscort(rules, fighters),
    siege: createSiege(rules.mode),
    wards,
    web: webbed ? new Web(room.blocks, wardGuards(wards)) : null,
    targets: plan
      ? cardsOf(plan, nav(), room.blocks)
      : versus
        ? []
        : room.targets.map(createTarget),
    match:
      versus || plan
        ? { goal: goalOf(rules), left: limitOf(rules), played: 0, over: false }
        : null,
    get nav() {
      return nav();
    },
    hideouts: versus ? findHideouts(nav(), room.blocks) : [],
    nooks: versus ? new Nooks(nav(), room.works?.movers) : null,
    level: "normal",
  };
  if (timely(rules.mode)) {
    resetQuests(world);
  }
  if (world.siege) {
    // (une fois pour toutes : un joueur parti ne passe pas à l'ennemi)
    fighters.forEach((fighter) => (fighter.feral = !fighter.human));
  }
  resetSiege(world);
  resetReign(world);
  resetEscort(world);
  resetStealth(world);
  return world;
}

const goalOf = ({ mode, goal, points, bags }: Rules): number =>
  mode === "heist"
    ? bags
    : mode === "hourglass" || mode === "zones" || mode === "colossus"
      ? points
      : goal;

const clockOf = ({ mode, clock }: Rules): number =>
  mode === "countdown" ? clock : Infinity;

/** La durée de la partie ; les chronos suffisent à finir un compte à rebours */
export const limitOf = ({ mode, time }: Rules): number =>
  mode === "countdown" || mode === "horde" || mode === "escort"
    ? Infinity
    : time;

/** Où chacun commence. En équipe, chaque camp part de son côté de l'arène. */
function startOf(room: Room, { mode }: Rules, [camp, seat, place]: Seat): Spot {
  const { spawns } = room;
  const [first] = spawns;
  if (!sided(mode) || !first) {
    return spawns[place % spawns.length] ?? room.spawn;
  }
  if (mode === "heist") {
    const own = homeSpots(room, camp);
    return own[seat % Math.ceil(own.length / 2)]!;
  }
  const far = ({ x, z }: Spot) => Math.hypot(x - first.x, z - first.z);
  const sorted = [...spawns].sort((a, b) => far(a) - far(b));
  const rank = seat % sorted.length;
  return sorted.at(camp === 0 ? rank : -1 - rank)!;
}

/** Une nouvelle partie dans la même arène, avec les mêmes adversaires */
export function restart(world: World): void {
  const { room, rules, fighters, match } = world;
  dismount(world.turret);
  fighters.forEach((fighter, i) => {
    revive(
      fighter,
      world.drill?.plan.start ?? startOf(room, rules, world.seats[i]!),
    );
    fighter.kills = fighter.deaths = 0;
    fighter.clock = clockOf(rules);
    if (fighter.brain) {
      resetBrain(fighter.brain);
    }
  });
  if (timely(rules.mode)) {
    resetQuests(world);
  }
  resetSiege(world);
  resetWards(world);
  world.bags.forEach(tidy);
  resetReign(world);
  resetEscort(world);
  resetDrill(world);
  resetWatch(world);
  resetStealth(world);
  Object.assign(world.strain, createStrain());
  world.pickups.forEach((p) => (p.wait = p.loot ? Infinity : 0));
  world.kits.forEach((kit) => (kit.wait = 0));
  resetBoosts(world.boosts);
  world.arrows.forEach((arrow) => (arrow.live = false));
  mendPanes(world.panes);
  resetDoors(world.doors);
  resetTrap(world.trap);
  calm(world.kettle);
  mendCars(world.cars);
  resetWorks(world.works);
  world.dread.rest = 0;
  mendProps(world.props);
  resetCats(world.cats);
  world.fires.forEach((fire) => (fire.left = 0));
  world.clouds.forEach((cloud) => (cloud.left = 0));
  world.mines.forEach((mine) => (mine.live = false));
  world.stuck.forEach((one) => (one.left = 0));
  if (world.chandelier) {
    hangUp(world.chandelier);
  }
  if (match) {
    match.left = limitOf(rules);
    match.played = 0;
    match.over = false;
  }
}

export const command = (): PlayerInput => ({
  ...{ moveX: 0, moveY: 0, yaw: 0, pitch: 0 },
  ...{ jump: false, fire: false, reload: false },
});
/** Réutilisé pour chaque bot à chaque pas */
const order = command();

export function stepWorld(
  world: World,
  input: PlayerInput,
  dt: number,
  tell: Emit,
): void {
  const { fighters, match, targets, me, room, drill } = world;
  const emit: Emit =
    !drill && !world.watch
      ? tell
      : (event) => {
          tell(event);
          hearDrill(world, event, tell);
          hearWatch(world, event, emit);
          hearStealth(world, event);
        };
  const slowed = timely(world.rules.mode);
  const quest = slowed && !world.mirror;
  if (match?.over) {
    return;
  }
  if (drill && holdDrill(drill, dt, emit)) {
    // (on regarde autour de soi, sans bouger)
    const { yaw, pitch } = input;
    const still = { ...command(), yaw, pitch };
    stepPlayer(me.body, still, world.room.blocks, dt, world.room.gravity);
    return;
  }
  for (const target of drill ? [] : targets) {
    stepTarget(target, dt);
  }
  stepTwists(world, dt, emit);
  stepSwitches(world, dt, emit);
  if (world.turret && world.works) {
    const { spec } = world.works;
    world.turret.live = isLive(world.works, spec.turret ?? []);
  }
  stepMovers(world, dt, emit);
  stepWatch(world, dt, emit);
  stepLenses(world, dt, emit);
  for (const fighter of fighters) {
    stepFighter(fighter, dt);
    // (la horde, elle, revient quand une vague l'appelle ; un assommé se réveille)
    const due =
      !world.mirror &&
      !fighter.feral &&
      !world.stealth &&
      fighter.since >= FIGHT.respawn;
    if (!fighter.alive && due && !fighter.vip && !isOut(world, fighter)) {
      revive(fighter, spawnFor(world, fighter));
      if (fighter.brain) {
        resetBrain(fighter.brain);
      }
      emit({ type: "respawn", who: fighter });
    }
    fighter.body.pace = fighter.feral
      ? strideOf(world, fighter)
      : slowed
        ? paceOf(world, fighter)
        : 1;
    if (has(fighter, "speed")) {
      fighter.body.pace *= BOOST.speed;
    }
    fighter.body.pace *= fighter.snared > 0 ? WEAVE.slow : 1;
    fighter.body.laden = fighter.giant || loaded(world, fighter);
    hamper(fighter.body);
    if (world.reign && fighter.alive) {
      stretch(fighter.body, fighter.giant, room.blocks, dt);
    }
    // (elle a ses propres pas : widow.ts)
    if (!fighter.remote && fighter.stunt?.perk !== "web") {
      act(world, fighter, fighter === me ? input : null, dt, emit);
    }
  }
  stepPads(world, dt, emit);
  stepArrows(world, dt, emit);
  stepMines(world, dt, emit);
  stepHazards(world, dt, emit);
  stepChandelier(world, dt, emit);
  stepKettle(world, dt, emit);
  stepCars(world, dt, emit);
  stepDoors(world.doors, dt);
  hideSecrets(world, dt, emit);
  stepTrap(world, dt, emit);
  vacate(world.turret);
  stepTurret(world.turret, dt);
  stepScreens(world, dt, stepTurret);
  crossGlass(world, emit);
  stepHaunts(world, dt, emit);
  stepCats(world, dt, emit);
  watchVoid(world, emit);
  watchWater(world, emit);
  watchFalls(world, emit);
  keepApart(fighters, targets);
  collect(world, dt, emit);
  gather(world, dt, emit);
  if (match && quest) {
    stepQuests(world, dt, emit);
    stepHeist(world, dt, emit);
    stepReign(world, dt, emit);
    stepEscort(world, dt, emit);
  }
  if (world.mirror) {
    echoSiege(world, dt, emit);
    echoHeist(world);
    echoReign(world);
    echoEscort(world);
  } else {
    stepSiege(world, dt, emit);
  }
  stepWards(world, dt, emit);
  stepDrill(world, dt, emit);
  if (match) {
    match.left = Math.max(0, match.left - dt);
    match.played += dt;
    if (!world.mirror) {
      runClocks(world, dt, (who) => expire(world, who, emit));
    }
    const end = match.left === 0 || !!drill?.done || settled(world);
    if (end && !world.mirror) {
      match.over = true;
      emit({ type: "over" });
    }
  }
}

function collect(world: World, dt: number, emit: Emit): void {
  world.pickups.forEach((pickup, at) => {
    stepPickup(pickup, dt);
    const who = world.mirror
      ? undefined
      : world.fighters.find(
          (f) =>
            !f.sick &&
            !f.feral &&
            !f.vip &&
            !manning(world, f) &&
            !(f === world.me && world.twists?.only) &&
            !(f !== world.me && world.stealth) &&
            // (un bot ne touche pas à l'arme piégée)
            !(f.brain && world.trap?.spot.pickup === at) &&
            reaches(f, pickup),
        );
    if (who) {
      emit({ type: "pick", who, at, hand: take(who, pickup) });
      pickTrap(world, at, who, emit);
    }
  });
  world.kits.forEach((kit, at) => {
    kit.wait = Math.max(0, kit.wait - dt);
    const who = world.mirror
      ? undefined
      : world.fighters.find(
          (f) => !f.feral && !f.giant && !f.vip && reachesKit(f, kit),
        );
    if (who) {
      useKit(who, kit);
      emit({ type: "kit", who, at });
    }
  });
  world.boosts.forEach((boost, at) => {
    boost.wait = Math.max(0, boost.wait - dt);
    const who = world.mirror
      ? undefined
      : world.fighters.find((f) => reachesBoost(f, boost));
    if (who) {
      useBoost(who, boost);
      emit({ type: "boost", who, at });
    }
  });
}

function act(
  world: World,
  fighter: Fighter,
  input: PlayerInput | null,
  dt: number,
  emit: Emit,
): void {
  const { body, brain, gag } = fighter;
  const free = fighter.alive && !gag;
  fighter.aim = input?.aim ?? null;
  if (fighter.alive) {
    world.nooks?.tread(body.x, body.y, body.z, world.match?.played ?? 0);
  }
  if (!input || !free) {
    order.moveX = order.moveY = 0;
    order.jump = order.fire = order.reload = order.cover = false;
    order.swap = order.use = order.hoist = false;
    order.fly = null;
    order.roll = 0;
    order.yaw = body.yaw;
    order.pitch = body.pitch;
    if (free && brain) {
      const { blocks, climb, waters } = world.room;
      const weight = heftIn(world.room);
      const sight = sightIn(world);
      const around = { ...world, blocks, climb, waters, weight, sight };
      const { yaw } = body;
      // (les talismans n'arrêtent que les yōkai)
      world.nav.spirit = fighter.feral;
      const guard = guardOf(world, fighter);
      const lunge = world.stealth?.lunge;
      if (guard && guard === lunge?.guard) {
        // (on lui saute dessus : trop tard pour se retourner)
      } else if (guard) {
        const busy = busyBut(world, guard);
        driveGuard(guard, { ...around, busy }, dt, order);
      } else {
        driveBot(fighter, brain, around, dt, order);
      }
      world.nav.spirit = false;
      if (dashOf(fighter) === "go") {
        // (lancée, elle ne tourne plus)
        Object.assign(order, { moveX: 0, moveY: 1, yaw });
      }
    } else if (gag) {
      recoil(order, gag, body.yaw);
    } else if (groping(fighter)) {
      // (sans tête, il va où ses pieds le mènent)
      order.moveY = HORDE.stagger;
      order.yaw += Math.sin(fighter.since * 7 + fighter.id) * 2.4 * dt;
    }
  }
  // (avant une manche, ou pendant un bond, on regarde autour de soi, c'est tout)
  const bound = fighter === world.me && !!world.stealth?.lunge;
  const wish =
    hushed(world) || bound
      ? { ...command(), yaw: input?.yaw ?? body.yaw, pitch: input?.pitch ?? 0 }
      : input && free
        ? input
        : order;
  // (trop grand pour s'abriter)
  wish.cover &&= !fighter.giant;
  let seat = manning(world, fighter) ? world.turret : null;
  if (seat && (fighter.sick || !seat.live || wish.use || wish.jump)) {
    dismount(seat);
    seat = null;
    wish.use = false;
    emit({ type: "swap", who: fighter });
    emit({ type: "seat", who: fighter, on: false });
  } else if (seat) {
    pinInput(seat, wish);
  }
  const watched = screenOf(world, fighter);
  const screen = watched && attend(world, watched, wish, emit) ? watched : null;
  const move = screen
    ? { ...command(), yaw: screen.spot.yaw, pitch: -0.1 }
    : wish;
  // (seul sur une carte, personne n'a à le rejoindre)
  const known = world.fighters.length > 1 ? world.nav : null;
  stepPlayer(body, move, world.room.blocks, dt, world.room.gravity, known);
  holdBack(world.panes, body);
  block(world.doors, body);
  if (fighter.feral && world.wards) {
    block(world.wards.spots, body);
  }
  pen(world.trap, body);
  if (bound) {
    stepLunge(world, dt, emit);
  }
  if (seat || screen) {
    sit(seat ?? screen!.spot, body);
  }
  if (!free) {
    return;
  }
  if (
    wish.use &&
    !knock(world, fighter, emit) &&
    !handle(world, fighter, emit)
  ) {
    if (turretNear(world, fighter)) {
      seat = world.turret!;
      mount(seat, fighter);
      emit({ type: "swap", who: fighter });
      emit({ type: "seat", who: fighter, on: true });
    } else if (sitDown(world, fighter, emit)) {
      return;
    }
  }
  if (fighter.sick || fighter.feral) {
    // (les mains nues : il ne fait plus que toucher)
    lower(fighter.weapon);
    return;
  }
  if (
    wish.swap &&
    !seat &&
    !screen &&
    equip(fighter, nextWeapon(fighter)?.def)
  ) {
    emit({ type: "swap", who: fighter });
  }
  const { weapon } = fighter;
  const pull = pullOf(weapon.def);
  // (l'entraînement ne s'arrête pas faute de balles)
  if ((!world.match || world.drill) && !weapon.def.lure) {
    weapon.spare = weapon.def.spare;
  }
  // (une canette à la fois : lancée, il reprend ce qu'il avait en main)
  const thrown = weapon.def.lure && weapon.ammo === 0;
  const pocket = world.stealth && fighter === world.me && wish.reload;
  if (thrown ? weapon.wait === 0 : pocket) {
    if (juggle(fighter)) {
      emit({ type: "swap", who: fighter });
      return;
    }
  }
  if (dry(weapon) && weapon.wait === 0 && !weapon.def.lure) {
    give(fighter, nextWeapon(fighter)?.def ?? LAST);
    emit({ type: "swap", who: fighter });
    return;
  }
  const single = !!world.twists?.single && fighter === world.me;
  if (single) {
    unload(fighter);
  }
  if (tumbling(body.stance)) {
    lower(weapon);
  }
  // (à couvert, une arme tendue attend aussi d'avoir la ligne libre)
  const fire = pull
    ? (wish.fire && !tumbling(body.stance)) ||
      (weapon.drawn > 0 && !clearShot(body.stance))
    : pullTrigger(body.stance, wish.fire);
  const reload =
    wish.reload && !seat && !screen && !(single && weapon.ammo > 0);
  const haste = has(fighter, "rapid")
    ? weapon.reloading > 0
      ? BOOST.reload
      : BOOST.rapid
    : 1;
  const empty = weapon.ammo === 0 && !weapon.def.melee && !weapon.def.lure;
  if (fire && !fighter.pressed && empty) {
    emit({ type: "click", by: fighter });
  }
  fighter.pressed = fire;
  const event = stepWeapon(weapon, fire, reload, dt * haste, wish.pull);
  if (event === "shot") {
    fighter.noise = 0;
    // (un coup de lame coupe la soie)
    fighter.snared = weapon.def.melee ? 0 : fighter.snared;
  }
  if (event === "shot" && flightOf(weapon.def, 1)) {
    loose(world, fighter, sightOf(fighter), weapon.power, emit);
  } else if (event === "shot") {
    shoot(world, fighter, emit);
  } else if (event) {
    emit({ type: event, by: fighter });
  }
}

/** Ouvre ou ferme la porte, ou appuie sur le bouton, devant soi ; faux s'il n'y en a pas */
function handle(world: World, fighter: Fighter, emit: Emit): boolean {
  const { doors, works } = world;
  const door = doorAt(doors, fighter.body);
  if (door >= 0) {
    setDoor(world, door, !doors[door]!.open, fighter, emit);
    return true;
  }
  const ward = wardAt(world, fighter);
  if (ward >= 0) {
    stick(world, ward, fighter, emit);
    return true;
  }
  const button = buttonAt(world, fighter);
  if (button >= 0) {
    return setSwitch(
      ...([world, button, !works!.switches[button]!.on] as const),
      ...([fighter, emit] as const),
    );
  }
  const leaf = leafAt(world, fighter);
  if (leaf >= 0) {
    setLeaf(world, leaf, works!.movers[leaf]!.want === 0, emit);
  }
  return leaf >= 0;
}

/** Un tir dans le ventre repousse, pendant que l'animation le plie en deux */
function recoil(
  out: PlayerInput,
  gag: NonNullable<Fighter["gag"]>,
  yaw: number,
): void {
  if (gag.zone !== "torso" || gag.since > 0.25) {
    return;
  }
  const pace = 2.2 / MOVE.speed;
  const sin = Math.sin(yaw);
  const cos = Math.cos(yaw);
  out.moveX = (gag.awayX * cos - gag.awayZ * sin) * pace;
  out.moveY = (-gag.awayX * sin - gag.awayZ * cos) * pace;
}

/** De l'œil, droit devant ; ou du canon, quand la main vise à part */
export function sightOf({ body, aim }: Fighter): Ray {
  if (aim) {
    return { ...aim };
  }
  const { yaw, pitch } = body;
  return eyeOf(body, {
    ...{ x: 0, y: 0, z: 0 },
    dx: -Math.sin(yaw) * Math.cos(pitch),
    dy: Math.sin(pitch),
    dz: -Math.cos(yaw) * Math.cos(pitch),
  });
}

/** Une balle passe à côté là où une canette toucherait encore (m) */
const SLUG = 0.3;

function shoot(world: World, by: Fighter, emit: Emit): void {
  const { def, power } = by.weapon;
  const sight = lensOf(world, by) ?? sightOf(by);
  const hit = aimed(world, by, sight, def);
  const damage = damageAt(def, hit?.t ?? 0) * heft(def, power);
  const down = hit?.target != null && hitTarget(hit.target, damage, hit.bull);
  world.downs += down ? 1 : 0;
  emit({ type: "shot", by, hit, down });
  tryChain(world, by, sight, hit?.t ?? def.range, emit);
  tryKettle(world, by, sight, hit?.t ?? def.range, emit);
  tryPulley(world, by, sight, hit?.t ?? def.range, emit);
  shootSwitches(world, by, sight, hit?.t ?? def.range, emit);
  shootCameras(world, by, sight, hit?.t ?? def.range, emit);
  hitLenses(world, by, sight, hit?.t ?? def.range, emit, SLUG);
  shootGlass(world, by, sight, hit?.t ?? def.range, emit);
  shootProps(world, by, sight, hit?.t ?? def.range, emit);
  provoke(world, by, sight, hit?.t ?? def.range, emit);
  shootMines(world, sight, hit?.t ?? def.range, emit);
  if (hit && !def.melee) {
    shootCars(world, by, sight, hit.t, damage, emit);
  }
  gush(world, by, emit);
  plant(world, def, sight, hit);
  if (hit?.fighter && hit.zone && !world.mirror) {
    hurt(world, hit.fighter, by, hit.zone, hit.side, damage, emit);
  }
}

/** Un coup armé presque à fond vide l'extincteur, ou fait hurler le micro */
const FULL = 0.95;

export function gush(world: World, by: Fighter, emit: Emit): void {
  const { def, power } = by.weapon;
  if (def.cloud && power >= FULL) {
    puff(world, by, emit);
  }
  if (def.larsen && power >= FULL) {
    larsen(world, by, emit);
  }
}

/** Ce qui blesse sans être une arme en main */
export type Cause = "crush" | "burn" | "cat" | "fall" | null;

/** Blesse quelqu'un. Un bot touché joue sa réaction, un joueur garde la main. */
export function hurt(
  world: World,
  who: Fighter,
  by: Fighter,
  zone: Zone,
  side: Side,
  damage: number,
  emit: Emit,
  cause: Cause = null,
): void {
  const immune = who.safe > 0 || hushed(world) || spares(world.rules, by, who);
  if (!who.alive || immune || world.match?.over) {
    return;
  }
  if (world.twists?.headOnly && zone !== "head" && !cause) {
    return;
  }
  const frail = who.sick ? QUEST.frail : 1;
  const rage = has(by, "force") && who !== by && !cause ? BOOST.force : 1;
  const might = by.strength * balance(who, by);
  const hide = guard(who, by, zone);
  const fall = cause === "fall";
  // (le sol frappe tout le monde pareil)
  const force = fall
    ? damage
    : damage * might * rage * frail * hide * ZONES[zone].damage;
  // (ni le Colosse ni le protégé ne tombent d'un seul coup)
  const lethal =
    world.rules.lethal && !who.giant && !who.vip && cause !== "cat" && !fall;
  const pierced = cause ? null : pierce(world, who, by, zone);
  if (pierced === "helmet") {
    wound(who, by, zone, side, who.health);
    emit({ type: "helmet", who, by });
    return;
  }
  const health =
    lethal || pierced === "kill" ? 0 : who.health - absorb(who, zone, force);
  const stunned =
    pierced === "sleep" || (!cause && health <= 0 && by.weapon.def.stuns);
  if (stunned && drowse(world, who, by, emit)) {
    return;
  }
  const crush = cause === "crush";
  const burn = cause === "burn";
  const dead = wound(who, by, zone, side, health, !burn);
  if (dead) {
    settle(world, who, by, zone, crush);
    bounty(world, who, by, zone);
    who.headless = severs(who, zone, cause);
    world.strain.strip ||= !!world.twists?.disarm && by === world.me;
  }
  const cat = cause === "cat" ? { cat: true } : {};
  emit({
    type: "hurt",
    who,
    by,
    zone,
    side,
    dead,
    crush,
    burn,
    ...cat,
    ...(fall ? { fall } : {}),
  });
  if (!dead && !cause) {
    sting(who, zone, emit);
  }
  if (who.headless) {
    emit({ type: "behead", who, by });
  }
  if (dead) {
    leave(world, who, emit);
  }
}

/** L'arme d'un vaincu reste à terre */
export function leave(world: World, who: Fighter, emit: Emit): void {
  const { pickups, room, turret } = world;
  dismount(turret, who);
  standFrom(world, who, emit);
  // (en infiltration, on n'a que ce qu'on trouve)
  if (who.feral || world.stealth) {
    return;
  }
  const at = drop(who, pickups, room);
  if (at >= 0) {
    emit({ type: "drop", at });
  }
}

/** Son chrono est à zéro : il s'effondre, sans que personne n'y gagne */
function expire(world: World, who: Fighter, emit: Emit): void {
  collapse(who);
  emit({ type: "expire", who });
  leave(world, who, emit);
}

export function collapse(who: Fighter): void {
  lower(who.weapon);
  standUp(who.body.stance);
  Object.assign(who, { health: 0, alive: false, since: 0 });
  Object.assign(who, { gag: null, killer: null, fatal: "leg" });
  who.deaths++;
}

/** Un mutant ou le Colosse encaisse sans broncher */
const unshaken = ({ feral, undead, giant }: Fighter): boolean =>
  giant || (feral && undead === "mutant");

/** Ce que fait un coup, la santé restante étant connue ; vrai s'il est fatal.
 * `shaken` : il secoue celui qui le reçoit ; une brûlure, non */
export function wound(
  who: Fighter,
  by: Fighter,
  zone: Zone,
  side: Side,
  health: number,
  shaken = true,
): boolean {
  who.health = health;
  who.hurtAge = 0;
  who.foe = by === who ? who.foe : by;
  const dead = health <= 0;
  // (un joueur garde son arme tendue, un bot surpris la détend ; pas son élan au corps
  // à corps : sinon le premier touché ne frappe plus)
  if (!who.weapon.def.windup && (dead || (shaken && !who.human))) {
    lower(who.weapon);
  }
  if (shaken && !who.human && who.body.stance.mode !== "vault") {
    // (touché, il lâche son abri ou sa roulade)
    standUp(who.body.stance);
  }
  if (dead && who.body.stance.vault?.up) {
    // (mort, il lâche le rebord)
    standUp(who.body.stance);
  }
  if (dead) {
    who.health = 0;
    who.alive = false;
    who.since = 0;
    who.gag = null;
    who.fatal = zone;
    who.killer = by;
    who.deaths++;
    // (se faire sauter soi-même ne rapporte rien, abattre un allié non plus)
    by.kills += by === who || allied(by, who) ? 0 : 1;
  } else if (
    shaken &&
    !who.human &&
    !unshaken(who) &&
    !steady(who, zone) &&
    !who.gag?.fall
  ) {
    const x = who.body.x - by.body.x;
    const z = who.body.z - by.body.z;
    const gap = Math.hypot(x, z) || 1;
    // (déjà étalé, il finit de se relever)
    if (topples(who, zone)) {
      topple(who);
    } else {
      who.gag = {
        ...{ zone, side, since: 0, length: ZONES[zone].gag },
        ...{ awayX: x / gap, awayZ: z / gap },
      };
    }
  }
  return dead;
}

/** L'endroit le plus loin des adversaires, avec un peu de hasard */
function spawnFor(world: World, who: Fighter): Spot {
  const { room, fighters, rng, rules, drill } = world;
  if (drill) {
    return backTo(drill);
  }
  // (au magot, on revient de son côté : il y a un sac à défendre)
  const spots =
    rules.mode === "heist"
      ? ownSpots(room, who.camp!)
      : escortSpots(world, who);
  let best = room.spawn;
  let most = -Infinity;
  for (const spot of spots) {
    let near = Infinity;
    let taken = 0;
    for (const other of fighters) {
      if (other === who || !other.alive) {
        continue;
      }
      const { x, z } = other.body;
      const gap = Math.hypot(x - spot.x, z - spot.z);
      near = allied(other, who) ? near : Math.min(near, gap);
      // (jamais dans le corps d'un allié : à la même place, rien ne les sépare)
      taken = gap < FIGHT.gap ? 100 : taken;
    }
    const score = Math.min(near, 40) + rng() * 2 - taken;
    if (score > most) {
      most = score;
      best = spot;
    }
  }
  return best;
}

function keepApart(
  fighters: readonly Fighter[],
  targets: readonly Target[],
): void {
  for (let i = 0; i < fighters.length; i++) {
    const a = fighters[i]!;
    for (const target of targets) {
      keepOut(a.body, target);
    }
    for (let j = i + 1; j < fighters.length; j++) {
      const b = fighters[j]!;
      const x = b.body.x - a.body.x;
      const z = b.body.z - a.body.z;
      const gap = Math.hypot(x, z);
      const flat = [a, b].every(({ body: { up } }) => !up || up.y > 0.9);
      const level = flat && Math.abs(a.body.y - b.body.y) < 1.7;
      if (a.alive && b.alive && level && gap < FIGHT.gap && gap > 1e-6) {
        // (celui qu'un autre appareil déplace n'est pas poussé d'ici)
        const push = (FIGHT.gap - gap) / gap;
        const pushA = a.remote ? 0 : b.remote ? push : push / 2;
        const pushB = b.remote ? 0 : a.remote ? push : push / 2;
        a.body.x -= x * pushA;
        a.body.z -= z * pushA;
        b.body.x += x * pushB;
        b.body.z += z * pushB;
      }
    }
  }
}

/** Une cible repousse le joueur, même quand elle avance sur lui */
function keepOut(player: Player, target: Target): void {
  const dx = player.x - target.x;
  const dz = player.z - target.z;
  const gap = Math.hypot(dx, dz);
  const reach = TARGET.body + 0.35;
  const level = Math.abs(player.y - target.y) < TARGET.center;
  if (target.up && level && gap < reach && gap > 1e-6) {
    player.x = target.x + (dx / gap) * reach;
    player.z = target.z + (dz / gap) * reach;
  }
}
