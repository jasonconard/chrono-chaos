import { moveBody } from "./collide";
import { findCover } from "./cover";
import { FIGHT } from "./fighter";
import { Nav } from "./nav";
import { inside } from "./quests";
import { castRay } from "./ray";
import { Block, Spot } from "./room";
import { TOWN } from "./town";
import { createPlayer, stepPlayer } from "./player";
import { PAIR } from "./weapon";
import { PlayerInput, WorldEvent, createWorld, stepWorld } from "./world";

const DT = 1 / 60;
const { kits = [] } = TOWN;
/** Des parties entières : laisser le temps à un ordinateur occupé (ms) */
const LONG = 30_000;
const AXES = [0, 1, 2] as const;
const still: PlayerInput = {
  ...{ moveX: 0, moveY: 0, yaw: 0, pitch: 0 },
  ...{ jump: false, fire: false, reload: false },
};
const nav = new Nav(TOWN.blocks);
type Place = Omit<Spot, "yaw">;
const reach = (a: Place, b: Place) => nav.path(a, b, []);
const sees = (a: Spot, b: Spot) => {
  const [dx, dy, dz] = [b.x - a.x, b.y - a.y, b.z - a.z];
  const far = Math.hypot(dx, dy, dz);
  const ray = {
    ...{ x: a.x, y: a.y + 1.5, z: a.z },
    ...{ dx: dx / far, dy: dy / far, dz: dz / far },
  };
  return !castRay(ray, TOWN.blocks, [], far);
};

