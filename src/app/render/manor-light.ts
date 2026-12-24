import { MeshLambertNodeMaterial, type Texture } from "three/webgpu";
import {
  attribute,
  mix,
  positionLocal,
  positionWorld,
  texture,
  time,
  uniform,
  uv,
  vec3,
} from "three/tsl";

/** La plus forte lumière rangée dans la couleur des sommets (voir manor.py) */
const BRIGHT = 2.5;
/** Ce qu'il reste du ciel au fond d'une pièce sans fenêtre */
const INDOORS = 0.34;
/** La lune sur les murs et l'herbe ; plus forte sans courant, le temps que l'œil s'y fasse */
const MOON = { lit: 0.05, cut: 0.26 };
/** Ce qu'un éclair ajoute aux lumières de la scène (voir Stage.power), à peu près */
const BLAZE = 2.6;
const FLAME = vec3(1, 0.62, 0.3);
const COLD = vec3(0.62, 0.74, 1);

/** Le courant et l'éclair, pour toutes les matières du manoir */
export class ManorLight {
  readonly power = uniform(1);
  readonly flash = uniform(0);

  /**
   * Trois lumières calculées d'avance : les lampes (couleur du sommet), qui
   * s'éteignent avec le courant ; les bougies et les feux (second jeu d'UV), qui
   * restent ; et ce que le sommet voit du ciel, pour la lune et les éclairs.
   * `cloth` : un tissu, dont la transparence dit combien il flotte.
   */
  lit(map: Texture, cloth = false): MeshLambertNodeMaterial {
    const material = new MeshLambertNodeMaterial({ map, flatShading: true });
    const paint = texture(map, uv()).rgb;
    const kept = attribute<"vec4">("color", "vec4");
    const [fire, sky] = [uv(1).x, uv(1).y.oneMinus()];
    // (près d'une fenêtre, un éclair suffit à tout blanchir)
    const lit = sky.mul(sky.oneMinus().mul(1.6).add(1));
    // (chaque feu tremble un peu, à sa façon)
    const { x, z } = positionWorld;
    const place = x.mul(0.35).floor().add(z.mul(0.35).floor().mul(1.7));
    const quiver = time
      .mul(9)
      .add(place)
      .sin()
      .mul(time.mul(13.7).add(place.mul(2.3)).sin())
      .mul(0.07)
      .add(1);
    const candle = fire.mul(fire).mul(BRIGHT).mul(quiver);
    const lamps = kept.rgb.mul(kept.rgb).mul(BRIGHT).mul(this.power);
    const shade = cloth ? 0.9 : kept.a;
    // (l'éclair n'entre que par les fenêtres)
    const shut = this.flash.mul(BLAZE).add(1).reciprocal().mul(INDOORS);
    const moon = mix(MOON.cut, MOON.lit, this.power);
    material.colorNode = paint.mul(shade).mul(mix(shut, 1, sky));
    material.emissiveNode = paint.mul(
      lamps
        .add(FLAME.mul(candle))
        .mul(1.5)
        .add(
          COLD.mul(shade).mul(lit.mul(this.flash).mul(0.85).add(sky.mul(moon))),
        ),
    );
    if (cloth) {
      const at = positionLocal;
      const phase = at.x.mul(1.3).add(at.y.mul(1.9)).add(at.z.mul(1.6));
      const wave = time.mul(1.7).sub(phase).sin();
      const flap = time.mul(3.9).sub(phase.mul(1.6)).sin().mul(0.35);
      material.positionNode = at.add(
        vec3(0.09, 0.01, 0.09).mul(wave.add(flap)).mul(kept.a),
      );
    }
    return material;
  }
}
