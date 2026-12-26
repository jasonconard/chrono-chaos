export interface Sight {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
}

/** Ce qu'on garde de son chemin : un point tous les trentièmes de seconde */
const RATE = 1 / 30;
const POINTS = 150;
const SIZE = 5;

/** Les dernières secondes du regard, pour les rejouer à l'envers. Rien ne s'alloue. */
export class Trail {
  private readonly data = new Float32Array(POINTS * SIZE);
  private next = 0;
  private count = 0;
  private wait = 0;

  /** Ce qu'il retient (s) */
  get length(): number {
    return Math.max(0, this.count - 1) * RATE;
  }

  clear(): void {
    this.count = this.next = this.wait = 0;
  }

  add({ x, y, z, yaw, pitch }: Readonly<Sight>, dt: number): void {
    this.wait -= dt;
    if (this.wait > 0) {
      return;
    }
    this.wait = Math.max(0, this.wait + RATE);
    const { data } = this;
    const at = this.next * SIZE;
    data[at] = x;
    data[at + 1] = y;
    data[at + 2] = z;
    data[at + 3] = yaw;
    data[at + 4] = pitch;
    this.next = (this.next + 1) % POINTS;
    this.count = Math.min(POINTS, this.count + 1);
  }

  /** Où l'on était il y a `ago` secondes ; faux s'il n'a rien retenu */
  at(ago: number, out: Sight): boolean {
    if (this.count === 0) {
      return false;
    }
    const back = Math.min(this.count - 1, Math.max(0, ago / RATE));
    const near = this.slot(Math.floor(back));
    const far = this.slot(Math.ceil(back));
    const k = back - Math.floor(back);
    const mix = (i: number) =>
      this.data[near + i]! + (this.data[far + i]! - this.data[near + i]!) * k;
    out.x = mix(0);
    out.y = mix(1);
    out.z = mix(2);
    const turn = this.data[far + 3]! - this.data[near + 3]!;
    const short = turn - Math.PI * 2 * Math.round(turn / (Math.PI * 2));
    out.yaw = this.data[near + 3]! + short * k;
    out.pitch = mix(4);
    return true;
  }

  private slot(back: number): number {
    return ((this.next - 1 - back + POINTS * 2) % POINTS) * SIZE;
  }
}
