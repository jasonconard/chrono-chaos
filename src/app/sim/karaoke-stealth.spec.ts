import { ARENAS } from "./arenas";
import { KARAOKE_STEALTH } from "./karaoke-stealth";
import { navIn } from "./nav-in";
import { closed, createStealth, preyOf, shutBlocks } from "./stealth";
import { heist, wayThrough } from "./stealth.testing";
import { command, restart, stepWorld } from "./world";

const { blocks } = ARENAS.karaoke;
const plan = KARAOKE_STEALTH;
const shuts = shutBlocks(plan.shuts, blocks);
const shut = navIn(closed(ARENAS.karaoke, plan));
const free = navIn(ARENAS.karaoke);
const way: number[] = [];
const at = (x: number, y: number, z: number) => ({ x, y, z });
type Place = ReturnType<typeof at>;
/** Un chemin jusque-là, au bon étage */
function goes(nav: typeof shut, from: Place, to: Place): boolean {
  if (!nav.path(from, to, way)) {
    return false;
  }
  const end = way.at(-1)!;
  const gap = Math.hypot(nav.x(end) - to.x, nav.z(end) - to.z);
  return gap < 1 && Math.abs(nav.height(end) - to.y) < 0.4;
}
/** Devant le coffre */
const safe = at(18.4, 6.8, 11.9);

describe("le coffre du patron", () => {
  it("n'est pas à portée de qui marche debout, avec les fermetures", () => {
    expect(goes(free, plan.start, safe)).toBe(true);
    expect(goes(shut, plan.start, safe)).toBe(false);
  });

  it("laisse ouvert le chemin prévu jusqu'aux cabines", () => {
    for (const spot of [at(-2.4, 0, -6), at(16.5, 0, 7.4), at(14, 0, 14.8)]) {
      expect(goes(shut, plan.start, spot)).toBe(true);
    }
    expect(goes(shut, plan.start, at(9.2, 3.4, 11.3))).toBe(true);
  });

  it("ferme la salle de jeux, la ruelle sud et les toits", () => {
    for (const spot of [
      ...[at(-13, 0, -12), at(9, 0, 20.8), at(14, 10.2, 10)],
      at(6.6, 0, -10.6),
    ]) {
      expect(goes(shut, plan.start, spot)).toBe(false);
    }
    expect(goes(shut, safe, at(14, 10.2, 10))).toBe(false);
  });

  it("a sept gardes, qui peuvent tous faire leur ronde", () => {
    const { rounds } = plan.watch;
    expect(rounds).toHaveLength(7);
    for (const round of rounds) {
      round.forEach((stop, i) => {
        const next = round[(i + 1) % round.length]!;
        expect(goes(shut, stop, next)).toBe(true);
      });
    }
  });

  it("a des canettes à chaque étage, là où l'on marche", () => {
    const { cans } = createStealth(plan, shut);
    cans.forEach((can, i) => {
      const { x, y, z } = plan.cans[i]!;
      expect(Math.hypot(can.x - x, can.z - z)).toBeLessThan(1.5);
      expect(can.y).toBeCloseTo(y, 0);
    });
  });

  it("a des fermetures assez hautes pour ne pas les passer", () => {
    for (const { min, max } of shuts) {
      expect(max[1] - min[1]).toBeGreaterThan(1.9);
    }
  });

  it("nomme tous les endroits du trajet", () => {
    const inside = ({ x, y, z }: { x: number; y: number; z: number }) =>
      plan.stages.findIndex(({ min, max }) =>
        [x, y, z].every((v, k) => v >= min[k]! && v <= max[k]!),
      );
    expect(inside(plan.start)).toBe(0);
    expect(inside(at(0, 0, 0))).toBe(1);
    expect(inside(at(16.5, 0, 7.4))).toBe(2);
    expect(inside(at(14, 3.4, 16))).toBe(3);
    expect(inside(plan.goal)).toBe(4);
  });

  it("l'alerte tue : on ne traverse pas le quartier en courant", () => {
    const world = heist(ARENAS.karaoke, plan);
    const { me } = world;
    // (droit dans la ruelle des gardes, puis vers l'avenue)
    const path = [at(-6.6, 0, -21), at(-2.4, 0, -19.4), at(-2.4, 0, 0)];
    Object.assign(me.body, { x: -14, y: 0, z: -21 });
    let time = 0;
    for (let leg = 0; me.alive && time < 30; time += 1 / 60) {
      const { x, z } = path[leg]!;
      const [dx, dz] = [me.body.x - x, me.body.z - z];
      const there = Math.hypot(dx, dz) < 0.5;
      if (there && leg < path.length - 1) {
        leg++;
      }
      const run = { ...command(), yaw: Math.atan2(dx, dz) };
      stepWorld(world, { ...run, moveY: there ? 0 : 1 }, 1 / 60, () => {});
    }
    // (ils frappent aussi fort qu'un joueur, au lieu de la moitié)
    for (const { fighter } of world.watch!.guards) {
      expect(fighter.strength).toBe(1);
    }
    expect(me.alive).toBe(false);
  });

  it("au départ et au suivant, les gardes ne clignotent pas", () => {
    const world = heist(ARENAS.karaoke, plan);
    const shy = () => world.watch!.guards.map(({ fighter }) => fighter.safe);
    expect(shy()).toEqual(Array(7).fill(0));
    restart(world);
    expect(shy()).toEqual(Array(7).fill(0));
  });

  it("se traverse sans être vu, même en se trompant d'une seconde", () => {
    const crawl = [at(14.2, 3.4, 11.3), at(12.6, 3.4, 19.2)];
    const time = wayThrough(ARENAS.karaoke, plan, { crawl });
    expect(time).not.toBeNull();
    expect(time).toBeLessThan(150);
    // (bien plus lent sur les machines de GitHub)
  }, 120_000);

  it("le premier garde se laisse surprendre par qui vient baissé", () => {
    for (const wait of [0, 4, 8]) {
      const world = heist(ARENAS.karaoke, plan);
      const { fighter } = world.watch!.guards[0]!;
      const { body } = world.me;
      for (let time = 0; fighter.alive && time < 40; time += 1 / 60) {
        // (il sort de la ruelle de côté, puis va droit sur lui)
        const to = body.z > -19.6 ? at(-21.3, 0, -20.2) : fighter.body;
        const input = {
          ...{ ...command(), moveY: time < wait ? 0 : 1, crouch: true },
          yaw: Math.atan2(body.x - to.x, body.z - to.z),
          use: preyOf(world) !== null,
        };
        stepWorld(world, input, 1 / 60, () => {});
      }
      expect(fighter.asleep).toBe(true);
      expect(world.stealth!.run.alarms).toBe(0);
    }
  });
});
