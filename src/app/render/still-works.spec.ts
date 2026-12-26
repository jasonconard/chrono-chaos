import { Mesh } from "three/webgpu";
import { fixturesOf } from "../craft/fixtures";
import { Lattice } from "../craft/lattice";
import { StillWorks } from "./still-works";
import { mattersOf } from "./works-view";
import { RESSORTS } from "../craft/sample-works";

const fixtures = fixturesOf(RESSORTS, new Lattice(RESSORTS))!;
const names = ({ root }: StillWorks) => {
  const seen: Mesh[] = [];
  root.traverseVisible((one) => {
    if (one instanceof Mesh) {
      seen.push(one);
    }
  });
  return seen.length;
};

describe("les mécanismes d'une carte au repos", () => {
  it("montre aussi le canon de la tourelle et la poulie du piège", () => {
    const { turret, trap, ...plain } = fixtures;
    const bare = names(new StillWorks(plain));
    expect(names(new StillWorks({ ...plain, trap }))).toBe(bare + 1);
    expect(names(new StillWorks({ ...plain, turret }))).toBe(bare + 2);
  });

  it("cache ce qui est au-dessus de l'étage regardé", () => {
    const still = new StillWorks(fixtures);
    const all = names(still);
    still.under(fixtures.turret!.y - 1);
    expect(names(still)).toBe(all - 3);
    still.under(999);
    expect(names(still)).toBe(all);
  });

  it("se libère, sauf les matières qu'on lui prête", () => {
    const matters = mattersOf({});
    const lent = vi.spyOn(matters.solid, "dispose");
    const still = new StillWorks(fixtures, {}, matters);
    const own: Mesh[] = [];
    still.root.traverse((one) => one instanceof Mesh && own.push(one));
    const freed = own.map(({ geometry }) => vi.spyOn(geometry, "dispose"));
    still.dispose();
    freed.forEach((spy) => expect(spy).toHaveBeenCalled());
    expect(lent).not.toHaveBeenCalled();
    const [mine] = [new StillWorks(fixtures)];
    const matter = (mine.root.children[0]!.children[0] as Mesh)
      .material as typeof matters.solid;
    const gone = vi.spyOn(matter, "dispose");
    mine.dispose();
    expect(gone).toHaveBeenCalled();
  });
});
