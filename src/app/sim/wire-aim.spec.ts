import { ARMS } from "./armory";
import { ROOM } from "./room";
import { createWeapon } from "./weapon";
import { isPose, packPose } from "./wire";
import { createWorld } from "./world";

describe("un joueur au casque, vu des autres", () => {
  const setup = () => {
    const { me } = createWorld(ROOM);
    me.body.yaw = 1;
    me.body.pitch = 0.2;
    me.aim = { x: 0, y: 1.3, z: 0, dx: -1, dy: 0, dz: 0 };
    return me;
  };

  it("pointe son arme là où va sa main, pas son regard", () => {
    const pose = packPose(setup());
    expect(isPose(pose)).toBe(true);
    expect(pose[3]).toBeCloseTo(Math.PI / 2, 2);
    expect(pose[4]).toBeCloseTo(0);
  });

  it("une lame à la main, ou sans casque, il regarde devant lui", () => {
    const me = setup();
    me.weapon = createWeapon(ARMS.katana);
    expect(packPose(me)[3]).toBeCloseTo(1);
    me.weapon = createWeapon(ARMS.revolver);
    me.aim = null;
    expect(packPose(me)[3]).toBeCloseTo(1);
  });
});
