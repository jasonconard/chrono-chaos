// @ts-expect-error (les types de Node ne sont pas installés)
import { readFileSync } from "node:fs";
import { CASTS, WATCHMEN } from "../sim/cast";
import { WEAPONS } from "../sim/armory";
import { SHAPES, modelOf } from "./arsenal";

interface Gltf {
  readonly nodes: readonly { readonly name: string }[];
  readonly animations?: readonly { readonly name: string }[];
}
const read = (path: string): Gltf => {
  const file = readFileSync(`src/assets/${path}`) as Uint8Array;
  const view = new DataView(file.buffer, file.byteOffset);
  const end = 20 + view.getUint32(12, true);
  return JSON.parse(new TextDecoder().decode(file.subarray(20, end))) as Gltf;
};

it("a un modèle pour chaque arme, et un appui pour les armes longues", () => {
  const names = read("weapons/arsenal.glb").nodes.map(({ name }) => name);
  for (const { id, hold } of WEAPONS) {
    expect(names).toContain(modelOf(id));
    expect(!!SHAPES[id].fore).toBe(hold === "rifle");
  }
});

it("a un modèle et tous les gestes pour chaque personnage", () => {
  for (const cast of [...CASTS, ...WATCHMEN]) {
    const { nodes, animations = [] } = read(`cast/${cast}.glb`);
    const bones = nodes.map(({ name }) => name);
    expect(bones).toEqual(expect.arrayContaining(["weapon.R", "weapon.L"]));
    const clips = animations.map(({ name }) => name);
    expect(clips, cast).toEqual(
      expect.arrayContaining([
        ...["Aim", "AimOne", "AimRifle", "AimMelee", "RunAimRifle"],
        ...["SneakMelee", "Swing", "ReloadRifle", "DieHead", "Dance"],
      ]),
    );
  }
});
