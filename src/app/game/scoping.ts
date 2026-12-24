/** Ampleur du tremblement dans la lunette (rad), et ce qu'il en reste accroupi */
const SWAY = 0.0055;
const LOW = 0.25;

/** Dans la lunette, le viseur flotte un peu ; accroupi, il se calme */
export class Scoping {
  private time = 0;
  private readonly at = { yaw: 0, pitch: 0 };
  private readonly go = { yaw: 0, pitch: 0 };

  /** Avance ; rend de combien le regard bouge. L'objet rendu est réutilisé. */
  step(dt: number, aimed: number, low: boolean) {
    this.time = aimed > 0 ? this.time + dt : 0;
    const wide = SWAY * aimed * (low ? LOW : 1);
    const yaw = wide * Math.sin(this.time * 1.5);
    const pitch = wide * 0.75 * Math.sin(this.time * 2.3 + 0.6) * aimed;
    this.go.yaw = yaw - this.at.yaw;
    this.go.pitch = pitch - this.at.pitch;
    this.at.yaw = yaw;
    this.at.pitch = pitch;
    return this.go;
  }
}
