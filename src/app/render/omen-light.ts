import {
  BufferAttribute,
  type BufferGeometry,
  Color,
  type Matrix4,
  Vector3,
} from "three/webgpu";
import {
  attribute,
  cameraPosition,
  float,
  fog,
  mix,
  positionWorld,
  rangeFogFactor,
  smoothstep,
  step,
  uniform,
  vec3,
} from "three/tsl";
import { EDGE, EMBER, type Omen, turnedAt } from "./omen";
import type { Lantern } from "./omen-lanterns";

/** Distance où sa lueur a perdu la moitié de sa force, et où il n'en reste rien (m) */
const [HALF, LAST] = [1.5, 5.5];
const SHEET = { wide: 1024, high: 2048 } as const;

/** Ce que la bascule règle dans toutes les matières du quartier */
export class OmenLight {
  readonly dark = uniform(0);
  readonly flicker = uniform(0);
  readonly red = uniform(0);
  readonly words = uniform(0);
  readonly time = uniform(0);

  update(time: number, { dark, flicker, red, words }: Omen): void {
    this.time.value = time;
    this.dark.value = dark;
    this.flicker.value = flicker;
    this.red.value = red;
    this.words.value = words;
  }

  /** Ce qu'il reste de courant ici : le même calcul que `currentAt` (omen.ts) */
  current() {
    const { dark, flicker, time } = this;
    const { x, y, z } = positionWorld;
    const bend = z.mul(0.41).add(y.mul(0.3)).sin().mul(1.7);
    const broad = x.mul(0.53).add(bend).sin().mul(0.3);
    const fine = z
      .mul(0.67)
      .sub(x.mul(0.29))
      .add(y.mul(0.9))
      .add(2)
      .sin()
      .mul(0.2);
    const luck = broad.add(fine).add(0.5);
    const holds = smoothstep(dark.sub(EDGE), dark.add(EDGE), luck)
      .mul(1 - EMBER)
      .add(EMBER);
    const where = x.mul(0.83).sub(z.mul(0.47)).add(y.mul(0.6)).add(4).sin();
    const shaky = smoothstep(0.1, 0.3, where);
    const fit = smoothstep(0.35, 0.5, time.mul(1.3).add(luck.mul(31)).sin());
    const buzz = time.mul(41).add(luck.mul(57)).sin().mul(time.mul(17).sin());
    const beat = smoothstep(-0.1, 0.1, buzz);
    const off = flicker.mul(shaky).mul(fit).mul(beat);
    return mix(float(1), holds, step(0.0001, dark)).mul(off.oneMinus());
  }

  /** Le décalage vers l'autre texte de cette enseigne, une fois son tour venu ; noire un instant */
  turned() {
    const { xyz: own } = attribute<"vec4">("omen", "vec4");
    const { words } = this;
    const done = step(own.z, words).mul(step(0.001, own.z));
    const near = words.sub(own.z).abs();
    const blink = step(near, 0.035).mul(step(0.001, own.z));
    return { shift: own.xy.mul(done), shown: blink.mul(0.94).oneMinus() };
  }

  /** La lueur rouge des lanternes voisines */
  glow() {
    return attribute<"vec4">("omen", "vec4").w.mul(this.red);
  }
}

/** Écrit dans chaque sommet son autre texte (décalage, tour) et la lueur des lanternes autour */
export function mark(
  geometry: BufferGeometry,
  matrix: Matrix4,
  lanterns: readonly Lantern[],
): void {
  const place = geometry.getAttribute("position");
  const sheet = geometry.getAttribute("uv");
  const out = new Float32Array(place.count * 4);
  const at = new Vector3();
  for (let i = 0; i < place.count; i++) {
    const turn = turnedAt(
      sheet.getX(i) * SHEET.wide,
      sheet.getY(i) * SHEET.high,
    );
    if (turn) {
      out.set([turn.dx / SHEET.wide, turn.dy / SHEET.high, turn.fate], i * 4);
    }
    at.fromBufferAttribute(place, i).applyMatrix4(matrix);
    let glow = 0;
    for (const [x, y, z] of lanterns) {
      if (Math.abs(at.x - x) > LAST) {
        continue;
      }
      const far = Math.hypot(at.x - x, at.y - y, at.z - z);
      if (far < LAST) {
        glow += (1 / (1 + (far / HALF) ** 2)) * (1 - (far / LAST) ** 2);
      }
    }
    out[i * 4 + 3] = Math.min(1.4, glow);
  }
  geometry.setAttribute("omen", new BufferAttribute(out, 4));
}

/** Hauteur de la brume (m), et ce qu'elle cache par mètre traversé, au plus */
const MIST = { tall: 1.15, thick: 0.13, most: 0.7 } as const;

/**
 * La brume au ras du sol, calculée dans la brume du lointain : aucun dessin de plus, et
 * elle passe devant les jambes de tout le monde.
 */
export class LowMist {
  readonly level = uniform(0);
  readonly time = uniform(0);
  readonly tint = uniform(new Color("#59618c"));

  node(haze: Color, near: number, far: number) {
    const { x, y, z } = positionWorld;
    const { time, level } = this;
    const drift = x
      .mul(0.45)
      .add(time.mul(0.22))
      .add(z.mul(0.31).sub(time.mul(0.13)).sin().mul(1.6))
      .sin();
    const roll = z.mul(0.93).sub(x.mul(0.38)).add(time.mul(0.31)).sin();
    const tall = drift.mul(0.24).add(roll.mul(0.14)).add(1).mul(MIST.tall);
    const eye = cameraPosition.y;
    const [low, high] = [y.min(eye), y.max(eye)];
    // (la part du regard qui passe sous le haut de la brume)
    const inside = tall
      .sub(low)
      .div(high.sub(low).max(0.05))
      .clamp(0, 1)
      .mul(positionWorld.sub(cameraPosition).length());
    const veil = inside
      .mul(-MIST.thick)
      .mul(level)
      .exp()
      .oneMinus()
      .mul(MIST.most);
    const distant = rangeFogFactor(float(near), float(far));
    const both = veil.oneMinus().mul(distant.oneMinus()).oneMinus();
    const share = veil.div(both.max(0.0001)).clamp(0, 1);
    return fog(mix(vec3(haze.r, haze.g, haze.b), this.tint, share), both);
  }
}
