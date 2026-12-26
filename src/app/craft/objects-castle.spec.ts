import { OBJECTS } from "./objects";
import { type Box, SHAPES } from "./shapes";

const CASTLE = OBJECTS.filter(({ era }) => era === "castle");
/** Ce qu'un corps enjambe (sim/collide.ts), à quelques centimètres près */
const STRIDE = 0.6;
/** Un manche debout, une échelle contre un mur : on passe au travers, comme au western */
const THIN = "balai pelle echelle charrue-echelle".split(" ");

const has = ([x0, y0, z0, x1, y1, z1]: Box, x: number, y: number, z: number) =>
  x > x0 && x < x1 && y > y0 && y < y1 && z > z0 && z < z1;
/** Une balle est-elle arrêtée à cet endroit de l'objet ? */
const stops = (id: string, at: readonly [number, number, number]) =>
  SHAPES[`castle/${id}`]!.boxes.some((box) => has(box, ...at));

describe("les objets du château", () => {
  it("rien de plus haut qu'une enjambée ne se traverse", () => {
    const ghosts = CASTLE.filter(({ id, hold, box, up = 0 }) => {
      const { hull, boxes = [] } = SHAPES[id] ?? {};
      const top = Math.max(0, ...(hull ? [hull] : boxes).map((one) => one[4]));
      return hold === "floor" && box[4] + up > STRIDE && top + up <= STRIDE;
    }).map(({ id }) => id.slice("castle/".length));
    expect(ghosts.sort()).toEqual([...THIN].sort());
  });

  it("ce qui pose au sol y pose : rien ne s'y enfonce", () => {
    for (const { id, box, up = 0 } of CASTLE.filter(
      (o) => o.hold === "floor",
    )) {
      expect([id, box[1] + up > -0.05]).toEqual([id, true]);
    }
  });

  it("les morceaux d'un même objet se touchent, sans jamais se chevaucher", () => {
    const over = (a: Box, b: Box) =>
      [0, 1, 2].every(
        (k) => a[k]! < b[k + 3]! - 1e-6 && b[k]! < a[k + 3]! - 1e-6,
      );
    const bad = CASTLE.flatMap(({ id }) => {
      const { boxes = [] } = SHAPES[id] ?? {};
      return boxes.flatMap((a, i) =>
        boxes.slice(i + 1).some((b) => over(a, b)) ? [`${id} ${i}`] : [],
      );
    });
    expect(bad).toEqual([]);
  });

  it("une perche, une patte, un rouage arrêtent les balles", () => {
    for (const [id, ...at] of [
      ["armure-calecon", -0.35, 1.2, 0.18],
      ["epouvantail", 0.5, 0.6, 0.08],
      ["epouvantail", 0.4, 1.22, 0],
      ["bonhomme", 0.52, 1.4, 0.18],
      ["cheval", -0.15, 0.4, -0.48],
      ["cheval", 0.15, 0.4, 0.46],
      ["cheval", 0, 1.6, 1.2],
      ["longue-vue", 0.17, 0.45, 0],
      ["longue-vue", -0.13, 0.45, 0.16],
      ["catapulte", 1.01, 1, -0.42],
      ["catapulte", 1.15, 0.4, 1],
      ["table-chatouilles", 0, 2.3, 0.05],
      ["trone", 0, 2.1, -0.27],
      ["autel-cuisse", 0.05, 1.7, 0],
    ] as const) {
      expect([id, at, stops(id, at)]).toEqual([id, at, true]);
    }
  });

  it("et le vide autour d'un pied les laisse passer", () => {
    for (const [id, ...at] of [
      ["benitier", 0.17, 0.4, 0],
      ["globe", 0.15, 0.3, 0.1],
      ["fumier", 0.62, 0.35, 0.55],
      ["vache-blason", 0.7, 0.4, 0.38],
      ["longue-vue", 0.4, 0.3, 0.2],
    ] as const) {
      expect([id, at, stops(id, at)]).toEqual([id, at, false]);
    }
  });
});
