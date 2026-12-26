import { SCREEN, canWatch, lensOf, screenOf } from "./screens";
import type { Block } from "./room";
import type { CameraSpot, ScreenSpot } from "./works";
import { DT, playIn, roomOf } from "./works.testing";
import { hurt, restart } from "./world";

/** L'écran au mur du nord d'une pièce, sa place devant ; les caméras sont à l'est */
const desk = (more: Partial<ScreenSpot> = {}): ScreenSpot => ({
  ...{ style: "tower", x: -8, y: 0, z: -8, yaw: 0, cams: [0, 1] },
  ...more,
});
const lens = (more: Partial<CameraSpot> = {}): CameraSpot => ({
  ...{ style: "tower", x: 8, y: 2.7, z: -9, yaw: Math.PI },
  ...more,
});
const cameras = [lens(), lens({ x: 11, z: 6, yaw: Math.PI / 2 })];
/** Un mur entre l'ordinateur et ce que voient les caméras */
const wall: Block = { look: "wall", min: [-3, 0, -12], max: [-2.6, 3.4, 12] };

function office(more: Partial<ScreenSpot> = {}, spots = cameras) {
  const game = playIn(
    roomOf({ screens: [desk(more)], cameras: spots }, [wall]),
    { bots: ["rosa"] },
  );
  const { world, run, put, body } = game;
  const rosa = world.fighters[1]!;
  rosa.brain = null;
  rosa.safe = world.me.safe = 0;
  put({ x: 8, z: 3 }, rosa);
  put({ x: -8, z: -7.6, yaw: 0 });
  const press = (key: "use" | "swap" | "jump", yaw = body.yaw) =>
    run(DT, { [key]: true, yaw });
  const screen = world.works!.screens[0]!;
  return { ...game, rosa, screen, press };
}

describe("l'ordinateur et ses caméras", () => {
  it("on s'assoit devant avec le bouton d'action, on se lève pareil ou d'un saut", () => {
    for (const leave of ["use", "jump"] as const) {
      const { world, screen, press, run, heard } = office();
      const { me } = world;
      const own = me.weapon;
      expect(canWatch(world, me)).toBe(true);
      press("use");
      expect(screenOf(world, me)).toBe(screen);
      expect(me.weapon).toBe(screen.weapon);
      run(0.5, { moveY: 1, yaw: Math.PI });
      expect(me.body).toMatchObject({ x: -8, z: -8, yaw: 0 });
      press(leave);
      expect(screenOf(world, me)).toBeNull();
      expect(me.weapon).toBe(own);
      expect(heard("watch").map((e) => "at" in e && e.at)).toEqual([0, -1]);
    }
  });

  it("on regarde et on tire depuis la caméra, dans son arc", () => {
    const { world, run, press, rosa, heard } = office();
    press("use");
    const pitch = Math.atan2(1.1 - 2.7, 12);
    run(0.8, { yaw: Math.PI, pitch, fire: true });
    expect(rosa.health).toBeLessThan(100);
    expect(heard("hurt")[0]).toMatchObject({ who: rosa, by: world.me });
    const eye = lensOf(world, world.me)!;
    expect(eye.x).toBeCloseTo(8, 0);
    expect(eye.y).toBeCloseTo(2.7, 0);
    // (elle ne se retourne pas vers son mur)
    run(0.1, { yaw: 0 });
    const { dz } = lensOf(world, world.me)!;
    expect(dz).toBeGreaterThan(0);
  });

  it("changer d'arme passe à la caméra suivante, en boucle", () => {
    const { screen, press, run } = office();
    press("use");
    expect(screen.cam).toBe(0);
    press("swap");
    expect(screen.cam).toBe(1);
    run(0.1);
    press("swap");
    expect(screen.cam).toBe(0);
  });

  it("un tir casse une caméra ; l'image passe à la suivante, et elle revient", () => {
    const { world, screen, run, press, put, heard } = office({ cams: [0] });
    const [camera] = world.works!.cameras;
    put({ x: 8, z: -3 });
    run(0.1, { pitch: Math.atan2(2.7 - 1.6, 6), fire: true });
    expect(camera!.left).toBeGreaterThan(SCREEN.mend - 1);
    expect(heard("blind")).toMatchObject([{ at: 0, by: world.me }]);
    // Plus une seule caméra : l'écran ne montre rien, on ne s'assoit pas
    put({ x: -8, z: -7.6, yaw: 0 });
    press("use");
    expect(screen.by).toBeNull();
    run(SCREEN.mend);
    expect(camera!.left).toBe(0);
    press("use");
    expect(screen.by).toBe(world.me);
  });

  it("si la dernière caméra casse, on se retrouve debout devant l'écran", () => {
    const { world, screen, press, run } = office();
    press("use");
    world.works!.cameras[0]!.left = 5;
    run(DT);
    expect(screen.cam).toBe(1);
    world.works!.cameras[1]!.left = 5;
    run(DT);
    expect(screen.by).toBeNull();
    expect(world.me.weapon).not.toBe(screen.weapon);
  });

  it("elle chauffe, se bloque, puis refroidit", () => {
    const { screen, press, run, heard } = office();
    press("use");
    run(12, { fire: true });
    expect(heard("reload").length).toBeGreaterThan(0);
    run(8);
    expect(screen.weapon.ammo).toBe(screen.weapon.def.magazine);
  });

  it("assis, on reste une cible ; tué, on lâche tout", () => {
    const { world, screen, press, rosa } = office();
    const { me } = world;
    press("use");
    const own = screen.own;
    hurt(world, me, rosa, "torso", "R", 1000, () => undefined);
    expect(me.alive).toBe(false);
    expect(screen.by).toBeNull();
    expect(me.weapon).toBe(own);
    // (la partie recommence : première caméra)
    screen.cam = 1;
    restart(world);
    expect(screen.cam).toBe(0);
  });

  it("sans fil, il montre les trois premières caméras ; sans caméra, rien", () => {
    const many = [0, 2, 4, 6].map((x) => lens({ x }));
    const { screen, press, run } = office({ cams: [] }, many);
    press("use");
    const seen = [0, 1, 2, 3].map(() => {
      const { cam } = screen;
      press("swap");
      run(0.1);
      return cam;
    });
    expect(seen).toEqual([0, 1, 2, 0]);
    const bare = office({ cams: [] }, []);
    bare.press("use");
    expect(bare.screen.by).toBeNull();
  });

  it("en ligne, il est hors service", () => {
    const room = roomOf({ screens: [desk()], cameras });
    const humans = ["Ana", "Bob"].map((name) => ({
      ...{ name, cast: "rosa" as const },
    }));
    const { world, run, put } = playIn(room, { humans });
    put({ x: -8, z: -7.6, yaw: 0 });
    expect(canWatch(world, world.me)).toBe(false);
    run(DT, { use: true });
    expect(world.works!.screens).toEqual([]);
  });
});
