import type { Zone } from "../sim/zones";

type Simple =
  | "shot"
  | "reload"
  | "knock"
  | "bull"
  | "down"
  | "jump"
  | "land"
  | "tick"
  | "point"
  | "hurt"
  | "die"
  | "pop"
  | "over";

export type SoundName = Simple | `gag-${Zone}` | `fall-${Zone}`;

interface Noise {
  length: number;
  frequency: number;
  volume: number;
  q?: number;
  type?: BiquadFilterType;
  delay?: number;
}

/**
 * Tous les sons sont fabriqués ici, sans fichier : du bruit filtré et des notes.
 * Le navigateur n'autorise le son qu'après un premier appui.
 */
export class Sounds {
  private readonly context = new AudioContext({ latencyHint: "interactive" });
  private readonly out = this.context.createGain();
  private readonly hiss: AudioBuffer;
  private readonly abort = new AbortController();
  private quiet = false;
  /** Sortie du son en cours de fabrication */
  private bus: AudioNode = this.out;

  constructor() {
    const { context, out } = this;
    out.gain.value = 0.55;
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
    const { context, out } = this;
    if (context.state !== "running" || volume < 0.02) {
      return;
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
    const [kind, zone] = name.split("-") as [string, Zone | undefined];
    if (kind === "gag" && zone) {
      this.gag(zone);
    } else if (kind === "fall" && zone) {
      this.fall(zone);
    } else {
      this[name as Simple]();
    }
  }

  dispose(): void {
    this.abort.abort();
    void this.context.close();
  }

  private wake(): void {
    if (!this.quiet && this.context.state === "suspended") {
      this.context.resume().catch(() => undefined);
    }
  }

  private shot(): void {
    const pitch = 0.94 + Math.random() * 0.12;
    this.noise({
      length: 0.05,
      frequency: 5200,
      volume: 0.7,
      type: "highpass",
    });
    this.noise({ length: 0.42, frequency: 2600 * pitch, volume: 1 });
    this.noise({ length: 0.9, frequency: 480, volume: 0.6, delay: 0.02 });
    this.tone(175 * pitch, 38, 0.22, 0.9);
  }

  /** Calé sur l'animation : ouvrir, éjecter, insérer, refermer */
  private reload(): void {
    this.click(0.16, 1900, 0.5);
    this.noise({ length: 0.12, frequency: 3400, volume: 0.35, delay: 0.38 });
    for (let i = 0; i < 5; i++) {
      const delay = 0.72 + i * 0.055 + Math.random() * 0.03;
      this.tone(3300 + Math.random() * 1500, 3000, 0.07, 0.05, delay);
    }
    this.click(0.87, 1300, 0.7);
    this.noise({
      ...{ length: 0.16, frequency: 2600, volume: 0.16, delay: 0.98 },
      ...{ type: "bandpass", q: 2 },
    });
    this.click(1.17, 2300, 0.95);
    this.tone(260, 120, 0.06, 0.35, 1.17);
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

  /** Confirme un tir sur un adversaire */
  private tick(): void {
    this.tone(1250, 1180, 0.05, 0.16);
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

  /** Bruitages de dessin animé, calés sur design/roster/gags.py */
  private gag(zone: Zone): void {
    switch (zone) {
      case "head":
        // Un coup sur la caboche, la tête qui tourne, puis les petits oiseaux
        this.tone(620, 410, 0.12, 0.7);
        this.tone(1240, 900, 0.08, 0.3);
        for (let i = 0; i < 9; i++) {
          this.tone(
            500 + i * 25,
            800,
            0.05,
            0.13,
            0.08 + i * (0.05 + i * 0.004),
          );
        }
        for (let i = 0; i < 5; i++) {
          const delay = 0.95 + i * 0.22;
          this.tone(2300, 3100, 0.06, 0.09, delay);
          this.tone(3000, 2500, 0.05, 0.07, delay + 0.07);
        }
        break;
      case "torso":
        this.tone(230, 62, 0.22, 0.9);
        this.noise({ length: 0.2, frequency: 500, volume: 0.5 });
        this.boing(0.38, 150, 0.45);
        [0.78, 0.9, 1.02, 1.14, 1.26].forEach((at) => this.pat(at));
        break;
      case "arm":
        // L'hélice ralentit, puis la main la rattrape
        for (let i = 0, at = 0.03; i < 8; i++) {
          this.noise({
            ...{ length: 0.09, frequency: 1500 - i * 110, volume: 0.4 },
            ...{ type: "bandpass", q: 2, delay: at },
          });
          at += 0.075 + i * 0.016;
        }
        this.pat(1.12, 1.6);
        this.tone(480, 300, 0.2, 0.12, 1.45);
        break;
      case "leg":
        // Les semelles qui patinent, puis le grand écart
        for (let i = 0; i < 9; i++) {
          this.tone(900 + (i % 2) * 260, 1300, 0.06, 0.13, 0.06 + i * 0.105);
        }
        this.whistle(500, 1300, 0.2, 0.22, 1.04);
        this.boing(1.24, 210, 0.5);
        break;
      case "foot":
        this.whistle(700, 1500, 0.16, 0.22);
        for (let i = 0; i < 5; i++) {
          this.boing(0.3 + i * 0.25, 190 + (i % 2) * 50, 0.32);
        }
    }
  }

  private fall(zone: Zone): void {
    const land = { head: 1.14, torso: 0.95, arm: 1.84, leg: 0.44, foot: 1.5 };
    const at = land[zone];
    if (zone === "head") {
      this.tone(620, 410, 0.12, 0.7);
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
