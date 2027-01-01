import {
  Group,
  Mesh,
  type MeshLambertMaterial,
  type Node,
  MeshLambertNodeMaterial,
  NearestFilter,
  type Object3D,
  type Texture,
  Vector3,
} from "three/webgpu";
import {
  attribute,
  cameraPosition,
  color,
  float,
  int,
  mix,
  positionLocal,
  positionWorld,
  smoothstep,
  step,
  texture,
  time,
  uniform,
  uv,
  vec2,
  vec3,
} from "three/tsl";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { FLOORS, type Tone } from "../sim/karaoke-shell";
import { BOARDS, KARAOKE, THINGS } from "../sim/karaoke";
import { LIGHTS, VENTS } from "../sim/karaoke-lights";
import { createRng } from "../sim/rng";
import type { World } from "../sim/world";
import type { Decor } from "./decor";
import { CAT_PARTS, type CatPart, CatsShow } from "./cats-show";
import { KettleView } from "./kettle-view";
import { Swarm } from "./swarm";
import { shadeUnder } from "./cars-view";
import { type Fate, Glows, type Lamp, Steam, shade, swell } from "./neon";
import { night, redden } from "./night";
import { type Omen, currentAt } from "./omen";
import { LANTERNS } from "./omen-lanterns";
import { OmenLight, mark } from "./omen-light";
import { TURNED_SCREENS } from "./omen-signs";
import { LuckyCat } from "./lucky-cat";

/** La plus forte lumière rangée dans la couleur des sommets (voir karaoke.py) */
const BRIGHT = 2.5;
const TONES: Record<Tone, string> = {
  ...{ red: "#ff4a36", pink: "#ff5ab4", blue: "#4a8cff", cyan: "#4ae4ff" },
  ...{ green: "#5dff98", gold: "#ffb860", pale: "#dcecff" },
};
/** Ce qui éclaire le quartier, pour ce que le jeu y pose lui-même */
export const KARAOKE_LAMPS: readonly Lamp[] = LIGHTS.map(
  ({ at, size, tone }) => ({ at, size, tint: TONES[tone] }),
);
/** La planche (px) ; les façades vues par les flaques, et les images des écrans (atlas.py) */
const SHEET = { wide: 1024, high: 2048 } as const;
const STRIP = { wide: 448, high: 112, top: 1824 } as const;
const FRAME = { wide: 256, high: 112 } as const;
const SCREENS = { x: 512, y: 1824 } as const;
/** Les façades : leur distance au milieu de l'avenue, leur longueur, leur hauteur (m) */
const FRONT = { far: 5, long: 56, tall: 14 } as const;
/** Un écran géant garde son image ce temps-là (s) */
const SHOWN = 4.5;
/** L'enseigne du bar grésille */
const BAR = BOARDS.find(({ kind }) => kind === "bar")!;
/** Le train aérien : sa voie, sa course, sa vitesse, et l'attente (s) */
const RAIL = { x: 62, y: 7.4, end: 118, speed: 17, every: [14, 30] } as const;
const PARTS = [
  ...(["rue-o", "rue", "rue-e", "sud-o", "sud", "sud-e"] as const),
  ...(["jeux", "resto", "hotel", "chant"] as const),
] as const;
const DISHES = ["plat-0", "plat-1", "plat-2", "plat-3"] as const;

/** Ce que perdent les murs sous la lune quand tout s'éteint */
const SUNK = 0.68;
/** Une lampe si près d'une lanterne, c'est elle qui l'éclaire (m) */
const HELD = 2.2;

const middle = BAR.min.map((low, k) => (low + BAR.max[k]!) / 2);

/**
 * Tout ce qui habille Karaoké-chō (design/karaoke/karaoke.py) : la rue en six morceaux et
 * l'intérieur des quatre immeubles, éclairés d'avance par les néons ; puis les halos, les
 * enseignes dans l'asphalte mouillé, la vapeur, le train et les écrans géants.
 */
