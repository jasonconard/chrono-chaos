import type { Fighter } from "./fighter";
import { resetWorks } from "./movers";
import type { Block } from "./room";
import type { WorksSpec } from "./works";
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
  target,
} from "./works.testing";

/** Un étage au nord-est, qu'on n'atteint pas à pied */
const shelf: Block = { look: "wall", min: [2, 0, -12], max: [12, 3.8, -4] };
/** Un mur plein, d'un bout à l'autre */
const across: Block = {
  look: "wall",
  min: [-12, 0, -0.18],
  max: [12, 3.4, 0.18],
};

/** Un robot seul au monde, à l'endroit voulu */
function lonely(
  works: Partial<WorksSpec>,
  blocks: readonly Block[],
  at: { x: number; y?: number; z: number },
) {
  const play = playIn(roomOf(works, blocks), { bots: ["rosa"], seed: 5 });
  const [me, bot] = play.world.fighters as [Fighter, Fighter];
  me.safe = Infinity;
  play.put({ x: -11, z: 11 }, me);
  play.put({ y: 0, ...at }, bot);
  bot.brain!.think = 0;
  /** L'envoie là, et dit s'il y est arrivé dans le temps donné */
  const send = (goal: { x: number; y: number; z: number }, seconds: number) => {
    const { brain, body } = bot;
    const known = play.world.nav.path(body, goal, brain!.path);
    brain!.at = Math.min(1, brain!.path.length);
    brain!.errand = { ...goal, wait: 0 };
    brain!.trail = 0;
    for (let t = 0; known && t < seconds; t += DT) {
      play.run(DT);
      const gap = Math.hypot(body.x - goal.x, body.z - goal.z);
      if (gap < 0.9 && Math.abs(body.y - goal.y) < 0.4) {
        return true;
      }
    }
    return false;
  };
  return { ...play, bot, send };
}

describe("les chemins des robots", () => {
  it("prennent un téléporteur, un tremplin ou une plateforme pour monter", () => {
    const up = { x: 7, y: 3.8, z: -7 };
    const ways: Partial<WorksSpec>[] = [
      {
        portals: [
          portal({
            ends: [
              { x: -6, y: 0, z: 4, yaw: 0 },
              { x: 9, y: 3.8, z: -9, yaw: 0 },
            ],
          }),
        ],
      },
      { springs: [spring({ x: 0, z: 0, to: { x: 5, y: 3.8, z: -7 } })] },
      {
        movers: [
          deck({ min: [4, 0, -4], max: [6, 0.18, -2], way: [0, 3.62, 0] }),
        ],
      },
    ];
    for (const works of ways) {
      const { send } = lonely(works, [shelf], { x: -3, z: 5 });
      expect(send(up, 25), Object.keys(works)[0]).toBe(true);
    }
    expect(lonely({}, [shelf], { x: -3, z: 5 }).send(up, 5)).toBe(false);
  });

  it("redescendent par la plateforme", () => {
    const { send } = lonely(
      {
        movers: [
          deck({ min: [4, 0, -4], max: [6, 0.18, -2], way: [0, 3.62, 0] }),
        ],
      },
      [shelf],
      { x: 7, y: 3.8, z: -8 },
    );
    expect(send({ x: -4, y: 0, z: 5 }, 25)).toBe(true);
  });

  describe("dans un ascenseur à boutons", () => {
    const lift = (buttons: number) => ({
      switches: [
        button({ x: 6.1, z: -3, yaw: Math.PI / 2 }),
        button({ x: 6.1, y: 3.8 + 1.25, z: -4.3, yaw: Math.PI / 2 }),
      ].slice(0, buttons),
      movers: [
        deck({
          ...{ min: [4, 0, -4], max: [6, 0.18, -2], way: [0, 3.62, 0] },
          by: [0, 1].slice(0, buttons),
        }),
      ],
    });
    const up = { x: 7, y: 3.8, z: -7 };

    it("appuient pour monter, puis pour l'appeler et redescendre", () => {
      const { send, works, put, bot } = lonely(lift(2), [shelf], {
        ...{ x: -3, z: 5 },
      });
      expect(send(up, 25)).toBe(true);
      // Repartie en bas sans lui : il l'appelle
      resetWorks(works);
      put({ x: 7, y: 3.8, z: -8 }, bot);
      expect(send({ x: -4, y: 0, z: 5 }, 30)).toBe(true);
    });

    it("ne s'y risquent pas sans un bouton à chaque étage", () => {
      const { send } = lonely(lift(1), [shelf], { x: -3, z: 5 });
      expect(send(up, 5)).toBe(false);
    });
  });

  it("ouvrent une porte sans fil", () => {
    const { send, works } = lonely({ movers: [leaf()] }, jambs, { x: 2, z: 5 });
    expect(send({ x: 1, y: 0, z: -5 }, 12)).toBe(true);
    expect(works.movers[0]!.want).toBe(1);
  });

  it("prennent une porte commandée pour un mur, tant qu'elle est fermée", () => {
    const { world, works } = lonely(
      { switches: [button({ x: 4 })], movers: [leaf({ by: [0] })] },
      jambs,
      { x: 2, z: 5 },
    );
    const [south, north] = [
      { x: 0, y: 0, z: 5 },
      { x: 0, y: 0, z: -5 },
    ];
    expect(world.nav.path(south, north, [])).toBe(false);
    expect(world.nav.straight(0, 0, 5, 0, -5)).toBe(false);
    works.movers[0]!.goal = 1;
    expect(world.nav.path(south, north, [])).toBe(true);
    expect(world.nav.straight(0, 0, 5, 0, -5)).toBe(true);
  });

  it("contournent un téléporteur qui ne les mène pas où ils vont", () => {
    const { world, send, heard } = lonely(
      {
        portals: [
          portal({
            ends: [
              { x: 0, y: 0, z: 0, yaw: 0 },
              { x: -9, y: 0, z: 9, yaw: 0 },
            ],
          }),
        ],
      },
      [],
      { x: 0, z: 5 },
    );
    expect(world.nav.straight(0, 0, 5, 0, -5)).toBe(false);
    expect(send({ x: 0, y: 0, z: -5 }, 10)).toBe(true);
    expect(heard("warp")).toHaveLength(0);
  });
});

