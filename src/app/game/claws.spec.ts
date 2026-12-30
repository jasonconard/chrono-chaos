import { THINGS } from "../sim/karaoke";
import { Claws } from "./claws";

const [first] = THINGS.filter(({ kind }) => kind === "pinces");
const { min, max } = first!;
const front = { x: (min[0] + max[0]) / 2, y: 1.2, z: max[2] };

function setup() {
  const thrown: { x: number; y: number; z: number }[] = [];
  const claws = new Claws((from) => thrown.push({ ...from }));
  return { claws, thrown };
}

describe("les pinces à peluches", () => {
  it("crachent leurs lots du côté touché", () => {
    const { claws, thrown } = setup();
    claws.hit({ ...front, nx: 0, ny: 0, nz: 1 });
    expect(thrown).toHaveLength(1);
    expect(thrown[0]!.z).toBeGreaterThan(max[2]);
  });

  it("soufflent un peu entre deux, chacune pour soi", () => {
    const { claws, thrown } = setup();
    const hit = { ...front, nx: 0, ny: 0, nz: 1 };
    claws.hit(hit);
    claws.hit(hit);
    expect(thrown).toHaveLength(1);
    const other = THINGS.filter(({ kind }) => kind === "pinces")[1]!;
    claws.hit({ ...hit, x: (other.min[0] + other.max[0]) / 2 });
    expect(thrown).toHaveLength(2);
    claws.update(3);
    claws.hit(hit);
    expect(thrown).toHaveLength(3);
  });

  it("ne réagissent pas au mur d'à côté", () => {
    const { claws, thrown } = setup();
    claws.hit({ ...front, z: max[2] + 0.4, nx: 0, ny: 0, nz: 1 });
    expect(thrown).toHaveLength(0);
  });
});