describe("la ville de western", () => {
  it("n'a que des blocs pleins, qui ne se traversent pas", () => {
    const cut = (a: Block, b: Block) =>
      AXES.every(
        (k) => a.min[k] < b.max[k] - 1e-6 && b.min[k] < a.max[k] - 1e-6,
      );
    TOWN.blocks.forEach((a, i) => {
      expect(AXES.every((k) => a.max[k] > a.min[k])).toBe(true);
      // (une rampe à barreaux longe les marches, sans rien dessiner)
      const bad = TOWN.blocks
        .slice(i + 1)
        .filter((b) => !a.open && !b.open && cut(a, b));
      expect(bad.map((b) => [a.min, a.max, b.min, b.max])).toEqual([]);
    });
  });

  it("pose les départs et les armes sur un sol où l'on tient", () => {
    for (const { x, y, z } of [...TOWN.spawns, ...TOWN.pickups, ...kits]) {
      expect([x, z, nav.heightAt(x, z, y)]).toEqual([
        x,
        z,
        expect.closeTo(y, 1),
      ]);
    }
  });

  it("relie tous les départs à toutes les armes et tous les kits, et retour", () => {
    for (const spawn of TOWN.spawns) {
      for (const pickup of [...TOWN.pickups, ...kits]) {
        expect(reach(spawn, pickup)).toBe(true);
        expect(reach(pickup, spawn)).toBe(true);
      }
    }
  });

  it("laisse entrer dans les neuf bâtiments", () => {
    for (const [x, z] of [
      [-19, -12],
      [-7.6, -9.5],
      [5.6, -8],
      [16.3, -9],
      [-3, 8.6],
      [-15, 9],
      [9.4, 9.6],
      [18.6, 8],
      [27, -8],
    ] as const) {
      expect(nav.walkable(x, z)).toBe(true);
      // (dedans, pas sur le toit)
      expect([x, z, nav.heightAt(x, z, 0.2) < 0.3]).toEqual([x, z, true]);
      expect(reach({ x: 0, y: 0, z: 3 }, { x, y: 0.2, z })).toBe(true);
    }
  });

  it("fait monter à l'étage du saloon et de l'hôtel, jusqu'aux balcons", () => {
    const street = { x: 0, y: 0, z: 3 };
    for (const [x, z] of [
      [-9.5, -8],
      [-3.8, -8],
      [-6, -11],
      [-7.6, -5.25],
      [16.5, 8.3],
      [20.2, 8.3],
      [18, 10.7],
      [18, 5.75],
    ] as const) {
      expect([x, z, nav.heightAt(x, z, 4)]).toEqual([
        ...[x, z],
        expect.closeTo(3.8, 1),
      ]);
      expect(reach(street, { x, y: 3.8, z })).toBe(true);
      expect(reach({ x, y: 3.8, z }, street)).toBe(true);
    }
  });

  it("donne à chaque étage deux escaliers : dedans et dans la ruelle", () => {
    // (un bouchon au pied de l'un ne doit pas suffire à fermer l'étage)
    const cork = (x: number, z: number): Block => ({
      look: "crate",
      ...({ min: [x - 0.9, 4, z - 0.9], max: [x + 0.9, 6, z + 0.9] } as const),
    });
    for (const [inside, outside, room] of [
      [
        [-10.6, -12.9],
        [-7.4, -14.75],
        [-9.5, -8],
      ],
      [
        [20.6, 12.5],
        [17.6, 14.35],
        [16.5, 8.3],
      ],
    ] as const) {
      for (const [x, z] of [inside, outside]) {
        const other = new Nav([...TOWN.blocks, cork(x, z)]);
        const goal = { x: room[0], y: 3.8, z: room[1] };
        expect([x, z, other.path({ x: 0, y: 0, z: 3 }, goal, [])]).toEqual([
          ...[x, z],
          true,
        ]);
        expect(other.height(other.near(goal.x, 3.8, goal.z))).toBeCloseTo(3.8);
      }
    }
  });

  it("a des poteaux et des rampes d'escalier qu'on ne traverse pas", () => {
    for (const [x, y, z, vx, vz] of [
      // Poteaux : saloon, shérif, hôtel, kiosque, caveau, palier
      [-9.05, 0.2, -4.16, 0, 3],
      [-6.15, 0.2, -4.16, 0, -3],
      [-4.8, 0.2, 5.1, 0, 3],
      [17.8, 0.2, 4.94, 0, -3],
      [8, 0.7, 1.6, -3, 0],
      [21.77, 0, -15.87, 0, -3],
      [-5.07, 0, -15.43, 0, 3],
      // Les balustrades basses du shérif et de l'hôtel
      [-0.8, 0.2, 5.1, 0, 3],
      [-6, 0.2, 5.1, 0, 3],
      [21.4, 0.2, 4.94, 0, -3],
      // Rampes : saloon (salle, ruelle), hôtel (réception, ruelle)
      [-9.5, 2.7, -12.2, 0, 3],
      [-9.5, 2, -15.45, 0, -3],
      [19, 2.4, 11.8, 0, -3],
      [19.5, 2, 15.05, 0, 3],
    ] as const) {
      // Une seconde droit dessus, en partant de 70 cm
      const body = {
        ...{ x: x - vx * 0.23, y: y + 0.1, z: z - vz * 0.23 },
        ...{ vx, vy: 0, vz, grounded: false },
      };
      for (let i = 0; i < 60; i++) {
        Object.assign(body, { vx, vz });
        moveBody(body, TOWN.blocks, DT);
      }
      const past = (body.x - x) * vx + (body.z - z) * vz;
      expect([x, z, past < 0]).toEqual([x, z, true]);
    }
  });

  it("laisse tirer entre les barreaux des balcons et des rampes, pas à travers les marches", () => {
    const shot = (x: number, y: number, z: number, dz: number) =>
      castRay({ x, y, z, dx: 0, dy: 0, dz }, TOWN.blocks, [], 1);
    for (const [x, y, z] of [
      // Balcons du saloon et de l'hôtel, vide de l'escalier, porche de l'hôtel
      [-7.6, 4.2, -4.05],
      [18, 4.2, 4.85],
      [-9, 4.2, -12.1],
      [21.4, 0.7, 4.94],
      // Mains courantes, 50 cm au-dessus des marches
      [-9.5, 3.2, -12.2],
      [-9.5, 2.4, -15.45],
      [19, 2.9, 11.8],
      [19.5, 2.5, 15.05],
    ] as const) {
      expect([x, z, shot(x, y, z + 0.4, -1)]).toEqual([x, z, null]);
      expect([x, z, shot(x, y, z - 0.4, 1)]).toEqual([x, z, null]);
    }
    expect(shot(20, 1, 11.35, 1)?.z).toBeCloseTo(11.75);
    // (et rien pour s'y cacher)
    const at = { x: -7.6, y: 3.8, z: -4.7, yaw: Math.PI };
    expect(findCover(at, TOWN.blocks)).toBeNull();
  });

  it("laisse tirer sous les meubles et les voitures, pas à travers", () => {
    const shot = (x: number, y: number, z: number, dx: number, dz: number) =>
      castRay({ x, y, z, dx, dy: 0, dz }, TOWN.blocks, [], 3);
    // Sous le chariot et la diligence, puis dans leur caisse
    expect(shot(17.1, 0.3, 1, 0, 1)).toBeNull();
    expect(shot(17.1, 0.9, 1, 0, 1)?.z).toBeCloseTo(1.4);
    expect(shot(0.4, 0.3, 1.2, 0, -1)).toBeNull();
    expect(shot(0.4, 1.5, 1.2, 0, -1)?.z).toBeCloseTo(0.58);
    // Entre les barreaux du shérif
    expect(shot(1.5, 1.7, 9.2, -1, 0)).toBeNull();
    // Le mur est du barbier arrête balles et joueurs
    expect(shot(30, 1.5, -11, 1, 0)?.x).toBeCloseTo(31.65);
  });

  it("ne propose pas de se cacher derrière un poteau", () => {
    const by = (x: number) =>
      findCover({ x, y: 0, z: -3.55, yaw: 0 }, TOWN.blocks);
    expect(by(-9.05)).toBeNull();
  });

  it("arrête les joueurs à la clôture, mais pas les balles", () => {
    for (const [x, z, vx, vz] of [
      [31, 0, 12, 0],
      [-23, 6, -12, 0],
      [0, 17, 0, 12],
      [0, -17, 0, -12],
    ] as const) {
      const body = { ...{ x, y: 3, z, vx, vz }, vy: 0, grounded: false };
      for (let i = 0; i < 60; i++) {
        Object.assign(body, { vx, vz, vy: 0 });
        moveBody(body, TOWN.blocks, DT);
      }
      expect(body.x).toBeGreaterThan(-24);
      expect(body.x).toBeLessThan(32);
      expect(Math.abs(body.z)).toBeLessThan(18);
      const far = Math.hypot(vx, vz);
      const ray = {
        ...{ x, y: 1.5, z, dy: -0.05 },
        ...{ dx: vx / far, dz: vz / far },
      };
      // (elle retombe dehors, sur le sable)
      const hit = castRay(ray, TOWN.blocks, [], 60);
      expect(hit!.t).toBeGreaterThan(20);
      expect(hit!.y).toBeCloseTo(0);
    }
  });

  it("n'envoie jamais un bot hors de la ville", () => {
    nav.eachCell((cell) => {
      expect(Math.abs(nav.x(cell) - 4)).toBeLessThan(28);
      expect(Math.abs(nav.z(cell))).toBeLessThan(18);
    });
  });

  it("fait partir les cinq premiers joueurs hors de vue les uns des autres", () => {
    const first = TOWN.spawns.slice(0, 5);
    first.forEach((a, i) =>
      first.slice(i + 1).forEach((b) => {
        expect([a, b, sees(a, b)]).toEqual([a, b, false]);
      }),
    );
  });

  it(
    "ne laisse pas camper tranquille à l'étage du saloon",
    () => {
      let found = 0;
      for (let seed = 1; seed <= 8; seed++) {
        const world = createWorld(TOWN, {
          bots: ["cowboy", "rosa", "rascasse"],
          seed,
        });
        const { me } = world;
        for (let i = 0; i < 90 * 60 && me.health === FIGHT.health; i++) {
          Object.assign(me.body, { x: -9.5, y: 3.8, z: -7.2 });
          stepWorld(world, still, DT, () => {});
        }
        found += me.health < FIGHT.health ? 1 : 0;
      }
      // (à peu près une fois sur deux en 90 s : ils se battent aussi entre eux)
      expect(found).toBeGreaterThanOrEqual(2);
    },
    LONG,
  );

  it(
    "fait vivre une partie : les bots bougent, se trouvent et marquent",
    () => {
      let kills = 0;
      let picks = 0;
      let upstairs = 0;
      for (let seed = 1; seed <= 6; seed++) {
        const world = createWorld(TOWN, {
          bots: ["cowboy", "rosa", "rascasse", "noel"],
          seed,
        });
        world.me.safe = Infinity;
        const far = world.fighters.map(() => 0);
        const count = (e: WorldEvent) => (picks += e.type === "pick" ? 1 : 0);
        for (let s = 0; s < 60; s++) {
          const before = world.fighters.map(({ body }) => ({ ...body }));
          for (let i = 0; i < 60; i++) {
            stepWorld(world, still, DT, count);
          }
          world.fighters.forEach(({ body }, i) => {
            const { x, z } = before[i]!;
            far[i]! += Math.hypot(body.x - x, body.z - z);
            expect(body.y).toBeGreaterThan(-0.1);
            upstairs += Math.abs(body.y - 3.8) < 0.1 ? 1 : 0;
          });
        }
        kills += world.fighters.reduce((sum, f) => sum + f.kills, 0);
        expect(Math.min(...far.slice(1))).toBeGreaterThan(15);
        expect(world.fighters[1]!.health).toBeLessThanOrEqual(FIGHT.health);
      }
      expect(kills).toBeGreaterThan(5);
      expect(picks).toBeGreaterThan(2);
      // (quelques secondes à l'étage, sans y camper)
      expect(upstairs).toBeGreaterThan(5);
      expect(upstairs).toBeLessThan(720);
    },
    LONG,
  );
});

