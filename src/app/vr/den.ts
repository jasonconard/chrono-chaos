import {
  Color,
  Fog,
  GridHelper,
  Group,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  RingGeometry,
  Scene,
  SRGBColorSpace,
  TextureLoader,
  PlaneGeometry,
} from "three/webgpu";

const NIGHT = "#050a14";

/** L'antichambre : un sol quadrillé dans la nuit, et le logo, où flottent les menus */
export class Den {
  readonly scene = new Scene();
  readonly camera = new PerspectiveCamera(70, 1, 0.05, 60);
  /** La pièce du joueur : elle ne bouge pas */
  readonly rig = new Group();
  private readonly ring: Mesh;
  private readonly logo: Mesh<PlaneGeometry, MeshBasicMaterial>;

  constructor() {
    const { scene, rig, camera } = this;
    scene.background = new Color(NIGHT);
    scene.fog = new Fog(NIGHT, 4, 22);
    const floor = new GridHelper(44, 44, "#2fdcff", "#1b4a66");
    this.ring = new Mesh(
      new RingGeometry(1.1, 1.16, 64),
      new MeshBasicMaterial({ color: "#ff8b2b", fog: false }),
    );
    this.ring.rotation.x = -Math.PI / 2;
    this.ring.position.y = 0.005;
    this.logo = new Mesh(
      new PlaneGeometry(1.3, 1.3 * 0.444),
      new MeshBasicMaterial({ transparent: true, fog: false, opacity: 0 }),
    );
    rig.add(camera, this.logo);
    scene.add(floor, this.ring, rig);
    new TextureLoader().load("assets/menu/logo.webp", (map) => {
      map.colorSpace = SRGBColorSpace;
      Object.assign(this.logo.material, { map, opacity: 1, needsUpdate: true });
    });
  }

  /** Le logo au-dessus du panneau, derrière lui */
  crown({ position, rotation }: Mesh): void {
    const { logo } = this;
    const far = 1.35;
    logo.position.set(position.x * far, position.y + 1.14, position.z * far);
    logo.rotation.y = rotation.y;
  }

  update(dt: number): void {
    this.ring.rotation.z += dt * 0.1;
  }
}
