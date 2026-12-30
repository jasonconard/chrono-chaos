import {
  AdditiveBlending,
  type BufferGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  Mesh,
  MeshBasicNodeMaterial,
  MeshLambertNodeMaterial,
  NearestFilter,
  Object3D,
  PlaneGeometry,
  RingGeometry,
  SRGBColorSpace,
  type Texture,
  TextureLoader,
} from "three/webgpu";
import {
  attribute,
  color,
  float,
  mix,
  smoothstep,
  step,
  texture,
  uniform,
  uv,
  vec3,
} from "three/tsl";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { WARD, type Wards } from "../sim/wards";
import { disposeTree } from "./dispose";
import { tint, tintedBox } from "./tint";

/** La feuille, et le cadre qui l'attend (m) */
const PAPER = { wide: 0.27, high: 0.5 } as const;
const FRAME = { wide: 0.35, high: 0.58, edge: 0.035, deep: 0.03 } as const;
/** La corde se tend au-dessus des têtes (m) */
const ROPE = 2.4;
/** Il clignote pendant ses dernières secondes (s) */
const LATE = 5;
/** Celui qui attend par terre : sa hauteur, et son rayon de lumière (m) */
const FLOAT = 1;
const BEAM = 2.6;

/** Ce qui reste d'un talisman, de 1 à 0 */
export const remains = (left: number): number =>
  Math.min(1, Math.max(0, left / WARD.time));

/** La force de son voile : il vacille quand il va lâcher */
export const strength = (left: number, time: number): number =>
  left <= 0 ? 0 : left > LATE ? 1 : 0.45 + 0.4 * Math.sin(time * 14);

/** Les talismans : leurs cadres, les papiers qui brûlent, et celui qui attend */
export class WardsView {
  readonly root = new Group();
  private readonly frames: InstancedMesh;
  private readonly papers: InstancedMesh;
  private readonly ropes: InstancedMesh;
  private readonly veils: InstancedMesh;
  private readonly charm = new Group();
  private readonly leaf: Mesh;
  private readonly pose = new Object3D();
  /** Par cadre, puis par passage : ce qu'il reste ; et la force du voile */
  private readonly burn: InstancedBufferAttribute;
  private readonly rest: InstancedBufferAttribute;
  /** On en porte un : les cadres libres appellent */
  private readonly call = uniform(0);
  private readonly time = uniform(0);

  static async load(url: string, wards: Wards): Promise<WardsView> {
    const map = await new TextureLoader().loadAsync(url);
    map.magFilter = NearestFilter;
    map.colorSpace = SRGBColorSpace;
    return new WardsView(wards, map);
  }

  constructor(
    private readonly wards: Wards,
    map: Texture,
  ) {
    const { spots } = wards;
    const marks = spots.flatMap((spot) => spot.marks);
    const { pose } = this;
    const many = (
      geometry: BufferGeometry,
      material: MeshBasicNodeMaterial | MeshLambertNodeMaterial,
      count: number,
    ) => {
      const mesh = new InstancedMesh(geometry, material, count);
      // (dispersés dans toute l'arène)
      mesh.frustumCulled = false;
      this.root.add(mesh);
      return mesh;
    };
    this.burn = new InstancedBufferAttribute(new Float32Array(marks.length), 1);
    this.rest = new InstancedBufferAttribute(
      new Float32Array(spots.length * 2),
      2,
    );
    const sheet = new PlaneGeometry(PAPER.wide, PAPER.high);
    sheet.setAttribute("burn", this.burn);
    const curtain = new PlaneGeometry(1, 1).translate(0, 0.5, 0);
    curtain.setAttribute("rest", this.rest);
    const wood = frame();
    wood.setAttribute("burn", this.burn);
    this.frames = many(wood, this.wood(), marks.length);
    this.papers = many(sheet, this.paper(map), marks.length);
    this.ropes = many(
      rope(),
      new MeshLambertNodeMaterial({ vertexColors: true, side: DoubleSide }),
      spots.length,
    );
    this.veils = many(curtain, this.veil(), spots.length);
    marks.forEach(({ x, y, z, yaw }, i) => {
      const [dx, dz] = [Math.sin(yaw), Math.cos(yaw)];
      pose.rotation.set(0, yaw, 0);
      pose.position.set(x, y, z);
      pose.updateMatrix();
      this.frames.setMatrixAt(i, pose.matrix);
      pose.position.set(x + dx * 0.036, y, z + dz * 0.036);
      pose.updateMatrix();
      this.papers.setMatrixAt(i, pose.matrix);
    });
    spots.forEach(({ x, y, z, along, wide, high }, i) => {
      pose.rotation.set(0, along === "x" ? 0 : Math.PI / 2, 0);
      pose.position.set(x, y, z);
      pose.scale.set(wide, Math.min(high, ROPE), 1);
      pose.updateMatrix();
      this.veils.setMatrixAt(i, pose.matrix);
    });
    this.leaf = this.lying(map);
    this.update(0, false);
  }

