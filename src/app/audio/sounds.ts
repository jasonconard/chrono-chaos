import { DEFAULTS } from "../game/settings";
import { Loudness, mix } from "./mix";
import type { CastId } from "../sim/cast";
import type { Zone } from "../sim/zones";
import type { Block } from "../sim/room";
import { Ambience } from "./ambience-player";
import type { Scenery } from "./ambience";
import { GUARD_CLIPS, type GuardLine, type Watchman } from "./guards-bank";
import { STEPS, type Tread } from "./steps-bank";
import { SCENERY } from "./scenery";
import { CryPace } from "./cry-pace";
import {
  BREATHS,
  CARS,
  Clip,
  DENTS,
  EFFECTS,
  GUNS,
  PUFFS,
  RELOAD,
  WHIZZES,
  GROANS,
} from "./bank";
import { voiceOf } from "./voices";
import { type GroanKind, type Throat, groanOf } from "./groans";
import { REACTION_SOUNDS, type ReactionSound } from "./reaction-sounds";
import { STEALTH_SOUNDS, type StealthSound } from "./stealth-sounds";
import { type Part, WORKS_SOUNDS, type WorksSound } from "./works-sounds";

/** Un numéro au hasard sous `count`, différent du dernier */
export function other(
  count: number,
  last: number,
  random: () => number,
): number {
  if (last < 0 || count < 2) {
    return Math.floor(random() * count);
  }
  const next = Math.floor(random() * (count - 1));
  return next < last ? next : next + 1;
}

interface Shout {
  index: number;
  source: AudioBufferSourceNode | null;
}

/** Le bruit d'une arme qui tire ou qui frappe */
export type Report =
  | "loose"
  | "snap"
  | "shot"
  | ("flintlock" | "musket" | "blunderbuss")
  | ("pump" | "sawed" | "nine" | "burst" | "assault" | "sniper" | "steam")
  | "zap"
  | "spell"
  | "squirt"
  | "twang"
  | "blow"
  | "hush"
  | "whoosh"
  | "thump"
  | "smash"
  | "swoop"
  | "blast"
  | "rack"
  | "thunk"
  | "rocket"
  | "clack"
  | "ray"
  | "spit"
  | "tap"
  | "plop";

type Simple =
  | "reload"
  | "knock"
  | "bull"
  | "down"
  | "jump"
  | "land"
  | "slide"
  | "cover"
  | "roll"
  | "tick"
  | "tic"
  | "tac"
  | "point"
  | "hurt"
  | "die"
  | "pop"
  | "pick"
  | "heal"
  | "armor"
  | "boost"
  | "faded"
  | "splash"
  | "wade"
  | "plouf"
  | "drown"
  | "whiz"
  | "crash"
  | ("dent" | "vapour" | "kindle" | "wreck" | "scrap" | "embers")
  | "glass"
  | "chain"
  | "over"
  | "draw"
  | "taut"
  | "stick"
  | "nock"
  | "stretch"
  | "bounce"
  | "skull"
  | "bubble"
  | "sizzle"
  | "flame"
  | "fizz"
  | "beep"
  | "shell"
  | "swap"
  | "door"
  | "thunder"
  | "growl"
  | "roar"
  | "geyser"
  | "larsen"
  | "squeak"
  | "winch"
  | "coins"
  | "stomp"
  | "rise"
  | "referee"
  | Report;

type Made = WorksSound | ReactionSound | StealthSound;
/** Les sons faits de quelques bruits, sans fichier */
const MADE: Readonly<Record<Made, readonly Part[]>> = {
  ...WORKS_SOUNDS,
  ...REACTION_SOUNDS,
  ...STEALTH_SOUNDS,
};

/** Force de chaque voix de mort-vivant : on doit les entendre venir sous les tirs */
const GROAN: Readonly<Record<GroanKind, number>> = {
  ...{ rale: 0.5, gag: 0.5, cri: 0.65 },
  ...{ sanglot: 0.65, masque: 0.7, chute: 0.75 },
};

/** Force de chaque parole de garde : on en entend venir un avant de le voir */
const GUARD: Readonly<Record<GuardLine, number>> = {
  ...{ doubt: 0.8, seek: 0.8, spotted: 0.9, relief: 0.65, radio: 0.85 },
  ...{ snore: 0.6, wake: 0.75, round: 0.5 },
};
const KEYS = 0.3;

export type SoundName = Simple | Made | `gag-${Zone}` | `fall-${Zone}`;

/** Trois pas dans l'eau : leur hauteur, et le retard des gouttes (s) */
const WADES = [
  [1, 0.05],
  [1.2, 0.035],
  [0.84, 0.07],
] as const;

interface Panting {
  readonly source: AudioBufferSourceNode;
  readonly gain: GainNode;
}

/** Le bourdonnement d'un téléporteur, tant qu'on en est tout près */
interface Humming {
  readonly notes: readonly OscillatorNode[];
  readonly gain: GainNode;
  readonly side: StereoPannerNode;
  level: number;
  pan: number;
}

/** Une quinte un peu fausse, qui bat doucement (Hz) */
const HUM = [146, 219.6, 293.2] as const;
/** Très discret, même dessus */
const HUM_LOUD = 0.05;

interface Noise {
  length: number;
  frequency: number;
  volume: number;
  q?: number;
  type?: BiquadFilterType;
  delay?: number;
}

/**
 * Les cris, le tir, l'explosion et le coup sur la tête viennent de bank.mp3 ; les autres sons sont
 * fabriqués ici : du bruit filtré et des notes. Le navigateur n'autorise le son
 * qu'après un premier appui.
 */
