import {
  Color,
  type Material,
  Mesh,
  Object3D,
  Quaternion,
  SkinnedMesh,
  Vector3,
} from "three/webgpu";
import { type Breed, type Undead, breedOf, yokaiOf } from "../sim/cast";
import { boostOf, hidden } from "../sim/boosts";
import { feralGait, gaitOf } from "../sim/gait";
import { FIGHT, Fighter, Gag } from "../sim/fighter";
import { HORDE, groping } from "../sim/horde";
import { crackOf, depthOf, phaseOf } from "../sim/grudge";
import { type Perk, bareOf, dashOf } from "../sim/perks";
import type { Hit } from "../sim/ray";
import type { Block } from "../sim/room";
import { POSTURE } from "../sim/cover";
import { Stance, tumbling } from "../sim/stance";
import type { Hold, WeaponDef } from "../sim/weapon";
import { LEAN, Zone } from "../sim/zones";
import type { Arsenal } from "./arsenal";
import { CharacterView } from "./character-view";
import { disposeTree } from "./dispose";
import { Faceless, faceOf } from "./faceless";
import { BOOST_COLORS } from "./boosts-view";
import { Bowl } from "./bowl";
import { type GaitRun, learnGait } from "./gait-run";
import { LostHead } from "./lost-head";
import { Hook } from "./racks";
import { LongNeck } from "./long-neck";
import { type Severed, sever } from "./severed";
import { Stains } from "./stains";
import { Tresses } from "./tresses";
import { Fingers, type Knack } from "./fingers";
import { Flair } from "./flair";
import { WEAVE, plungeOf } from "../sim/widow";
import { turnOf } from "../sim/surface";

/** Un mort-vivant sort de terre : d'aussi bas (m) */
const BURIED = 1.9;

/** Vitesse des animations qui avancent (m/s), pour que les pieds ne glissent pas */
const PACE: Readonly<Record<string, number>> = {
  ...{ RunAim: 3.2, Sneak: 2.8 },
  ...{ Shamble: 2.3, Lurch: 4.8 },
  // (design/roster/yokai.py)
  ...{ Walk: 1.9, Rush: 5.2, Hop: 2.6 },
  ...{ Waddle: 1.8, Droop: 1.1, Glide: 2.2, Drift: 4.2 },
  Crawl: 4.4,
};
/** Leur démarche (design/roster/morts.py) ; les jambes des zombies : « patte » ou « macabre » (gaits.ts) */
const GAIT: Readonly<Record<Breed, string>> = {
  ...{ zombie: "Shamble", mutant: "Lurch" },
  ...{ personne: "Walk", pepin: "Hop" },
  ...{ glouglou: "Waddle", etirette: "Glide", rancune: "Drift" },
  filandre: "Crawl",
};
/** Son visage effacé, ou sa coupelle vide */
const worn = (who: Fighter): boolean => bareOf(who) || !!who.stunt?.dry;
/** Celle qu'ils prennent, le visage effacé ou la coupelle vide */
const BARE: Partial<Record<Breed, string>> = {
  ...{ personne: "Rush", glouglou: "Droop" },
};
/** Durée de l'animation de rechargement (s), jouée plus vite ici */
const RELOAD = 2.45;
/** Le corps disparaît un peu avant la réapparition (s) */
const VANISH = FIGHT.respawn - 0.25;
/** Froid, pour trancher sur les lanternes */
const MOONLIGHT = new Color("#a9c4ff");
/** Un yōkai de la horde n'attend pas : il part en encre et en papiers (s) */
const INKED = 0.5;

const UP = new Vector3(0, 1, 0);
const SIDE = new Vector3(1, 0, 0);

const TITLE: Record<Zone, string> = {
  ...{ head: "Head", torso: "Torso", arm: "Arm", leg: "Leg", foot: "Foot" },
};

/** Le nom de l'animation de réaction (design/roster/gags.py) */
export const gagClip = ({
  zone,
  side,
  fall,
}: Pick<Gag, "zone" | "side" | "fall">): string =>
  fall
    ? "Stumble"
    : `Hit${TITLE[zone]}${zone === "head" || zone === "torso" ? "" : side}`;

