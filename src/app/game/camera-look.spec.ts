import { buildRoom } from "../craft/build-room";
import { RESSORTS } from "../craft/sample-works";
import { camsOf } from "../sim/screens";
import { createWorld } from "../sim/world";
import { cameraLook } from "./camera-look";

describe("la caméra par laquelle on regarde", () => {
  const seat = () => {
    const world = createWorld(buildRoom(RESSORTS));
    const { works, me } = world;
    const screen = works!.screens[0]!;
    screen.by = me;
    const cams = camsOf(works!, screen);
    screen.cam = cams[0]!;
    return { world, works: works!, me, screen, cams };
  };

  it("aucune, tant qu'on n'est pas assis", () => {
    const { world, screen, me } = seat();
    screen.by = null;
    expect(cameraLook(world, me)).toBeNull();
  });

  it("dit son rang dans l'ordre où l'ordinateur les montre", () => {
    const { world, screen, me, cams } = seat();
    expect(cams).toHaveLength(2);
    expect(cameraLook(world, me)).toEqual({ at: 1, of: 2 });
    screen.cam = cams[1]!;
    expect(cameraLook(world, me)).toEqual({ at: 2, of: 2 });
  });

  it("ne compte que celles qui marchent encore", () => {
    const { world, works, screen, me, cams } = seat();
    works.cameras[cams[0]!]!.left = 20;
    // (celle-ci vient de casser : il passe à l'autre au pas suivant)
    expect(cameraLook(world, me)).toEqual({ at: 1, of: 1 });
    screen.cam = cams[1]!;
    expect(cameraLook(world, me)).toEqual({ at: 1, of: 1 });
  });
});
