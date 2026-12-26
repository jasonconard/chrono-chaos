import { button, jambs, leaf, playIn, roomOf } from "../sim/works.testing";
import { useHint } from "./use-hint";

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
});