/** À couvert : la posture de la simulation, pour qu'on touche ce qu'on voit */
function coverClip(
  hidden: boolean,
  { hide, peek }: { readonly hide: number; readonly peek: number },
): string {
  if (hidden) {
    return hide < 0.8 ? "Tuck" : hide < 1.3 ? "Duck" : "Aim";
  }
  return peek <= POSTURE.low ? "Low" : peek < 1.5 ? "Crouch" : "Aim";
}

/** L'animation des jambes, et du corps entier hors rechargement */
export function legsClip(
  {
    mode,
    cover,
    hidden,
    stoop,
  }: Pick<Stance, "mode" | "cover" | "hidden"> & { stoop?: boolean },
  grounded: boolean,
  moving: boolean,
): string {
  if (cover !== null) {
    return coverClip(hidden, cover);
  }
  if (!grounded) {
    return "Air";
  }
  if (mode === "slide") {
    return "Slide";
  }
  if (mode === "crouch" || stoop) {
    return moving ? "Sneak" : "Low";
  }
  return moving ? "RunAim" : "Aim";
}

/** Le geste de son atout (design/roster/morts.py) ; elle se ramasse avant sa ruée */
export const stuntClip = (who: Pick<Fighter, "stunt">): string | null => {
  const { stunt } = who;
  if (stunt && stunt.daze !== null) {
    return stunt.perk === "sink"
      ? "Reel"
      : stunt.perk === "web"
        ? "Flop"
        : "Daze";
  }
  if (stunt && stunt.crack !== null) {
    return "Crack";
  }
  if (!stunt || stunt.since === null || dashOf(who) === "go") {
    return null;
  }
  if (stunt.perk === "sink") {
    return phaseOf(who) === "surge" ? "Surge" : "Sob";
  }
  if (stunt.perk === "web") {
    // (elle se balance d'abord jusqu'au-dessus de sa proie)
    return stunt.trick !== "drop"
      ? "Weave"
      : plungeOf(who) === "swing"
        ? null
        : "Plunge";
  }
  return stunt.bow ? "Salut" : (STUNTS[stunt.perk] ?? "Howl");
};
/** Le geste où ses doigts ont un rôle, et depuis quand (s) */
export function knackOf(
  who: Pick<Fighter, "stunt" | "since" | "alive">,
  /** Ce qu'il reste de son coup de griffes (s) */
  swing: number,
): readonly [Knack | null, number] {
  const { stunt, since, alive } = who;
  if (!alive || !stunt) {
    return [null, 0];
  }
  if (since < HORDE.rise) {
    return ["Rise", since];
  }
  if (stunt.daze !== null) {
    return ["Flop", stunt.daze];
  }
  if (stunt.since !== null) {
    return stunt.trick === "drop"
      ? ["Plunge", Math.max(0, stunt.since - WEAVE.drop.swing)]
      : ["Weave", stunt.since];
  }
  return swing > 0 ? ["Claw", CLAW - swing] : [null, 0];
}
/** Tous ses yeux s'ouvrent quand elle attaque, et quand elle a peur */
export const awake = ([knack, t]: readonly [Knack | null, number]): boolean =>
  knack === "Flop" ||
  (knack === "Weave" && t > 0.15 && t < 1.4) ||
  (knack === "Plunge" && t > 0.6 && t < 1.6);
const STUNTS: Partial<Record<Perk, string>> = {
  ...{ acid: "Spit", wipe: "Wipe", leap: "Leap" },
  ...{ spout: "Spout", stretch: "Stretch" },
};

/** Dans la horde, debout, chacun marche et attend à sa façon ; `bare` : sans visage, il accourt */
export const feralClip = (legs: string, breed: Breed, bare = false): string =>
  legs === "RunAim"
    ? bare
      ? (BARE[breed] ?? GAIT[breed])
      : GAIT[breed]
    : legs === "Aim"
      ? "Loom"
      : legs;

/** Deux yōkai gardent leur démarche partout : l'un n'a qu'une jambe, l'autre flotte */
const OWN_WAY: ReadonlySet<Breed> = new Set(["pepin", "rancune"]);

