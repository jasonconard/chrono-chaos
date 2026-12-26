import { castRay } from "./ray";
import type { Block } from "./room";
import { isCalled, isLit } from "./works";
import {
  DT,
  button,
  deck,
  jambs,
  leaf,
  plate,
  playIn,
  portal,
  roomOf,
  spring,
  still,
  target,
} from "./works.testing";
import { setMine } from "./mines";
import { SHUT, setLeaf } from "./movers";
import { SWITCH } from "./switches";
import { restart, stepWorld } from "./world";

describe("un déclencheur", () => {
  it("bouton : le bouton d'action le bascule, de face et de près", () => {
    const { works, run, put, heard } = playIn(roomOf({ switches: [button()] }));
    expect(works.switches[0]!.on).toBe(false);
    put({ x: 0, z: 1 });
    run(DT, { use: true });
    expect(works.switches[0]!.on).toBe(true);
    run(DT, { use: true });
    expect(works.switches[0]!.on).toBe(false);
    // De dos, trop loin, à l'étage du dessous ou derrière le mur : rien
    run(DT, { use: true, yaw: Math.PI });
    put({ z: SWITCH.reach + 0.3 });
    run(DT, { use: true });
    put({ z: 1, y: -3.8 });
    run(DT, { use: true });
    put({ z: -1, y: 0 });
    run(DT, { use: true, yaw: Math.PI });
    expect(works.switches[0]!.on).toBe(false);
    expect(heard("switch")).toHaveLength(2);
  });

  it("cible : un tir la bascule, pas un tir à côté ni par-derrière", () => {
    const { world, works, run, put, heard } = playIn(
      roomOf({ switches: [target()] }),
    );
    const aim = (x: number, z: number, up = 0) => {
      put({ x, z });
      const yaw = Math.atan2(x, z);
      const pitch = Math.atan2(2.1 + up - 1.6, Math.hypot(x, z));
      world.me.weapon.ammo = 6;
      run(DT, { yaw, pitch, fire: true });
      run(1, { yaw, pitch });
    };
    aim(1, 6);
    expect(works.switches[0]!.on).toBe(true);
    aim(0, 6, 0.6);
    aim(0, -6);
    expect(works.switches[0]!.on).toBe(true);
    aim(-1, 6);
    expect(works.switches[0]!.on).toBe(false);
    expect(heard("switch")).toHaveLength(2);
  });

  it("cible : une rafale ne la bascule qu'une fois", () => {
    const { world, works, put } = playIn(roomOf({ switches: [target()] }));
    put({ x: 0, z: 6 });
    const pitch = Math.atan2(0.5, 6);
    let flips = 0;
    for (let i = 0; i < 12; i++) {
      Object.assign(world.me.weapon, { ammo: 6, wait: 0, reloading: 0 });
      const input = { ...still, pitch, fire: i % 2 === 0 };
      stepWorld(
        world,
        input,
        DT,
        ({ type }) => (flips += +(type === "switch")),
      );
    }
    expect(flips).toBe(1);
    expect(works.switches[0]!.on).toBe(true);
  });

  it("dalle : enfoncée tant qu'on est dessus, et trois secondes de plus", () => {
    const { works, run, put, heard } = playIn(roomOf({ switches: [plate()] }));
    const [one] = works.switches;
    run(0.5);
    expect(one!.on).toBe(false);
    put({ x: 0.3, z: 0.3 });
    run(4);
    expect(one!.on).toBe(true);
    put({ x: 4, z: 4 });
    run(SWITCH.hold - 0.2);
    expect(one!.on).toBe(true);
    run(0.4);
    expect(one!.on).toBe(false);
    expect(heard("switch")).toHaveLength(2);
  });

  it("commande à plusieurs : deux boutons en va-et-vient, une dalle suffit", () => {
    const { works } = playIn(
      roomOf({ switches: [button(), target(), plate()] }),
    );
    const all = [0, 1, 2];
    const set = (...on: boolean[]) =>
      works.switches.forEach((one, k) => (one.on = on[k]!));
    set(false, false, false);
    expect(isCalled(works, all)).toBe(false);
    set(true, false, false);
    expect(isCalled(works, all)).toBe(true);
    set(true, true, false);
    expect(isCalled(works, all)).toBe(false);
    set(true, true, true);
    expect(isCalled(works, all)).toBe(true);
  });

  it("éteint des lampes, qui sont allumées sans lui", () => {
    const { works } = playIn(
      roomOf({ switches: [button()], lamps: [[0], [], []] }),
    );
    expect([isLit(works, 1), isLit(works, 2)]).toEqual([true, true]);
    works.switches[0]!.on = true;
    expect([isLit(works, 1), isLit(works, 2)]).toEqual([false, true]);
  });
});

