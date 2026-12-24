import { MeshBasicNodeMaterial, type Node } from "three/webgpu";
import {
  attribute,
  float,
  hash,
  mix,
  normalWorld,
  positionViewDirection,
  smoothstep,
  time,
  uv,
  vec2,
  vec3,
} from "three/tsl";

/** Des carrés de couleur aussi gros que ceux des textures : 32 par mètre */
const GRAIN = 32;
/** Largeur du carré que couvrent les UV d'une flaque (m) */
const SPAN = 64;
/** Côtés d'un filet d'eau, et filets que les UV distinguent (voir jet, tower.py) */
const SIDES = 6;
const JETS = 16;

/**
 * L'eau d'un décor : flaques, bassins, filets qui tombent et ronds à la surface, en un
 * seul maillage transparent (`water` dans le .glb, voir `pool`, `jet` et `ripple` de
 * design/tower/tower.py). Le second jeu d'UV dit la sorte, puis 1 au milieu et 0 au bord.
 * `light` : la lumière calculée d'avance.
 */
export function water(light: Node<"vec3">): MeshBasicNodeMaterial {
  const material = new MeshBasicNodeMaterial({
    ...{ transparent: true, depthWrite: false, forceSinglePass: true },
  });
  const [at, sort, edge] = [uv(0), uv(1).x, uv(1).y];

  // ---- flaques et bassins : deux houles croisées, dont les crêtes brillent
  const p = at
    .mul(SPAN * GRAIN)
    .floor()
    .div(GRAIN);
  const swell = p.x
    .mul(5.1)
    .add(time.mul(0.9))
    .add(p.y.mul(3.3).sub(time.mul(0.6)).sin().mul(1.6))
    .sin();
  const cross = p.y
    .mul(6.3)
    .sub(time.mul(0.7))
    .add(p.x.mul(2.7).add(time.mul(0.5)).sin().mul(1.9))
    .sin();
  const crest = swell.mul(cross);
  const glint = smoothstep(0.72, 0.86, crest);
  // (vue de biais, l'eau renvoie la lumière ; vue d'en haut, on voit le sol)
  const slant = normalWorld.y.sub(positionViewDirection.dot(normalWorld));
  const shine = slant.clamp(0, 1).pow(2);
  const basin = sort.greaterThan(0.17).select(1, 0);
  // (le bord suit le grain, et boit un liseré plus sombre)
  const inside = smoothstep(0.03, 0.09, edge);
  const poolColor = mix(
    ...([vec3(0.13, 0.3, 0.4), vec3(0.09, 0.33, 0.5)] as const),
    basin,
  )
    .add(
      vec3(0.2, 0.3, 0.38).mul(shine).mul(basin.oneMinus().mul(0.7).add(0.3)),
    )
    .add(crest.mul(0.05))
    .add(glint.mul(vec3(0.22, 0.32, 0.36)));
  const poolAlpha = mix(float(0.5), float(0.84), basin)
    .add(shine.mul(0.22))
    .add(glint.mul(0.12))
    .mul(inside);

  // ---- filets : des traits clairs qui descendent, de plus en plus vite
  const lane = at.x.mul(JETS * SIDES).floor();
  const fall = at.y.mul(2).sub(time).mul(16);
  const beat = fall.add(hash(lane).mul(97)).mod(512).floor();
  const streak = hash(beat.add(lane.mul(512)));
  const jetColor = mix(
    ...([vec3(0.16, 0.44, 0.62), vec3(0.72, 0.92, 1)] as const),
    streak.mul(streak),
  );
  const jetAlpha = streak.mul(0.4).add(0.45);

  // ---- ronds : deux anneaux qui s'élargissent, puis s'effacent
  const q = at.mul(2).sub(1).mul(10).round().div(10);
  const far = vec2(q.x, q.y).length();
  const wave = far.mul(1.6).sub(time.mul(1.7)).fract();
  const ring = smoothstep(0.62, 0.8, wave).mul(far.oneMinus().clamp(0, 1));

  const isJet = sort.greaterThan(0.5);
  const isRing = sort.greaterThan(0.83);
  const bright = light.add(0.12);
  material.colorNode = isRing
    .select(vec3(0.66, 0.86, 0.95), isJet.select(jetColor, poolColor))
    .mul(bright);
  material.opacityNode = isRing.select(
    ring.mul(0.75),
    isJet.select(jetAlpha, poolAlpha),
  );
  return material;
}

/** La lumière rangée dans la couleur des sommets, en racine carrée divisée par `gain` */
export function bakedLight(gain: number): Node<"vec3"> {
  const stored = attribute<"vec4">("color", "vec4").rgb;
  return stored.mul(stored).mul(gain);
}