  /** `keen` : le joueur en porte un */
  update(dt: number, keen: boolean): void {
    const { wards, burn, rest, charm } = this;
    this.time.value += dt;
    const { value: time } = this.time;
    this.call.value = keen ? 0.6 + 0.4 * Math.sin(time * 5) : 0;
    let [mark, live] = [0, false];
    wards.spots.forEach(({ left, marks }, i) => {
      live ||= left > 0;
      marks.forEach(() => burn.setX(mark++, remains(left)));
      rest.setXY(i, remains(left), strength(left, time));
    });
    burn.needsUpdate = rest.needsUpdate = true;
    this.papers.visible = this.veils.visible = live;
    this.string();
    const lying = wards.places[wards.at];
    charm.visible = lying !== undefined;
    if (lying) {
      charm.position.set(lying.x, lying.y, lying.z);
      this.leaf.position.y = FLOAT + Math.sin(time * 2.2) * 0.06;
      this.leaf.rotation.y = time * 1.7;
    }
  }

  dispose(): void {
    disposeTree(this.root);
  }

  /** Une corde seulement là où un talisman brûle */
  private string(): void {
    const { ropes, wards, pose } = this;
    ropes.visible = this.veils.visible;
    wards.spots.forEach(({ x, y, z, along, wide, high, left }, i) => {
      pose.rotation.set(0, along === "x" ? 0 : Math.PI / 2, 0);
      pose.position.set(x, y + Math.min(high - 0.1, ROPE), z);
      pose.scale.setScalar(left > 0 ? 1 : 0);
      pose.scale.x *= wide;
      pose.updateMatrix();
      ropes.setMatrixAt(i, pose.matrix);
    });
    ropes.instanceMatrix.needsUpdate = true;
  }

  private wood(): MeshLambertNodeMaterial {
    const material = new MeshLambertNodeMaterial({ vertexColors: true });
    material.emissiveNode = color("#ffb347")
      .mul(this.call.mul(0.75))
      .mul(step(attribute<"float">("burn", "float"), 0));
    return material;
  }

  /** Il brûle de bas en haut, d'un bord irrégulier et rougeoyant */
  private paper(map: Texture): MeshLambertNodeMaterial {
    const { x, y } = uv();
    const left = attribute<"float">("burn", "float");
    const torn = x.mul(23).sin().mul(0.018).add(x.mul(61).sin().mul(0.012));
    const over = y.add(torn).sub(left.oneMinus());
    const ink = texture(map).rgb;
    const char = smoothstep(0.0, 0.1, over);
    const ember = smoothstep(0.012, 0.045, over).oneMinus();
    const lit = step(left, 0.999);
    const material = new MeshLambertNodeMaterial({ alphaTest: 0.5 });
    material.colorNode = mix(ink.mul(0.12), ink, mix(float(1), char, lit));
    material.emissiveNode = ink
      .mul(0.35)
      .mul(char)
      .add(color("#ff6a1a").mul(ember.mul(lit).mul(2.2)));
    material.opacityNode = step(0, over).mul(step(0.001, left));
    return material;
  }

