import { ARENAS } from "./arenas";
import { revive } from "./fighter";
import { noOne } from "./horde";
import type { MapId } from "./maps";
import type { Nav } from "./nav";
import { navIn } from "./nav-in";
import { type MoveInput, createPlayer, stepPlayer } from "./player";
import type { Vault } from "./vault";
import { command, createWorld, stepWorld } from "./world";

/**
 * Se hisser ne doit créer aucun endroit d'où l'on nargue la horde : tout ce qu'on attrape,
 * les ennemis savent y monter
 */

const DT = 1 / 60;
const MAPS = Object.keys(ARENAS) as MapId[];
const place = (nav: Nav, cell: number) => ({
  ...{ x: nav.x(cell), y: nav.height(cell), z: nav.z(cell) },
});

/** Les cases où l'on va à pied, et celles où il faut se hisser */
function sorted(nav: Nav) {
  const walk = new Set<number>();
  nav.eachCell((cell) => walk.add(cell));
  const perches = new Set<number>();
  walk.forEach((from) => nav.above(from).forEach((to) => perches.add(to)));
  perches.forEach((from) => nav.above(from).forEach((to) => perches.add(to)));
  walk.forEach((cell) => perches.delete(cell));
  return { walk: [...walk], perches: [...perches] };
}

describe.each(MAPS)("les perchoirs : %s", (id) => {
  const room = ARENAS[id];
  const nav = navIn(room);
  const { walk, perches } = sorted(nav);
  const home = room.spawns[0]!;

  it("un ennemi y monte et en redescend", () => {
    expect(perches.length).toBeGreaterThan(20);
    const lost = perches.filter((cell, i) => {
      const at = place(nav, cell);
      return i % 5 === 0 && !(nav.path(home, at, []) && nav.path(at, home, []));
    });
    expect(lost.map((cell) => place(nav, cell))).toEqual([]);
  }, 60_000);

  it("un joueur ne s'agrippe que là où l'ennemi peut venir", () => {
    const from = [...walk.filter((_, i) => i % 9 === 0), ...perches];
    const wrong: unknown[] = [];
    let held = 0;
    for (const cell of from) {
      for (let turn = 0; turn < 4; turn++) {
        const yaw = (turn * Math.PI) / 2;
        const p = createPlayer({ ...place(nav, cell), yaw });
        const input: MoveInput = {
          moveX: 0,
          moveY: 1,
          yaw,
          pitch: 0,
          jump: true,
        };
        let up: Vault | null = null;
        for (let i = 0; i < 70 && !up; i++) {
          // (il martèle le bouton : il s'agrippe dès que c'est possible)
          stepPlayer(p, input, room.blocks, DT, room.gravity, nav);
          up = p.stance.vault?.up ? p.stance.vault : null;
        }
        if (up) {
          held++;
          const top = { x: up.x, y: up.y0 + up.rise, z: up.z };
          if (!nav.holds(top.x, top.y, top.z) || !nav.path(home, top, [])) {
            wrong.push([place(nav, cell), yaw, top]);
          }
        }
      }
    }
    expect(wrong).toEqual([]);
    expect(held).toBeGreaterThan(20);
  }, 120_000);

  it("un mort-vivant parti du sol finit par toucher qui s'y tient", () => {
    const cast = id === "karaoke" ? "personne" : "suaire";
    const world = createWorld(room, {
      ...{ bots: [{ name: "x", cast }], rules: { mode: "horde" } },
    });
    const { me } = world;
    const foe = world.fighters.find((one) => one !== me)!;
    const kind = cast === "suaire" ? "zombie" : "personne";
    // (les plus hauts, puis d'autres au hasard de la liste)
    const high = [...perches].sort((a, b) => nav.height(b) - nav.height(a));
    const picks = [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.9].map(
      (k) => high[Math.floor(k * high.length)]!,
    );
    for (const cell of picks) {
      const at = place(nav, cell);
      const start = walk
        .map((one) => place(nav, one))
        .filter(
          (one) =>
            Math.hypot(one.x - at.x, one.z - at.z) > 5 && one.y < at.y - 0.5,
        )
        .sort(
          (a, b) =>
            Math.hypot(a.x - at.x, a.y - at.y, a.z - at.z) -
            Math.hypot(b.x - at.x, b.y - at.y, b.z - at.z),
        )[0]!;
      Object.assign(world.siege!, {
        ...{ wave: 1, resting: false, wait: 999 },
        due: { ...noOne(), [kind]: 1 },
      });
      revive(me, { ...at, yaw: 0 });
      revive(foe, { ...start, yaw: 0 });
      Object.assign(foe, { safe: 0, health: 1e6, since: 5 });
      foe.brain!.path.length = 0;
      let hit = false;
      for (let i = 0; i < 60 / DT && !hit; i++) {
        Object.assign(me, { safe: 0, health: 100 });
        stepWorld(world, command(), DT, (event) => {
          hit ||= event.type === "claw" && event.who === me;
        });
      }
      expect([at, start, hit]).toEqual([at, start, true]);
    }
  }, 120_000);
});