describe("une porte", () => {
  const north = (seconds: number, play: ReturnType<typeof playIn>) =>
    play.run(seconds, { moveY: 1 });

  it("arrête les corps et les balles, puis s'ouvre à la main", () => {
    const play = playIn(roomOf({ movers: [leaf()] }, jambs));
    const { world, body, run, put } = play;
    const ray = { x: 0, y: 1.5, z: 3, dx: 0, dy: 0, dz: -1 };
    put({ x: 0, z: 1.5 });
    north(1, play);
    expect(body.z).toBeCloseTo(0.42, 1);
    expect(castRay(ray, world.room.blocks, [], 6)?.t).toBeCloseTo(2.93, 2);
    run(DT, { use: true });
    run(1);
    expect(castRay(ray, world.room.blocks, [], 6)).toBeNull();
    north(1, play);
    expect(body.z).toBeLessThan(-2);
  });

  it("se referme de la même façon, mais jamais sur quelqu'un", () => {
    const play = playIn(roomOf({ movers: [leaf()] }, jambs));
    const { works, body, run, put } = play;
    const [door] = works.movers;
    put({ x: 0, z: 1 });
    run(DT, { use: true });
    run(1);
    run(DT, { use: true });
    put({ x: 0.2, z: 0.1 });
    run(1);
    expect(door!.k).toBe(1);
    expect(Math.hypot(body.x - 0.2, body.z - 0.1)).toBeLessThan(0.01);
    put({ x: 0, z: 2 });
    run(1);
    expect(door!.k).toBe(0);
  });

  it("reliée, elle ne s'ouvre que par son déclencheur", () => {
    const { works, run, put } = playIn(
      roomOf(
        { switches: [button({ x: 4 })], movers: [leaf({ by: [0] })] },
        jambs,
      ),
    );
    put({ x: 0, z: 1 });
    run(DT, { use: true });
    run(1);
    expect(works.movers[0]!.k).toBe(0);
    put({ x: 4, z: 1 });
    run(DT, { use: true });
    run(1);
    expect(works.movers[0]!.k).toBe(1);
  });

  it("herse : les balles passent, pas les corps", () => {
    const play = playIn(roomOf({ movers: [leaf({ kind: "gate" })] }, jambs));
    const ray = { x: 0, y: 1.5, z: 3, dx: 0, dy: 0, dz: -1 };
    expect(castRay(ray, play.world.room.blocks, [], 6)).toBeNull();
    play.put({ x: 0, z: 1.5 });
    north(1, play);
    expect(play.body.z).toBeGreaterThan(0.3);
  });

  it("passage secret : ouvert à la main, il se referme tout seul", () => {
    const { works, run, put } = playIn(
      roomOf({ movers: [leaf({ kind: "secret" })] }, jambs),
    );
    put({ x: 0, z: 1 });
    run(DT, { use: true });
    run(SHUT.linger - 0.5);
    expect(works.movers[0]!.k).toBe(1);
    run(2.5);
    expect(works.movers[0]!.k).toBe(0);
  });

  it("secoue ce qu'on y a planté : une flèche tombe, une mine saute", () => {
    const { world, run, put, heard } = playIn(
      roomOf({ movers: [leaf()] }, jambs),
    );
    const emit = () => undefined;
    const at = { x: 0.4, y: 1.4, z: 0.07 };
    Object.assign(world.stuck[0]!, { ...at, left: 40 });
    Object.assign(world.stuck[1]!, { ...at, x: 3, z: 0.18, left: 40 });
    setMine(world, 0, world.me, { ...at, nx: 0, ny: 0, nz: 1 }, emit);
    put({ x: 5, z: 8 });
    run(1);
    expect(heard("boom")).toHaveLength(0);
    setLeaf(world, 0, true, emit);
    run(DT);
    expect(heard("boom")).toHaveLength(1);
    expect(world.stuck[0]!.left).toBe(0);
    expect(world.stuck[1]!.left).toBeGreaterThan(30);
  });
});