/** Hors de la horde, armé comme un vivant, il ne traîne que les pieds */
export const shuffleClip = (legs: string, breed: Breed | null): string =>
  breed && legs === "RunAim" ? GAIT[breed] : legs;

/** Les animations où il vise : le haut du corps change selon ce qu'il tient */
const AIMING = new Set(["Aim", "RunAim", "Crouch", "Low", "Sneak", "Slide"]);

/** Fin du nom de ces animations (design/roster/gags.py) */
const GRIP: Readonly<Record<Hold, string>> = {
  ...{ one: "One", pair: "", bow: "Bow", sling: "Sling" },
  ...{ rifle: "Rifle", melee: "Melee", throw: "Melee" },
};

/** Durée des autres rechargements (s) */
const RELOADS: Partial<Record<Hold, number>> = {
  ...{ bow: 0.5, sling: 0.25, rifle: 1 },
};
/** Les armes à tendre : le bras tendu à fond */
const STRUNG: Partial<Record<Hold, string>> = { bow: "Pull", sling: "Haul" };
/** Durée du coup porté, ou du lancer (s), et moment où le bras est le plus en arrière */
const SWING = 0.42;
const WOUND = 0.08;
/** Durée du coup de griffes (s) */
const CLAW = 0.62;

/** Un mouvement de tout le corps, joué une fois */
const tumbleClip = ({ mode, side }: Stance): string =>
  mode === "vault" ? "Vault" : side > 0 ? "RollR" : "RollL";

/** L'animation du buste */
export const armsClip = (
  legs: string,
  hidden: boolean,
  weapon: Pick<WeaponDef, "hold">,
): string =>
  hidden
    ? legs === "Tuck"
      ? "Tuck"
      : "Duck"
    : AIMING.has(legs)
      ? `${legs}${GRIP[weapon.hold]}`
      : legs;

/** Un invisible, pour les autres et pour les siens */
export const VEIL = { foe: 0.1, ally: 0.35 } as const;

/** Le bras qui tire la corde */
const PULLING = ["upper_armR", "forearmR", "handR"] as const;

/** Un adversaire à l'écran : suit la simulation et choisit ses animations */
export class FighterView {
  readonly root: Object3D;
  private readonly stains: Stains;
  private readonly wound = new Vector3();
  private readonly aim = new Vector3();
  private readonly before = { x: 0, y: 0, z: 0 };
  /** Sa taille ordinaire : le Colosse la multiplie */
  private readonly size: number;
  /** Écart entre la course et le regard (rad) */
  private stride = 0;
  private kick = 0;
  private shaded = true;
  private gag: Gag | null = null;
  private rolling = false;
  private dead = false;
  private left = false;
  /** Ce qu'il tient, dans une main ou dans les deux */
  private held: WeaponDef | null = null;
  private guns: readonly Hook[] = [];
  private readonly hands: Readonly<Record<"R" | "L", Object3D>>;
  private swing = 0;
  private drawn = 0;
  private pull = "";
  private readonly bones: Record<"spine" | "chest" | "head", Object3D>;
  private readonly arm: readonly Object3D[];
  /** La pose laissée par l'animation, avant ce qu'on y ajoute */
  private readonly rest: ReadonlyMap<Object3D, Quaternion>;
  private readonly turn = new Quaternion();
  private rising = false;
  /** Ce qu'on voit d'un invisible : les siens le devinent mieux */
  veil: number = VEIL.foe;
  private seen = 1;
  /** Son liseré de lune, quand tout s'éteint autour (voir `rimOf`) */
  moonlit = 0;
  /** Sa façon de courir, si ce n'est pas l'ordinaire */
  private readonly gait: GaitRun | null;
  /** La tête d'un mort-vivant se détache ; nulle pour un vivant */
  private readonly severed: Severed | null;
  private readonly lost = new LostHead();
  /** (montrée un instant au départ : la première qui saute ne fait pas saccader) */
  private warm = 3;
  private primed = 3;
  /** Le visage et le mouchoir de Monsieur Personne */
  private readonly faceless: Faceless | null;
  /** La coupelle du kappa ; le cou de Madame Étirette */
  private readonly bowl: Bowl | null;
  /** Les doigts et les yeux de Veuve Filandre ; de combien elle penche avec son mur */
  private readonly fingers: Fingers | null;
  private readonly eyes: Bowl | null;
  private readonly tilt = new Quaternion();
  private readonly neck: LongNeck | null;
  /** Les cheveux de Dame Rancune */
  private readonly hair: Tresses | null;
  /** Son geste de victoire ; nul pour presque tous */
  private readonly flair: Flair | null;
  /** Vrai une seule image : il vient de partir en encre */
  inked = false;
  /** Force du dernier rebond de sa tête (m/s) */
  knock = 0;