describe("la planche, du saloon au toit de la banque", () => {
  const ROOF = 4.5;
  /** Au milieu de sa largeur, puis dans la chambre et sur le toit */
  const Z = -12.1;
  const room = { x: -4, y: 3.8, z: Z };
  const roof = { x: 3, y: ROOF, z: Z };
  /** Marche tout droit vers (dx, dz) pendant `time` s, et rend son trajet */
  const walk = (
    { x, y, z }: Place,
    [dx, dz]: readonly [number, number],
    time: number,
    jump = false,
  ) => {
    const yaw = Math.atan2(-dx, -dz);
    const p = createPlayer({ x, y, z, yaw });
    const steps = [];
    for (let i = 0; i * DT < time; i++) {
      stepPlayer(
        p,
        { ...still, yaw, moveY: 1, jump: jump && i === 0 },
        TOWN.blocks,
        DT,
      );
      steps.push({ x: p.x, y: p.y, z: p.z, grounded: p.grounded });
    }
    return { p, steps };
  };

  it("se traverse en courant, dans les deux sens, sans sauter", () => {
    const go = walk(room, [1, 0], 1.12);
    expect(go.p.x).toBeGreaterThan(2.6);
    expect(go.p.y).toBeCloseTo(ROOF);
    const back = walk(roof, [-1, 0], 1.12);
    expect(back.p.x).toBeLessThan(-3.6);
    expect(back.p.y).toBeCloseTo(3.8);
    for (const { steps } of [go, back]) {
      expect(steps.every(({ grounded }) => grounded)).toBe(true);
      steps.slice(1).forEach(({ y }, i) => {
        expect(Math.abs(y - steps[i]!.y)).toBeLessThan(0.15);
      });
    }
  });

  it("laisse tomber dans la ruelle, d'où l'on repart", () => {
    for (const dz of [1, -1]) {
      for (const x of [-1, 0, 1.2]) {
        const { p } = walk({ x, y: 4.5, z: Z }, [0, dz], 1);
        // (au sud, on finit sur le trottoir du saloon)
        expect([x, dz, p.y < 0.3]).toEqual([x, dz, true]);
        expect(Math.abs(p.z - Z)).toBeGreaterThan(3);
        expect(reach(p, roof)).toBe(true);
      }
    }
  });

  it("laisse passer dessous, même en sautant", () => {
    const { p, steps } = walk({ x: 0, y: 0, z: -8 }, [0, -1], 1.2, true);
    expect(p.z).toBeLessThan(-14.5);
    expect(Math.max(...steps.map(({ y }) => y))).toBeGreaterThan(0.9);
    for (const x of [-0.75, 0.25, 1.25]) {
      expect(nav.heightAt(x, Z)).toBeCloseTo(0);
      expect(nav.heightAt(x, Z, 4.2)).toBeGreaterThan(3.8);
    }
    const out: number[] = [];
    expect(nav.path({ x: 0, y: 0, z: -7 }, { x: 0, y: 0, z: -16 }, out)).toBe(
      true,
    );
    expect(out.length).toBeLessThan(24);
    expect(out.every((cell) => nav.height(cell) < 0.1)).toBe(true);
  });

  it("mène tout autour du dôme, et on en revient", () => {
    const street = { x: 0, y: 0, z: 3 };
    for (const [x, z] of [
      [3, -12.1],
      [2.8, -7.5],
      [8.7, -7.5],
      [8.7, -13],
    ] as const) {
      expect([x, z, nav.heightAt(x, z, ROOF)]).toEqual([
        ...[x, z],
        expect.closeTo(ROOF, 1),
      ]);
      expect(reach(street, { x, y: ROOF, z })).toBe(true);
      expect(reach({ x, y: ROOF, z }, street)).toBe(true);
    }
  });

  it("n'enferme personne : on saute les parapets, sauf le fronton", () => {
    for (const [x, z, dx, dz, down] of [
      [2.8, -9, -1, 0, true],
      [8.7, -9, 1, 0, true],
      [4, -13, 0, -1, true],
      [3, -7, 0, 1, false],
    ] as const) {
      const { p } = walk({ x, y: ROOF, z }, [dx, dz], 1.4, true);
      expect([x, z, p.y < 0.3]).toEqual([x, z, down]);
      expect(reach(p, { x: 0, y: 0, z: 3 })).toBe(true);
    }
  });

  it("ne donne pas de tour de guet : le fronton cache la rue, le saloon voit le toit", () => {
    const at = (x: number, y: number, z: number) => ({ x, y, z, yaw: 0 });
    // Le fronton cache la rue juste devant
    for (const x of [3, 5.8, 8.7]) {
      expect(sees(at(x, ROOF, -7), at(x, 0, 2))).toBe(false);
    }
    // De la fenêtre et de la porte du saloon, on voit qui s'y tient
    expect(sees(at(-3, 3.8, -7.1), at(2.9, ROOF, -8.8))).toBe(true);
    expect(sees(at(-3, 3.8, Z), at(3, ROOF, Z))).toBe(true);
  });

  it(
    "voit monter les bots, et n'abrite pas un campeur",
    () => {
      let visits = 0;
      let found = 0;
      // (monter là-haut reste rare : on joue jusqu'à l'avoir vu)
      for (let seed = 1; seed <= 16 && !(visits && found > 1); seed++) {
        const world = createWorld(TOWN, {
          bots: ["cowboy", "rosa", "rascasse"],
          seed,
        });
        const { me } = world;
        for (let i = 0; i < 90 * 60 && me.health === FIGHT.health; i++) {
          Object.assign(me.body, { x: 8.7, y: ROOF, z: -7.4 });
          stepWorld(world, still, DT, () => {});
          visits += world.fighters
            .slice(1)
            .some(
              ({ body: { x, y, z, grounded } }) =>
                grounded && y > 4.4 && x > 1.8 && x < 9.8 && z < -6,
            )
            ? 1
            : 0;
        }
        found += me.health < FIGHT.health ? 1 : 0;
      }
      expect(visits).toBeGreaterThan(0);
      expect(found).toBeGreaterThanOrEqual(2);
    },
    LONG,
  );
});

