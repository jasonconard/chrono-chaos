import { buildRoom } from "../craft/build-room";
import { fixturesIn } from "../craft/fixtures";
import { RESSORTS } from "../craft/sample-works";
import { createWorld } from "../sim/world";
import { WorksShow } from "./works-show";

const room = buildRoom(RESSORTS);
const frame = 1 / 60;

function show() {
  const world = createWorld(room);
  const played: string[] = [];
  const [smoke, splat, flash] = [vi.fn(), vi.fn(), vi.fn()];
  const buzz = vi.fn();
  type Hands = ConstructorParameters<typeof WorksShow>[3];
  const hands = {
    sounds: { play: (name: string) => played.push(name), hum: () => undefined },
    haptics: { play: buzz },
    effects: { smoke, splat, flash },
    ear: () => world.me.body,
  } as unknown as Hands;
  const fixtures = fixturesIn({ room, plan: RESSORTS })!;
  const view = new WorksShow(world, world.works!, fixtures, hands, {});
  const run = (time: number) => {
    for (let t = 0; t < time; t += frame) {
      view.update(frame, 1);
    }
  };
  return { world, view, played, smoke, splat, buzz, run };
}

describe("les caméras d'une partie", () => {
  it("s'asseoir, changer de caméra, se lever : trois sons", () => {
    const { world, view, played } = show();
    const { me: who } = world;
    for (const at of [1, 0, -1, 1]) {
      view.on({ type: "watch", who, at });
    }
    expect(played).toEqual(["screen", "channel", "dark", "screen"]);
    // (à la partie d'après, plus personne n'est assis)
    view.reset();
    view.on({ type: "watch", who, at: 0 });
    expect(played.at(-1)).toBe("screen");
  });

  it("cassée, elle éclate, puis fume tant qu'elle n'est pas revenue", () => {
    const { world, view, played, splat, smoke, run } = show();
    run(1);
    expect(smoke).not.toHaveBeenCalled();
    world.works!.cameras[0]!.left = 30;
    view.on({ type: "blind", at: 0, by: world.me });
    expect(played).toEqual(["blind"]);
    expect(splat).toHaveBeenCalled();
    run(2);
    const puffs = smoke.mock.calls.length;
    expect(puffs).toBeGreaterThan(3);
    const { spot } = world.works!.cameras[0]!;
    const [{ x, z }] = smoke.mock.calls[0] as [{ x: number; z: number }];
    expect(Math.hypot(x - spot.x, z - spot.z)).toBeLessThan(0.5);
    world.works!.cameras[0]!.left = 0;
    run(2);
    expect(smoke.mock.calls).toHaveLength(puffs);
  });
});