export class KaraokeView implements Decor {
  readonly root = new Group();
  onNoise: Decor["onNoise"] = null;
  readonly dishes: readonly Mesh[];
  private readonly glows = new Glows(
    LIGHTS.filter(({ out }) => out).map(({ at, size, tone }) => ({
      ...{ at, size, tint: TONES[tone] },
      hums: Math.hypot(...at.map((v, k) => v - middle[k]!)) < 1,
    })),
    KARAOKE.blocks,
    (_, z) => (Math.abs(z) < 3 ? FLOORS.road : FLOORS.street),
  );
  private readonly steam = new Steam(VENTS);
  private readonly sky = night(new Vector3(-7, 14, 8));
  private readonly rng = createRng(47);
  private readonly train = new Group();
  private readonly kettle: KettleView;
  private readonly cats: CatsShow;
  private readonly lucky: LuckyCat;
  /** L'enseigne qui grésille : 1 allumée */
  private readonly hum = uniform(1);
  /** L'image des écrans géants */
  private readonly page = uniform(0);
  /** Où en est la bascule, et depuis quand elle vit (s) */
  private now: Omen | null = null;
  private age = 0;
  private readonly held = new Set<Lamp["at"]>();
  private readonly fate: Fate = {
    glare: ({ at }) => {
      if (!this.now || (this.held.has(at) && this.now.red > 0.5)) {
        return 1;
      }
      return currentAt(...at, this.age, this.now);
    },
    red: ({ at }) => (this.held.has(at) ? (this.now?.red ?? 0) : 0),
  };
  private buzz = 3;
  private wait = 6;
  private side = 1;
  private time = 0;

  private constructor(
    parts: readonly Mesh[],
    far: Mesh,
    train: Mesh,
    screens: Mesh,
    monster: Mesh,
    cat: Readonly<Record<CatPart, Mesh>>,
    { cloths, paw, dishes }: Extras,
    map: Texture,
    private readonly dusk: OmenLight | null,
  ) {
    const lit = drenched(map, this.hum, dusk);
    for (const mesh of [...parts, far, train, monster, paw, ...dishes]) {
      mesh.material = lit;
    }
    if (dusk) {
      for (const mesh of [
        ...[...parts, far, train, monster, paw, cloths],
        ...[...dishes, ...Object.values(cat)],
      ]) {
        mesh.updateMatrix();
        mark(mesh.geometry, mesh.matrix, LANTERNS);
      }
      for (const { at } of LIGHTS) {
        const near = (one: (typeof LANTERNS)[number]) =>
          Math.hypot(...one.map((v, k) => v - at[k]!)) < HELD;
        if (LANTERNS.some(near)) {
          this.held.add(at);
        }
      }
    }
    parts.forEach((mesh) => (mesh.receiveShadow = true));
    cloths.material = blown(drenched(map, this.hum, dusk));
    this.dishes = dishes;
    this.lucky = new LuckyCat(
      paw,
      THINGS.find(({ kind }) => kind === "chat-bonheur")!,
    );
    this.root.add(cloths, this.lucky.root);
    screens.material = playing(map, this.page, dusk);
    this.train.add(train);
    this.train.visible = false;
    this.root.add(
      ...parts,
      far,
      screens,
      this.train,
      shade(shadeUnder(KARAOKE.blocks, KARAOKE.cars)),
    );
    monster.receiveShadow = true;
    this.kettle = new KettleView(monster, KARAOKE.kettle!);
    this.root.add(this.kettle.root);
    const many = KARAOKE.cats!.length;
    const swarm = new Swarm<CatPart>(
      ...([
        {
          cat: cat.cat.geometry,
          head: cat.head.geometry,
          tail: cat.tail.geometry,
        },
        { cat: many, head: many, tail: many },
        lit,
      ] as const),
    );
    for (const name of CAT_PARTS) {
      cat[name].updateMatrix();
    }
    this.cats = new CatsShow((name, i, pose) => {
      pose.updateMatrix();
      swarm.put(name, i, pose.matrix.multiply(cat[name].matrix));
    });
    this.root.add(swarm.mesh);
    this.root.add(this.glows.root, this.steam.mesh, this.sky);
  }

  /** `haunted` : la Horde y joue, le quartier basculera */
  static async load(url: string, haunted = false): Promise<KaraokeView> {
    const { scene } = await new GLTFLoader().loadAsync(url);
    const part = (name: string) => {
      const mesh = scene.getObjectByName(name);
      if (!(mesh instanceof Mesh)) {
        throw new Error(`${url} : il manque ${name}`);
      }
      return mesh;
    };
    const parts = PARTS.map(part);
    const { map } = parts[0]!.material as MeshLambertMaterial;
    if (!map) {
      throw new Error(`${url} : il manque la texture`);
    }
    map.magFilter = NearestFilter;
    map.anisotropy = 4;
    return new KaraokeView(
      ...([parts, part("far"), part("train"), part("ecrans")] as const),
      part("pieuvre"),
      { cat: part("cat"), head: part("head"), tail: part("tail") },
      {
        ...{ cloths: part("toiles"), paw: part("patte") },
        dishes: DISHES.map(part),
      },
      map,
      haunted ? new OmenLight() : null,
    );
  }

