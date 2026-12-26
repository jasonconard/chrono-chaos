import { buildRoom } from "../craft/build-room";
import { RESSORTS } from "../craft/sample-works";
import { ARENAS } from "../sim/arenas";
import type { Room } from "../sim/room";
import { type World, createWorld } from "../sim/world";
import { crushedBy, springNews, trapAlert } from "./surprise-tale";

const both: Room = buildRoom(RESSORTS);
const at = (world: World, x: number, y: number, z: number) => {
  Object.assign(world.me.body, { x, y, z });
  return world.me;
};

describe("les mots des surprises", () => {
  it("dit ce qui vous est tombé dessus, quand la carte a les deux", () => {
    const world = createWorld(both);
    const { min, max } = both.trap!;
    const { x, z, floor } = both.chandelier!;
    const inside = at(
      ...([world, (min[0] + max[0]) / 2, min[1]] as const),
      (min[2] + max[2]) / 2,
    );
    expect(crushedBy(world, inside)).toBe("le plafond");
    expect(crushedBy(world, at(world, x, floor, z))).toBe("le lustre");
  });

  it("ou quand elle n'en a qu'un, où qu'on soit", () => {
    const [castle, manor] = [ARENAS.castle, ARENAS.manor].map((room) =>
      createWorld(room),
    ) as [World, World];
    expect(crushedBy(castle, castle.me)).toBe("le lustre");
    expect(crushedBy(manor, manor.me)).toBe("le plafond");
  });

  it("ne parle de cheminée et de fusil que dans la villa", () => {
    const { trap: villa } = ARENAS.manor;
    expect(trapAlert(villa!)).toBe(
      "Un piège ! Tirez sur la poulie, ou fuyez par la cheminée",
    );
    expect(trapAlert(both.trap!)).toBe("Un piège ! Tirez sur la poulie");
    expect(springNews(villa!, "Rosa")).toBe(
      "Rosa a déclenché le piège du fusil",
    );
    expect(springNews(both.trap!, "Rosa")).toBe(
      "Rosa a fait descendre le plafond",
    );
  });
});
