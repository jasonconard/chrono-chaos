export interface FrameStats {
  fps: number;
  /** L'image la plus lente de la période (ms) : ce qu'on ressent comme un à-coup */
  worst: number;
  /** Temps moyen passé à préparer une image (ms) : il baisse si le processeur accélère */
  busy: number;
  drawCalls: number;
  triangles: number;
  api: string;
}

/** Compte les images et rend un résumé toutes les `period` secondes */
export class FrameMeter {
  private frames = 0;
  private time = 0;
  private worst = 0;
  private busy = 0;

  constructor(private readonly period = 0.5) {}

  /** Une image : le temps depuis la précédente, puis celui de sa préparation (s) */
  frame(
    elapsed: number,
    busy = 0,
  ): Pick<FrameStats, "fps" | "worst" | "busy"> | null {
    this.frames++;
    this.time += elapsed;
    this.worst = Math.max(this.worst, elapsed);
    this.busy += busy;
    if (this.time < this.period) {
      return null;
    }
    const summary = {
      fps: Math.round(this.frames / this.time),
      worst: Math.round(this.worst * 1000),
      busy: Math.round((this.busy / this.frames) * 1e4) / 10,
    };
    this.frames = this.time = this.worst = this.busy = 0;
    return summary;
  }
}