describe("l'épicerie, ouverte des deux côtés", () => {
  const FLOOR = 0.2;
  const ROOF = 3.2;
  const shop = { x: -19, y: FLOOR, z: -12 };
  /** Devant chaque porte, dehors : la ruelle du saloon, puis celle du nord */
  const EAST = { x: -15.5, y: 0, z: -12 };
  const NORTH = { x: -22, y: 0, z: -16.4 };
  const shot = (from: Place, to: Place, up = 1.5) => {
    const [dx, dy, dz] = [to.x - from.x, to.y - from.y, to.z - from.z];
    const far = Math.hypot(dx, dy, dz);
    return castRay(
      {
        ...{ x: from.x, y: from.y + up, z: from.z },
        ...{ dx: dx / far, dy: dy / far, dz: dz / far },
      },
      TOWN.blocks,
      [],
      far,
    );
  };

  it("garde une porte quand l'autre est bouchée", () => {
    for (const [x, z] of [
      [-17.2, -12],
      [-22, -14.8],
    ] as const) {
      const cork: Block = {
        look: "crate",
        min: [x - 1, 0.2, z - 1],
        max: [x + 1, 2.7, z + 1],
      };
      const other = new Nav([...TOWN.blocks, cork]);
      expect(other.heightAt(shop.x, -10.4, FLOOR)).toBeCloseTo(FLOOR);
      for (const way of [EAST, NORTH]) {
        expect([x, z, other.path(way, { ...shop, z: -10.4 }, [])]).toEqual([
          ...[x, z],
          true,
        ]);
      }
    }
  });

  it("a des portes de 1,8 m sur 2,6 m, qu'on passe debout en courant", () => {
    for (const [from, dx, dz] of [
      [EAST, -1, 0],
      [NORTH, 0, 1],
    ] as const) {
      const { x, z } = from;
      const yaw = Math.atan2(-dx, -dz);
      const p = createPlayer({ ...from, yaw });
      for (let i = 0; i < 50; i++) {
        stepPlayer(p, { ...still, yaw, moveY: 1 }, TOWN.blocks, DT);
      }
      const gone = (p.x - x) * dx + (p.z - z) * dz;
      expect([x, z, gone > 2.4, p.y]).toEqual([
        ...[x, z, true],
        expect.closeTo(FLOOR, 1),
      ]);
    }
    // Les montants et le linteau : rien ne passe au-delà
    const gap = (x: number, y: number, z: number, dx: number, dz: number) =>
      castRay({ x, y, z, dx, dy: 0, dz }, TOWN.blocks, [], 1);
    for (const [side, open] of [
      [-0.85, true],
      [0.85, true],
      [-0.95, false],
      [0.95, false],
    ] as const) {
      expect([side, !gap(-16.6, 1.5, -12 + side, -1, 0)]).toEqual([side, open]);
      expect([side, !gap(-22 + side, 1.5, -15.4, 0, 1)]).toEqual([side, open]);
    }
    for (const [y, open] of [
      [2.75, true],
      [2.85, false],
    ] as const) {
      expect([y, !gap(-16.6, y, -12, -1, 0)]).toEqual([y, open]);
      expect([y, !gap(-22, y, -15.4, 0, 1)]).toEqual([y, open]);
    }
  });

  it("tient un soin, qu'on voit des deux portes et de la rue", () => {
    const kit = kits.find(({ x, z }) => x < -17 && x > -24 && z < -7);
    expect(kit).toMatchObject({ y: FLOOR, gives: "health" });
    for (const from of [EAST, NORTH, { x: -15.4, y: 0, z: -8.6 }]) {
      expect(shot(from, { ...kit!, y: from.y })).toBeNull();
      expect(reach(from, kit!)).toBe(true);
    }
  });

  it("a un comptoir où s'accroupir, par-dessus lequel on tire", () => {
    const [behind, ahead] = [-21.6, -19.9];
    for (const [x, other] of [
      [behind, ahead],
      [ahead, behind],
    ] as const) {
      const from = { x, y: FLOOR, z: -10 };
      expect(nav.heightAt(x, -10, FLOOR)).toBeCloseTo(FLOOR);
      expect(shot(from, { ...from, x: other })).toBeNull();
      expect(shot(from, { ...from, x: other }, 0.8)).not.toBeNull();
      expect(findCover({ ...from, yaw: 0 }, TOWN.blocks)).not.toBeNull();
    }
  });

  it("garde son toit-terrasse, plus haut, et sa rampe", () => {
    const street = { x: 0, y: 0, z: 3 };
    for (const [x, z] of [
      [-19.6, -10.6],
      [-23, -13.6],
      [-17.8, -8.3],
    ] as const) {
      expect([x, z, nav.heightAt(x, z, ROOF)]).toEqual([
        ...[x, z],
        expect.closeTo(ROOF, 1),
      ]);
      expect(reach(street, { x, y: ROOF, z })).toBe(true);
      expect(reach({ x, y: ROOF, z }, street)).toBe(true);
    }
    // (la boutique a un vrai plafond : on ne tire pas à travers)
    expect(shot(shop, { ...shop, y: ROOF }, 1)?.y).toBeCloseTo(2.95);
  });

  it("ne tient pas la zone du toit depuis la boutique", () => {
    const { me } = createWorld(TOWN, { bots: ["rosa"] });
    const area = { ...TOWN.areas![2]!, owner: null, taker: null, taken: 0 };
    Object.assign(me.body, { x: area.x, z: area.z, y: ROOF });
    expect(area.y).toBe(ROOF);
    expect(inside(me, area)).toBe(true);
    me.body.y = FLOOR;
    expect(inside(me, area)).toBe(false);
  });
});