  constructor(
    readonly body: CharacterView,
    readonly fighter: Fighter,
    private readonly arsenal: Arsenal,
    private readonly blocks: readonly Block[] = [],
  ) {
    this.root = body.root;
    this.size = body.root.scale.x;
    // (sans les taches : elles suivent les os, que la tête perdue n'a plus)
    const skin = fighter.undead && skinOf(body.root);
    this.hair = Tresses.of(body.root);
    this.stains = new Stains(body.root, this.hair);
    const bone = (name: string) => {
      const found = body.root.getObjectByName(name);
      if (!found) {
        throw new Error(`${fighter.cast}.glb : il manque l'os ${name}`);
      }
      return found;
    };
    this.bones = {
      ...{ spine: bone("spine"), chest: bone("chest"), head: bone("head") },
    };
    this.arm = PULLING.map(bone);
    const gait = fighter.feral ? feralGait(fighter) : gaitOf(fighter);
    this.gait = gait && learnGait(body, gait);
    this.rest = new Map(
      [
        ...[this.bones.spine, this.bones.chest, ...this.arm],
        ...(this.gait?.poise.moved ?? []),
      ].map((part) => [part, new Quaternion()]),
    );
    // (GLTFLoader retire le point de « weapon.L »)
    this.hands = { R: bone("weaponR"), L: bone("weaponL") };
    this.severed = skin && sever(body.root, skin);
    if (this.severed) {
      this.severed.head.frustumCulled = false;
      this.severed.stump.visible = true;
    }
    this.faceless = Faceless.of(body.root);
    this.bowl = Bowl.of(body.root);
    this.fingers = Fingers.of(body.root);
    this.eyes = this.fingers && Bowl.of(body.root, ["Eveil"]);
    this.neck = LongNeck.of(body.root);
    this.flair = fighter.made ? null : Flair.of(fighter.cast, fighter.body);
    this.take(fighter.weapon.def);
    this.keepPose();
    this.remember();
  }

  /** Avant chaque pas de simulation */
  remember(): void {
    const { x, y, z } = this.fighter.body;
    Object.assign(this.before, { x, y, z });
  }

  /** Marque l'endroit touché, donné par la simulation */
  stain({ x, y, z, nx, ny, nz }: Hit): void {
    const { body } = this.fighter;
    const { position } = this.root;
    // (l'image a un peu de retard sur la simulation)
    const { leanX, leanZ } = body.stance;
    this.wound
      .set(x - body.x - leanX * LEAN, y - body.y, z - body.z - leanZ * LEAN)
      .add(position);
    this.stains.add(this.wound, this.aim.set(-nx, -ny, -nz));
  }

  /** La couleur de ses taches ; sans elle, un simple rouge */
  dye(color?: string): void {
    this.stains.dye(color);
  }

  clean(): void {
    this.stains.clear();
  }

  /** Le remet debout, tel qu'il était juste avant de tomber */
  stand(): void {
    // (assez pour que l'animation soit bien en place)
    this.perform(true, 0.5);
  }

  /** Le montre debout ou en train de tomber, quoi qu'en dise la partie */
  perform(alive: boolean, dt: number): void {
    const { fighter } = this;
    const real = fighter.alive;
    fighter.alive = alive;
    this.update(dt, 1, null);
    fighter.alive = real;
    this.root.visible = true;
  }

  fire(): void {
    const { charge, hold } = this.fighter.weapon.def;
    this.kick = charge ? 0.5 : 1;
    if (hold === "melee" || hold === "throw") {
      this.kick = 0;
      this.swing = SWING;
    }
    this.left = this.pair && !this.left;
  }