describe("une plateforme", () => {
  it("va et vient toute seule, à deux mètres par seconde, avec un arrêt", () => {
    const { works, run } = playIn(roomOf({ movers: [deck()] }));
    const [lift] = works.movers;
    run(1.4);
    expect(lift!.block.min[0]).toBeCloseTo(-1);
    run(3.2);
    expect(lift!.block.min[0]).toBeCloseTo(5);
    run(1.3);
    expect(lift!.block.min[0]).toBeCloseTo(5);
    run(3.4);
    expect(lift!.block.min[0]).toBeCloseTo(-1);
  });

  it("emporte celui qui est dessus, à plat et en montée", () => {
    for (const way of [
      [6, 0, 0],
      [0, 3.62, 0],
      [4, 3.62, 2],
    ] as const) {
      const { body, run, put } = playIn(roomOf({ movers: [deck({ way })] }));
      put({ x: 0.4, y: 0.18, z: -0.3 });
      run(1.5 + Math.hypot(...way) / 2 + 0.5);
      expect(body.x).toBeCloseTo(0.4 + way[0], 1);
      expect(body.y).toBeCloseTo(0.18 + way[1], 2);
      expect(body.z).toBeCloseTo(-0.3 + way[2], 1);
      expect(body.grounded).toBe(true);
    }
  });

  it("reliée, elle attend à quai, part à l'appel et revient au suivant", () => {
    const { works, run, put } = playIn(
      roomOf({
        ...{ switches: [button({ z: 6 })] },
        movers: [deck({ by: [0] })],
      }),
    );
    const [lift] = works.movers;
    run(3);
    expect(lift!.k).toBe(0);
    put({ x: 0, z: 7 });
    run(DT, { use: true });
    run(3.2);
    expect(lift!.k).toBe(1);
    run(3);
    expect(lift!.k).toBe(1);
    run(DT, { use: true });
    run(3.2);
    expect(lift!.k).toBe(0);
  });

  it("s'arrête et repart quand elle rencontre quelqu'un, sans l'écraser", () => {
    const { works, world, run, put } = playIn(
      roomOf({ movers: [deck({ way: [0, 3.62, 0] })] }),
      { bots: ["rosa"] },
    );
    const [lift] = works.movers;
    const [, other] = world.fighters;
    other!.remote = true;
    put({ x: 5, z: 5 });
    put({ x: -8, z: 8 }, other);
    run(1.5 + 1.81 + 1.5 + 0.2);
    expect(lift!.goal).toBe(0);
    put({ x: 0, y: 0, z: 0 }, other);
    run(1.8);
    expect(lift!.goal).toBe(1);
    expect(lift!.block.min[1]).toBeGreaterThan(1.7);
    expect(Math.hypot(other!.body.x, other!.body.y, other!.body.z)).toBe(0);
  });

  it("ne pousse pas la tête de son passager dans un plafond", () => {
    const roof: Block = { look: "wall", min: [-3, 2.6, -3], max: [3, 3, 3] };
    const { works, body, run, put } = playIn(
      roomOf({ movers: [deck({ way: [0, 2, 0] })] }, [roof]),
    );
    put({ x: 0, y: 0.18, z: 0 });
    let most = 0;
    for (let t = 0; t < 6; t += DT) {
      run(DT);
      most = Math.max(most, body.y);
      expect(body.y).toBeGreaterThan(-0.01);
    }
    expect(most).toBeGreaterThan(0.5);
    expect(most).toBeLessThan(2.6 - 1.75 + 0.02);
    expect(works.movers[0]!.block.max[1]).toBeLessThan(1);
  });
});