  /** Un voile de lumière, aussi haut que ce qu'il reste à brûler */
  private veil(): MeshBasicNodeMaterial {
    const { x, y } = uv();
    const own = attribute<"vec2">("rest", "vec2");
    const { time } = this;
    const wave = x.mul(9).add(time.mul(0.9)).sin().mul(0.012);
    const under = own.x.add(wave).sub(y);
    const rays = x
      .mul(31)
      .add(y.mul(3).sub(time.mul(1.4)).sin().mul(1.6))
      .sin()
      .mul(0.5)
      .add(0.5);
    const rim = smoothstep(0, 0.035, under.abs()).oneMinus();
    const body = rays.mul(0.14).add(0.12);
    const material = new MeshBasicNodeMaterial({
      ...{ transparent: true, depthWrite: false, side: DoubleSide },
      blending: AdditiveBlending,
    });
    material.colorNode = mix(
      vec3(1, 0.22, 0.08),
      vec3(1, 0.72, 0.3),
      rim.max(y.mul(0.5)),
    );
    material.opacityNode = body
      .mul(step(0, under))
      .add(rim.mul(0.75))
      .mul(own.y);
    return material;
  }

  /** Une feuille qui tourne, dans son rayon */
  private lying(map: Texture): Mesh {
    const matter = new MeshLambertNodeMaterial({ map, side: DoubleSide });
    matter.emissiveNode = texture(map).rgb.mul(0.45);
    const leaf = new Mesh(new PlaneGeometry(0.34, 0.68), matter);
    const glow = new MeshBasicNodeMaterial({
      ...{ transparent: true, depthWrite: false, side: DoubleSide },
      blending: AdditiveBlending,
      color: "#ff9a3c",
    });
    glow.opacityNode = uv().y.oneMinus().mul(0.34);
    const beam = new Mesh(
      mergeGeometries([
        new CylinderGeometry(0.2, 0.36, BEAM, 12, 1, true).translate(
          ...([0, BEAM / 2, 0] as const),
        ),
        new RingGeometry(0.36, 0.46, 24)
          .rotateX(-Math.PI / 2)
          .translate(0, 0.03, 0),
      ]),
      glow,
    );
    this.charm.add(leaf, beam);
    this.root.add(this.charm);
    return leaf;
  }
}

/** Quatre baguettes, un fond de papier fané, et deux pompons rouges */
function frame(): BufferGeometry {
  const { wide, high, edge, deep } = FRAME;
  const [w, h] = [wide / 2, high / 2];
  const wood = "#5a2a1c";
  return mergeGeometries([
    tintedBox(
      [-w + edge, w - edge],
      [-h + edge, h - edge],
      [0, 0.01],
      "#9c8a68",
    ),
    tintedBox([-w, w], [h - edge, h], [0, deep], wood),
    tintedBox([-w, w], [-h, -h + edge], [0, deep], wood),
    tintedBox([-w, -w + edge], [-h, h], [0, deep], wood),
    tintedBox([w - edge, w], [-h, h], [0, deep], wood),
    ...[-w, w].map((x) =>
      tintedBox([x - 0.02, x + 0.02], [-h - 0.1, -h], [0, deep], "#c0281e"),
    ),
  ]);
}

/** Une corde de paille torsadée d'un mètre, et ses papiers en zigzag */
function rope(): BufferGeometry {
  const strands = Array.from({ length: 10 }, (_, i) =>
    tint(
      new CylinderGeometry(0.045, 0.045, 0.135, 6)
        .rotateZ(Math.PI / 2 + 0.5)
        .translate((i + 0.5) / 10 - 0.5, 0, 0),
      i % 2 ? "#c9a25a" : "#a97f3c",
    ),
  );
  const folds = [-0.3, 0, 0.3].flatMap((x) =>
    [0, 1, 2].map((k) =>
      tintedBox(
        ...([
          [x - 0.035 + (k % 2) * 0.03, x + 0.035 + (k % 2) * 0.03],
          [-0.14 - k * 0.1, -0.03 - k * 0.1],
          [-0.004 + (k % 2) * 0.012, 0.004 + (k % 2) * 0.012],
        ] as const),
        "#fff6e2",
      ),
    ),
  );
  return mergeGeometries([...strands, ...folds]);
}
