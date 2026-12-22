import { STEP } from "./fixed-loop";
import { castRay } from "./ray";
import { Player, createPlayer, eyeOf, stepPlayer } from "./player";
import { type Block, ROOM } from "./room";
import { pullTrigger } from "./stance";
import { rayZones } from "./zones";

const floor: Block = { look: "floor", min: [-20, -1, -20], max: [20, 0, 20] };
const crate: Block = { look: "crate", min: [-0.6, 0, -2], max: [0.6, 1.2, -1] };
const wall: Block = { look: "wall", min: [-6, 0, -2], max: [0, 4, -1] };
const still = { moveX: 0, moveY: 0, yaw: 0, pitch: 0, jump: false };

const setup = (blocks: Block[] = [floor], z = 0, x = 0) => {
  const p = createPlayer({ x, y: 0, z, yaw: 0 });
  const go = (seconds: number, input = {}) => {
    for (let i = 0; i < Math.round(seconds / STEP); i++) {
      stepPlayer(p, { ...still, crouch: false, ...input }, blocks, STEP);
    }
  };
  const eye = () => eyeOf(p, { x: 0, y: 0, z: 0 });
  return { p, go, eye };
};
const speed = (p: Player) => Math.hypot(p.vx, p.vz);
const HOLD = { crouch: true };
const COVER = { cover: true };
const RUN = { moveY: 1 };

describe("s'accroupir", () => {
  it("baisse les yeux et ralentit tant que le bouton est tenu", () => {
    const { p, go, eye } = setup();
    go(0.6, HOLD);
    expect(eye().y).toBeLessThan(1.1);
    go(0.5, { ...HOLD, moveX: 1 });
    expect(speed(p)).toBeLessThan(3.5);
    go(0.6);
    expect(eye().y).toBeCloseTo(1.6, 1);
  });

  it("reste accroupi après un appui bref, et se relève au suivant", () => {
    const { go, eye } = setup();
    go(0.1, HOLD);
    go(0.6);
    expect(eye().y).toBeLessThan(1.1);
    go(0.1, HOLD);
    go(0.6);
    expect(eye().y).toBeCloseTo(1.6, 1);
  });

  it("se relève pour sauter", () => {
    const { p, go } = setup();
    go(0.1, HOLD);
    go(0.3);
    go(0.05, { jump: true });
    expect(p.vy).toBeGreaterThan(0);
    expect(p.stance.mode).toBe("stand");
  });
});

describe("glisser", () => {
  it("part plus vite qu'en courant, puis ralentit jusqu'à être accroupi", () => {
    const { p, go } = setup([floor], 15);
    go(0.5, RUN);
    go(0.05, { ...RUN, ...HOLD });
    expect(p.stance.mode).toBe("slide");
    expect(speed(p)).toBeGreaterThan(8);
    const { z } = p;
    go(1.2, { ...RUN, ...HOLD });
    expect(z - p.z).toBeGreaterThan(4);
    expect(p.stance.mode).toBe("crouch");
    expect(speed(p)).toBeLessThan(3.5);
  });

  it("s'arrête quand on lâche le bouton", () => {
    const { p, go } = setup([floor], 15);
    go(0.5, RUN);
    go(0.3, { ...RUN, ...HOLD });
    go(0.3, RUN);
    expect(p.stance.mode).toBe("stand");
  });

  it("ne part pas à l'arrêt", () => {
    const { p, go } = setup();
    go(0.05, HOLD);
    expect(p.stance.mode).toBe("crouch");
  });
});

