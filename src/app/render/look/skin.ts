import {
  Color,
  type MeshPhysicalMaterial,
  MeshPhysicalNodeMaterial,
  type Node,
  SRGBColorSpace,
  type Texture,
} from "three/webgpu";
import {
  attribute,
  color,
  dFdx,
  dFdy,
  Fn,
  float,
  fwidth,
  mix,
  select,
  smoothstep,
  texture,
  uniform,
  uv,
  vec2,
} from "three/tsl";
import {
  BROW,
  DRAWN,
  type EyeTrace,
  MEET,
  type MouthTrace,
  TOP,
  type Traces,
  widened,
} from "./airs";
import type { Size, Tile } from "./catalog";

type Num = Node<"float">;

/** Où passe le trait des cils sous le bord de la paupière, et ce qui descend sans s'étirer (m) */
const EDGE = 0.001;
const FIRM = 0.0036;
/** La peau qui s'étire au-dessus de l'œil, et dessous */
const ABOVE = 0.0115;
const BELOW = 0.009;
/** Sous la lèvre du bas, la peau s'étire sur cette hauteur */
const CHIN = 0.018;
/** Sous le nez, la lèvre du haut se tasse */
const NOSE = 0.02;
/** Les yeux au-dessus, la bouche en dessous */
const HALF = 1.712;

/** Les réglages d'un visage, à changer à chaque image */
export function dials() {
  return {
    ...{ lidL: uniform(0), lidR: uniform(0), squint: uniform(0) },
    ...{ jaw: uniform(0), round: uniform(0), teeth: uniform(0) },
    ...{ gaze: uniform(0) },
  };
}
export type Dials = ReturnType<typeof dials>;

/**
 * La peau d'un visage qui vit : les paupières glissent sur les yeux, le regard bouge et la
 * bouche s'ouvre, en allant lire ailleurs dans la texture. Rien n'est redessiné : couleurs,
 * maquillage et barbe restent ceux du personnage.
 */
export function livingSkin(
  from: MeshPhysicalMaterial,
  { eye, mouth, brow = BROW }: Traces,
  tile: Tile,
  [wide, high]: Size,
  knobs: Dials,
  /** Le visage remis à plat dans sa propre texture (troupe-face.ts) ; sinon, il y est déjà */
  flat: Texture | null = null,
): MeshPhysicalNodeMaterial {
  const material = new MeshPhysicalNodeMaterial();
  const { map, side, roughness, metalness, specularIntensity } = from;
  material.setValues({ map, side, roughness, metalness, specularIntensity });

  material.colorNode = Fn(() => {
    // (varyings : sur la peau ou non, la descente de la mâchoire ici, et celle du menton)
    const skin = attribute<"vec3">("skin", "vec3");
    const spot = flat ? attribute<"vec2">("flat", "vec2") : uv();
    const x = spot.x
      .mul(wide)
      .sub(tile[0] + DRAWN.middle)
      .div(DRAWN.scale);
    const z = float(TOP).sub(
      spot.y
        .mul(high)
        .sub(tile[1] + DRAWN.top)
        .div(DRAWN.scale),
    );
    // (calculés d'avance : une pente ne vaut rien dans la branche d'un « select »)
    const still = texture(map as Texture, uv()).rgb.toVar();
    const [slopeX, slopeY] = [dFdx(spot).toVar(), dFdy(spot).toVar()];
    // (les pentes d'origine : la paupière et la lèvre n'ont pas de couture)
    const read = (at: Num, up: Num): Node<"vec3"> => {
      const place = vec2(
        at.mul(DRAWN.scale).add(tile[0] + DRAWN.middle),
        float(TOP)
          .sub(up)
          .mul(DRAWN.scale)
          .add(tile[1] + DRAWN.top),
      ).div(vec2(wide, high));
      return texture(flat ?? (map as Texture), place).grad(slopeX, slopeY).rgb;
    };
    const soft = fwidth(z).max(0.00005).toVar();
    const onEyes = z.greaterThan(HALF);
    const eyes = lids(x, z, eye, brow, knobs);
    const lips = parted(x, z, skin, mouth, knobs, soft);

    const upper = read(
      select(onEyes, x, lips.x),
      select(onEyes, eyes.upper, lips.upper),
    );
    const lower = read(
      select(onEyes, x, lips.x),
      select(onEyes, eyes.lower, lips.lower),
    );
    const ball = read(eyes.x, eyes.ball).mul(eyes.shade);
    const open = mix(
      ball,
      lower,
      smoothstep(soft, soft.negate(), eyes.fromLow),
    );
    const eyed = mix(
      open,
      upper,
      smoothstep(soft.negate(), soft, eyes.fromHigh),
    );
    const inside = mix(
      mix(upper, lips.dark, smoothstep(0, soft, lips.gap)),
      lower,
      smoothstep(soft, soft.negate(), lips.fromLow),
    );
    const spoken = mix(
      inside,
      upper,
      smoothstep(soft.negate(), soft, lips.fromHigh),
    );
    const living = select(onEyes, eyed, spoken);
    return select(skin.x.greaterThan(0.5), living, still);
  })();
  return material;
}

