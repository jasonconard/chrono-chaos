import {
  float,
  floor,
  fract,
  hash,
  max,
  mix,
  positionWorld,
  step,
  time,
  uv,
  vec2,
} from "three/tsl";
import type { Node } from "three/webgpu";
import { type Layout, blinksIn } from "../craft/sheets";

/** Un voyant occupe au plus cette place dans la planche (pixels) */
const LED = [3, 8] as const;
/** Plus clair que cela (en lumière linéaire), c'est un voyant ; sinon, la tôle autour */
const BRIGHT = 0.3;
/** Un voyant change au plus tant de fois par seconde, et brille tant du temps */
const [PACE, ON] = [5, 0.7];
/** Éteint, il lui reste cette part */
const DARK = 0.12;

/**
 * Les voyants des serveurs clignotent, chacun à son rythme et sans rien à calculer hors de
 * la carte graphique. Une carte sans bureaux garde sa matière telle quelle.
 */
export function blinking(paint: Node<"vec3">, layout: Layout): Node<"vec3"> {
  const place = blinksIn(layout);
  if (!place) {
    return paint;
  }
  const [x, y, w, h] = place;
  const pixel = uv().mul(vec2(layout.wide, layout.high)).sub(vec2(x, y));
  const inside = step(0, pixel.x)
    .mul(step(pixel.x, w))
    .mul(step(0, pixel.y))
    .mul(step(pixel.y, h));
  const lit = step(BRIGHT, max(paint.r, max(paint.g, paint.b)));
  // Deux baies voisines ont le même dessin : leur place dans la carte les distingue
  const bay = floor(positionWorld.div(2).add(0.37));
  const led = floor(pixel.x.div(LED[0]))
    .add(floor(pixel.y.div(LED[1])).mul(47))
    .add(bay.x.mul(7).add(bay.y.mul(31)).add(bay.z.mul(61)).add(5000));
  const own = hash(led);
  const beat = floor(time.mul(own.mul(PACE).add(0.4)).add(own.mul(19)));
  const off = step(ON, fract(hash(led.add(beat.mul(173)))));
  return paint.mul(mix(float(1), float(DARK), inside.mul(lit).mul(off)));
}
