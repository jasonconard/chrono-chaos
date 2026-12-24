import { CASTLE } from "./castle";
import { TOWN } from "./town";

/** Les objets cassables de la ville et du château (ceux du Quartier : alley.spec.ts) */
describe.each([TOWN, CASTLE])("les objets cassables : $id", (room) => {
  const { props = [], blocks } = room;
  const over = (reach: number, at: number, min: number, max: number) =>
    at > min - reach && at < max + reach;

  it("en a de quoi jouer, sans ralentir le rendu", () => {
    expect(props.length).toBeGreaterThanOrEqual(30);
    expect(props.length).toBeLessThanOrEqual(80);
  });

  it("les pose hors des murs et des meubles", () => {
    const stuck = props.filter(({ x, y, z }) =>
      blocks.some(
        ({ min, max }) =>
          over(0, x, min[0], max[0]) &&
          over(0, y, min[1], max[1]) &&
          over(0, z, min[2], max[2]),
      ),
    );
    expect(stuck).toEqual([]);
  });

  it("n'en laisse aucun flotter : un mur derrière, ou un appui dessous", () => {
    const afloat = props.filter(
      ({ x, y, z, size }) =>
        !blocks.some(
          ({ min, max }) =>
            over(0.12, x, min[0], max[0]) &&
            over(0.12, z, min[2], max[2]) &&
            y - size[1] / 2 < max[1] + 0.1 &&
            y > min[1],
        ),
    );
    expect(afloat).toEqual([]);
  });
});
