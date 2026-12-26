import { WarpFlash } from "./warp-flash";

describe("l'éclat d'un téléporteur", () => {
  it("ne se dessine que le temps d'un quart de seconde", () => {
    const flash = new WarpFlash();
    // (une fois au chargement, invisible : son programme est prêt)
    flash.update(0.016);
    expect(flash.mesh.visible).toBe(true);
    expect(flash.force).toBe(0);
    flash.update(0.016);
    expect(flash.mesh.visible).toBe(false);
    flash.start();
    flash.update(0.016);
    expect(flash.mesh.visible).toBe(true);
    const first = flash.force;
    expect(first).toBeGreaterThan(0.6);
    expect(first).toBeLessThanOrEqual(1);
    flash.update(0.1);
    expect(flash.force).toBeLessThan(first);
    expect(flash.force).toBeGreaterThan(0);
    flash.update(0.2);
    expect(flash.force).toBe(0);
    expect(flash.mesh.visible).toBe(false);
  });
});