  /** Un coup de griffes */
  swipe(): void {
    this.swing = this.clawed ? CLAW : SWING;
    this.body.tongue?.lash();
  }

  /** Sa tête perdue : elle roule dans le monde, à côté de lui */
  get head(): Mesh | null {
    return this.severed?.head ?? null;
  }

  /** Où elle est */
  get lostAt(): Vector3 {
    return this.lost.at;
  }

  /** Sa tête saute, à l'opposé de celui qui l'a touchée */
  behead(by: { readonly x: number; readonly z: number }): void {
    const { severed, bones, fighter } = this;
    if (!severed) {
      return;
    }
    const { x, z } = fighter.body;
    const far = Math.hypot(x - by.x, z - by.z);
    const [ax, az] = far > 0.01 ? [(x - by.x) / far, (z - by.z) / far] : [0, 1];
    const { head } = bones;
    head.updateWorldMatrix(true, false);
    const at = this.aim.copy(severed.head.userData["centre"] as Vector3);
    head.localToWorld(at);
    head.getWorldQuaternion(this.turn);
    severed.head.userData["scale"] = head.matrixWorld.getMaxScaleOnAxis();
    this.lost.launch(at.x, at.y, at.z, this.turn, ax, az);
  }

  /** La tête et le cou, selon ce qui lui reste */
  private roll(dt: number): void {
    const { severed, lost, fighter } = this;
    this.knock = 0;
    if (!severed) {
      return;
    }
    const { head } = severed;
    if (this.warm > 0) {
      this.warm--;
      head.visible = true;
      head.scale.setScalar(1e-4);
      head.position.copy(this.root.position);
      return;
    }
    const whole = fighter.alive || !fighter.headless;
    severed.show(whole);
    if (whole) {
      lost.stop();
    }
    this.knock = lost.step(dt, this.blocks);
    head.visible = lost.live;
    if (lost.live) {
      head.position.copy(lost.at);
      head.quaternion.copy(lost.turn);
      head.scale.setScalar((head.userData["scale"] as number) * lost.size);
    }
  }

  /** Cache le corps et sa tête */
  hide(): void {
    this.root.visible = false;
    this.lost.stop();
    if (this.severed) {
      this.severed.head.visible = false;
    }
  }

  /** Ce mort-vivant, s'il a les animations qu'il faut */
  private get undead(): Undead | null {
    const { undead } = this.fighter;
    return undead && this.body.has(GAIT[undead]) ? undead : null;
  }

  /** Dans la horde, avec les animations qu'il faut */
  private get clawed(): boolean {
    const { fighter, body } = this;
    return fighter.feral && body.has(GAIT[breedOf(fighter)]);
  }

  private get pair(): boolean {
    return this.fighter.weapon.def.hold === "pair";
  }