export class Sounds {
  private readonly context = new AudioContext({ latencyHint: "interactive" });
  private readonly out = this.context.createGain();
  /** Tirs et bruits d'un côté, cris de l'autre : chacun son volume */
  private readonly effects = this.context.createGain();
  private readonly cries = this.context.createGain();
  private readonly air = this.context.createGain();
  private ambience: Ambience | null = null;
  private readonly hiss: AudioBuffer;
  private readonly abort = new AbortController();
  private bank: AudioBuffer | null = null;
  /** Les pas (steps-bank.ts), et la prise du dernier : jamais deux fois la même de suite */
  private soles: AudioBuffer | null = null;
  private lastSole = 0;
  /** Les voix de la sécurité, dans l'infiltration seulement */
  private duty: AudioBuffer | null = null;
  private lastKeys = -1;
  /** Le dernier cri de chacun, par numéro de combattant */
  private readonly shouts = new Map<number, Shout>();
  private readonly pace = new CryPace();
  /** Le souffle court du joueur, et sa force (0 à 1) */
  private panting: Panting | null = null;
  private effort = 0;
  private humming: Humming | null = null;
  private lastWhiz = -1;
  private lastDent = -1;
  private lastPuff = -1;
  /** Le dernier coup de poudre noire était le second de ses deux sons */
  private lent = true;
  private lastWade = -1;
  private quiet = false;
  /** Sortie du son en cours de fabrication */
  private bus: AudioNode = this.effects;
  private readonly loading: Promise<void>;

  constructor() {
    const { context, out } = this;
    this.effects.connect(out);
    this.cries.connect(out);
    this.air.connect(out);
    this.level(DEFAULTS);
    // (évite la saturation quand plusieurs tirs se superposent)
    out
      .connect(context.createDynamicsCompressor())
      .connect(context.destination);
    this.hiss = context.createBuffer(1, context.sampleRate, context.sampleRate);
    const data = this.hiss.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    for (const type of ["pointerdown", "pointerup", "keydown"]) {
      window.addEventListener(type, () => this.wake(), {
        signal: this.abort.signal,
      });
    }
    this.wake();
    this.loading = this.load().catch((error: unknown) => console.warn(error));
  }

  level(loudness: Loudness): void {
    const { master, effects, cries, ambience } = mix(loudness);
    this.out.gain.value = master;
    this.effects.gain.value = effects;
    this.cries.gain.value = cries;
    this.air.gain.value = ambience;
  }

  /** Les alentours s'animent : à faire avancer à chaque image */
  live(blocks: readonly Block[], scenery: Scenery = SCENERY.town): Ambience {
    this.ambience ??= new Ambience(this.context, this.air, blocks, scenery);
    return this.ambience;
  }

  /** Les alentours ont changé : ceux d'avant se taisent */
  quit(): void {
    this.ambience?.dispose();
    this.ambience = null;
  }

  /** Un tir, un cri puis les portes du saloon, pour juger des volumes */
  async sample(cast: CastId): Promise<void> {
    const air = this.live([]);
    await Promise.all([this.loading, air.loading]);
    this.play("shot");
    const { hit, pitch, groans } = voiceOf(cast);
    setTimeout(() => this.say(hit[0]!, pitch, false, groans), 450);
    setTimeout(() => air.play({ name: "doors", volume: 1, pan: 0 }), 1300);
  }

  /** En pause, les sons en cours s'arrêtent là et reprendront */
  mute(on: boolean): void {
    this.quiet = on;
    if (on) {
      void this.context.suspend();
    } else {
      this.wake();
    }
  }

  /** `pan` : -1 à gauche, 1 à droite */
  play(name: SoundName, volume = 1, pan = 0): void {
    if (!this.route(volume, pan)) {
      return;
    }
    const [kind, zone] = name.split("-") as [string, Zone | undefined];
    if (kind === "gag" && zone) {
      this.gag(zone);
    } else if (kind === "fall" && zone) {
      this.fall(zone);
    } else if (name in MADE) {
      MADE[name as Made].forEach((part) => this.make(part));
    } else {
      this[name as Simple]();
    }
  }

  /**
   * Un cri au hasard de cette voix, s'il est temps d'en entendre un ; il coupe le
   * précédent de la même personne. `mine` : le joueur tire ou est touché.
   */
  cry(
    who: number,
    cast: CastId,
    { dead, mine }: { dead: boolean; mine: boolean },
    volume = 1,
    pan = 0,
  ): void {
    const { currentTime } = this.context;
    if (
      !this.route(volume, pan, this.cries) ||
      !this.pace.allows(currentTime, who, { dead, mine })
    ) {
      return;
    }
    const voice = voiceOf(cast);
    const clips = voice[dead ? "fall" : "hit"];
    const last = this.shouts.get(who);
    last?.source?.stop();
    const index = other(clips.length, last?.index ?? -1, Math.random);
    const [at, length] = clips[index]!;
    const source = this.utter([at, length], voice.pitch, dead, voice.groans);
    this.shouts.set(who, { index, source });
  }

  /** Ce cri-là, tout de suite, comme en partie ; il coupe le précédent */
  say(clip: Clip, pitch: number, dead: boolean, groans = false): void {
    if (this.route(1, 0, this.cries)) {
      this.shouts.get(0)?.source?.stop();
      const source = this.utter(clip, pitch, dead, groans);
      this.shouts.set(0, { index: 0, source });
    }
  }

  /** Le joueur à bout respire fort, en boucle. `effort` : de 0, rien, à 1 */
  breathe(cast: CastId, effort: number): void {
    const { bank, context } = this;
    if (effort === this.effort || !bank || context.state !== "running") {
      return;
    }
    this.effort = effort;
    const now = context.currentTime;
    if (effort > 0 && !this.panting) {
      const [at, length] = BREATHS[voiceOf(cast).breath];
      const source = context.createBufferSource();
      const gain = context.createGain();
      Object.assign(source, { buffer: bank, loop: true });
      Object.assign(source, { loopStart: at, loopEnd: at + length });
      gain.gain.value = 0;
      source.connect(gain).connect(this.cries);
      source.start(now, at);
      this.panting = { source, gain };
    }
    this.panting?.gain.gain.setTargetAtTime(effort * 0.28, now, 0.25);
    if (effort === 0) {
      this.panting?.source.stop(now + 1.5);
      this.panting = null;
    }
  }

  /** Un téléporteur allumé, tout près. `level` : de 0, rien, à 1 */
  hum(level: number, pan: number): void {
    const { context, humming } = this;
    const known = humming ?? { level: 0, pan };
    const same = level === known.level && pan === known.pan;
    if (same || context.state !== "running") {
      return;
    }
    const now = context.currentTime;
    const { notes, gain, side } = (this.humming ??= this.drone());
    gain.gain.setTargetAtTime(level * HUM_LOUD, now, 0.15);
    side.pan.setTargetAtTime(pan, now, 0.1);
    Object.assign(this.humming, { level, pan });
    if (level === 0) {
      notes.forEach((note) => note.stop(now + 1));
      this.humming = null;
    }
  }

