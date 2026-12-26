import { ARMS } from "./armory";
import { Award, FEATS, Tally, readAwards, tell } from "./feats";
import { TOWN } from "./town";
import { World, WorldEvent, createWorld, hurt } from "./world";

const setup = () => {
  const world = createWorld(TOWN, { bots: ["rosa", "cowboy"] });
  const [me, rosa, bill] = world.fighters as [
    ...[World["me"], World["me"], World["me"]],
  ];
  const tally = new Tally(world);
  const hear = (event: WorldEvent) => tally.hear(event);
  const place = (who: World["me"], x: number, z: number, y = 0) =>
    Object.assign(who.body, { x, y, z });
  world.fighters.forEach((f, i) => {
    f.safe = 0;
    place(f, i * 3, 3);
  });
  /** `by` tire, et touche `who` s'il est donné */
  const shoot = (by: World["me"], who: World["me"] | null) => {
    const { x, y, z } = (who ?? by).body;
    const hit = who && {
      ...{ x, y: y + 1.2, z, nx: 0, ny: 0, nz: 1, t: 1 },
      ...{ fighter: who, zone: "torso", side: "R", block: null, target: null },
    };
    hear({ type: "shot", by, hit: hit as never, down: false });
  };
  const kill = (by: World["me"], who: World["me"], zone = "torso") => {
    shoot(by, who);
    hurt(world, who, by, zone as "head", "R", 999, hear);
    Object.assign(who, { alive: true, health: 100 });
  };
  const names = (who: World["me"]) =>
    tally
      .awards()
      .filter((a) => a.who === who.id)
      .map((a) => a.feat);
  const wait = (seconds: number) => {
    for (let t = 0; t < seconds; t += 1 / 60) {
      tally.step(1 / 60);
    }
  };
  return {
    world,
    tally,
    me,
    rosa,
    bill,
    hear,
    place,
    shoot,
    kill,
    names,
    wait,
  };
};

describe("succès de fin de partie", () => {
  it("récompense le tir le plus lointain, et le raconte", () => {
    const { world, tally, me, rosa, place, shoot, names } = setup();
    place(me, -20, 0);
    place(rosa, 11, 0);
    shoot(me, rosa);
    expect(names(me)).toContain("lynx");
    const award = tally.awards().find(({ feat }) => feat === "lynx")!;
    expect(tell(award, world)).toEqual({
      name: "Œil de lynx",
      line: "A fait mouche à 31 m",
    });
  });

  it("donne chaque succès à une seule personne, deux au plus chacune", () => {
    const { tally, me, rosa, bill, kill, shoot, names } = setup();
    for (let i = 0; i < 6; i++) {
      kill(me, rosa, "head");
      kill(me, bill, "head");
    }
    kill(rosa, bill, "head");
    for (let i = 0; i < 60; i++) {
      shoot(bill, null);
    }
    const all = tally.awards();
    expect(new Set(all.map(({ feat }) => feat)).size).toBe(
      all.filter(({ feat }) => feat !== "extra").length +
        (all.some(({ feat }) => feat === "extra") ? 1 : 0),
    );
    for (const who of [me, rosa, bill]) {
      expect(names(who).length).toBeGreaterThan(0);
      expect(names(who).length).toBeLessThanOrEqual(2);
    }
    expect(names(bill)).toContain("sprinkler");
  });

  it("trouve quelque chose pour celui qui n'est le meilleur en rien", () => {
    const { tally, me, rosa, bill, kill, names } = setup();
    [1, 2, 3, 4, 5].forEach(() => kill(me, rosa, "head"));
    [1, 2, 3].forEach(() => kill(bill, rosa, "head"));
    const best = tally.leaders().filter(({ who }) => who === bill.id);
    expect(best).toEqual([]);
    expect(names(bill)).not.toContain("extra");
    expect(names(me).length).toBeGreaterThan(0);
  });

  it("compte la meilleure série : mourir la remet à zéro", () => {
    const { tally, me, rosa, bill, kill } = setup();
    [1, 2, 3].forEach(() => kill(me, rosa));
    kill(rosa, me);
    [1, 2, 3, 4, 5].forEach(() => kill(me, bill));
    const bloody = tally.leaders().find(({ feat }) => feat === "bloody");
    expect(bloody).toMatchObject({ who: me.id, a: 5 });
  });

  it("reconnaît le peureux, le pilier de comptoir et le perché", () => {
    const { tally, me, rosa, bill, place, wait } = setup();
    me.body.stance.mode = "cover";
    place(rosa, -8, -9);
    place(bill, 20, 9, 4);
    wait(60);
    const best = (id: string) =>
      tally.leaders().find(({ feat }) => feat === id)?.who;
    expect(best("coward")).toBe(me.id);
    expect(best("pillar")).toBe(rosa.id);
    expect(best("perched")).toBe(bill.id);
  });

  it("compte aussi le toit de l'épicerie comme un perchoir", () => {
    const { tally, me, place, wait } = setup();
    place(me, -19.6, -10.6, 3.2);
    wait(30);
    const perched = tally.leaders().find(({ feat }) => feat === "perched");
    expect(perched?.who).toBe(me.id);
  });

  it("se moque de celui qui saute sur sa propre dynamite", () => {
    const { world, tally, me, hear } = setup();
    hurt(world, me, me, "torso", "R", 30, hear);
    const clumsy = tally.awards().find(({ feat }) => feat === "clumsy")!;
    expect(clumsy.who).toBe(me.id);
    expect(me.weapon.def).not.toBe(ARMS.dynamite);
  });

  it("nomme celui qui s'acharne", () => {
    const { world, tally, me, rosa, kill } = setup();
    [1, 2, 3, 4].forEach(() => kill(rosa, me));
    const award = tally.leaders().find(({ feat }) => feat === "scapegoat")!;
    expect(tell(award, world).line).toBe("Abattu 4 fois par Rosa");
  });

  it("repart de rien à la partie suivante", () => {
    const { tally, me, rosa, kill } = setup();
    [1, 2, 3, 4, 5].forEach(() => kill(me, rosa));
    tally.clear();
    expect(tally.leaders()).toEqual([]);
  });

  it("vérifie ce que l'hôte envoie", () => {
    const { world } = setup();
    const good: Award = { who: 1, feat: "lynx", a: 31, b: 0 };
    const wire = [[1, FEATS.findIndex(({ id }) => id === "lynx"), 31, 0]];
    expect(readAwards(wire, world)).toEqual([good]);
    for (const bad of [null, "x", [[9, 0, 1, 1]], [[1, 99, 1, 1]], [[1, 0]]]) {
      expect(readAwards(bad, world)).toEqual([]);
    }
  });
});
