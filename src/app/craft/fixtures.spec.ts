import { MANEGE } from "../render/works.testing";
import { SAMPLES } from "./samples";
import { buildRoom } from "./build-room";
import { fixturesOf } from "./fixtures";
import { Lattice } from "./lattice";

describe("ce qui marche dans une carte, pour le dessiner", () => {
  it("est à la même place que dans l'arène", () => {
    const { works, style, ...rest } = fixturesOf(MANEGE, new Lattice(MANEGE))!;
    const room = buildRoom(MANEGE);
    expect(works).toEqual(room.works);
    expect(style).toBe("town");
    expect(rest.turret).toEqual(room.turret);
    expect(rest.chandelier).toEqual(room.chandelier);
    expect(rest.trap!.pulley).toEqual(room.trap!.pulley);
    expect(rest.trap!.gates).toEqual(room.trap!.gates);
  });

  it("rien, dans une carte sans mécanisme", () => {
    const plan = { ...Object.values(SAMPLES)[0]!, gadgets: undefined };
    expect(fixturesOf(plan, new Lattice(plan))).toBeUndefined();
  });
});