  /** La voix d'un mort-vivant (groans.ts) ; elle coupe la précédente du même */
  groan(who: number, throat: Throat, kind: GroanKind, volume = 1, pan = 0) {
    if (!this.route(volume, pan, this.cries)) {
      return;
    }
    this.shouts.get(who)?.source?.stop();
    const source = this.clip(groanOf(throat, kind), GROAN[kind]);
    this.shouts.set(who, { index: -1, source });
  }

  /** L'infiltration commence : va chercher les voix des gardes */
  enlist(): void {
    if (!this.duty) {
      this.read("guards.mp3")
        .then((duty) => (this.duty = duty))
        .catch((error: unknown) => console.warn(error));
    }
  }

  /** Un garde parle ; il coupe ce qu'il disait. Nul : il se tait */
  guard(
    who: number,
    cast: Watchman,
    line: GuardLine | null,
    volume = 1,
    pan = 0,
  ): void {
    this.shouts.get(who)?.source?.stop();
    this.shouts.delete(who);
    if (line && this.duty && this.route(volume, pan, this.cries)) {
      const clip = GUARD_CLIPS[cast][line];
      const source = this.clip(clip, GUARD[line], 0, 1, this.duty);
      this.shouts.set(who, { index: -1, source });
    }
  }

  /** Ses clés sautent à sa ceinture */
  keys(cast: Watchman, volume: number, pan: number): void {
    if (this.duty && this.route(volume, pan)) {
      const { keys1, keys2, keys3 } = GUARD_CLIPS[cast];
      const takes = [keys1, keys2, keys3];
      this.lastKeys = other(takes.length, this.lastKeys, Math.random);
      const rate = 0.95 + Math.random() * 0.1;
      this.clip(takes[this.lastKeys]!, KEYS, 0, rate, this.duty);
    }
  }

  /** Les ongles de Veuve Filandre ; ils ne coupent pas sa voix */
  nails(volume: number, pan: number): void {
    if (this.route(volume, pan)) {
      const { pas1, pas2, pas3 } = GROANS.filandre;
      const takes = [pas1, pas2, pas3];
      this.nail = other(takes.length, this.nail, Math.random);
      this.clip(takes[this.nail]!, 0.5);
    }
  }
  private nail = -1;

  /** Un pied posé ; `rate` : plus grave pour un colosse, plus vif pour un petit */
  tread(kind: Tread, volume: number, pan: number, rate = 1): void {
    const { soles, context } = this;
    if (!soles || !this.route(volume, pan)) {
      return;
    }
    const { at, length } = STEPS[kind];
    const skip = 1 + Math.floor(Math.random() * (at.length - 1));
    this.lastSole = (this.lastSole + skip) % at.length;
    const source = context.createBufferSource();
    source.buffer = soles;
    source.playbackRate.value = rate * (0.94 + Math.random() * 0.12);
    source.connect(this.bus);
    source.start(context.currentTime, at[this.lastSole], length);
  }

  dispose(): void {
    this.abort.abort();
    this.ambience?.dispose();
    void this.context.close();
  }

  private drone(): Humming {
    const { context } = this;
    const gain = context.createGain();
    const side = context.createStereoPanner();
    gain.gain.value = 0;
    gain.connect(side).connect(this.effects);
    const notes = HUM.map((frequency) => {
      const note = context.createOscillator();
      note.type = "triangle";
      note.frequency.value = frequency;
      note.connect(gain);
      note.start();
      return note;
    });
    return { notes, gain, side, level: 0, pan: 0 };
  }

  private async read(name: string): Promise<AudioBuffer> {
    const answer = await fetch(`assets/sounds/${name}`);
    if (!answer.ok) {
      throw new Error(`${name} : ${answer.status}`);
    }
    return this.context.decodeAudioData(await answer.arrayBuffer());
  }

  private async load(): Promise<void> {
    [this.bank, this.soles] = await Promise.all([
      this.read("bank.mp3"),
      this.read("steps.mp3"),
    ]);
  }

  private utter(
    [at, length]: Clip,
    ...[pitch, dead, groans]: [pitch: number, dead: boolean, groans: boolean]
  ) {
    if (groans) {
      // (il s'éteint : plus grave, donc plus lent)
      const rate = pitch * (dead ? 0.85 : 1);
      return this.clip([at, length], dead ? 0.45 : 0.5, 0, rate);
    }
    const short: Clip = [at, Math.min(length, dead ? 1.1 : 0.55)];
    return this.clip(short, dead ? 0.42 : 0.32, 0, pitch);
  }

  private clip(
    [at, length]: Clip,
    volume: number,
    delay = 0,
    rate = 1,
    bank = this.bank,
  ): AudioBufferSourceNode | null {
    const { context } = this;
    if (!bank) {
      return null;
    }
    const source = context.createBufferSource();
    const gain = context.createGain();
    source.buffer = bank;
    source.playbackRate.value = rate;
    const start = context.currentTime + delay;
    const end = start + length / rate;
    gain.gain.setValueAtTime(volume, start);
    // (un son raccourci s'éteint au lieu d'être tranché)
    gain.gain.setValueAtTime(volume, end - Math.min(0.12, length / 3));
    gain.gain.linearRampToValueAtTime(0, end);
    source.connect(gain).connect(this.bus);
    source.start(start, at, length);
    return source;
  }

  /** Prépare la sortie du prochain son ; faux s'il ne s'entendrait pas */
  private route(volume: number, pan: number, out = this.effects): boolean {
    const { context } = this;
    if (context.state !== "running" || volume < 0.02) {
      return false;
    }
    this.bus = out;
    if (volume !== 1 || pan !== 0) {
      const gain = context.createGain();
      const side = context.createStereoPanner();
      gain.gain.value = volume;
      side.pan.value = Math.min(1, Math.max(-1, pan));
      gain.connect(side).connect(out);
      this.bus = gain;
    }
    return true;
  }

  private wake(): void {
    if (!this.quiet && this.context.state === "suspended") {
      this.context.resume().catch(() => undefined);
    }
  }

  private shot(): void {
    // (jamais tout à fait le même)
    this.clip(EFFECTS.shot, 1.2, 0, 0.95 + Math.random() * 0.1);
  }

