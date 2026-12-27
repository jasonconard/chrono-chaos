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

  describe("les douze du 27 décembre", () => {
    const best = ({ tally }: ReturnType<typeof setup>, id: string) =>
      tally.leaders().find(({ feat }) => feat === id);
    const told = (all: ReturnType<typeof setup>, id: string) => {
      const award = best(all, id);
      return award && [award.who, tell(award, all.world).line];
    };

    it("Rancunier : abattre le dernier qui l'a eu, une fois par chute", () => {
      const all = setup();
      const { me, rosa, bill, kill } = all;
      kill(rosa, me);
      kill(me, bill);
      kill(me, rosa);
      kill(me, rosa);
      expect(best(all, "grudge")).toBeUndefined();
      kill(rosa, me);
      kill(me, rosa);
      expect(told(all, "grudge")).toEqual([
        me.id,
        "A rendu la monnaie de sa pièce 2 fois",
      ]);
    });

    it("Miraculé : abattre avec presque plus de santé", () => {
      const all = setup();
      const { me, rosa, kill } = all;
      me.health = 10;
      kill(me, rosa);
      expect(best(all, "miracle")).toBeUndefined();
      me.health = 9;
      kill(me, rosa);
      expect(told(all, "miracle")![0]).toBe(me.id);
    });

    it("Tueur de roi : abattre qui mène seul", () => {
      const all = setup();
      const { me, rosa, bill, kill } = all;
      kill(me, bill);
      kill(rosa, bill);
      // (à égalité, personne ne mène)
      kill(me, rosa);
      expect(best(all, "kingslayer")).toBeUndefined();
      kill(rosa, me);
      kill(rosa, bill);
      kill(rosa, bill);
      kill(me, rosa);
      kill(me, rosa);
      expect(best(all, "kingslayer")).toMatchObject({ who: me.id, a: 2 });
    });

    it("À sec, compté par la partie", () => {
      const all = setup();
      const { me, hear } = all;
      for (let i = 0; i < 20; i++) {
        hear({ type: "click", by: me });
      }
      expect(told(all, "dry")![0]).toBe(me.id);
    });

    it("Gravité 1, moi 0 : les chutes, pas les noyades", () => {
      const all = setup();
      const { me, rosa, hear } = all;
      hear({ type: "plunge", who: me, by: null });
      hear({ type: "plunge", who: me, by: rosa });
      hear({ type: "plunge", who: rosa, by: null, wet: true });
      hear({ type: "plunge", who: rosa, by: null, wet: true });
      hear({ type: "plunge", who: rosa, by: null, wet: true });
      expect(told(all, "gravity")).toEqual([
        me.id,
        "2 chutes dans le vide, sans parachute",
      ]);
    });

    it("Feu de paille : à peine revenu, déjà reparti", () => {
      const all = setup();
      const { me, rosa, hear, kill, wait } = all;
      wait(1);
      // (le tout début de la partie n'est pas un retour)
      kill(rosa, me);
      expect(best(all, "flash")).toBeUndefined();
      hear({ type: "respawn", who: me });
      wait(3);
      kill(rosa, me);
      expect(told(all, "flash")).toEqual([
        me.id,
        "Retombé 3 s après son retour",
      ]);
    });

    it("Touche-à-tout et Fidèle : une foule d'armes, ou une seule", () => {
      const all = setup();
      const { me, rosa, shoot } = all;
      for (const def of Object.values(ARMS).slice(0, 5)) {
        rosa.weapon = { ...rosa.weapon, def };
        shoot(rosa, null);
      }
      for (let i = 0; i < 60; i++) {
        shoot(me, null);
      }
      expect(best(all, "dabbler")).toMatchObject({ who: rosa.id, a: 5 });
      expect(best(all, "faithful")).toMatchObject({ who: me.id, a: 60 });
    });

    it("Toréador : une roulade juste avant", () => {
      const all = setup();
      const { me, rosa, kill, wait } = all;
      const roll = () => {
        me.body.stance.mode = "roll";
        wait(0.1);
        me.body.stance.mode = "stand";
      };
      roll();
      wait(4);
      kill(me, rosa);
      roll();
      kill(me, rosa);
      expect(best(all, "matador")).toBeUndefined();
      roll();
      kill(me, rosa);
      expect(best(all, "matador")).toMatchObject({ who: me.id, a: 2 });
    });

    it("Vandale : objets et vitres, à qui les a cassés", () => {
      const all = setup();
      const { me, hear } = all;
      for (let at = 0; at < 10; at++) {
        hear({ type: "smash", at, dx: 0, dz: 1, by: me });
        hear({ type: "shatter", at, dx: 0, dz: 1, by: me });
        hear({ type: "smash", at, dx: 0, dz: 1 });
      }
      expect(best(all, "vandal")).toMatchObject({ who: me.id, a: 20 });
    });

    it("Ami des chats, et pas artificier", () => {
      const all = setup();
      const { world, me, hear } = all;
      hurt(world, me, me, "torso", "L", 5, hear, "cat");
      expect(told(all, "cats")![0]).toBe(me.id);
      expect(best(all, "clumsy")).toBeUndefined();
    });

    it("Glouton : soins, armures et bonus", () => {
      const all = setup();
      const { me, hear } = all;
      for (let i = 0; i < 3; i++) {
        hear({ type: "kit", who: me, at: 0 });
        hear({ type: "boost", who: me, at: 0 });
      }
      expect(best(all, "glutton")).toMatchObject({ who: me.id, a: 6 });
    });
  });
});
