import { type Rect, STOREY } from "../craft/blueprint";
import { type Ray, floorAt } from "../craft/pick";

type Vec = readonly [number, number, number];

/** Ouverture verticale (degrés) : longue focale, comme une vraie maquette */
export const FOV = 25;
const NEAREST = 8;
const FARTHEST = 260;
/** La vue ne quitte pas la carte de plus (m) */
const ROAM = 5;
const DEG = Math.PI / 180;
/** De loin on regarde d'en haut ; de près on se penche (rad, puis m) */
const TILT = { high: 48 * DEG, low: 36 * DEG, near: 10, far: 26 } as const;
/** Un côté compte quand la caméra lui fait assez face : pas d'hésitation entre deux */
const MARGIN = Math.sin(0.35);
/** Ce qu'on laisse autour de la carte en la montrant tout entière */
const PAD = 0.94;

const clamp = (v: number, low: number, high: number) =>
  Math.min(high, Math.max(low, v));
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/**
 * La caméra de la maquette : elle tourne autour d'un point du sol qu'on fait glisser. Du
 * calcul seul, dans le repère de la carte ; les positions à l'écran sont en pixels depuis
 * le coin de la vue. À `yaw` 0, elle regarde vers le nord.
 */
export class Orbit {
  readonly state = { x: 0, z: 0, far: 40, yaw: 0 };
  /** La vue a bougé : redessiner (scale-model.ts s'y branche) */
  onMove: () => void = () => undefined;
  private rect: Rect;
  private storey = 0;
  private width = 0;
  private height = 0;
  private margin = { top: 0, right: 0, bottom: 0, left: 0 };

  constructor(bounds: Rect) {
    this.rect = bounds;
    this.state.x = bounds.x + bounds.w / 2;
    this.state.z = bounds.z + bounds.d / 2;
  }

  /** Les limites de la carte ; elles changent quand on bâtit */
  get bounds(): Rect {
    return this.rect;
  }

  set bounds(rect: Rect) {
    this.rect = rect;
    this.settle();
  }

  /** L'étage regardé : le sol qui suit le doigt, et la hauteur de la vue */
  get level(): number {
    return this.storey;
  }

  set level(level: number) {
    this.storey = level;
    this.onMove();
  }

  /** Ce que les barres cachent de chaque côté (pixels) : on vise le milieu du reste */
  set inset(margin: Readonly<typeof this.margin>) {
    this.margin = margin;
    if (this.width > 0) {
      this.onMove();
    }
  }

  get size(): readonly [number, number] {
    return [this.width, this.height];
  }

  /** Le milieu de la place libre (pixels) : ce que la caméra vise */
  get middle(): readonly [number, number] {
    const { top, right, bottom, left } = this.margin;
    return [(left + this.width - right) / 2, (top + this.height - bottom) / 2];
  }

  /** La taille de la vue (pixels) ; la première fois, on montre toute la carte */
  resize(width: number, height: number): void {
    const first = this.width === 0;
    [this.width, this.height] = [width, height];
    if (first) {
      this.fit();
    } else {
      this.onMove();
    }
  }

  /** Un mètre au milieu de la vue (pixels) */
  get metre(): number {
    return this.height / (2 * this.lens()[1] * this.state.far);
  }

  /** Montre cet endroit tout entier, au milieu, sans tourner la vue */
  fit(rect: Rect = this.rect): void {
    Object.assign(this.state, this.framed(rect));
    this.onMove();
  }

  /** Cet endroit se voit-il tout entier, là où rien ne passe devant ? */
  shows({ x, z, w, d }: Rect): boolean {
    const y = this.storey * STOREY;
    const { top, right, bottom, left } = this.margin;
    const [cx, cy] = this.middle;
    const free = [this.width - left - right, this.height - top - bottom];
    return [x, x + w].every((i) =>
      [z, z + d].every((j) => {
        const [px, py] = this.project(i, y, j);
        const [u, v] = [(px - cx) / free[0]!, (py - cy) / free[1]!];
        return 2 * Math.max(Math.abs(u), Math.abs(v)) < PAD;
      }),
    );
  }

  /** D'où cet endroit se voit tout entier ; la vue ne bouge pas */
  framed(rect: Rect): Orbit["state"] {
    const { x, z, w, d } = rect;
    const before = { ...this.state };
    this.state.x = x + w / 2;
    this.state.z = z + d / 2;
    let [near, far] = [NEAREST, FARTHEST];
    for (let k = 0; k < 20; k++) {
      this.state.far = (near + far) / 2;
      const fits = this.shows(rect);
      [near, far] = fits ? [near, this.state.far] : [this.state.far, far];
    }
    const framed = { ...this.state, far };
    Object.assign(this.state, before);
    return framed;
  }