  /** Un coup de feu enregistré : presque la même hauteur à chaque fois */
  private bang(gun: keyof typeof GUNS, volume: number, pitch = 1): void {
    this.clip(GUNS[gun], volume, 0, pitch * (0.96 + Math.random() * 0.08));
  }

  /** La poudre noire : son propre coup, puis celui d'un fusil moderne, en plus grave */
  private powder(
    own: keyof typeof GUNS,
    lent: keyof typeof GUNS,
    pitch: number,
    volume: number,
  ): void {
    this.lent = !this.lent;
    if (this.lent) {
      this.bang(lent, volume, pitch);
    } else {
      this.bang(own, volume);
    }
  }

  private flintlock(): void {
    this.powder("flintlock", "sawed", 0.82, 1.3);
  }

  private musket(): void {
    this.powder("musket", "pump", 0.75, 1.5);
  }

  private blunderbuss(): void {
    this.powder("blunderbuss", "sawed", 0.66, 1.5);
  }

  private pump(): void {
    this.bang("pump", 1.4);
  }

  private sawed(): void {
    this.bang("sawed", 1.5);
  }

  private nine(): void {
    this.bang("nine", 1.05);
  }

  /** Les automatiques, plus bas : il en part dix par seconde */
  private burst(): void {
    this.bang("burst", 0.8);
  }

  private assault(): void {
    this.bang("assault", 0.95);
  }

  private sniper(): void {
    this.bang("sniper", 1.5);
  }

  /** Le fusil à vapeur : jamais deux fois la même bouffée de suite */
  private steam(): void {
    this.lastPuff = other(PUFFS.length, this.lastPuff, Math.random);
    this.clip(PUFFS[this.lastPuff]!, 1.3, 0, 0.96 + Math.random() * 0.08);
  }

  private zap(): void {
    const pitch = 0.95 + Math.random() * 0.1;
    this.tone(1900 * pitch, 180, 0.17, 0.3);
    this.tone(950 * pitch, 90, 0.2, 0.25);
    this.noise({ length: 0.05, frequency: 5000, volume: 0.15 });
  }

  /** Le fusil cafteur : un claquement, puis le rayon qui chante le temps de s'éteindre */
  private ray(): void {
    const pitch = 0.97 + Math.random() * 0.06;
    this.click(0, 2400, 0.9);
    this.tone(2600 * pitch, 240, 0.16, 0.4);
    this.tone(180, 46, 0.32, 0.9);
    this.noise({ length: 0.12, frequency: 5200, volume: 0.35 });
    this.warble(980 * pitch, 610 * pitch, 0.55, 0.2, 0.04, 31, 0.05);
    this.warble(1475 * pitch, 905 * pitch, 0.5, 0.09, 0.05, 23, 0.04);
  }

  /** Le postillonneur : une bouche molle qui recrache un noyau */
  private spit(): void {
    const pitch = 0.92 + Math.random() * 0.16;
    this.tone(170 * pitch, 620 * pitch, 0.07, 0.75);
    this.warble(640 * pitch, 260 * pitch, 0.15, 0.3, 0.06, 40, 0.24);
    this.noise({ length: 0.09, frequency: 1500, volume: 0.5 });
    this.click(0.02, 900, 0.7);
  }

  /** Un coup de micro : l'air, le tapotement dans la sono, et un filet de larsen */
  private tap(): void {
    const pitch = 0.9 + Math.random() * 0.2;
    this.whoosh();
    this.tone(150, 60, 0.14, 0.7, 0.05);
    this.click(0.05, 700, 0.8);
    this.warble(1750 * pitch, 2350 * pitch, 0.22, 0.13, 0.06, 30, 0.02);
  }

  /** Armé à fond, la sono hurle */
  private larsen(): void {
    this.tone(120, 44, 0.3, 0.9);
    this.warble(980, 2900, 0.75, 0.3, 0.02, 17, 0.035);
    this.warble(1470, 3050, 0.7, 0.16, 0.05, 23, 0.03);
    this.noise({ length: 0.4, frequency: 500, volume: 0.6 });
  }

  /** Le canon à peluches se débouche */
  private plop(): void {
    this.tone(130, 420, 0.08, 1);
    this.tone(420, 190, 0.12, 0.5, 0.06);
    this.noise({ length: 0.16, frequency: 1100, volume: 0.7 });
  }

  /** On lui a marché sur le ventre */
  private squeak(): void {
    const pitch = 0.85 + Math.random() * 0.4;
    this.warble(900 * pitch, 1650 * pitch, 0.09, 0.4, 0, 60, 0.03);
    this.warble(1500 * pitch, 820 * pitch, 0.13, 0.32, 0.1, 60, 0.03);
  }

  /** Sa bille rebondit : une goutte élastique */
  private bubble(): void {
    const pitch = 0.9 + Math.random() * 0.25;
    this.tone(300 * pitch, 980 * pitch, 0.08, 0.5);
    this.tone(1300 * pitch, 700 * pitch, 0.1, 0.18, 0.05);
  }

  /** Elle s'éteint en grésillant */
  private sizzle(): void {
    this.tone(420, 120, 0.09, 0.4);
    this.noise({
      ...{ length: 0.3, frequency: 4200, volume: 0.35 },
      ...{ type: "bandpass", q: 0.9 },
    });
  }

  private spell(): void {
    [1319, 1760, 2637].forEach((note, i) => {
      this.warble(note, note * 1.06, 0.22, 0.12, i * 0.045, 18, 0.03);
    });
    this.noise({
      ...{ length: 0.22, frequency: 3400, volume: 0.2 },
      ...{ type: "bandpass", q: 2 },
    });
  }

  private squirt(): void {
    this.warble(520, 140, 0.16, 0.4, 0, 34, 0.3);
    this.noise({ length: 0.14, frequency: 1200, volume: 0.35 });
  }

  /** La corde de l'arbalète */
  private twang(): void {
    this.click(0, 1300, 0.9);
    this.warble(260, 150, 0.22, 0.5, 0, 44, 0.14);
    this.tone(140, 70, 0.09, 0.5);
  }

  /** Le souffle dans la sarbacane */
  private blow(): void {
    this.noise({
      ...{ length: 0.13, frequency: 1700, volume: 0.5 },
      ...{ type: "bandpass", q: 1.4 },
    });
  }