  /** `alpha` : fraction du pas en cours ; `winner` : la partie est finie */
  update(dt: number, alpha: number, winner: boolean | null): void {
    const { fighter, root, before, body, bones } = this;
    const { x, z, yaw, pitch, stance } = fighter.body;
    // (il monte une marche en douceur, comme ses yeux)
    const { feral, alive, since } = fighter;
    const rising = Math.max(0, 1 - since / HORDE.rise);
    // (elle s'enfonce dans son encre, et en ressort)
    const buried = feral && alive ? Math.max(rising, depthOf(fighter)) : 0;
    const y = fighter.body.y - fighter.body.eyeLag - buried * BURIED;
    const jump = Math.hypot(x - before.x, z - before.z) > 1.5;
    const k = jump ? 1 : alpha;
    root.position.set(
      before.x + (x - before.x) * k + stance.leanX * LEAN,
      buried > 0 ? y : before.y + (y - before.y) * k,
      before.z + (z - before.z) * k + stance.leanZ * LEAN,
    );
    // (le mélangeur n'écrit que ce qui change : on lui rend sa pose)
    this.rest.forEach((pose, bone) => bone.quaternion.copy(pose));
    this.neck?.release();
    const upright = this.choose(dt, winner);
    body.update(dt);
    this.keepPose();
    this.roll(dt);

    root.rotation.set(0, yaw + Math.PI + this.stride, 0);
    if (this.fingers) {
      this.cling(dt);
    }
    root.scale.setScalar(this.size * (fighter.body.grown ?? 1));
    this.stains.emerge(buried > 0 ? fighter.body.y : null);
    this.kick *= Math.exp(-14 * dt);
    if (upright) {
      const half = this.turn.setFromAxisAngle(UP, -this.stride / 2);
      bones.spine.quaternion.premultiply(half);
      bones.chest.quaternion.premultiply(half);
      const lean = -pitch * 0.85 - this.kick * 0.16;
      bones.chest.quaternion.premultiply(
        this.turn.setFromAxisAngle(SIDE, lean),
      );
    }
    this.gait?.poise.update(dt, upright && this.striding);
    this.arms(dt, upright);
    this.charm(dt);
    // Clignote pendant sa protection
    const blink = fighter.safe > 0 && Math.floor(fighter.safe * 14) % 2 === 0;
    // (vainqueur, ce qui bouge sur lui suit son geste, et non la partie)
    const flair = winner && this.flair?.playing ? this.flair : null;
    const who = flair?.who ?? fighter;
    this.faceless?.show(flair?.face ?? faceOf(fighter));
    const { stunt } = who;
    this.bowl?.show(stunt?.perk === "sink" ? crackOf(who) : !!stunt?.dry);
    this.neck?.update(flair?.who ?? fighter, root, k);
    this.hair?.update(dt, who, root, flair?.lift);
    if (flair?.lash) {
      body.tongue?.lash();
    }
    if (this.fingers) {
      const knack = knackOf(who, this.swing);
      this.eyes?.show(awake(knack));
      root.updateMatrixWorld(true);
      const folded = !fighter.feral && !(winner && alive);
      this.fingers.update(dt, ...knack, folded);
    }
    const ink = fighter.feral && yokaiOf(fighter) !== null;
    const stays =
      fighter.alive || fighter.asleep || fighter.since < (ink ? INKED : VANISH);
    this.inked = ink && !stays && this.whole;
    this.whole = stays;
    root.visible = !blink && stays && !(alive && phaseOf(fighter) === "under");
  }
  private whole = false;

  /** Elle se tient droite sur son mur, et passe de l'un à l'autre sans à-coup */
  private cling(dt: number): void {
    const { root, tilt, turn, fighter } = this;
    turn.set(...turnOf(fighter.body.up ?? UP));
    const fast = plungeOf(fighter) || fighter.stunt?.daze != null ? 9 : 13;
    tilt.slerp(turn, 1 - Math.exp(-fast * dt));
    root.quaternion.premultiply(tilt);
  }

  /** Un de ses ongles vient de se planter */
  get tapped(): boolean {
    return !!this.fingers?.tapped;
  }

  /** Son bonus se voit sur lui : une lueur, ou presque plus rien */
  private charm(dt: number): void {
    const { fighter, stains } = this;
    const kind = boostOf(fighter);
    const { glow } = stains;
    if (kind && kind !== "ghost") {
      const beat = 0.75 + 0.35 * Math.sin(fighter.boosted * 9);
      glow.set(BOOST_COLORS[kind]).multiplyScalar(beat);
    } else {
      glow.copy(MOONLIGHT).multiplyScalar(this.moonlit);
    }
    // (dessiné un instant ainsi au départ : le premier invisible ne fait pas saccader)
    const goal = hidden(fighter) ? this.veil : kind === "ghost" ? 0.6 : 1;
    const step = this.seen + (goal - this.seen) * (1 - Math.exp(-9 * dt));
    this.seen = Math.abs(goal - step) < 0.01 ? goal : step;
    stains.fade(this.primed > 0 ? 0.99 : this.seen);
    this.primed = Math.max(0, this.primed - 1);
    if (this.seen < 0.5) {
      this.guns.forEach((gun) => (gun.visible = false));
    }
  }

