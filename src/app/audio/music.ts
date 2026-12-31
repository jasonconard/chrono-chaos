import { Loudness, mix } from "./mix";

/** Entrée et sortie en fondu (s) */
const RISE = 0.6;
const FALL = 0.35;

/**
 * Un morceau à la fois, en boucle ou non. Chargé au premier appui, et rendu à la mémoire
 * une fois éteint. Un seul moteur pour tous : un iPhone n'en laisse partir un nouveau que
 * pendant un appui.
 */
export class Music {
  private context: AudioContext | null = null;
  private buffer: AudioBuffer | null = null;
  private source: AudioBufferSourceNode | null = null;
  private out: GainNode | null = null;
  private wanted = false;
  private held = false;
  private looped = true;
  private gain = 0;
  /** L'heure du moteur au début du morceau, et l'endroit d'où il partira (s) */
  private since = 0;
  private from = 0;
  /** Le chargement en cours : un plus récent l'annule */
  private turn = 0;
  /** Arrivé à la fin, sans boucle */
  ended: () => void = () => undefined;

  /** `force` : plus bas en partie, pour entendre les pas et les tirs */
  constructor(
    private file: string,
    private readonly force = 1,
  ) {}

  level(loudness: Loudness): void {
    const { master, music } = mix(loudness);
    this.gain = master * music * this.force;
    this.fade(RISE / 4);
  }

  /** Peut se demander sans arrêt : rien ne change si c'est déjà fait */
  play(on: boolean): void {
    // (absent des tests, et des très vieux navigateurs)
    if (typeof AudioContext === "undefined") {
      return;
    }
    const wanted = on && this.gain > 0;
    if (wanted && !this.held && this.context?.state === "suspended") {
      this.context.resume().catch(() => undefined);
    }
    if (wanted === this.wanted) {
      return;
    }
    this.wanted = wanted;
    if (wanted) {
      this.start();
    } else {
      this.stop();
    }
  }

  /** En pause, elle s'arrête là et reprendra au même endroit */
  hold(on: boolean): void {
    this.held = on;
    (on ? this.context?.suspend() : this.context?.resume())?.catch(
      () => undefined,
    );
  }

  /** Un autre morceau, depuis le début */
  tune(file: string): void {
    this.hush();
    this.from = 0;
    if (file === this.file && this.buffer) {
      this.begin();
      return;
    }
    this.file = file;
    this.buffer = null;
    this.load();
  }

  loop(on: boolean): void {
    this.looped = on;
    if (this.source) {
      this.source.loop = on;
    }
  }

  /** Où il en est (s) */
  at(): number {
    const { context, buffer, source } = this;
    return context && buffer && source
      ? Math.max(0, context.currentTime - this.since) % buffer.duration
      : this.from;
  }

  seek(to: number): void {
    this.hush();
    this.from = to;
    this.begin();
  }

  private start(): void {
    const context = (this.context = new AudioContext());
    if (this.held) {
      void context.suspend();
    }
    // (un navigateur attend un appui avant de laisser jouer)
    for (const type of ["pointerup", "keydown"]) {
      const wake = () => this.context === context && this.play(true);
      window.addEventListener(type, wake, { once: true });
    }
    this.load();
  }

  private load(): void {
    const { context, file } = this;
    const turn = ++this.turn;
    if (!context) {
      return;
    }
    const read = async () => {
      const answer = await fetch(file);
      if (!answer.ok) {
        throw new Error(`${file} : ${answer.status}`);
      }
      const bytes = await answer.arrayBuffer();
      // (éteinte, ou un autre morceau demandé, pendant le chargement)
      const buffer =
        turn === this.turn ? await context.decodeAudioData(bytes) : null;
      if (turn === this.turn) {
        this.buffer = buffer;
        this.begin();
      }
    };
    read().catch((error: unknown) => console.warn(error));
  }

  private begin(): void {
    const { context, buffer } = this;
    if (!context || !buffer) {
      return;
    }
    const source = (this.source = context.createBufferSource());
    this.out = context.createGain();
    this.out.gain.value = 0;
    Object.assign(source, { buffer, loop: this.looped });
    source.onended = () => {
      this.source = null;
      this.from = 0;
      this.ended();
    };
    source.connect(this.out).connect(context.destination);
    source.start(0, this.from);
    this.since = context.currentTime - this.from;
    this.fade(RISE);
  }

  /** Fait taire ce qui joue, sans éteindre le moteur */
  private hush(): void {
    const { context, out, source } = this;
    this.source = this.out = null;
    if (!context || !out || !source) {
      return;
    }
    source.onended = null;
    if (this.held) {
      // (sinon, on entendrait sa fin en reprenant)
      out.disconnect();
    }
    out.gain.setTargetAtTime(0, context.currentTime, FALL / 3);
    source.stop(context.currentTime + FALL);
  }

  private stop(): void {
    const { context } = this;
    this.from = this.at();
    this.hush();
    this.turn++;
    this.context = this.buffer = null;
    setTimeout(() => void context?.close(), FALL * 1000);
  }

  private fade(time: number): void {
    const { context, out } = this;
    out?.gain.setTargetAtTime(this.gain, context!.currentTime, time / 3);
  }
}