  private hush(): void {
    this.noise({ length: 0.1, frequency: 1500, volume: 0.5 });
    this.tone(330, 120, 0.06, 0.3);
    this.click(0.05, 2400, 0.25);
  }

  /** Une lame ou un bras qui fend l'air */
  private whoosh(): void {
    this.noise({
      ...{ length: 0.2, frequency: 750 + Math.random() * 250, volume: 0.6 },
      ...{ type: "bandpass", q: 1.6 },
    });
  }

  /** Le coup arrive */
  private thump(): void {
    this.tone(210, 70, 0.12, 0.7, 0.03);
    this.noise({ length: 0.09, frequency: 900, volume: 0.6, delay: 0.03 });
  }

  /** Un coup armé à fond : l'air, plus grave, puis le choc */
  private swoop(): void {
    this.noise({
      ...{ length: 0.32, frequency: 480, volume: 0.95 },
      ...{ type: "bandpass", q: 1.2 },
    });
    this.warble(210, 90, 0.26, 0.25, 0, 9, 0.05);
  }

  private smash(): void {
    this.tone(150, 38, 0.26, 1.1, 0.02);
    this.noise({ length: 0.2, frequency: 620, volume: 1.1, delay: 0.02 });
    this.click(0.02, 1400, 0.7);
  }

  /** Le lustre s'écrase : le métal et le verre, et le sol qui tremble */
  private crash(): void {
    this.clip(EFFECTS.crash, 1.1, 0, 0.88);
    this.tone(120, 32, 0.5, 0.8);
  }

  /** Une vitre éclate */
  private glass(): void {
    this.clip(EFFECTS.glass, 0.75, 0, 0.92 + Math.random() * 0.16);
  }

  /** Le tonnerre : un craquement, puis un roulement qui s'éloigne */
  private thunder(): void {
    this.noise({ length: 0.35, frequency: 1800, volume: 0.7 });
    this.noise({ length: 1.1, frequency: 320, volume: 1.3, delay: 0.12 });
    this.noise({ length: 1.6, frequency: 150, volume: 1.5, delay: 0.7 });
    this.noise({ length: 1.3, frequency: 95, volume: 1.3, delay: 1.7 });
    this.tone(70, 26, 1.4, 0.7, 0.1);
  }

  /** Une bête gronde, la gueule ouverte */
  private growl(): void {
    this.warble(150, 58, 0.75, 0.6, 0.12, 27, 0.35);
    this.warble(96, 44, 0.8, 0.7, 0.12, 19, 0.4);
    this.noise({
      ...{ length: 0.7, frequency: 620, volume: 0.5, delay: 0.12 },
      ...{ type: "bandpass", q: 1.1 },
    });
  }

  /** La bouilloire géante se réveille : un grognement de métal, et le couvercle qui tremble */
  private roar(): void {
    this.growl();
    this.warble(62, 40, 1, 0.9, 0, 13, 0.4);
    for (let i = 0; i < 7; i++) {
      this.click(0.2 + i * 0.11, 1500 + (i % 2) * 420, 0.35 + i * 0.05);
    }
  }

  /** Le jet de vapeur, et le sifflet du bec qui monte */
  private geyser(): void {
    this.noise({ length: 2.9, frequency: 2600, volume: 0.8 });
    this.noise({
      ...{ length: 2.7, frequency: 900, volume: 0.7 },
      ...{ type: "bandpass", q: 0.8 },
    });
    this.warble(1150, 1720, 2.6, 0.16, 0.05, 22, 0.05);
  }

  /** Un cran du treuil, et la masse qui descend */
  private winch(): void {
    this.click(0, 760, 0.8);
    this.tone(74, 52, 0.34, 0.7);
    this.noise({ length: 0.3, frequency: 260, volume: 0.6 });
  }

  /** Une balle dans la tôle d'une voiture : jamais deux fois la même prise de suite */
  private dent(): void {
    this.lastDent = other(DENTS.length, this.lastDent, Math.random);
    this.clip(DENTS[this.lastDent]!, 0.9, 0, 0.96 + Math.random() * 0.08);
  }

  /** Son moteur fume, prend feu, explose ; la tôle retombe, et l'épave refroidit */
  private vapour(): void {
    this.clip(CARS.steam, 0.9);
  }

  private kindle(): void {
    this.clip(CARS.kindle, 1);
  }

  private wreck(): void {
    this.clip(CARS.blast, 1.2, 0, 0.97 + Math.random() * 0.06);
    this.tone(95, 28, 0.6, 0.6);
  }

  private scrap(): void {
    this.clip(CARS.scrap, 0.9);
  }

  private embers(): void {
    this.clip(CARS.embers, 0.8);
  }

  /** La chaîne lâche */
  private chain(): void {
    this.clip(EFFECTS.chain, 0.8, 0, 1.1);
    this.click(0, 2100, 0.8);
  }

  private blast(): void {
    this.clip(EFFECTS.blast, 1.2, 0, 0.94 + Math.random() * 0.12);
    // (le coup au ventre, que le haut-parleur d'un téléphone rend mal)
    this.tone(95, 28, 0.6, 0.6);
  }

  /** Le lance-grenades : un tube qui tousse */
  private thunk(): void {
    this.tone(260, 85, 0.13, 0.9);
    this.noise({ length: 0.12, frequency: 700, volume: 0.7 });
    this.click(0.16, 1200, 0.4);
  }

  /** Une roquette part : le coup, puis le souffle qui s'éloigne */
  private rocket(): void {
    this.tone(170, 45, 0.25, 0.9);
    this.noise({ length: 0.9, frequency: 900, volume: 0.9 });
    this.noise({
      ...{ length: 0.7, frequency: 2600, volume: 0.35, delay: 0.05 },
      ...{ type: "bandpass", q: 0.8 },
    });
  }

  /** Une grenade rebondit : du métal creux */
  private bounce(): void {
    this.click(0, 1700, 0.6);
    this.tone(520, 430, 0.07, 0.35);
  }

  /** Une tête de mort-vivant qui rebondit : une noix de coco, bien creuse */
  private skull(): void {
    this.tone(610, 390, 0.07, 0.6);
    this.tone(980, 760, 0.04, 0.3, 0.012);
    this.noise({
      ...{ length: 0.05, frequency: 1500, volume: 0.5 },
      ...{ type: "bandpass", q: 2.5 },
    });
  }