  /** Ce qu'il a en main, et le bras qui tend l'arc ou le lance-pierre */
  private arms(dt: number, upright: boolean): void {
    const { body } = this;
    const { sick, feral, headless, weapon } = this.fighter;
    const { def, drawn, ammo } = weapon;
    this.take(def);
    this.drawn += (drawn - this.drawn) * (1 - Math.exp(-25 * dt));
    for (const gun of this.guns) {
      // (lancée, la bombe n'est plus dans sa main ; sans tête, il lâche tout)
      gun.visible =
        !(sick || feral || headless) && (def.hold !== "throw" || ammo > 0);
      // La corde : 1 au repos, 0 tendue à fond
      if (gun.morphTargetInfluences) {
        gun.morphTargetInfluences[0] = 1 - this.drawn;
      }
    }
    const pull = STRUNG[def.hold];
    if ((pull || def.windup) && upright && this.drawn > 0.01) {
      const pose = pull
        ? body.pose(`${this.pull}${pull}`)
        : body.pose("Swing", WOUND);
      this.arm.forEach((bone) => {
        const goal = pose.get(bone.name);
        if (goal) {
          bone.quaternion.slerp(goal, this.drawn);
        }
      });
    }
  }

  /** Change d'arme : l'arc et le lance-pierre se tiennent de la main gauche */
  private take(def: WeaponDef): void {
    if (def === this.held) {
      return;
    }
    this.held = def;
    this.guns.forEach((gun) => this.arsenal.racks.drop(gun));
    const { hold, id } = def;
    const sides =
      hold === "pair"
        ? (["R", "L"] as const)
        : ([STRUNG[hold] ? "L" : "R"] as const);
    this.guns = sides.map((side) => {
      const gun = this.arsenal.hang(id);
      gun.quaternion.set(0, Math.SQRT1_2, Math.SQRT1_2, 0);
      gun.castShadow = this.shaded;
      this.hands[side].add(gun);
      return gun;
    });
  }

  get skull(): Object3D {
    return this.bones.head;
  }

  /** Un double de son corps, à sa vraie taille (il a pu être montré minuscule) */
  double(): CharacterView {
    const body = this.body.copy();
    body.root.scale.setScalar(this.size);
    return body;
  }

  headAt(out: Vector3): Vector3 {
    return this.bones.head.getWorldPosition(out);
  }

  /** Bout du revolver qui vient de tirer */
  muzzleAt(out: Vector3): Vector3 {
    const { yaw, pitch, stance, grown = 1 } = this.fighter.body;
    const side = (!this.pair ? 0 : this.left ? -0.12 : 0.12) * grown;
    const ahead = 0.95 * grown;
    const { x, y, z } = this.root.position;
    return out.set(
      x + Math.cos(yaw) * side - Math.sin(yaw) * ahead,
      y + (1.38 - stance.drop * 0.85 + Math.sin(pitch) * 0.7) * grown,
      z - Math.sin(yaw) * side - Math.cos(yaw) * ahead,
    );
  }

  /** Au loin, son ombre ne se voit pas et coûterait autant que lui */
  shade(near: boolean): void {
    const on = near && this.seen > 0.5;
    if (on !== this.shaded) {
      this.shaded = on;
      this.root.traverse((object) => {
        object.castShadow =
          on && (object instanceof Mesh || object instanceof Hook);
      });
      if (this.severed) {
        this.severed.head.castShadow = on;
      }
    }
  }

  dispose(): void {
    if (this.severed) {
      disposeTree(this.severed.head);
    }
    this.body.dispose();
  }

  /** Il en est à ce geste-là */
  private stunt: string | null = null;
  /** Il court à sa façon, l'arme en main */
  private striding = false;

