import {
  CircleGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicNodeMaterial,
  MeshLambertMaterial,
  MeshLambertNodeMaterial,
  NearestFilter,
  Object3D,
  RepeatWrapping,
  RingGeometry,
  Texture,
  Vector3,
} from "three/webgpu";
import {
  attribute,
  dFdx,
  dFdy,
  float,
  cross,
  mix,
  positionWorld,
  step,
  texture,
  time,
  uv,
  vec2,
  vec3,
} from "three/tsl";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { stormOf } from "../sim/storm";
import type { World } from "../sim/world";
import type { Decor } from "./decor";
import { Stop, dome } from "./dome";
import { Flames } from "./flames";
import { MOODS } from "./moods";
import { Critters, Drapes, Gliders, Smoke } from "./planet-life";
import { Sandstorm } from "./sandstorm";

/** Le ciel, de l'horizon au zénith */
const DUSK: readonly Stop[] = [
  [-1, "#c98a4c"],
  [0, "#e2a865"],
  [0.12, "#e0965a"],
  [0.4, "#b5654e"],
  [1, "#5c3a58"],
];
/** La plus forte lumière rangée dans la couleur des sommets (voir planet.py) */
const BRIGHT = 2.5;
const RELIEF = [0, 1, 2, 3, 4, 5].map((n) => `relief${n}`);
const PLACES = ["ship", "west", "east", "bunker"] as const;

/** Ce qui brûle encore : les deux éclats de la tuyère, la console des machines */
const FIRES = [
  { x: -40.7, y: 1.5, z: 11, size: 2.1 },
  { x: -40.4, y: 0.5, z: 11.4, size: 1.5 },
  { x: -35.3, y: 0.55, z: 11.7, size: 1.9 },
  { x: -35.5, y: 1.9, z: 10.9, size: 1.5 },
  { x: -28.8, y: 1.02, z: 2, size: 1.3 },
  { x: -28.75, y: 0.98, z: 1.6, size: 0.9 },
] as const;

/**
 * Tout ce qui habille la Planète K (design/planet/planet.py) : le relief, dont la
 * matière suit la position, le vaisseau et le bunker, éclairés d'avance par leurs
 * lampes ; puis le feu, la fumée, les toiles, les voyants et les bêtes.
 */
export class PlanetView implements Decor {
  readonly root = new Group();
  onNoise: Decor["onNoise"] = null;
  private readonly sky = new Group();
  private readonly sand = new Sandstorm(MOODS.planet.haze![0]);
  private readonly flames = new Flames(FIRES);
  private readonly smoke = new Smoke();
  private readonly critters: Critters;
  private readonly gliders: Gliders;
  private readonly drapes: Drapes;

  private constructor(part: (name: string) => Mesh) {
    const ground = part(RELIEF[0]!).material as MeshLambertMaterial;
    const { map } = part(PLACES[0]).material as MeshLambertMaterial;
    const [rock, sand] = [ground.map, ground.emissiveMap];
    if (!map || !rock || !sand) {
      throw new Error("planet.glb : il manque une texture");
    }
    for (const sheet of [map, rock, sand]) {
      sheet.magFilter = NearestFilter;
    }
    for (const sheet of [rock, sand]) {
      sheet.wrapS = sheet.wrapT = RepeatWrapping;
      sheet.anisotropy = 4;
      sheet.needsUpdate = true;
    }
    const [soil, lit] = [eroded(rock, sand), lamplit(map)];
    const add = (name: string, cast: boolean, material = lit) => {
      const mesh = part(name);
      mesh.material = material;
      mesh.castShadow = cast;
      mesh.receiveShadow = true;
      this.root.add(mesh);
    };
    RELIEF.forEach((name) => add(name, true, soil));
    add("far", false, soil);
    PLACES.forEach((name) => {
      add(name, true);
      add(`${name}_thin`, false);
    });
    add("blink", false, blinking(map));
    this.critters = new Critters(loosen(part("critter")), map);
    this.gliders = new Gliders(loosen(part("glider")), map);
    this.drapes = new Drapes(loosen(part("cloth")), map);
    this.sky.add(dome(DUSK), giant());
    this.root.add(this.critters.mesh, this.gliders.mesh, this.drapes.mesh);
    this.root.add(this.flames.root, this.smoke.mesh);
    this.root.add(this.sky, this.sand.root);
  }

  static async load(url: string): Promise<PlanetView> {
    const { scene } = await new GLTFLoader().loadAsync(url);
    return new PlanetView((name) => {
      const mesh = scene.getObjectByName(name);
      if (!(mesh instanceof Mesh)) {
        throw new Error(`${url} : il manque ${name}`);
      }
      return mesh;
    });
  }

  update(dt: number, world: World, eye: Object3D): void {
    const { force } = stormOf(world);
    this.sky.position.copy(eye.position);
    this.sand.update(dt, force, eye);
    this.flames.update(eye, () => 0);
    this.smoke.update(dt, eye, force);
    this.drapes.update(dt, force);
    this.critters.update(dt, world.fighters);
    this.gliders.update(dt);
  }
}