  omen(now: Omen, time: number): void {
    this.now = now;
    this.age = time;
    this.dusk?.update(time, now);
    redden(this.sky, now.moon);
  }

  update(dt: number, { kettle, cats }: World, eye: Object3D): void {
    this.time += dt;
    this.page.value = Math.floor(this.time / SHOWN) % 4;
    // (la carte est longue : fixe, le ciel dépasserait la portée de la vue)
    this.sky.position.copy(eye.position);
    this.flicker(dt);
    this.pass(dt);
    const fate = this.dusk ? this.fate : undefined;
    this.glows.update(dt, eye, this.hum.value, fate);
    this.steam.update(dt, eye);
    this.kettle.update(dt, kettle, eye);
    this.cats.update(dt, eye, cats);
    this.lucky.update(dt);
  }

  tickle(): void {
    this.lucky.tickle();
  }

  /** L'enseigne du bar tient quelques secondes, puis hésite */
  private flicker(dt: number): void {
    this.buzz -= dt;
    if (this.buzz < 0) {
      const off = this.hum.value > 0.5;
      this.hum.value = off ? 0.12 + this.rng() * 0.3 : 1;
      const calm = this.rng() < 0.3 ? 4 + this.rng() * 7 : 0.05;
      this.buzz = off ? 0.04 + this.rng() * 0.12 : calm + this.rng() * 0.2;
    }
  }

  /** Une rame à un bout de l'avenue, la suivante à l'autre */
  private pass(dt: number): void {
    const { position } = this.train;
    this.wait -= dt;
    if (this.wait > 0) {
      return;
    }
    if (!this.train.visible) {
      this.train.visible = true;
      position.set(RAIL.x * this.side, RAIL.y, -RAIL.end * this.side);
    }
    position.z += RAIL.speed * this.side * dt;
    if (position.z * this.side > RAIL.end) {
      const [least, most] = RAIL.every;
      this.train.visible = false;
      this.side = -this.side;
      this.wait = least + this.rng() * (most - least);
    }
  }
}

/** Ce qui bouge à part : les tissus, la patte du chat porte-bonheur, les faux plats */
interface Extras {
  readonly cloths: Mesh;
  readonly paw: Mesh;
  readonly dishes: readonly Mesh[];
}

/** Le vent dans les bannières, les fanions et les rideaux. Tenus en haut : `a` dit leur liberté */
function blown(material: MeshLambertNodeMaterial): MeshLambertNodeMaterial {
  const { x, y, z } = positionLocal;
  const free = attribute<"vec4">("color", "vec4").a.oneMinus().mul(2);
  const beat = time.mul(2.3).add(x.mul(0.9)).add(y.mul(2.4)).add(z.mul(1.4));
  const gust = time.mul(0.6).add(x.mul(0.15)).sin().mul(0.4).add(0.8);
  const push = beat.sin().mul(gust).mul(free).mul(0.13);
  material.positionNode = positionLocal.add(vec3(push, 0, push.mul(0.6)));
  return material;
}

type Knob = ReturnType<typeof uniform<"float">>;

/**
 * La matière du quartier. Les sols du milieu de la première ligne de la planche sont
 * mouillés : dans l'avenue, le regard s'y reflète jusqu'à la façade d'en face, et lit
 * l'enseigne à sa place dans une image des deux façades. Aucun second rendu.
 */
