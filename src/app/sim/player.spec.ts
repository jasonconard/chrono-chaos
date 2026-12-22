import { BODY } from "./collide";
import { PlayerInput, createPlayer, eyeHeight, stepPlayer } from "./player";
import { Block, ROOM } from "./room";

const FLOOR: Block = { look: "floor", min: [-90, -1, -90], max: [90, 0, 90] };
const still: PlayerInput = {
  moveX: 0,
  moveY: 0,
  yaw: 0,
  pitch: 0,
  jump: false,
};
const setup = (blocks: readonly Block[] = [FLOOR]) => {
  const p = createPlayer({ x: 0, y: 0, z: 0, yaw: 0 });
  const go = (input: Partial<PlayerInput>, steps = 1) => {
    let top = p.y;
    for (let i = 0; i < steps; i++) {
      stepPlayer(p, { ...still, ...input }, blocks, 1 / 60);
      top = Math.max(top, p.y);
    }
    return top;
  };
  go({});
  return { p, go };
};

describe("stepPlayer", () => {
  it("avance vers -z quand il regarde devant", () => {
    const { p, go } = setup();
    go({ moveY: 1 }, 30);
    expect(p.z).toBeLessThan(-2);
    expect(p.x).toBeCloseTo(0, 6);
  });

  it("avance dans la direction du regard", () => {
    const { p, go } = setup();
    go({ moveY: 1, yaw: Math.PI / 2 }, 30);
    expect(p.x).toBeLessThan(-2);
    expect(p.z).toBeCloseTo(0, 6);
  });

  it("va à droite avec moveX positif", () => {
    const { p, go } = setup();
    go({ moveX: 1 }, 30);
    expect(p.x).toBeGreaterThan(2);
  });

  it("ne va pas plus vite en diagonale", () => {
    const speed = (input: Partial<PlayerInput>) => {
      const { p, go } = setup();
      go(input, 60);
      return Math.hypot(p.vx, p.vz);
    };
    expect(speed({ moveX: 1, moveY: 1 })).toBeCloseTo(speed({ moveY: 1 }), 6);
  });

  it("marche lentement si le stick est à peine poussé", () => {
    const { p, go } = setup();
    go({ moveY: 0.5 }, 60);
    const slow = -p.vz;
    go({ moveY: 1 }, 60);
    expect(slow).toBeCloseTo(-p.vz / 2, 6);
  });

  it("s'arrête vite quand on lâche", () => {
    const { p, go } = setup();
    go({ moveY: 1 }, 60);
    go({}, 12);
    expect(Math.hypot(p.vx, p.vz)).toBe(0);
  });

  it("saute à environ un mètre et retombe", () => {
    const { p, go } = setup();
    const top = Math.max(go({ jump: true }), go({}, 60));
    expect(top).toBeGreaterThan(0.95);
    expect(top).toBeLessThan(1.15);
    expect(p).toMatchObject({ y: 0, grounded: true });
  });

  it("ne saute pas une deuxième fois en l'air", () => {
    const { p, go } = setup();
    go({ jump: true });
    go({}, 18);
    const rising = p.vy;
    go({ jump: true });
    expect(p.vy).toBeLessThan(rising);
  });

  it("retient un saut demandé juste avant de toucher le sol", () => {
    const { p, go } = setup();
    go({ jump: true });
    while (p.vy > 0 || p.y > 0.2) {
      go({});
    }
    go({ jump: true });
    expect(go({}, 30)).toBeGreaterThan(0.9);
  });

  it("peut encore sauter juste après avoir quitté un bord", () => {
    const ledge: Block = { look: "wall", min: [-1, 0, -1], max: [1, 2, 1] };
    const { p, go } = setup([FLOOR, ledge]);
    Object.assign(p, { y: 2, grounded: true });
    go({});
    while (p.grounded) {
      go({ moveX: 1 });
    }
    go({ jump: true });
    expect(p.vy).toBeGreaterThan(4);
  });

  it("borne le regard vers le haut et le bas", () => {
    const { p, go } = setup();
    go({ pitch: 9 });
    expect(p.pitch).toBeLessThan(Math.PI / 2);
    go({ pitch: -9 });
    expect(p.pitch).toBeGreaterThan(-Math.PI / 2);
  });

  it("monte une marche sans à-coup pour les yeux", () => {
    const step: Block = { look: "wall", min: [-5, 0, -9], max: [5, 0.3, -1] };
    const { p, go } = setup([FLOOR, step]);
    let jolt = 0;
    for (let i = 0; i < 60; i++) {
      const before = eyeHeight(p);
      go({ moveY: 1 });
      jolt = Math.max(jolt, Math.abs(eyeHeight(p) - before));
    }
    expect(p.y).toBeCloseTo(0.3, 6);
    expect(jolt).toBeLessThan(0.08);
    expect(eyeHeight(p)).toBeCloseTo(0.3 + BODY.eye, 2);
  });
});

describe("dans la salle d'essai", () => {
  const walk = (x: number, z: number, yaw: number, steps: number) => {
    const p = createPlayer({ x, y: 0, z, yaw });
    for (let i = 0; i < steps; i++) {
      stepPlayer(p, { ...still, moveY: 1, yaw }, ROOM.blocks, 1 / 60);
    }
    return p;
  };

  it("monte la rampe jusqu'à la plateforme", () => {
    expect(walk(10, 2, 0, 90).y).toBeCloseTo(1.8, 6);
  });

  it("monte l'escalier", () => {
    expect(walk(-4.5, -7, Math.PI / 2, 60).y).toBeCloseTo(1.2, 6);
  });

  it("grimpe sur une caisse en sautant", () => {
    const p = createPlayer({ x: 3.2, y: 0, z: 2, yaw: 0 });
    for (let i = 0; i < 24; i++) {
      const input = { ...still, moveY: 1, jump: i === 1 };
      stepPlayer(p, input, ROOM.blocks, 1 / 60);
    }
    for (let i = 0; i < 20; i++) {
      stepPlayer(p, still, ROOM.blocks, 1 / 60);
    }
    expect(p).toMatchObject({ y: 1.2, grounded: true });
  });

  it("ne laisse sortir personne, où qu'on coure", () => {
    for (let k = 0; k < 24; k++) {
      const p = createPlayer(ROOM.spawn);
      for (let i = 0; i < 400; i++) {
        const yaw = (k * Math.PI) / 12 + Math.sin(i / 40) * 0.9;
        const jump = i % 37 === 0;
        stepPlayer(p, { ...still, moveY: 1, yaw, jump }, ROOM.blocks, 1 / 60);
      }
      expect(Math.abs(p.x)).toBeLessThanOrEqual(12);
      expect(Math.abs(p.z)).toBeLessThanOrEqual(9);
      expect(p.y).toBeGreaterThanOrEqual(0);
    }
  });
});
