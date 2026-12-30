import { DT, button, jambs, leaf, playIn, roomOf } from "../sim/works.testing";
import { useHint } from "./use-hint";

/** Un ordinateur en (0, 0) et sa caméra au loin */
const at = { style: "tower", y: 0 } as const;
const office = {
  screens: [{ ...at, x: 0, z: 0, yaw: 0, cams: [] }],
  cameras: [{ ...at, x: 6, y: 2.7, z: -6, yaw: 3 }],
};

describe("ce que dit le bouton d'action", () => {
  it("devant un bouton, une porte, et rien", () => {
    const { world, works, put } = playIn(
      roomOf(
        {
          switches: [button({ x: 5, z: 0.18 })],
          movers: [leaf(), leaf({ by: [0], min: [6, 0, 5], max: [8, 2, 5.1] })],
        },
        jambs,
      ),
    );
    put({ x: 5, z: 1.2 });
    expect(useHint(world)).toBe("Appuyer");
    put({ x: 0, z: 1.2 });
    expect(useHint(world)).toBe("Ouvrir");
    works.movers[0]!.want = 1;
    expect(useHint(world)).toBe("Fermer");
    // (celle qu'un bouton commande ne s'ouvre pas à la main)
    put({ x: 7, z: 6 });
    expect(useHint(world)).toBeNull();
    put({ x: 5, z: 1.2 });
    world.me.alive = false;
    expect(useHint(world)).toBeNull();
  });

  it("devant un passage à fermer, un talisman en poche", () => {
    const spot = { x: 0, y: 0, z: 0, along: "x", wide: 2, high: 3, marks: [] };
    const { world, put } = playIn(roomOf({}));
    Object.assign(world, {
      wards: {
        at: -1,
        due: false,
        places: [],
        spots: [{ ...spot, open: true }],
      },
    });
    put({ x: 0, z: 1 });
    expect(useHint(world)).toBeNull();
    world.me.charms = 1;
    expect(useHint(world)).toBe("Talisman");
    world.wards!.spots[0]!.open = false;
    expect(useHint(world)).toBeNull();
  });

  it("devant un ordinateur, puis assis", () => {
    const { world, run, put } = playIn(roomOf(office));
    put({ x: 0, z: 0.5 });
    expect(useHint(world)).toBe("Caméras");
    run(DT, { use: true });
    expect(useHint(world)).toBe("Quitter");
  });
});