describe("à couvert derrière une caisse", () => {
  const hidden = (p: Player) => {
    // Un tireur debout, 6 m derrière la caisse
    let seen = 0;
    const out = { t: 0, zone: "head", side: "R", nx: 0, ny: 0, nz: 0 } as const;
    for (let i = 0; i <= 40; i++) {
      for (let j = -8; j <= 8; j++) {
        const from = { x: 0, y: 1.6, z: -8 };
        const to = { x: p.x + j * 0.05, y: i * 0.045, z: p.z };
        const d = { x: to.x, y: to.y - from.y, z: to.z - from.z };
        const far = Math.hypot(d.x, d.y, d.z);
        const ray = { ...from, dx: d.x / far, dy: d.y / far, dz: d.z / far };
        const touch = { ...out };
        const body = rayZones(ray, p, { legs: 0.13 }, touch as never);
        const solid = castRay(ray, [floor, crate], [], 30);
        seen += body && (!solid || solid.t > touch.t) ? 1 : 0;
      }
    }
    return seen;
  };

  it("colle à l'obstacle, caché tant que le bouton est tenu", () => {
    const { p, go, eye } = setup([floor, crate], 0);
    go(0.8, COVER);
    expect(p.stance.mode).toBe("cover");
    expect(p.z).toBeCloseTo(-0.63, 1);
    expect(eye().y).toBeLessThan(1.2);
    expect(hidden(p)).toBe(0);
  });

  it("relâché, voit et tire par-dessus en s'exposant bien moins que debout", () => {
    const open = setup([floor, crate], -0.63);
    const { p, go, eye } = setup([floor, crate], 0);
    go(0.8, COVER);
    go(0.5);
    expect(p.stance.mode).toBe("cover");
    expect(eye().y).toBeGreaterThan(1.3);
    const seen = hidden(p);
    expect(seen).toBeGreaterThan(0);
    expect(seen).toBeLessThan(hidden(open.p) * 0.75);
  });

  it("se quitte en bougeant", () => {
    const { p, go } = setup([floor, crate], 0);
    go(0.8, COVER);
    go(0.3);
    go(0.2, { moveX: 1 });
    expect(p.stance.mode).toBe("stand");
    expect(speed(p)).toBeGreaterThan(4);
  });

  it("s'atteint au bout d'une glissade, sans lâcher le joystick", () => {
    const { p, go } = setup([floor, crate], 5);
    go(0.4, RUN);
    go(0.2, { ...RUN, ...HOLD });
    expect(p.stance.mode).toBe("slide");
    go(1, { ...RUN, ...COVER });
    expect(p.stance.mode).toBe("cover");
    go(0.3, RUN);
    expect(p.stance.mode).toBe("cover");
  });

  it("ne se prend pas avec le bouton pour s'accroupir", () => {
    const { p, go } = setup([floor, crate], 0);
    go(0.8, HOLD);
    expect(p.stance.mode).toBe("crouch");
  });

  it("ne reprend pas tant que le bouton n'a pas été relâché", () => {
    const { p, go } = setup([floor, crate], 0);
    go(0.8, COVER);
    go(0.1, { ...COVER, moveX: 1 });
    go(0.3, COVER);
    expect(p.stance.mode).toBe("stand");
    go(0.1);
    go(0.3, COVER);
    expect(p.stance.mode).toBe("cover");
  });

  it("se prend en arrivant avec le bouton déjà tenu", () => {
    const { p, go } = setup([floor, crate], 2);
    go(0.6, { ...COVER, moveY: 1 });
    expect(p.stance.mode).toBe("cover");
  });

  it("tirer caché : se relève, tire une fois exposé, puis se recache", () => {
    const { p, go, eye } = setup([floor, crate], 0);
    go(0.8, COVER);
    const hiddenAt = eye().y;
    const shots: number[] = [];
    for (let i = 0; i < 60; i++) {
      go(STEP, { ...COVER, fire: i === 0 });
      if (pullTrigger(p.stance, i === 0)) {
        shots.push(eye().y);
      }
    }
    expect(shots).toHaveLength(1);
    expect(shots[0]).toBeGreaterThan(1.22);
    expect(eye().y).toBeCloseTo(hiddenAt, 1);
  });

  it("hors couverture, le tir part tout de suite", () => {
    const { p } = setup();
    expect(pullTrigger(p.stance, true)).toBe(true);
    expect(pullTrigger(p.stance, false)).toBe(false);
  });

  it("ne prend pas un obstacle qu'on a dans le dos", () => {
    const { p, go } = setup([floor, crate], 0);
    go(0.8, { ...COVER, yaw: Math.PI });
    expect(p.stance.mode).toBe("stand");
  });
});

describe("à couvert au coin d'un mur", () => {
  it("se cache derrière, puis se penche au-delà du coin", () => {
    const { p, go, eye } = setup([floor, wall], -0.4, -0.5);
    go(0.8, COVER);
    expect(p.stance.mode).toBe("cover");
    expect(eye().x).toBeLessThan(-0.15);
    go(0.5);
    expect(eye().x).toBeGreaterThan(0.1);
    expect(p.x).toBeLessThan(-0.15);
  });

  it("ne se cache pas au milieu d'un long mur", () => {
    const { p, go } = setup([floor, wall], -0.4, -3);
    go(0.8, COVER);
    expect(p.stance.mode).toBe("stand");
  });
});

describe("dans la salle d'essai", () => {
  it("ne fait jamais entrer l'œil dans un mur", () => {
    for (const { min, max, look } of ROOM.blocks.slice(5)) {
      if (look === "floor") {
        continue;
      }
      for (const [x, z, yaw] of [
        [min[0] - 0.6, min[2] + 0.4, -Math.PI / 2],
        [max[0] + 0.6, max[2] - 0.4, Math.PI / 2],
        [min[0] + 0.4, min[2] - 0.6, Math.PI],
        [max[0] - 0.4, max[2] + 0.6, 0],
      ] as const) {
        const { p, go, eye } = setup([...ROOM.blocks], z, x);
        p.yaw = yaw;
        go(0.8, { ...COVER, yaw });
        go(0.5, { yaw });
        const e = eye();
        const inside = ROOM.blocks.some(
          (b) =>
            e.x > b.min[0] &&
            e.x < b.max[0] &&
            e.z > b.min[2] &&
            e.z < b.max[2] &&
            e.y > b.min[1] &&
            e.y < b.max[1],
        );
        expect(inside).toBe(false);
      }
    }
  });
});