  /** La bouteille se brise, et le feu prend */
  private flame(): void {
    this.clip(EFFECTS.glass, 0.5, 0, 1.25);
    this.noise({ length: 0.8, frequency: 480, volume: 0.9, delay: 0.05 });
    this.noise({
      ...{ length: 0.5, frequency: 1500, volume: 0.35, delay: 0.1 },
      ...{ type: "bandpass", q: 0.7 },
    });
  }

  /** L'extincteur se vide */
  private fizz(): void {
    this.noise({
      ...{ length: 1, frequency: 3400, volume: 0.6 },
      ...{ type: "bandpass", q: 0.6 },
    });
  }

  /** La mine s'allume : deux bips, puis un plus haut */
  private beep(): void {
    [0, 0.3, 0.6].forEach((delay, i) =>
      this.tone(i < 2 ? 1250 : 1870, i < 2 ? 1250 : 1870, 0.09, 0.22, delay),
    );
  }

  /** Une cartouche dans le fusil à pompe */
  private shell(): void {
    this.click(0.02, 1250, 0.55);
    this.click(0.09, 1850, 0.4);
  }

  /** Recharger tout ce qui n'est pas un revolver : chargeur, puis culasse */
  private rack(): void {
    this.click(0.1, 1500, 0.6);
    this.click(0.5, 1100, 0.7);
    this.noise({ length: 0.09, frequency: 2300, volume: 0.25, delay: 0.72 });
    this.click(0.82, 1900, 0.7);
  }

  /** Calé sur l'animation : ouvrir, éjecter, insérer, refermer */
  private reload(): void {
    const { open, shells, insert } = RELOAD;
    this.clip(open, 0.5, 0.1);
    this.clip(shells, 0.3, 0.38, 0.95 + Math.random() * 0.1);
    this.clip(insert, 0.5, 0.77);
    this.clip(EFFECTS.reload, 0.9, 1.15);
  }

  /** Une arme de plus : deux déclics et deux notes qui montent */
  private pick(): void {
    this.click(0, 1500, 0.6);
    this.click(0.09, 2100, 0.6);
    this.tone(784, 780, 0.16, 0.2, 0.05);
    this.tone(1175, 1170, 0.3, 0.2, 0.15);
  }

  /** Un sac de pièces : cinq tintements en désordre */
  private coins(): void {
    [2350, 3140, 2640, 3520, 2790].forEach((note, i) => {
      const delay = i * 0.055 + Math.random() * 0.02;
      this.tone(note, note * 0.985, 0.16, 0.11, delay);
      this.tone(note * 2.76, note * 2.7, 0.07, 0.05, delay);
    });
  }

  /** Un pied de géant : un coup sourd, et ce qui tremble autour */
  private stomp(): void {
    this.tone(88, 34, 0.26, 0.62);
    this.noise({ length: 0.13, frequency: 240, volume: 0.45 });
    this.noise({ length: 0.2, frequency: 2600, volume: 0.05, delay: 0.05 });
  }

  /** Quelqu'un devient immense : une montée grave, puis le choc de ses pieds */
  private rise(): void {
    this.tone(62, 236, 0.8, 0.4);
    this.tone(93, 354, 0.8, 0.2, 0.04);
    this.noise({ length: 0.8, frequency: 420, volume: 0.24 });
    this.tone(70, 30, 0.5, 0.8, 0.8);
    this.noise({ length: 0.4, frequency: 300, volume: 0.6, delay: 0.8 });
  }

  /** Le sifflet de l'arbitre : deux notes qui roulent */
  private referee(): void {
    this.warble(2350, 2300, 0.16, 0.16, 0, 34, 0.09);
    this.warble(2350, 2220, 0.42, 0.2, 0.22, 34, 0.09);
  }

  /** Un soin : trois notes douces qui montent */
  private heal(): void {
    [523, 659, 988].forEach((note, i) =>
      this.tone(note, note * 1.01, 0.28, 0.2, i * 0.09),
    );
  }

  /** Un bonus : une gamme qui file vers le haut, sur un souffle */
  private boost(): void {
    [392, 523, 659, 784, 1175].forEach((note, i) =>
      this.tone(note, note * 1.03, 0.22, 0.17, i * 0.055),
    );
    this.tone(98, 392, 0.4, 0.22);
    this.noise({ length: 0.4, frequency: 2600, volume: 0.1 });
  }

  /** Il s'éteint : deux notes qui retombent */
  private faded(): void {
    this.tone(660, 520, 0.16, 0.14);
    this.tone(440, 262, 0.3, 0.16, 0.13);
  }

  /** On boucle le plastron : deux chocs de métal */
  private armor(): void {
    for (const [delay, pitch] of [
      [0, 1],
      [0.13, 1.25],
    ] as const) {
      this.click(delay, 900 * pitch, 0.7);
      this.tone(620 * pitch, 600 * pitch, 0.22, 0.2, delay);
      this.tone(1480 * pitch, 1450 * pitch, 0.16, 0.1, delay);
    }
  }

  /** Une balle passe tout près : un des quatre sifflements, jamais deux fois le même */
  private whiz(): void {
    this.lastWhiz = other(WHIZZES.length, this.lastWhiz, Math.random);
    this.clip(WHIZZES[this.lastWhiz]!, 0.95, 0, 0.95 + Math.random() * 0.1);
  }

  /** Un tir touche quelqu'un */
  private splash(): void {
    this.clip(EFFECTS.splash, 1, 0, 0.9 + Math.random() * 0.25);
  }

  /** Un pas dans l'eau : un des trois, jamais deux fois le même */
  private wade(): void {
    this.lastWade = other(3, this.lastWade, Math.random);
    const [pitch, late] = WADES[this.lastWade]!;
    this.noise({
      ...{ length: 0.18, frequency: 480 * pitch, volume: 1 },
      ...{ type: "bandpass", q: 1.6 },
    });
    this.noise({
      ...{ length: 0.12, frequency: 1700 * pitch, volume: 0.2 },
      ...{ type: "bandpass", q: 1.2, delay: late },
    });
    this.tone(380 * pitch, 820 * pitch, 0.05, 0.12, late + 0.05);
  }

