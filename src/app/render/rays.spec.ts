import { Matrix4, Vector3 } from "three/webgpu";
import { ARMS } from "../sim/armory";
import { createArrows } from "../sim/arrows";
import { BeamsView, glowOf } from "./beams-view";
import { LarsenView } from "./larsen-view";
import { PlasmaView, isPlasma } from "./plasma-view";

const DT = 1 / 60;

describe("rayon du fusil cafteur", () => {
  it("reste visible une demi-seconde, de moins en moins, puis disparaît", () => {
    const view = new BeamsView();
    expect(view.mesh.visible).toBe(false);
    view.shoot(new Vector3(0, 1, 0), 0, 1, -20, ARMS.beam.linger!);
    let shown = 0;
    for (let i = 0; i < 60; i++) {
      view.update(DT);
      shown += view.mesh.visible ? DT : 0;
    }
    expect(shown).toBeGreaterThan(0.45);
    expect(shown).toBeLessThan(0.6);
    expect(glowOf(0.5, 0.5)).toBe(1);
    expect(glowOf(0.2, 0.5)).toBeLessThan(glowOf(0.3, 0.5));
    expect(glowOf(0, 0.5)).toBe(0);
  });

  it("va du canon au point touché", () => {
    const view = new BeamsView();
    view.shoot(new Vector3(1, 2, 3), 1, 2, -7, 0.5);
    view.update(DT);
    const place = new Matrix4();
    view.mesh.getMatrixAt(0, place);
    const end = new Vector3(0, 0, 1).applyMatrix4(place);
    expect(end.distanceTo(new Vector3(1, 2, -7))).toBeLessThan(1e-3);
  });
});

describe("bille du postillonneur", () => {
  it("se montre en vol, et ne recule pas dans le mur au rebond", () => {
    const arrows = createArrows();
    const arrow = arrows[3]!;
    const view = new PlasmaView(arrows);
    view.update(1);
    expect(view.mesh.visible).toBe(false);
    const def = ARMS.ricochet;
    Object.assign(arrow, { live: true, def, y: 1, z: -5, vz: -32 });
    view.launch(arrow, new Vector3(0, 1, -5));
    view.update(1);
    expect(view.mesh.visible).toBe(true);
    // (elle vient de repartir d'un mur en z = -8)
    Object.assign(arrow, { z: -7.95, vz: 29, age: 0.2, bounced: 1 });
    view.update(0);
    const place = new Matrix4();
    view.mesh.getMatrixAt(3 * 2 + 1, place);
    const at = new Vector3().setFromMatrixPosition(place);
    expect(at.z).toBeCloseTo(-7.95, 3);
  });

  it("n'est ni une grenade ni une roquette", () => {
    expect(isPlasma(ARMS.ricochet)).toBe(true);
    expect(isPlasma(ARMS.launcher)).toBe(false);
    expect(isPlasma(ARMS.rocket)).toBe(false);
  });
});

describe("les ondes du larsen", () => {
  it("ne dessinent rien au repos, avancent, puis s'effacent", () => {
    const view = new LarsenView();
    view.update(0.1);
    expect(view.mesh.visible).toBe(false);
    view.start(0, 1.5, 0, 0);
    view.update(0.1);
    expect(view.mesh.visible).toBe(true);
    for (let i = 0; i < 10; i++) {
      view.update(0.1);
    }
    expect(view.mesh.visible).toBe(false);
  });
});