/**
 * Les paupières en coque prennent leur couleur moyenne en se fermant (attribut « lid » :
 * -1 à gauche, 1 à droite) : leur dessous, peint sombre, vient alors devant l'œil
 */
export function shutLids(
  from: MeshPhysicalMaterial,
  [red = 0, green = 0, blue = 0]: readonly number[],
  { lidL, lidR }: Dials,
): MeshPhysicalMaterial {
  const node = from as unknown as MeshPhysicalNodeMaterial;
  const living = node.isNodeMaterial && node.colorNode;
  const material = living ? node : new MeshPhysicalNodeMaterial();
  if (!living) {
    const { map, side, roughness, metalness, specularIntensity } = from;
    material.setValues({ map, side, roughness, metalness, specularIntensity });
  }
  const bare = living
    ? (living as Node<"vec3">)
    : texture(from.map as Texture, uv()).rgb;
  const lid = attribute<"float">("lid", "float");
  const shut = lid.negate().max(0).mul(lidL).add(lid.max(0).mul(lidR));
  const tint = new Color().setRGB(
    ...([red / 255, green / 255, blue / 255] as const),
    SRGBColorSpace,
  );
  material.colorNode = mix(bare, color(tint), smoothstep(0.2, 0.8, shut));
  return material as unknown as MeshPhysicalMaterial;
}

/** Les courbes de l'œil (parts_visage.py), à `e` de son milieu, depuis sa hauteur */
function curves(eye: EyeTrace, e: Num): readonly [Num, Num] {
  const bow = (by: Num, power: number): Num =>
    by
      .abs()
      .max(0.0001)
      .pow(power)
      .oneMinus()
      .clamp(0, 1)
      .max(0.00001)
      .pow(0.62);
  const slope = e.mul(eye.tilt);
  return [
    bow(e.mul(0.98).sub(0.04), 2.4).mul(eye.oh).min(eye.cap).add(slope),
    bow(e, 2.2).mul(-eye.ob).add(slope),
  ];
}

/** Où lire une peau dont le bord a glissé de `by` : `d` depuis le bord, étirée ou serrée jusqu'à `reach` */
function slide(d: Num, by: Num, reach: number): Num {
  const share = float(reach - FIRM).div(by.add(reach - FIRM));
  return select(
    d.lessThan(FIRM),
    d,
    select(
      d.lessThan(by.add(reach)),
      d.sub(FIRM).mul(share).add(FIRM),
      d.sub(by),
    ),
  );
}