  /** On y tombe : le choc sourd, la gerbe, puis les gouttes qui retombent */
  private plouf(): void {
    this.tone(170, 48, 0.22, 0.6);
    this.noise({ length: 0.32, frequency: 420, volume: 0.9 });
    this.noise({
      ...{ length: 0.55, frequency: 1100, volume: 0.6 },
      ...{ type: "bandpass", q: 0.9, delay: 0.04 },
    });
    for (const [delay, pitch] of [
      [0.32, 620],
      [0.43, 880],
      [0.58, 740],
    ] as const) {
      this.tone(pitch, pitch * 1.9, 0.05, 0.13, delay);
    }
  }

  /** Quelqu'un boit la tasse : des bulles, de plus en plus petites */
  private drown(): void {
    this.noise({ length: 0.7, frequency: 260, volume: 0.35 });
    for (let i = 0; i < 8; i++) {
      const pitch = 170 + i * 38 + Math.random() * 60;
      const delay = 0.06 + i * 0.1 + Math.random() * 0.04;
      this.tone(pitch, pitch * 2.1, 0.09, 0.42 - i * 0.04, delay);
    }
  }

  /** L'arc qu'on tend : le bois grince, de plus en plus haut */
  private draw(): void {
    for (let i = 0; i < 7; i++) {
      this.noise({
        ...{ length: 0.05, frequency: 520 + i * 70, volume: 0.16 },
        ...{ type: "bandpass", q: 7, delay: 0.05 + i * (0.115 - i * 0.004) },
      });
    }
  }

  /** Tendu à fond */
  private taut(): void {
    this.click(0, 1700, 0.35);
    this.tone(660, 655, 0.09, 0.07);
  }

  /** La corde claque, la flèche siffle */
  private loose(): void {
    this.warble(210, 120, 0.24, 0.6, 0, 38, 0.12);
    this.click(0, 900, 0.8);
    this.noise({
      ...{ length: 0.26, frequency: 2400, volume: 0.4, delay: 0.02 },
      ...{ type: "bandpass", q: 1.2 },
    });
  }

  /** Plantée : un choc sourd, puis la hampe qui vibre */
  private stick(): void {
    this.tone(260, 120, 0.07, 0.6);
    this.noise({ length: 0.06, frequency: 1300, volume: 0.6 });
    this.warble(150, 140, 0.3, 0.16, 0.03, 30, 0.1);
  }

  /** L'élastique du lance-pierre qu'on étire : un petit crissement qui monte */
  private stretch(): void {
    for (let i = 0; i < 5; i++) {
      this.noise({
        ...{ length: 0.05, frequency: 900 + i * 190, volume: 0.13 },
        ...{ type: "bandpass", q: 9, delay: 0.03 + i * 0.075 },
      });
    }
  }

  /** L'élastique claque */
  private snap(): void {
    this.warble(420, 170, 0.16, 0.5, 0, 46, 0.2);
    this.click(0, 1500, 0.9);
    this.noise({ length: 0.1, frequency: 3000, volume: 0.25, delay: 0.01 });
  }

  /** Le caillou ricoche : deux chocs secs */
  private clack(): void {
    this.click(0, 2100, 1);
    this.tone(900, 520, 0.05, 0.3);
    this.click(0.11, 2600, 0.35);
  }

  private nock(): void {
    this.noise({
      ...{ length: 0.12, frequency: 1500, volume: 0.12, delay: 0.12 },
      ...{ type: "bandpass", q: 1.5 },
    });
    this.click(0.42, 2300, 0.3);
  }

  /** Une arme rangée, l'autre sortie */
  private swap(): void {
    this.noise({ length: 0.14, frequency: 1100, volume: 0.25 });
    this.click(0.16, 1500, 0.5);
  }

  /** Une porte de cabine : le battant léger, puis le loquet */
  private door(): void {
    this.noise({ length: 0.16, frequency: 420, volume: 0.3 });
    this.noise({
      ...{ length: 0.07, frequency: 700, volume: 0.6, delay: 0.24 },
      ...{ type: "bandpass", q: 1.2 },
    });
    this.click(0.27, 1700, 0.6);
  }

  private knock(): void {
    this.tone(330, 170, 0.09, 0.5);
    this.noise({
      ...{ length: 0.07, frequency: 1100, volume: 0.6 },
      ...{ type: "bandpass", q: 1.5 },
    });
  }

  private bull(): void {
    this.knock();
    this.tone(1568, 1560, 0.35, 0.22, 0.02);
    this.tone(2349, 2340, 0.45, 0.14, 0.02);
  }

  private down(): void {
    this.tone(190, 70, 0.16, 0.6, 0.26);
    this.noise({ length: 0.18, frequency: 700, volume: 0.7, delay: 0.26 });
    this.noise({ length: 0.08, frequency: 900, volume: 0.3, delay: 0.38 });
  }

  private jump(): void {
    this.noise({ length: 0.09, frequency: 420, volume: 0.25 });
  }

  private land(): void {
    this.noise({ length: 0.13, frequency: 260, volume: 0.6 });
    this.tone(95, 45, 0.1, 0.3);
  }

  private slide(): void {
    this.noise({
      ...{ length: 0.7, frequency: 900, volume: 0.5 },
      ...{ type: "bandpass", q: 0.8 },
    });
  }

  /** Plongeon, puis le dos qui roule */
  private roll(): void {
    this.noise({ length: 0.2, frequency: 500, volume: 0.35 });
    this.noise({ length: 0.3, frequency: 240, volume: 0.6, delay: 0.3 });
    this.tone(90, 50, 0.12, 0.3, 0.33);
  }

  /** Le dos contre l'obstacle */
  private cover(): void {
    this.noise({ length: 0.1, frequency: 380, volume: 0.6 });
    this.tone(120, 70, 0.08, 0.3);
  }

  /** Confirme un tir sur un adversaire */
  private tick(): void {
    this.tone(1250, 1180, 0.05, 0.16);
  }

  /** Les dernières secondes d'un chrono : une horloge, deux bois */
  private tic(): void {
    this.click(0, 2300, 0.9);
    this.tone(980, 940, 0.05, 0.22);
  }

  private tac(): void {
    this.click(0, 1500, 0.9);
    this.tone(690, 660, 0.06, 0.22);
  }

