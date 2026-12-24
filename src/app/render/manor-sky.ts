import {
  BackSide,
  BufferGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  SphereGeometry,
  Vector3,
} from "three/webgpu";
import { mix, positionLocal, smoothstep, time, uniform, vec3 } from "three/tsl";
import { createRng } from "../sim/rng";

/** Un ciel d'orage : des nuages en gros pixels, une lune voilée, et l'éclair */
export class StormSky {
  readonly root = new Group();
  private readonly flash = uniform(0);
  /** Un dessin d'éclair pour trois : ils se ressemblent assez peu */
  private readonly bolts: readonly Mesh[];

  constructor(moon: Vector3) {
    const side = moon.clone().normalize();
    const material = new MeshBasicNodeMaterial({
      ...{ side: BackSide, depthWrite: false, fog: false },
    });
    const at = positionLocal.normalize();
    // (des carreaux d'un degré : le ciel a le grain du reste)
    const p = at.mul(70).floor().div(70).toVar();
    const wind = time.mul(0.012);
    const [u, v] = [p.x.div(p.y.add(0.35)), p.z.div(p.y.add(0.35))];
    const fold = (k: number, s: number) =>
      u
        .mul(k)
        .add(wind.mul(s))
        .add(
          v
            .mul(k * 1.7)
            .add(s)
            .sin()
            .mul(0.9),
        )
        .sin()
        .mul(
          v
            .mul(k * 1.3)
            .sub(u.mul(k * 0.6))
            .add(s * 2)
            .sin(),
        );
    const cloud = fold(2.1, 3)
      .add(fold(4.7, 5).mul(0.5))
      .add(fold(11, 8).mul(0.25))
      .mul(0.4)
      .add(0.5)
      .clamp(0, 1)
      .toVar();
    const low = smoothstep(-0.02, 0.5, p.y);
    const night = mix(vec3(0.03, 0.042, 0.075), vec3(0.006, 0.009, 0.022), low);
    const glow = p
      .dot(vec3(side.x, side.y, side.z))
      .max(0)
      .toVar();
    // (la lune derrière les nuages : un disque pâle, un grand halo sale)
    const disc = smoothstep(
      0.9915,
      0.9925,
      at.dot(vec3(side.x, side.y, side.z)),
    );
    const veil = smoothstep(0.3, 0.85, cloud).oneMinus();
    const halo = glow.pow(26).mul(0.13).add(glow.pow(5).mul(0.035));
    material.colorNode = night
      .mul(cloud.mul(1.5).add(0.5))
      .add(vec3(0.75, 0.82, 1).mul(halo).mul(cloud.mul(0.8).add(0.5)))
      .add(vec3(0.92, 0.9, 0.78).mul(disc).mul(veil.mul(0.7).add(0.22)))
      .add(
        vec3(0.5, 0.56, 0.8)
          .mul(this.flash)
          .mul(cloud.mul(cloud).mul(1.1).add(0.12)),
      );
    const dome = new Mesh(new SphereGeometry(150, 24, 16), material);
    this.bolts = [0, 1, 2].map(bolt);
    this.root.add(dome, ...this.bolts);
  }

  /** `count` : le rang de l'éclair, `flash` : sa force */
  update(count: number, flash: number): void {
    this.flash.value = flash;
    this.bolts.forEach((mesh, i) => {
      mesh.visible = flash > 0.12 && count % 3 === i;
      // (au nord, derrière le manoir, ou au sud, au-dessus de la cour)
      mesh.rotation.y = Math.sin(count * 5.3) * 0.7 + (count % 2) * Math.PI;
    });
  }
}

/** Une ligne brisée qui descend du ciel, et ses branches */
function bolt(which: number): Mesh {
  const rng = createRng(70 + which);
  const points: number[] = [];
  const walk = (x: number, y: number, steps: number, wide: number): void => {
    for (let i = 0; i < steps && y > 2; i++) {
      const [nx, ny] = [x + (rng() - 0.5) * 9, y - 4 - rng() * 5];
      const thin = wide * 0.88;
      const quad = [
        ...[x - wide, y, x + wide, y, nx + thin, ny],
        ...[x - wide, y, nx + thin, ny, nx - thin, ny],
      ];
      for (let k = 0; k < quad.length; k += 2) {
        points.push(quad[k]!, quad[k + 1]!, -135);
      }
      if (wide > 0.3 && rng() < 0.4) {
        walk(nx, ny, 4, wide * 0.4);
      }
      [x, y, wide] = [nx, ny, thin];
    }
  };
  walk((rng() - 0.5) * 30, 82, 16, 0.75);
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(points, 3));
  const white = new MeshBasicMaterial({
    color: "#e8eeff",
    fog: false,
    side: 2,
  });
  return new Mesh(geometry, white);
}
