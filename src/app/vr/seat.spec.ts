import { Quaternion, Euler } from "three/webgpu";
import { LocalPlayer } from "../game/local-player";
import { emptyActions } from "../input/actions";
import { ARENAS } from "../sim/arenas";
import { castRay } from "../sim/ray";
import { SCREEN } from "../sim/screens";
import type { Room } from "../sim/room";
import { TURRET } from "../sim/turret";
import { roomOf } from "../sim/works.testing";
import { createWorld } from "../sim/world";
import { Seat } from "./seat";

const DT = 1 / 60;
const hand = (yaw: number, pitch = 0) =>
  new Quaternion().setFromEuler(new Euler(pitch, yaw, 0, "YXZ"));

const sitting = (room: Room, at: { x: number; y: number; z: number }) => {
  const world = createWorld(room, { bots: [] });
  Object.assign(world.me.body, { x: at.x, y: at.y, z: at.z });
  const player = new LocalPlayer(world, () => undefined);
  player.stays = true;
  const seat = new Seat(world, player);
  const tick = (more = {}) => {
    player.look({ ...emptyActions(), ...more });
    if (seat.find()) {
      seat.point(aim.hand, aim.turned, false);
      player.point(seat.ray);
    }
    player.tick(DT);
  };
  const aim = { hand: hand(0), turned: 0 };
  tick({ use: true });
  return { world, seat, player, aim, tick };
};

describe("assis à la tourelle, au casque", () => {
  const { turret } = ARENAS.planet;

  it("le canon suit la main, pas la tête, et s'arrête en butée", () => {
    const { world, seat, aim, tick } = sitting(ARENAS.planet, turret!);
    expect(seat.find()).toBe("turret");
    Object.assign(aim, { hand: hand(0.3, 0.1), turned: turret!.yaw });
    tick();
    const { body } = world.me;
    expect(body.yaw).toBeCloseTo(turret!.yaw + 0.3);
    expect(body.pitch).toBeCloseTo(0.1);
    expect(world.me.aim!.dy).toBeCloseTo(Math.sin(0.1));
    aim.hand = hand(2.5);
    tick();
    expect(body.yaw).toBeCloseTo(turret!.yaw + TURRET.arc);
    // (on se lève)
    tick({ use: true });
    expect(seat.find()).toBeNull();
    expect(seat.ray).toBeNull();
  });

  it("tire devant elle sans toucher son propre abri", () => {
    const { seat, aim, tick } = sitting(ARENAS.planet, turret!);
    aim.turned = turret!.yaw;
    for (let yaw = -1; yaw <= 1; yaw += 0.25) {
      for (const pitch of [-0.3, 0, 0.3]) {
        aim.hand = hand(yaw, pitch);
        tick();
        const { blocks } = ARENAS.planet;
        const near = castRay(seat.ray!, blocks, [], 2);
        expect(near, `${yaw} ${pitch}`).toBeNull();
      }
    }
  });
});

describe("devant les caméras, au casque", () => {
  const at = { x: -8, y: 0, z: -8 };
  const style = "tower" as const;
  const room = roomOf({
    screens: [{ style, ...at, yaw: 0, cams: [0, 1] }],
    cameras: [
      { style, x: 8, y: 2.7, z: -9, yaw: Math.PI },
      { style, x: 11, y: 2.7, z: 6, yaw: Math.PI / 2 },
    ],
  });

  it("la caméra suit les gestes, et la vue reste devant l'ordinateur", () => {
    const { world, seat, player, aim, tick } = sitting(room, at);
    expect(seat.find()).toBe("screen");
    tick();
    const [screen] = world.works!.screens;
    const from = screen!.yaw;
    aim.hand = hand(0.2, 0.05);
    tick();
    expect(screen!.yaw - from).toBeCloseTo(0.28);
    expect(screen!.pitch).toBeCloseTo(SCREEN.rest + 0.07);
    expect(player.view(1)).toMatchObject({ x: -8, z: -8 });
    expect(seat.lens()!.y).toBe(2.7);
    // (la suivante part de sa propre direction)
    tick({ switchWeapon: true });
    tick();
    expect(screen!.cam).toBe(1);
    expect(screen!.yaw).toBeCloseTo(Math.PI / 2);
  });
});
