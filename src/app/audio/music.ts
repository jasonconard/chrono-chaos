import { Loudness, mix } from "./mix";

/** Entrée et sortie en fondu (s) */
const RISE = 0.6;
const FALL = 0.35;

/** Un morceau en boucle. Chargé au premier appui, et rendu à la mémoire une fois éteint. */
export class Music {
  private context: AudioContext | null = null;
  private out: GainNode | null = null;
  private wanted = false;
  private gain = 0;

  constructor(private readonly file = "assets/music/menu.mp3") {}

  level(loudness: Loudness): void {
    const { master, music } = mix(loudness);
    this.gain = master * music;
    this.fade(RISE / 4);
  }

  /** Peut se demander sans arrêt : rien ne change si c'est déjà fait */
  play(on: boolean): void {
    // (absent des tests, et des très vieux navigateurs)
    if (typeof AudioContext === "undefined") {
      return;
    }
    const wanted = on && this.gain > 0;
    if (wanted && this.context?.state === "suspended") {
      void this.context.resume();
    }
    if (wanted === this.wanted) {
      return;
    }
    this.wanted = wanted;
    if (wanted) {
      this.start().catch((error: unknown) => console.warn(error));
    } else {
      this.stop();
    }
  }

  private async start(): Promise<void> {
    const context = (this.context = new AudioContext());
    const answer = await fetch(this.file);
    if (!answer.ok) {
      throw new Error(`${this.file} : ${answer.status}`);
    }
    const buffer = await context.decodeAudioData(await answer.arrayBuffer());
    // (éteinte pendant le chargement)
    if (this.context !== context) {
      return;
    }
    const source = context.createBufferSource();
    this.out = context.createGain();
    this.out.gain.value = 0;
    Object.assign(source, { buffer, loop: true });
    source.connect(this.out).connect(context.destination);
    source.start();
    this.fade(RISE);
  }

  private stop(): void {
    const { context, out } = this;
    this.context = this.out = null;
    if (context && out) {
      out.gain.setTargetAtTime(0, context.currentTime, FALL / 3);
      setTimeout(() => void context.close(), FALL * 1000);
    } else {
      void context?.close();
    }
  }

  private fade(time: number): void {
    const { context, out } = this;
    out?.gain.setTargetAtTime(this.gain, context!.currentTime, time / 3);
  }
}