  /** Le sol suit le doigt, arrivé en (x, y) ; sans lui, on le suppose au milieu */
  pan(dx: number, dy: number, x = this.middle[0], y = this.middle[1]): void {
    const before = this.under(x - dx, y - dy);
    this.slide(before, x, y);
  }

  /** Plus de 1 : on s'approche de ce qui est en (x, y) */
  zoom(factor: number, x = this.middle[0], y = this.middle[1]): void {
    const before = this.under(x, y);
    this.state.far = clamp(this.state.far / factor, NEAREST, FARTHEST);
    this.slide(before, x, y);
  }

  /** La carte tourne à l'écran dans le sens des aiguilles, autour de (x, y) */
  turn(radians: number, x = this.middle[0], y = this.middle[1]): void {
    const before = this.under(x, y);
    this.state.yaw += radians;
    this.slide(before, x, y);
  }

  /** Les côtés que la caméra a devant elle : 1 nord, 2 sud, 4 ouest, 8 est (caps.ts) */
  ahead(): number {
    const [cos, sin] = [Math.cos(this.state.yaw), Math.sin(this.state.yaw)];
    return (
      (cos > MARGIN ? 1 : 0) |
      (cos < -MARGIN ? 2 : 0) |
      (sin > MARGIN ? 4 : 0) |
      (sin < -MARGIN ? 8 : 0)
    );
  }

  /** Où est la caméra, et ce qu'elle vise */
  pose(): { eye: Vec; aim: Vec } {
    const { x, z, far } = this.state;
    const y = this.storey * STOREY;
    const { ahead } = this.axes();
    return {
      eye: [x - far * ahead[0], y - far * ahead[1], z - far * ahead[2]],
      aim: [x, y, z],
    };
  }

  ray(x: number, y: number): Ray {
    const { ahead, right, up } = this.axes();
    const [h, v] = this.lens();
    const [cx, cy] = this.middle;
    const across = ((2 * (x - cx)) / this.width) * h;
    const above = ((2 * (cy - y)) / this.height) * v;
    const way = ahead.map(
      (one, k) => one + across * right[k]! + above * up[k]!,
    ) as [number, number, number];
    const long = Math.hypot(...way);
    return {
      from: this.pose().eye,
      way: [way[0] / long, way[1] / long, way[2] / long],
    };
  }

  /** Où ce point tombe à l'écran ; loin en dehors s'il est derrière la caméra */
  project(x: number, y: number, z: number): [number, number] {
    const { ahead, right, up } = this.axes();
    const { eye } = this.pose();
    const from: Vec = [x - eye[0], y - eye[1], z - eye[2]];
    const deep = Math.max(1e-3, dot(from, ahead));
    const [h, v] = this.lens();
    const [cx, cy] = this.middle;
    return [
      cx + (dot(from, right) / deep / h / 2) * this.width,
      cy - (dot(from, up) / deep / v / 2) * this.height,
    ];
  }

  private lens(): readonly [number, number] {
    const v = Math.tan((FOV * DEG) / 2);
    return [(v * this.width) / this.height, v];
  }

  private axes(): { ahead: Vec; right: Vec; up: Vec } {
    const { yaw, far } = this.state;
    const { high, low, near, far: end } = TILT;
    const share = clamp((far - near) / (end - near), 0, 1);
    const tilt = low + (high - low) * share * (2 - share);
    const [cos, sin] = [Math.cos(yaw), Math.sin(yaw)];
    const [flat, down] = [Math.cos(tilt), Math.sin(tilt)];
    return {
      ahead: [-sin * flat, -down, -cos * flat],
      right: [cos, 0, -sin],
      up: [-sin * down, flat, -cos * down],
    };
  }

  /** Le sol sous ce pixel ; bien au-dessus de la vue, ce serait déjà le ciel */
  private under(x: number, y: number): { x: number; z: number } {
    const [w, h] = [this.width, this.height];
    const ray = this.ray(clamp(x, -w / 2, 1.5 * w), clamp(y, -h / 2, 1.5 * h));
    return floorAt(ray, this.storey)!;
  }

  /** Ramène ce point du sol sous ce pixel */
  private slide(spot: { x: number; z: number }, x: number, y: number): void {
    const now = this.under(x, y);
    this.state.x += spot.x - now.x;
    this.state.z += spot.z - now.z;
    this.settle();
  }

  private settle(): void {
    const { x, z, w, d } = this.rect;
    this.state.x = clamp(this.state.x, x - ROAM, x + w + ROAM);
    this.state.z = clamp(this.state.z, z - ROAM, z + d + ROAM);
    this.onMove();
  }
}
