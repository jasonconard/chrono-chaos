import { Loudness, mix } from "./mix";

/** Entrée et sortie en fondu (s) */
const RISE = 0.6;
const FALL = 0.35;

/** Un morceau en boucle. Chargé au premier appui, et rendu à la mémoire une fois éteint. */
export class Music {
  private context: AudioContext | null = null;
  private out: GainNode | null = null;
  private wanted = false;
  private held = false;
  private gain = 0;

  /** `force` : plus bas en partie, pour entendre les pas et les tirs */
  constructor(
    private readonly file: string,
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
      this.start().catch((error: unknown) => console.warn(error));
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

  private async start(): Promise<void> {
    const context = (this.context = new AudioContext());
    if (this.held) {
      void context.suspend();
    }
    // (un navigateur attend un appui avant de laisser jouer)
    for (const type of ["pointerup", "keydown"]) {
      const wake = () => this.context === context && this.play(true);
      window.addEventListener(type, wake, { once: true });
    }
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
