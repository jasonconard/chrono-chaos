import { TRAP, type TrapSpot } from "./trap";
import type { TurretSpot } from "./turret";
import { DT, button, plate, playIn, roomOf, target } from "./works.testing";
import { restart } from "./world";

const LUSTRE = {
  ...{ x: -6, z: -6, floor: 0, hung: 2.3, radius: 1.3 },
  ...{ chain: 0.4, top: 3.4 },
};
/** Une pièce de 6 × 6 m, fermée d'une grille au sud, sa poulie au mur du nord */
const TRAPPED: TrapSpot = {
  ...{ pickup: -1, min: [3, 0, 3], max: [9, 3.4, 9] },
  gates: [
    {
      ...{ x: 6, y: 0, z: 9, along: "x", wide: 1.65, high: 2.5 },
      ...{ hinge: 1, into: 1 },
    },
  ],
  pulley: { x: 6, y: 1.5, z: 3.1 },
};
const GUN: TurretSpot = { x: 0, y: 0, z: -8, yaw: 0, gun: [0, 1.15, -9.1] };

describe("les surprises au bout d'un fil", () => {
  it("un bouton décroche le lustre, à chaque appui, sur celui qui est dessous", () => {
    const { world, run, put, heard } = playIn(
      roomOf({ switches: [button()], lustre: [0] }, [], { chandelier: LUSTRE }),
      { bots: ["rosa"] },
    );
    const rosa = world.fighters[1]!;
    rosa.brain = null;
    const press = () => {
      put({ x: 0, z: 1, yaw: 0 });
      run(DT, { use: true });
    };
    put({ x: -6, z: -6 }, rosa);
    rosa.safe = 0;
    press();
    expect(world.chandelier!.mode).toBe("fall");
    run(1);
    expect(rosa.alive).toBe(false);
    expect(heard("hurt")).toMatchObject([
      { who: rosa, by: world.me, crush: true },
    ]);
    // (il remonte, puis un second appui suffit)
    run(11);
    expect(world.chandelier!.mode).toBe("hung");
    press();
    expect(world.chandelier!.mode).toBe("fall");
  });

  it("sa chaîne, même courte, lâche encore d'un tir", () => {
    const { world, run, put } = playIn(roomOf({}, [], { chandelier: LUSTRE }));
    put({ x: -6, z: 0 });
    const pitch = Math.atan2(3.05 - 1.6, 6);
    run(0.1, { pitch, fire: true });
    expect(world.chandelier!.mode).toBe("fall");
  });

  it("une dalle lâche le plafond une seule fois par passage", () => {
    const { world, run, put } = playIn(
      roomOf({ switches: [plate({ x: 6, z: 6 })], trap: [0] }, [], {
        trap: TRAPPED,
      }),
    );
    const trap = world.trap!;
    put({ x: 6, z: 6 });
    run(0.1);
    expect(trap.mode).toBe("fall");
    expect(trap.gates[0]!.open).toBe(false);
    // Un tir sur la poulie, et la dalle qui remonte ne le relance pas
    run(2);
    const pitch = Math.atan2(1.5 - 1.6, 2.9);
    run(0.1, { pitch, fire: true });
    expect(trap.mode).toBe("rise");
    put({ x: 0, z: 0 });
    run(9);
    expect(trap.mode).toBe("set");
  });

  it("une cible lâche le plafond aussi, et une nouvelle partie remet tout", () => {
    const { world, run, put } = playIn(
      roomOf({ switches: [target()], trap: [0], lustre: [0] }, [], {
        ...{ trap: TRAPPED, chandelier: LUSTRE },
      }),
    );
    put({ x: 0, z: 5 });
    run(0.1, { pitch: Math.atan2(0.5, 5), fire: true });
    expect([world.trap!.mode, world.chandelier!.mode]).toEqual([
      ...["fall", "fall"],
    ]);
    restart(world);
    expect([world.trap!.mode, world.chandelier!.mode]).toEqual([
      ...["set", "hung"],
    ]);
  });

  it("une tourelle attend son bouton, et lâche son servant quand on l'éteint", () => {
    const { world, run, put } = playIn(
      roomOf({ switches: [button()], turret: [0] }, [], { turret: GUN }),
    );
    const turret = world.turret!;
    const press = () => {
      put({ x: 0, z: 1, yaw: 0 });
      run(DT, { use: true });
      run(0.1);
    };
    const sit = () => {
      put({ x: 0, z: -7.5, yaw: 0 });
      run(DT, { use: true });
      run(0.1);
    };
    sit();
    expect(turret.by).toBeNull();
    press();
    sit();
    expect(turret.by).toBe(world.me);
    expect(world.me.weapon).toBe(turret.weapon);
    world.works!.switches[0]!.on = false;
    run(0.1);
    expect(turret.by).toBeNull();
    expect(world.me.weapon).not.toBe(turret.weapon);
  });

  it("sans fil, la tourelle marche tout de suite", () => {
    const { world, run, put } = playIn(roomOf({}, [], { turret: GUN }));
    put({ x: 0, z: -7.5, yaw: 0 });
    run(DT, { use: true });
    expect(world.turret!.by).toBe(world.me);
  });

  it("un robot enfermé tire sur la poulie quand il n'y a pas d'autre issue", () => {
    const { world, run, put } = playIn(
      roomOf({ switches: [plate({ x: 6, z: 6 })], trap: [0] }, [], {
        trap: TRAPPED,
      }),
      { bots: ["rosa"] },
    );
    const rosa = world.fighters[1]!;
    put({ x: -10, z: -10 });
    world.me.safe = Infinity;
    put({ x: 6, z: 6 }, rosa);
    run(0.1);
    expect(world.trap!.mode).toBe("fall");
    run(TRAP.time - 1);
    expect(world.trap!.mode).not.toBe("fall");
    expect(rosa.alive).toBe(true);
  });
});