/** Le fichier range les positions sur 16 bits : en mètres, pour les faire bouger */
function loosen(mesh: Mesh): Mesh {
  const from = mesh.geometry.getAttribute("position");
  const at = new Vector3();
  const flat: number[] = [];
  mesh.updateMatrixWorld();
  for (let i = 0; i < from.count; i++) {
    at.fromBufferAttribute(from, i).applyMatrix4(mesh.matrixWorld);
    flat.push(at.x, at.y, at.z);
  }
  mesh.geometry.setAttribute("position", new Float32BufferAttribute(flat, 3));
  mesh.geometry.computeBoundingSphere();
  mesh.position.set(0, 0, 0);
  mesh.quaternion.identity();
  mesh.scale.setScalar(1);
  return mesh;
}

/** La lumière des lampes, calculée d'avance dans la couleur des sommets */
function lamps() {
  const kept = attribute<"vec4">("color", "vec4");
  return { light: kept.rgb.mul(kept.rgb).mul(BRIGHT), shade: kept.a };
}

/** La matière du vaisseau, du bunker et des objets */
function lamplit(map: Texture): MeshLambertNodeMaterial {
  const material = new MeshLambertNodeMaterial({ map, flatShading: true });
  const paint = texture(map, uv()).rgb;
  const { light, shade } = lamps();
  material.colorNode = paint.mul(shade);
  material.emissiveNode = paint.mul(light).mul(1.5);
  return material;
}

/** Les voyants : la transparence d'un sommet est le rythme du sien */
function blinking(map: Texture): MeshLambertNodeMaterial {
  const material = new MeshLambertNodeMaterial({ map, flatShading: true });
  const paint = texture(map, uv()).rgb;
  const { light, shade } = lamps();
  const beat = time.mul(shade.mul(0.7).add(0.45)).add(shade.mul(7)).fract();
  const on = step(beat, 0.55).mul(0.88).add(0.12);
  material.colorNode = paint.mul(0.35);
  material.emissiveNode = paint.mul(light).mul(on).mul(1.8);
  return material;
}

/**
 * Le relief : les strates de la roche suivent la hauteur, d'un bout à l'autre de la
 * carte, et le sable se répète à plat. Les UV disent la part de sable et la teinte.
 */
function eroded(rock: Texture, sand: Texture): MeshLambertNodeMaterial {
  const material = new MeshLambertNodeMaterial({ flatShading: true });
  const at = positionWorld;
  const face = cross(dFdx(at), dFdy(at)).normalize().abs().toVar();
  const { light, shade } = lamps();
  const [share, tone] = [uv().x, uv().y];
  const along = mix(at.x, at.z, step(face.z, face.x));
  const fold = at.x.mul(0.23).sin().add(at.z.mul(0.19).sin()).mul(0.3);
  const strata = texture(
    rock,
    vec2(along.div(4), at.y.add(3).add(fold).div(8)),
  );
  const grain = texture(sand, at.xz.div(4)).rgb.toVar();
  // (le dessus d'une roche : les mêmes grains, couleur de brique)
  const bare = mix(
    strata.rgb,
    grain.mul(vec3(0.8, 0.52, 0.42)),
    step(0.66, face.y),
  );
  const ragged = share.add(strata.g.sub(0.12).mul(1.1)).sub(0.1);
  const paint = mix(bare, grain, step(0.5, ragged));
  const burnt = tone.oneMinus().mul(2).sub(1).max(0);
  const trodden = tone.mul(2).sub(1).max(0);
  // (de grandes taches à peine plus claires ou plus sombres)
  const drift = at.x
    .mul(0.31)
    .add(at.z.mul(0.13).sin().mul(2))
    .sin()
    .mul(at.z.mul(0.37).add(at.x.mul(0.11).sin().mul(2)).sin())
    .mul(0.07)
    .add(1);
  const look = paint
    .mul(drift)
    .mul(burnt.mul(-0.72).add(1))
    .mul(trodden.mul(0.3).add(1))
    .toVar();
  material.colorNode = look.mul(shade);
  material.emissiveNode = look.mul(light).mul(1.5);
  return material;
}

/** Une planète à anneaux, basse sur l'horizon, et sa petite lune */
function giant(): Group {
  const flat = (hex: string, opacity = 1) => {
    const material = new MeshBasicNodeMaterial({
      ...{ color: hex, fog: false, depthWrite: false, side: 2 },
      ...{ transparent: true, opacity },
    });
    // (tout au fond : même les plus lointaines des mesas passent devant)
    material.depthNode = float(0.99999);
    return material;
  };
  const group = new Group();
  const ring = new Mesh(new RingGeometry(22, 30, 40), flat("#f0c890", 0.4));
  ring.rotation.set(1.25, 0.35, 0);
  const moon = new Mesh(new CircleGeometry(4, 20), flat("#f6dcae", 0.8));
  moon.position.set(48, 30, 0);
  group.add(new Mesh(new CircleGeometry(17, 32), flat("#d98a5e", 0.75)), ring);
  group.add(moon);
  group.position.set(-44, 32, -122);
  group.lookAt(0, 0, 0);
  return group;
}