function drenched(
  map: Texture,
  hum: Knob,
  dusk: OmenLight | null,
): MeshLambertNodeMaterial {
  const material = new MeshLambertNodeMaterial({ map, flatShading: true });
  const at = uv();
  const kept = attribute<"vec4">("color", "vec4");
  const turned = dusk?.turned();
  const paint = turned
    ? texture(map, at.add(turned.shift)).rgb
    : texture(map, at).rgb;
  const [bx, by, bz] = middle as [number, number, number];
  const near = step(positionWorld.sub(vec3(bx, by, bz)).length(), 3);
  const all = kept.rgb
    .mul(kept.rgb)
    .mul(BRIGHT)
    .mul(near.mul(hum.oneMinus()).oneMinus());
  const lamps = dusk && turned ? dimmed(all, dusk, turned.shown) : all;

  const cell = (from: number, to: number) =>
    step(from / 1024, at.x)
      .mul(step(at.x, to / 1024))
      .mul(step(at.y, 64 / SHEET.high));
  const wet = cell(512, 832);
  const pool = cell(704, 768);
  const { x, y, z } = positionWorld;
  // (des plaques plus ou moins sèches)
  const patch = x
    .mul(1.7)
    .add(z.mul(1.1).sin().mul(1.4))
    .sin()
    .mul(z.mul(2.1).add(x.mul(0.9).sin().mul(1.6)).sin())
    .mul(0.35)
    .add(0.55)
    .max(pool.mul(1.5));
  const gaze = positionWorld.sub(cameraPosition).normalize();
  const slant = gaze.y.abs().oneMinus();
  const shine = slant.mul(slant).mul(patch).mul(wet);

  // Où le regard, renvoyé par le sol, touche la façade : un peu de houle le brouille
  const ripple = swell().mul(0.011);
  const across = gaze.z.add(ripple);
  const north = step(across, 0);
  const wall = north.mul(-2).add(1).mul(FRONT.far);
  const reach = wall.sub(z).div(across.abs().max(0.02).mul(across.sign()));
  const hitX = x.add(gaze.x.mul(reach)).div(FRONT.long).add(0.5);
  const hitY = gaze.y.abs().mul(reach).div(FRONT.tall);
  const seen = step(z.abs(), FRONT.far)
    .mul(step(0, hitX))
    .mul(step(hitX, 1))
    .mul(step(hitY, 0.99))
    .mul(step(y, 0.1));
  const spot = vec2(
    hitX.clamp(0.002, 0.998).mul(STRIP.wide / SHEET.wide),
    hitY
      .clamp(0.01, 0.99)
      .oneMinus()
      .add(north.oneMinus())
      .mul(STRIP.high)
      .add(STRIP.top)
      .div(SHEET.high),
  );
  // (niveau 0 imposé : la coordonnée saute d'une façade à l'autre)
  const mirrored = texture(map, spot).level(int(0)).rgb.mul(seen);

  const dull = kept.a.mul(wet.mul(-0.22).add(1));
  // (le décor s'enfonce dans le noir, pas les combattants : on les voit venir)
  const sunk = dusk ? dusk.dark.mul(-SUNK).add(1) : float(1);
  const base = paint.mul(dull).mul(sunk);
  material.colorNode = dusk
    ? base.mul(mix(vec3(1), PAPER, paper(dusk.glow())))
    : base;
  material.emissiveNode = paint
    .mul(lamps)
    .mul(1.6)
    .add(
      color("#3a3f8c")
        .mul(0.2)
        .add(lamps.mul(0.22))
        .add(mirrored.mul(dusk ? dusk.dark.mul(-1.35).add(1.5) : 1.5))
        .mul(shine),
    );
  return material;
}

type Light = Node<"vec3">;
/** Le papier d'une lanterne rouge, et ce qui en est fait (0 à 1) */
const PAPER = vec3(0.9, 0.14, 0.08);
const paper = (glow: Node<"float">) => smoothstep(0.85, 0.95, glow);

/** Les néons selon le courant qu'il leur reste, et la lueur des lanternes par-dessus */
function dimmed(
  lamps: Light,
  dusk: OmenLight,
  shown: ReturnType<OmenLight["turned"]>["shown"],
): Light {
  const glow = dusk.glow();
  // (là où la lumière n'allait pas, un mur l'arrête : celle des lanternes non plus)
  const open = lamps.r.max(lamps.g).max(lamps.b).mul(2.4).clamp(0.06, 1);
  const red = vec3(1.25, 0.1, 0.05).mul(glow).mul(open);
  // (le papier d'une lanterne n'a plus rien de sa couleur d'avant)
  const near = mix(vec3(1), vec3(1, 0.45, 0.4), glow.clamp(0, 1));
  const left = mix(near, PAPER, paper(glow));
  return lamps.mul(left).mul(dusk.current()).mul(shown).add(red);
}

/** Les écrans géants : une des quatre images de la planche, par-dessus la première */
function playing(
  map: Texture,
  page: Knob,
  dusk: OmenLight | null,
): MeshLambertNodeMaterial {
  const material = new MeshLambertNodeMaterial({ map });
  const across = page.mod(2).mul(FRAME.wide / SHEET.wide);
  const down = page
    .div(2)
    .floor()
    .mul(FRAME.high / SHEET.high);
  const usual = vec2(across, down);
  // (deux images seulement une fois le quartier retourné)
  const other = vec2(
    across.add((TURNED_SCREENS.x - SCREENS.x) / SHEET.wide),
    (TURNED_SCREENS.y - SCREENS.y) / SHEET.high,
  );
  const shift = dusk ? mix(usual, other, step(0.5, dusk.words)) : usual;
  const image = texture(map, uv().add(shift)).rgb;
  material.colorNode = image.mul(0.1);
  material.emissiveNode = image.mul(1.15);
  return material;
}
