export interface FrameStats {
  fps: number;
  /** L'image la plus lente de la période (ms) : ce qu'on ressent comme un à-coup */
  worst: number;
  drawCalls: number;
  triangles: number;
  api: string;
}

/** Compte les images et rend un résumé toutes les `period` secondes */
export class FrameMeter {
  private frames = 0;
  private time = 0;
  private worst = 0;

  constructor(private readonly period = 0.5) {}

  frame(elapsed: number): { fps: number; worst: number } | null {
    this.frames++;
    this.time += elapsed;
    this.worst = Math.max(this.worst, elapsed);
    if (this.time < this.period) {
      return null;
    }
    const summary = {
      fps: Math.round(this.frames / this.time),
      worst: Math.round(this.worst * 1000),
    };
    this.frames = this.time = this.worst = 0;
    return summary;
  }
}