  /** Vrai si le buste suit le regard */
  private choose(dt: number, winner: boolean | null): boolean {
    const { fighter, body } = this;
    const { alive, gag, weapon } = fighter;
    if (groping(fighter)) {
      this.stride = 0;
      this.gag = null;
      const gait = fighter.undead && GAIT[fighter.undead];
      if (gait && body.has("Grope")) {
        body.gesture("Grope", gait, 1, 0.8);
      } else {
        body.play("Sneak", "Aim", 0.5);
      }
      return false;
    }
    if (!alive) {
      if (!this.dead) {
        this.dead = true;
        body.act(`Die${TITLE[fighter.fatal]}`);
      }
      this.gag = null;
      this.stride = 0;
      return false;
    }
    this.dead = false;
    const rising = this.clawed && fighter.since < HORDE.rise;
    if (rising) {
      if (!this.rising) {
        body.act("Rise");
      }
      this.rising = true;
      this.stride = 0;
      return false;
    }
    this.rising = false;
    if (gag) {
      this.rolling = false;
      this.stunt = null;
      if (gag !== this.gag) {
        this.gag = gag;
        body.act(gagClip(gag));
      }
      this.stride *= Math.exp(-20 * dt);
      return false;
    }
    this.gag = null;
    const stunt = this.clawed && winner === null ? stuntClip(fighter) : null;
    if (stunt && body.has(stunt)) {
      if (this.stunt !== stunt) {
        body.act(stunt);
      }
      this.stunt = stunt;
      // (mordre en plein bond ne donne pas un coup de plus à l'arrivée)
      this.swing = 0;
      this.stride *= Math.exp(-20 * dt);
      return false;
    }
    this.stunt = null;
    if (winner !== null) {
      this.stride = 0;
      const step = winner && this.flair?.step(dt);
      if (step === "start") {
        body.act(this.flair!.clip);
      } else if (step !== "on") {
        body.play(winner ? "Dance" : "Idle");
      }
      return false;
    }
    const { vx, vz, yaw, grounded, stance } = fighter.body;
    if (tumbling(stance)) {
      if (!this.rolling) {
        this.rolling = true;
        body.act(tumbleClip(stance));
      }
      this.stride *= Math.exp(-20 * dt);
      return false;
    }
    this.rolling = false;
    const speed = Math.hypot(vx, vz);
    const moving = speed > 0.4;
    const { clawed } = this;
    const stood = legsClip(stance, grounded, moving);
    // (seuls les créés : les six de la villa ont leur allure de toujours)
    const breed = breedOf(fighter);
    const dead = fighter.made
      ? this.undead
      : OWN_WAY.has(breed) && body.has(GAIT[breed])
        ? breed
        : null;
    const usual = clawed
      ? feralClip(stood, breed, worn(fighter))
      : shuffleClip(stood, dead);
    const own = stood === "RunAim" ? this.gait : null;
    const legs = own?.name ?? usual;
    this.striding = own !== null && !clawed;
    this.pull = AIMING.has(stood) && !clawed ? stood : "Aim";
    const stride = own?.pace ?? PACE[legs];
    let goal = 0;
    let pace = 1;
    if (moving) {
      goal = wrap(Math.atan2(-vx, -vz) - yaw);
      pace = stride ? speed / stride : 1;
      // Vers l'arrière : la course se joue à l'envers
      if (Math.abs(goal) > 1.75) {
        goal = wrap(goal + Math.PI);
        pace = stride ? -pace : 1;
      }
    }
    this.stride += (goal - this.stride) * (1 - Math.exp(-12 * dt));
    const { hidden } = stance;
    const { hold } = weapon.def;
    this.swing -= dt;
    if (this.swing > 0) {
      body.gesture(clawed ? "Claw" : "Swing", legs, 1, pace);
    } else if (clawed) {
      body.play(legs, usual, pace);
    } else if (weapon.reloading > 0 && hold !== "melee" && hold !== "throw") {
      const length = RELOADS[hold];
      const name = length ? `Reload${GRIP[hold]}` : "Reload";
      body.gesture(name, legs, (length ?? RELOAD) / weapon.def.reload, pace);
    } else {
      const arms = armsClip(stood, hidden, weapon.def);
      body.play(legs, arms, pace, hidden ? 1 : pace);
    }
    return !hidden;
  }

  private keepPose(): void {
    this.rest.forEach((pose, bone) => pose.copy(bone.quaternion));
  }
}

/** La peinture du corps, telle que chargée */
function skinOf(root: Object3D): Material | null {
  let found: Material | null = null;
  root.traverse((object) => {
    if (object instanceof SkinnedMesh) {
      found ??= object.material as Material;
    }
  });
  return found;
}

const wrap = (angle: number) =>
  angle - Math.PI * 2 * Math.round(angle / (Math.PI * 2));
