type Name = "shot" | "reload" | "knock" | "bull" | "down" | "jump" | "land";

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

  play(name: Name): void {
    if (this.context.state === "running") {
      this[name]();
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
    gain.connect(this.out);
    return gain;
  }
}
