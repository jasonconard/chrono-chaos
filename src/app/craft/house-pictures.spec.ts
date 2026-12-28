import { type House, STOREY, type Where } from "./blueprint";
import { HOUSES, housed, type HouseId } from "./house-list";
import { HOUSE_PICTURES } from "./house-pictures";
import { pansIn } from "./house-walls";
import { readKit } from "./kit";
import { kitOnDisk } from "./kit-on-disk";
import { picturesIn } from "./pictures";
import { spun } from "./thing-box";

describe("les affiches peintes d'un bâtiment", () => {
  it("sont celles de son modèle", () => {
    const kit = readKit(kitOnDisk());
    for (const { id } of HOUSES) {
      // (sinon : node tools/house-pictures.mjs)
      expect([id, picturesIn(kit, id)]).toEqual([id, HOUSE_PICTURES[id]]);
    }
    expect(HOUSE_PICTURES["saloon"]!.length).toBeGreaterThan(8);
  });

  it("l'aimant accroche à côté, dans les quatre sens", () => {
    let tried = 0;
    for (const id of ["saloon", "hotel", "sheriff"] satisfies HouseId[]) {
      for (const turn of [0, 1, 2, 3] as const) {
        const house: House = { id, x: 5, z: 7, ...(turn ? { turn } : {}) };
        const { rect } = housed(house);
        const [cx, cz] = [rect.x + rect.w / 2, rect.z + rect.d / 2];
        for (const flat of HOUSE_PICTURES[id]!) {
          const [x0, y0, z0, x1, y1, z1] = spun(flat, 360 - 90 * turn, 1);
          const [x, z] = [cx + (x0 + x1) / 2, cz + (z0 + z1) / 2];
          const along = x1 - x0 > z1 - z0 ? 0 : 2;
          const level = Math.floor(y0 / STOREY);
          const range = [y0 - level * STOREY, y1 - level * STOREY] as const;
          for (const out of [-0.3, 0.3]) {
            const at: Where = {
              ...{ x: along === 0 ? x : x + out, level },
              z: along === 0 ? z + out : z,
            };
            const wall = (bare: boolean) =>
              pansIn(house, at, 1, range, bare).filter(
                ({ side, face }) =>
                  (side === "n" || side === "s" ? 0 : 2) === along &&
                  // (de ce côté-ci du mur : l'affiche est devant sa face)
                  Math.abs(face - (along === 0 ? z : x)) < 0.12 &&
                  Math.sign(out) === (side === "n" || side === "w" ? 1 : -1),
              );
            const spot = along === 0 ? x : z;
            const over = (bare: boolean) =>
              wall(bare).some(({ from, to }) => from < spot && to > spot);
            if (over(false)) {
              tried++;
              expect([id, turn, flat, over(true)]).toEqual([
                ...[id, turn, flat, false],
              ]);
            }
          }
        }
      }
    }
    expect(tried).toBeGreaterThan(60);
  });
});
