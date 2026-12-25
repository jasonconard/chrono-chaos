import { type Blueprint, type Hall, STOREY } from "./blueprint";
import { Lattice } from "./lattice";
import { placePieces } from "./place-pieces";

const plan = (halls: Hall[], more: Partial<Blueprint> = {}): Blueprint => ({
  ...{ version: 1, name: "Essai", halls, spawns: [], arms: [] },
  ...more,
});
const ground = { x: -2, z: -2, w: 14, d: 12 };
/** Combien de pièces de chaque sorte, au rez-de-chaussée ou jusqu'à `top` (m) */
function count(plan: Blueprint, top = STOREY): Record<string, number> {
  const sum: Record<string, number> = {};
  for (const { piece, y } of placePieces(new Lattice(plan))) {
    if (y < top) {
      sum[piece] = (sum[piece] ?? 0) + 1;
    }
  }
  return sum;
}
const room = { x: 0, z: 0, w: 4, d: 4, dress: "saloon" };

describe("les pièces à poser", () => {
  it("habille chaque mètre d'une salle, dedans et dehors", () => {
    const made = count(plan([{ ...room, walls: { s: "door" } }], { ground }));
    expect(made).toMatchObject({
      ...{ sol: 16, plafond: 16, mur: 14, facade: 14 },
      ...{ "mur-porte": 1, "facade-porte": 1, "angle-facade": 4 },
    });
  });

  it("mure la porte qui ne donne sur rien", () => {
    const made = count(plan([{ ...room, walls: { s: "door" } }]));
    expect(made["mur"]).toBe(16);
    // (sans terrain, personne ne verra la façade)
    expect(made["facade"]).toBeUndefined();
  });

  it("ne met pas de façade entre deux salles", () => {
    const made = count(plan([room, { ...room, x: 4 }], { ground }));
    // (une arche s'ouvre au milieu du côté commun, vue des deux salles)
    expect(made["mur-arche"]).toBe(2);
    expect(made["facade-arche"]).toBeUndefined();
    expect(made["facade"]).toBe(24);
  });

  it("met une balustrade au bord du vide, et une chaîne à un lustre", () => {
    const made = count(
      plan(
        [
          { ...room, d: 8, tall: 2 },
          { ...room, z: 8 },
          { ...room, z: 8, level: 1, walls: { n: "rail" } },
        ],
        { things: [{ piece: "lustre-roue", x: 2, z: 2, y: 4 }] },
      ),
      2 * STOREY,
    );
    expect(made["balustrade"]).toBe(4);
    expect(made).toMatchObject({ chaine: 1, "lustre-roue": 1 });
  });

  it("entoure le terrain d'une clôture", () => {
    expect(count(plan([], { ground }))["cloture"]).toBe(2 * (14 + 12));
  });
});