  private point(): void {
    this.tone(784, 780, 0.12, 0.2, 0.05);
    this.tone(1175, 1170, 0.3, 0.2, 0.14);
  }

  private hurt(): void {
    this.tone(210, 80, 0.16, 0.7);
    this.noise({ length: 0.12, frequency: 900, volume: 0.5 });
  }

  private die(): void {
    this.whistle(900, 160, 0.9, 0.25);
    this.tone(120, 45, 0.3, 0.7, 0.45);
  }

  private pop(): void {
    this.tone(260, 900, 0.09, 0.35);
    this.noise({ length: 0.25, frequency: 1500, volume: 0.25 });
  }

  private over(): void {
    [523, 659, 784, 1047].forEach((note, i) => {
      this.tone(note, note, i === 3 ? 0.7 : 0.16, 0.22, i * 0.14);
      this.tone(note / 2, note / 2, i === 3 ? 0.7 : 0.16, 0.14, i * 0.14);
    });
  }

  /** Un des bruits dont un son de mécanisme est fait (works-sounds.ts) */
  private make(part: Part): void {
    if (part.kind === "noise") {
      const { q, frequency, length, volume, delay } = part;
      const band = q ? ({ type: "bandpass", q } as const) : {};
      this.noise({ frequency, length, volume, delay, ...band });
      return;
    }
    const { from, to, length, volume, delay = 0, rate, depth = 0 } = part;
    if (rate) {
      this.warble(from, to, length, volume, delay, rate, depth);
    } else {
      this.tone(from, to, length, volume, delay);
    }
  }

  /** Bruitages de dessin animé, calés sur design/roster/gags.py */
  private gag(zone: Zone): void {
    switch (zone) {
      case "head":
        this.clip(EFFECTS.bonk, 0.8);
        break;
      case "torso":
        this.tone(230, 62, 0.22, 0.8);
        this.noise({ length: 0.2, frequency: 500, volume: 0.5 });
        break;
      case "arm":
        // La main secouée
        for (let i = 0; i < 3; i++) {
          this.noise({
            ...{ length: 0.07, frequency: 1500, volume: 0.25 },
            ...{ type: "bandpass", q: 2, delay: 0.16 + i * 0.115 },
          });
        }
        this.pat(0, 1.4);
        break;
      case "leg":
        this.pat(0, 1.4);
        this.boing(0.12, 210, 0.3);
        break;
      case "foot":
        this.whistle(700, 1500, 0.16, 0.2);
        for (let i = 0; i < 4; i++) {
          this.boing(0.22 + i * 0.21, 190 + (i % 2) * 50, 0.3);
        }
    }
  }

  private fall(zone: Zone): void {
    const land = { head: 1.14, torso: 0.95, arm: 1.84, leg: 0.44, foot: 1.5 };
    const at = land[zone];
    if (zone === "head") {
      this.clip(EFFECTS.bonk, 0.9);
    }
    if (zone === "arm") {
      for (let i = 0; i < 10; i++) {
        this.tone(420, 640, 0.07, 0.12, i * 0.105);
      }
    }
    if (zone === "foot") {
      this.boing(0.28, 200, 0.35);
      this.boing(0.56, 240, 0.35);
    }
    const slide = Math.min(at, 0.75);
    this.whistle(1500, 330, slide, 0.24, at - slide);
    this.tone(110, 42, 0.24, 1, at);
    this.noise({ length: 0.24, frequency: 420, volume: 0.9, delay: at });
    this.noise({ length: 0.1, frequency: 420, volume: 0.35, delay: at + 0.2 });
  }

  /** Une tape de la main */
  private pat(delay: number, volume = 1): void {
    this.noise({
      ...{ length: 0.06, frequency: 1300, volume: 0.35 * volume, delay },
      ...{ type: "bandpass", q: 1 },
    });
  }

  /** Un ressort */
  private boing(delay: number, pitch: number, volume: number): void {
    this.warble(pitch, pitch * 1.9, 0.34, volume, delay, 26, 0.22);
  }

  /** Une flûte à coulisse */
  private whistle(
    from: number,
    to: number,
    length: number,
    volume: number,
    delay = 0,
  ): void {
    this.warble(from, to, length, volume, delay, 7, 0.02);
  }

  /** Une note qui glisse et tremble. `depth` : part de la hauteur */
  private warble(
    from: number,
    to: number,
    length: number,
    volume: number,
    delay: number,
    rate: number,
    depth: number,
  ): void {
    const { context } = this;
    const start = context.currentTime + delay;
    const note = context.createOscillator();
    const shake = context.createOscillator();
    const amount = context.createGain();
    note.type = "triangle";
    note.frequency.setValueAtTime(from, start);
    note.frequency.exponentialRampToValueAtTime(to, start + length);
    shake.frequency.value = rate;
    amount.gain.value = from * depth;
    shake.connect(amount).connect(note.frequency);
    note.connect(this.fade(start, length, volume));
    for (const source of [note, shake]) {
      source.start(start);
      source.stop(start + length);
    }
  }

  private click(delay: number, frequency: number, volume: number): void {
    this.noise({
      ...{ length: 0.035, frequency, volume, delay },
      ...{ type: "bandpass", q: 2.5 },
    });
  }

  private noise(options: Noise): void {
    const { length, frequency, volume, q = 0.6, delay = 0 } = options;
    const { context } = this;
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    source.buffer = this.hiss;
    source.loop = length > 0.9;
    filter.type = options.type ?? "lowpass";
    filter.frequency.value = frequency;
    filter.Q.value = q;
    const start = context.currentTime + delay;
    source.connect(filter).connect(this.fade(start, length, volume));
    source.start(start, Math.random() * 0.1, length);
  }

  private tone(
    from: number,
    to: number,
    length: number,
    volume: number,
    delay = 0,
  ): void {
    const { context } = this;
    const source = context.createOscillator();
    const start = context.currentTime + delay;
    source.frequency.setValueAtTime(from, start);
    source.frequency.exponentialRampToValueAtTime(to, start + length);
    source.connect(this.fade(start, length, volume));
    source.start(start);
    source.stop(start + length);
  }

  /** Part fort et s'éteint sans claquer */
  private fade(start: number, length: number, volume: number): GainNode {
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + length);
    gain.connect(this.bus);
    return gain;
  }
}