describe("un téléporteur", () => {
  it("fait sortir à l'autre bout, avec son élan et le regard tourné", () => {
    const { body, run, put, heard } = playIn(roomOf({ portals: [portal()] }));
    put({ x: 0, z: 2 });
    let yaw = 0;
    while (heard("warp").length === 0) {
      run(DT, { moveY: 1, yaw });
    }
    yaw = body.yaw;
    expect(yaw).toBeCloseTo(Math.PI / 2);
    expect([body.x, body.z]).toEqual([8, -8]);
    expect(body.vx).toBeLessThan(-4);
    expect(Math.abs(body.vz)).toBeLessThan(0.01);
    // (il en est sorti : on ne repart pas dans l'autre sens)
    run(1, { moveY: 1, yaw });
    expect(heard("warp")).toHaveLength(1);
    expect(body.x).toBeLessThan(4);
  });

  it("ne reprend pas celui qui reste dessus ; il faut en sortir", () => {
    const { run, put, heard, body } = playIn(roomOf({ portals: [portal()] }));
    put({ x: 0, z: 0 });
    run(2);
    expect(heard("warp")).toHaveLength(1);
    put({ x: 6, z: -8 });
    run(DT);
    put({ x: 8, z: -8 });
    run(DT);
    expect(heard("warp")).toHaveLength(2);
    expect(body.x).toBeCloseTo(0);
  });

  it("relié, il attend d'être allumé", () => {
    const { works, run, put, heard } = playIn(
      roomOf({ switches: [button()], portals: [portal({ by: [0] })] }),
    );
    put({ x: 0, z: 0 });
    run(1);
    expect(heard("warp")).toHaveLength(0);
    works.switches[0]!.on = true;
    run(DT);
    expect(heard("warp")).toHaveLength(1);
  });
});

describe("un tremplin", () => {
  it("pose à moins de trente centimètres du point, quoi qu'on fasse en l'air", () => {
    for (const gravity of [undefined, 7]) {
      for (const to of [
        { x: 6, y: 0, z: -4 },
        { x: -3, y: 3.8, z: 5 },
      ]) {
        const shelf: Block = {
          look: "wall",
          min: [-5, 3.4, 3],
          max: [-1, 3.8, 7],
        };
        const { body, run, put, heard } = playIn(
          roomOf(
            { springs: [spring({ to })] },
            to.y > 0 ? [shelf] : [],
            gravity ? { gravity } : {},
          ),
        );
        put({ x: 0.2, z: 0.1 });
        run(DT);
        expect(heard("fling")).toHaveLength(1);
        for (let t = 0; t < 6 && !body.grounded; t += DT) {
          run(DT, { moveX: 1, moveY: 1, jump: true });
        }
        expect(body.grounded).toBe(true);
        expect(body.y).toBeCloseTo(to.y);
        expect(Math.hypot(body.x - to.x, body.z - to.z)).toBeLessThan(0.3);
        run(0.5);
        expect(Math.hypot(body.x - to.x, body.z - to.z)).toBeLessThan(0.3);
      }
    }
  });

  it("rend la main à celui qui heurte un mur en vol", () => {
    const wall: Block = { look: "wall", min: [2, 0, -6], max: [2.4, 8, 6] };
    const { body, run, put } = playIn(roomOf({ springs: [spring()] }, [wall]));
    put({ x: 0, z: 0 });
    run(0.6);
    expect(body.x).toBeLessThan(1.7);
    run(0.3, { moveX: -1 });
    expect(body.vx).toBeLessThan(-1);
  });

  it("relié, il attend d'être allumé, et lance qui est dessus", () => {
    const { works, run, put, heard } = playIn(
      roomOf({ switches: [button()], springs: [spring({ by: [0] })] }),
    );
    put({ x: 0, z: 0 });
    run(1);
    expect(heard("fling")).toHaveLength(0);
    works.switches[0]!.on = true;
    run(DT);
    expect(heard("fling")).toHaveLength(1);
  });
});

describe("une nouvelle partie", () => {
  it("remet tous les mécanismes au départ", () => {
    const { world, works, run, put } = playIn(
      roomOf({
        ...{ switches: [button({ z: 6 })] },
        movers: [deck({ by: [0] }), deck({ min: [-1, 0, 7], max: [1, 1, 9] })],
      }),
    );
    put({ x: 0, z: 6.9 });
    run(DT, { use: true });
    run(4);
    restart(world);
    expect(works.switches[0]).toMatchObject({ on: false, left: 0 });
    for (const { k, goal, block, spot } of works.movers) {
      expect([k, goal]).toEqual([0, 0]);
      expect([block.min, block.max]).toEqual([spot.min, spot.max]);
    }
  });

  it("deux parties dans la même arène ne partagent pas leurs portes", () => {
    const room = roomOf({ movers: [deck()] });
    const [one, two] = [playIn(room), playIn(room)];
    one.run(3);
    expect(one.works.movers[0]!.k).toBeGreaterThan(0);
    expect(two.works.movers[0]!.block.min[0]).toBe(-1);
  });
});