describe("la petite scène du saloon", () => {
  const guns = TOWN.pickups[0]!;

  it("porte les revolvers, là où tout le monde les voit", () => {
    expect(guns.gives).toBe(PAIR);
    expect(guns.y).toBeGreaterThan(0.45);
    const eye = { ...guns, yaw: 0 };
    // L'entrée, la porte de l'est, le comptoir, et la rue par la fenêtre
    for (const [x, z, y] of [
      [-7.6, -6.8, 0.2],
      [-2.6, -9.5, 0.2],
      [-9.2, -9.2, 0.2],
      [-11.3, -3.2, 0],
    ] as const) {
      expect([x, z, sees({ x, y, z, yaw: 0 }, eye)]).toEqual([x, z, true]);
    }
  });

  it("se monte d'un pas, sans gêner la porte de l'ouest", () => {
    const p = createPlayer({ x: -13.4, y: 0.2, z: -8.9, yaw: -Math.PI / 2 });
    for (let i = 0; i < 40; i++) {
      const yaw = -Math.PI / 2;
      stepPlayer(p, { ...still, yaw, moveY: 1 }, TOWN.blocks, DT);
    }
    expect(p.x).toBeGreaterThan(-11.6);
    const q = createPlayer({ x: guns.x, y: 0.2, z: -9, yaw: Math.PI });
    for (let i = 0; i < 30; i++) {
      stepPlayer(q, { ...still, yaw: Math.PI, moveY: 1 }, TOWN.blocks, DT);
    }
    expect(q.y).toBeCloseTo(guns.y);
  });
});