describe("la curiosité des robots", () => {
  it("ils vont appuyer, marcher ou tirer sur ce qui ouvre une porte, et passent", () => {
    const triggers = {
      button: button({ x: 5, z: 0.18 }),
      target: target({ x: 5, z: 0.18 }),
      plate: plate({ x: 3, z: 3 }),
    };
    for (const [kind, one] of Object.entries(triggers)) {
      const { bot, run, heard } = lonely(
        { switches: [one], movers: [leaf({ by: [0] })] },
        jambs,
        { x: -5, z: 6 },
      );
      let beyond = false;
      for (let t = 0; t < 120 && !beyond; t += 0.25) {
        run(0.25);
        beyond = bot.body.z < -1;
      }
      expect(heard("switch").length, kind).toBeGreaterThan(0);
      expect(beyond, kind).toBe(true);
    }
  });

  it("ne s'acharnent pas sur une porte dont le bouton est hors d'atteinte", () => {
    const { bot, run, heard } = lonely(
      { switches: [button({ x: 5, z: -9 })], movers: [leaf({ by: [0] })] },
      jambs,
      { x: -5, z: 6 },
    );
    let far = 0;
    let [x, z] = [bot.body.x, bot.body.z];
    for (let t = 0; t < 60; t++) {
      run(1);
      far += Math.hypot(bot.body.x - x, bot.body.z - z);
      [x, z] = [bot.body.x, bot.body.z];
    }
    expect(heard("switch")).toHaveLength(0);
    // (il continue de se promener de son côté)
    expect(far).toBeGreaterThan(60);
  });

  it("un mur sans passage reste un mur", () => {
    const { world } = lonely({}, [across], { x: 0, z: 5 });
    expect(
      world.nav.path({ x: 0, y: 0, z: 5 }, { x: 0, y: 0, z: -5 }, []),
    ).toBe(false);
  });
});
