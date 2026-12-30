import { Mesh, Object3D } from "three/webgpu";
import { PERKS } from "../sim/perks";
import { createStunt } from "../sim/stunt";
import { Faceless, faceOf } from "./faceless";

const at = (since: number | null, done = false, feral = true) =>
  faceOf({ feral, stunt: { ...createStunt("wipe", 0), since, done } });

describe("le visage de Monsieur Personne", () => {
  it("est ordinaire de loin, puis s'efface sous le mouchoir", () => {
    expect(at(null)).toEqual({ face: 1, cloth: 0 });
    expect(at(0.1)).toEqual({ face: 1, cloth: 0 });
    expect(at(0.5)).toEqual({ face: 1, cloth: 1 });
    expect(at(PERKS.wipe.windup, true)).toEqual({ face: 0, cloth: 1 });
    expect(at(1.45, true)).toEqual({ face: 0, cloth: 0 });
    expect(at(null, true)).toEqual({ face: 0, cloth: 0 });
  });

  it("n'en a jamais hors de la horde : c'est lui, tel qu'on le choisit", () => {
    expect(at(null, false, false)).toEqual({ face: 0, cloth: 0 });
  });

  it("se montre par les formes du modèle", () => {
    const mesh = new Mesh();
    mesh.morphTargetDictionary = { Visage: 0, Mouchoir: 1 };
    mesh.morphTargetInfluences = [0, 0];
    const root = new Object3D().add(mesh);
    Faceless.of(root)!.show({ face: 0.5, cloth: 1 });
    expect(mesh.morphTargetInfluences).toEqual([0.5, 1]);
    expect(Faceless.of(new Object3D())).toBeNull();
  });
});
