import { THINGS } from "../sim/karaoke";
import { Toys } from "./toys";

const all = (kind: string) => THINGS.filter((thing) => thing.kind === kind);
/** Une balle au milieu de la face sud de cet objet */
const shot = (kind: string, at = 0) => {
  const { min, max } = all(kind)[at]!;
  const [x, y] = [0, 1].map((k) => (min[k]! + max[k]!) / 2);
  return { x: x!, y: y!, z: max[2], nx: 0, ny: 0, nz: 1 };
};

function setup() {
  const thrown: { z: number; floor: number; what: string }[] = [];
  const heard: string[] = [];
  const toys = new Toys(
    (from, what) => thrown.push({ ...from, what }),
    (_, sound) => heard.push(sound),
  );
  return { toys, thrown, heard };
}

describe("ce qui répond aux balles à Karaoké-chō", () => {
  it("une pince crache ses lots du côté touché", () => {
    const { toys, thrown, heard } = setup();
    toys.hit(shot("pinces"));
    expect(thrown).toHaveLength(1);
    expect(thrown[0]!.z).toBeGreaterThan(shot("pinces").z);
    expect(heard).toEqual(["squeak"]);
  });

  it("une vitrine jette ses faux plats sur le trottoir", () => {
    const { toys, thrown, heard } = setup();
    toys.hit(shot("vitrine"));
    expect(thrown.map(({ what }) => what)).toEqual(["dishes"]);
    expect(heard).toEqual(["dishes"]);
  });

  it("souffle un peu entre deux, chacun pour soi", () => {
    const { toys, thrown } = setup();
    toys.hit(shot("pinces"));
    toys.hit(shot("pinces"));
    expect(thrown).toHaveLength(1);
    toys.hit(shot("pinces", 1));
    expect(thrown).toHaveLength(2);
    toys.update(3);
    toys.hit(shot("pinces"));
    expect(thrown).toHaveLength(3);
  });

  it.each([
    ["chat-bonheur", "lucky"],
    ["tambour", "drum"],
    ["distributeurs", "coins"],
    ["caisse", "coins"],
    ["taxi", "honk"],
    ["camionnette", "honk"],
    ["bornes", "arcade"],
    ["danse", "arcade"],
  ])("%s : %s, sans rien cracher", (kind, sound) => {
    const { toys, thrown, heard } = setup();
    all(kind).forEach((_, i) => toys.hit(shot(kind, i)));
    expect(heard).toEqual(all(kind).map(() => sound));
    expect(heard.length).toBeGreaterThan(0);
    expect(thrown).toHaveLength(0);
  });

  it("le mur d'à côté ne dit rien", () => {
    const { toys, heard } = setup();
    const { z, ...rest } = shot("pinces");
    toys.hit({ ...rest, z: z + 0.4 });
    expect(heard).toHaveLength(0);
  });
});
