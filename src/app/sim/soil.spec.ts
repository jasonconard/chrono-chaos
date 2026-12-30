import { ARENAS } from "./arenas";
import { type Body, moveBody, surfaceAt } from "./collide";
import { Nav } from "./nav";
import { MOVE } from "./player";
import { type Ray, castRay } from "./ray";
import type { Block } from "./room";

/** Un terrain d'un carreau par mètre, dont la hauteur est donnée partout */
function land(size: number, high: (x: number, z: number) => number): Block[] {
  const out: Block[] = [];
  for (let z = -size; z < size; z++) {
    for (let x = -size; x < size; x++) {
      const corners = [
        ...[high(x, z), high(x + 1, z), high(x, z + 1), high(x + 1, z + 1)],
      ] as [number, number, number, number];
      const min = [x, -5, z] as const;
      const max = [x + 1, Math.max(...corners), z + 1] as const;
      out.push({ look: "sand", soil: true, min, max, corners });
    }
  }
  return out;
}

/** Des nombres au hasard, toujours les mêmes */
function dice(seed: number): () => number {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

const walker = (over: Partial<Body> = {}): Body => ({
  ...{ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, grounded: true },
  ...over,
});
const tan = (degrees: number) => Math.tan((degrees * Math.PI) / 180);

const hills = (x: number, z: number) => Math.sin(x / 3) + Math.cos(z / 4) + 2;

describe("un sol en pente", () => {
  it("a la hauteur de ses coins, et celle de ses deux triangles entre eux", () => {
    const [one] = land(1, (x, z) => (x === 0 && z === 0 ? 1 : 0));
    // (le coin levé est au sud-est : le triangle du nord-ouest reste à plat)
    expect(surfaceAt(one!, -1, -1)).toBe(0);
    expect(surfaceAt(one!, 0, 0)).toBe(1);
    expect(surfaceAt(one!, -0.75, -0.75)).toBe(0);
    expect(surfaceAt(one!, -0.25, -0.25)).toBeCloseTo(0.5, 6);
  });

  it("se marche sans secousse, dans tous les sens", () => {
    const blocks = land(12, (x) => x * tan(40));
    for (const [vx, vz] of [
      ...[[5, 0] as const, [-5, 0] as const, [3.5, 3.5] as const],
    ]) {
      const b = walker();
      for (let i = 0; i < 90; i++) {
        const before = b.x;
        const y = b.y;
        Object.assign(b, { vx, vz, vy: b.vy - 20 / 60 });
        moveBody(b, blocks, 1 / 60);
        expect(b.y - y).toBeCloseTo((b.x - before) * tan(40), 2);
        expect(b.grounded).toBe(true);
      }
    }
  });

  it("porte aussi celui qui saute en montant", () => {
    const blocks = land(12, (x) => x * tan(40));
    const b = walker({ vy: MOVE.jump, grounded: false });
    for (let i = 0; i < 40; i++) {
      Object.assign(b, { vx: 5, vy: b.vy - 20 / 60 });
      moveBody(b, blocks, 1 / 60);
      expect(b.y).toBeGreaterThan(b.x * tan(40) - 1e-6);
    }
    expect(b.x).toBeCloseTo((5 * 40) / 60, 4);
    expect(b.grounded).toBe(true);
  });

  it("arrive sur un plateau et le quitte sans saut de la vue", () => {
    const high = (x: number) => Math.min(3, Math.max(0, x * tan(40)));
    const blocks = land(12, high);
    const b = walker({ x: -3 });
    for (let i = 0; i < 150; i++) {
      const y = b.y;
      Object.assign(b, { vx: 5, vy: b.vy - 20 / 60 });
      moveBody(b, blocks, 1 / 60);
      expect(b.y - y).toBeLessThan((5 / 60) * tan(40) + 0.02);
    }
    expect(b.y).toBeCloseTo(3, 4);
  });

  it("devient infranchissable quand c'est trop raide", () => {
    const climb = (degrees: number) => {
      const blocks = land(12, (x) => Math.max(0, x) * tan(degrees));
      const b = walker({ x: -1 });
      for (let i = 0; i < 90; i++) {
        Object.assign(b, { vx: 5, vy: b.vy - 20 / 60 });
        moveBody(b, blocks, 1 / 60);
      }
      return b.y;
    };
    expect(climb(44)).toBeGreaterThan(3);
    expect(climb(62)).toBeLessThan(0.6);
  });

  it("arrête les tirs juste à sa surface", () => {
    const blocks = land(20, hills);
    const roll = dice(11);
    const ground = (x: number, z: number) => {
      const under = blocks.find(
        ({ min, max }) =>
          x >= min[0] && x < max[0] && z >= min[2] && z < max[2],
      );
      return under ? surfaceAt(under, x, z) : -Infinity;
    };
    for (let i = 0; i < 300; i++) {
      const [x, z] = [roll() * 38 - 19, roll() * 38 - 19];
      const [turn, tilt] = [roll() * 2 * Math.PI, roll() * 0.8 - 0.6];
      const ray: Ray = {
        ...{ x, z, y: ground(x, z) + 1.5, dy: Math.sin(tilt) },
        dx: Math.cos(turn) * Math.cos(tilt),
        dz: Math.sin(turn) * Math.cos(tilt),
      };
      const hit = castRay(ray, blocks, [], 60);
      for (let t = 0.25; t < (hit?.t ?? 60) - 0.02; t += 0.25) {
        const [px, pz] = [x + ray.dx * t, z + ray.dz * t];
        expect(ray.y + ray.dy * t).toBeGreaterThan(ground(px, pz) - 0.001);
      }
      if (hit && Math.max(Math.abs(hit.x), Math.abs(hit.z)) < 19.9) {
        expect(hit.y).toBeCloseTo(ground(hit.x, hit.z), 3);
        expect(hit.ny).toBeGreaterThan(0.7);
      }
    }
  });

  it("relie les chemins des bots jusqu'à 45°, et pas au-delà", () => {
    const reach = (degrees: number) => {
      const high = (x: number) => Math.min(3, Math.max(0, x * tan(degrees)));
      const nav = new Nav(land(12, high));
      return nav.path({ x: -6, y: 0, z: 0 }, { x: 9, y: 3, z: 0 }, []);
    };
    expect(reach(45)).toBe(true);
    expect(reach(62)).toBe(false);
  });
});

describe("castRay, les blocs rangés", () => {
  it("rend la même chose que tous les blocs regardés un à un", () => {
    const roll = dice(5);
    for (const [name, room] of Object.entries(ARENAS)) {
      const { blocks, spawns } = room;
      for (let i = 0; i < 400; i++) {
        const { x, y, z } = spawns[i % spawns.length]!;
        const [turn, tilt] = [roll() * 2 * Math.PI, roll() * 1.2 - 0.6];
        const ray: Ray = {
          ...{ x: x + roll() * 6 - 3, y: y + 1.6, z: z + roll() * 6 - 3 },
          // (et des tirs tout droit, le long d'un axe ou vers le bas)
          dx: i % 9 === 0 ? 0 : Math.cos(turn) * Math.cos(tilt),
          dy: i % 9 === 0 ? -1 : Math.sin(tilt),
          dz: i % 9 === 0 ? 0 : Math.sin(turn) * Math.cos(tilt),
        };
        const range = 2 + roll() * 60;
        let least: number | null = null;
        // (moins de blocs qu'il n'en faut pour les ranger)
        for (let from = 0; from < blocks.length; from += 40) {
          const t = castRay(ray, blocks.slice(from, from + 40), [], range)?.t;
          least = t === undefined ? least : Math.min(least ?? t, t);
        }
        const hit = castRay(ray, blocks, [], range);
        expect([name, i, hit?.t ?? null]).toEqual([name, i, least]);
      }
    }
  });
});
