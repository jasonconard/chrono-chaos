import type { Blueprint, Hall } from "./blueprint";
import { Lattice } from "./lattice";
import { magnet } from "./magnet";
import { MODULES } from "./modules";
import { GUSTAVE } from "./sample-small";
import { lift } from "./stamp";

const hall = (
  x: number,
  z: number,
  w: number,
  d: number,
  more: Partial<Hall> = {},
): Hall => ({ ...{ x, z, w, d, dress: "saloon" }, ...more });
const plan = (...halls: Hall[]): Blueprint => ({
  ...{ version: 1, name: "essai", halls, spawns: [], arms: [] },
  ground: { x: 0, z: 0, w: 40, d: 40 },
});
const stampOf = (id: string) => MODULES.find((one) => one.id === id)!.stamp;
const hold = (on: Blueprint, id: string, x: number, z: number, spins = false) =>
  magnet(new Lattice(on), stampOf(id), { x, z, level: 0 }, spins);

describe("l'aimant", () => {
  it("laisse une salle où on la tient quand rien n'est près", () => {
    const { at, outcome } = hold(plan(hall(4, 4, 6, 6)), "petite", 20, 20);
    expect(at).toEqual({ x: 20, z: 20, level: 0 });
    expect(outcome).toHaveProperty("plan");
  });

  it("la colle à sa voisine quand il manque ou dépasse une case ou deux", () => {
    const on = plan(hall(4, 4, 6, 6));
    // Un jour d'un mètre ne sert à rien : on ne passe pas
    expect(hold(on, "petite", 11, 5).at).toEqual({ x: 10, z: 5, level: 0 });
    expect(hold(on, "petite", 8, 5).at).toEqual({ x: 10, z: 5, level: 0 });
    // (un passage de deux mètres reste un passage)
    expect(hold(on, "petite", 12, 5).at.x).toBe(12);
    // Deux jours à la fois, dans un coin
    const corner = plan(hall(4, 4, 6, 6), hall(10, 0, 8, 4));
    expect(hold(corner, "petite", 11, 5).at).toEqual({ x: 10, z: 4, level: 0 });
  });

  it("dit pourquoi, là où on la tient, quand rien ne va autour", () => {
    const { at, outcome } = hold(plan(hall(4, 4, 20, 20)), "petite", 12, 12);
    expect(at).toEqual({ x: 12, z: 12, level: 0 });
    expect(outcome).toEqual({ refused: "occupied" });
  });

  it("ramène dans le terrain ce qui en dépasse, même de loin", () => {
    expect(hold(plan(), "petite", -7, 50).at).toEqual({
      ...{ x: 0, z: 36, level: 0 },
    });
  });

  it("tourne un escalier s'il le faut, sauf si on l'a tourné à la main", () => {
    const on = plan(hall(10, 10, 10, 8));
    const free = hold(on, "escalier", 14, 11, true);
    expect(free.outcome).toHaveProperty("plan");
    expect([free.stamp.w, free.stamp.d]).toEqual([6, 2]);
    expect(hold(on, "escalier", 14, 11).outcome).toEqual({ refused: "stairs" });
  });

  it("cherche plus loin quand on le lui demande", () => {
    const on = plan(hall(10, 10, 20, 20));
    const { at, outcome } = magnet(
      ...([new Lattice(on), stampOf("petite")] as const),
      ...([{ x: 12, z: 18, level: 0 }, false, 14] as const),
    );
    expect(outcome).toHaveProperty("plan");
    expect(at).toEqual({ x: 6, z: 18, level: 0 });
  });

  it("rend sa place à ce qu'on vient de décoller", () => {
    const { stamp, rest, at } = lift(GUSTAVE, { kind: "hall", at: 1 });
    const back = magnet(new Lattice(rest), stamp, at);
    expect(back.at).toEqual(at);
    expect(back.outcome).toHaveProperty("plan");
  });
});