function lids(x: Num, z: Num, eye: EyeTrace, brow: number, knobs: Dials) {
  const side = select(x.lessThan(0), float(-1), float(1));
  const e = x.abs().sub(eye.ox).div(eye.ow);
  const up = z.sub(eye.oz);
  const [high, low] = curves(eye, e);
  const tall = high.sub(low);
  const more = widened(eye);
  const lid = select(x.lessThan(0), knobs.lidL, knobs.lidR);
  const shut = lid.max(0);
  const wide = lid.min(0).negate();

  const down = tall.mul(shut.mul(MEET).sub(wide.mul(more)));
  const rise = tall.mul(
    shut.mul(1 - MEET).add(knobs.squint.mul(shut.oneMinus()).mul(0.24)),
  );
  const top = high.sub(down);
  const bottom = low.add(rise);
  // (chaque bord emporte le trait des cils, puis la peau d'après s'étire)
  const fromHigh = up.sub(top).add(EDGE);
  const fromLow = up.sub(bottom).sub(EDGE * 0.6);
  const reach = Math.min(ABOVE, brow - eye.oz - Math.min(eye.oh, eye.cap));
  const upper = slide(fromHigh, down, reach).add(high).sub(EDGE);
  const lower = low.add(EDGE * 0.6).sub(slide(fromLow.negate(), rise, BELOW));

  // (le blanc suit les courbes : le regard glisse sans jamais sortir de l'œil)
  const seen = e
    .sub(side.mul(knobs.gaze).mul(0.17))
    .clamp(e.min(-0.9), e.max(0.84));
  const [seenHigh, seenLow] = curves(eye, seen);
  const stretched = up
    .sub(low)
    .div(tall.mul(wide.mul(more).add(1)).max(0.0001));
  const inEye = e.abs().lessThan(1);
  return {
    x: select(inEye, seen.mul(eye.ow).add(eye.ox).mul(side), x),
    ball: select(inEye, mix(seenLow, seenHigh, stretched).add(eye.oz), z),
    // (l'ombre de la paupière sur l'œil)
    shade: mix(
      float(1),
      smoothstep(0, 0.006, top.sub(up)).mul(0.4).add(0.6),
      shut.mul(4).min(1),
    ),
    ...{ upper: upper.add(eye.oz), lower: lower.add(eye.oz) },
    ...{ fromHigh, fromLow },
  };
}

function parted(
  x: Num,
  z: Num,
  skin: Node<"vec3">,
  mouth: MouthTrace,
  knobs: Dials,
  soft: Num,
) {
  const { mw, mc, ms, dents, mz, slant = 0 } = mouth;
  const up = z.sub(mz);
  // (la bouche se resserre, et la peau autour s'étire d'autant)
  const near = smoothstep(0.026, 0.005, up.abs()).mul(
    smoothstep(0.058, 0.022, x.abs()),
  );
  const at = x.mul(knobs.round.mul(near).mul(0.62).add(1));
  const far = at.abs();
  const grin = far
    .div(0.86 * mw)
    .pow(2)
    .oneMinus()
    .max(0.00001)
    .pow(0.6)
    .mul(dents * 0.65 + (dents ? 0.0009 : 0));
  const line = at
    .mul(at)
    .sub(mw ** 2 * 0.42)
    .mul(mc)
    .add(smoothstep(0.001, mw, at).mul(ms))
    .add(at.mul(slant))
    .sub(grin);

  // (la hauteur vraie, mâchoire ouverte : la lèvre du haut n'a pas bougé)
  const real = up.add(skin.y.mul(knobs.jaw));
  const chin = skin.z.mul(knobs.jaw).negate();
  const bow = far
    .div(mw * 0.9)
    .pow(2)
    .oneMinus()
    .max(0)
    .sqrt();
  // (en rond, la lèvre du haut se relève elle aussi)
  const rise = bow.mul(chin).mul(knobs.round).mul(0.36);
  const above = real.sub(line).sub(rise);
  const gap = bow.mul(chin).add(rise);
  const below = above.add(gap);
  const held = below.div(chin.add(rise).sub(gap).div(CHIN).add(1));
  const lower = select(
    held.greaterThan(-CHIN),
    held,
    above.add(rise).add(chin),
  );

  // (resserrée, la bouche a aussi des lèvres moins hautes)
  const pucker = (d: Num): Num =>
    d.mul(smoothstep(0.02, 0.006, d).mul(knobs.round).mul(0.35).add(1));

  const deep = above.negate();
  const teeth = mix(
    gap.mul(0.3).min(0.0026).mul(knobs.round.mul(0.75).oneMinus()),
    gap,
    knobs.teeth,
  ).mul(dents ? 0 : 1);
  const tongue = far
    .div(mw * 0.6)
    .pow(2)
    .add(gap.mul(1.05).sub(deep).div(gap.mul(0.42).max(0.0001)).pow(2));
  const throat = mix(
    color("#b4564e"),
    color("#3d1216"),
    smoothstep(0.85, 1.05, tongue),
  );
  return {
    x: at,
    upper: pucker(slide(above, rise.negate(), NOSE))
      .add(line)
      .add(mz),
    lower: line.sub(pucker(lower.negate())).add(mz),
    dark: mix(
      throat,
      color("#f1ebe2"),
      smoothstep(soft.negate(), soft, teeth.sub(deep)),
    ),
    fromHigh: above,
    fromLow: below,
    gap,
  };
}
