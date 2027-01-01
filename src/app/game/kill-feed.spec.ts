import { ARMS } from "../sim/armory";
import { give } from "../sim/arsenal";
import { CAR } from "../sim/cars";
import type { Fighter } from "../sim/fighter";
import { ROOM } from "../sim/room";
import { type WorldEvent, createWorld } from "../sim/world";
import { ALONE, HITS, KINDS } from "./jokes";
import { KillFeed, TOLD, plain } from "./kill-feed";

const setup = (mode: "solo" | "teams" = "solo") => {
  const bots = ["rosa", "goro", "nyx"] as const;
  const world = createWorld(ROOM, { bots, rules: { mode } });
  const feed = new KillFeed(world, () => 0);
  const [me, a, b, c] = world.fighters as [Fighter, Fighter, Fighter, Fighter];
  const hurt = (who: Fighter, by: Fighter, over = {}): WorldEvent => ({
    ...{ type: "hurt", who, by, zone: "torso", side: "L", dead: true },
    ...over,
  });
  const text = () => plain(feed.line?.parts ?? []);
  return { world, feed, me, a, b, c, hurt, text };
};

describe("qui a eu qui", () => {
  it("raconte les coups des autres, selon leur arme", () => {
    const { feed, a, b, hurt, text } = setup();
    feed.hear(hurt(a, b, { dead: false }));
    expect(feed.line).toBeNull();
    feed.hear(hurt(a, b));
    expect(text()).toBe(`${b.name} a transformé ${a.name} en gruyère`);
    give(a, ARMS.katana);
    feed.hear(hurt(b, a));
    expect(text()).toBe(`${a.name} a découpé ${b.name} en rondelles`);
  });

  it("ne garde que la dernière, et l'efface avec le temps", () => {
    const { feed, a, b, c, hurt, text } = setup();
    feed.hear(hurt(a, b));
    feed.update(1);
    feed.hear(hurt(c, a));
    expect(text()).toContain(`${a.name} a `);
    feed.update(TOLD - 0.5);
    expect(feed.line).not.toBeNull();
    feed.update(0.6);
    expect(feed.line).toBeNull();
  });

  it("laisse au grand message ce qui concerne le joueur, à la bonne personne", () => {
    const { feed, me, a, hurt } = setup();
    feed.hear(hurt(a, me));
    feed.hear(hurt(me, a));
    expect(feed.line).toBeNull();
    expect(plain(feed.joke(hurt(a, me)))).toBe(
      `Vous avez transformé ${a.name} en gruyère`,
    );
    // (jamais deux fois la même phrase de suite)
    expect(plain(feed.joke(hurt(me, a)))).toBe(
      `${a.name} vous a percé de courants d’air`,
    );
    const fall: WorldEvent = { type: "plunge", who: me, by: null };
    expect(plain(feed.joke(fall))).toMatch(/^Vous avez testé la gravité/);
  });

  it("se moque aussi de ceux qui n'ont eu besoin de personne", () => {
    const { feed, a, b, hurt, text } = setup();
    feed.hear({ type: "plunge", who: a, by: null });
    expect(text()).toBe(`${a.name} a testé la gravité… brutalement`);
    feed.hear({ type: "plunge", who: a, by: b, wet: true });
    expect(text()).toBe(`${b.name} a envoyé ${a.name} nourrir les poissons`);
    const at = { at: 0, x: 0, y: 0, z: 0 };
    feed.hear({ type: "boom", by: a, def: ARMS.dynamite, ...at });
    feed.hear(hurt(a, a));
    expect(text()).toBe(`${a.name} a gardé la bombe un peu trop longtemps`);
    // (la bombe compte, même si une autre arme est déjà en main)
    feed.hear(hurt(b, a));
    expect(text()).toBe(`${a.name} a envoyé ${b.name} en orbite`);
    feed.update(0.01);
    feed.hear(hurt(b, a));
    expect(text()).toContain("en gruyère");
  });

  it("sait quand c'est une voiture qui a sauté", () => {
    const { feed, a, b, hurt, text } = setup();
    feed.hear({ type: "burst", by: a, def: CAR.def, x: 0, y: 0, z: 0 });
    feed.hear(hurt(b, a));
    expect(text()).toBe(`${a.name} a garé ${b.name} trop près du moteur`);
    feed.hear(hurt(a, a));
    expect(text()).toBe(`${a.name} a fait le plein… de trop près`);
  });

  it("met les prénoms à la couleur de leur camp, en équipe seulement", () => {
    const { world, feed, me, hurt } = setup("teams");
    const friend = world.fighters.find((f) => f !== me && f.camp === me.camp)!;
    const foe = world.fighters.find(({ camp }) => camp !== me.camp)!;
    feed.hear(hurt(foe, friend));
    const named = feed.line!.parts.filter(({ side }) => side);
    expect(named).toEqual([
      { text: friend.name, side: "us" },
      { text: foe.name, side: "them" },
    ]);
    const alone = setup();
    alone.feed.hear(alone.hurt(alone.a, alone.b));
    expect(alone.feed.line!.parts.some(({ side }) => side)).toBe(false);
  });

  it("retrouve les prénoms dans une phrase toute faite", () => {
    const { feed, a, b } = setup();
    a.name = "Otto";
    b.name = "Baron Otto (2)";
    expect(feed.spot(`${b.name} : aplati par Otto !`)).toEqual([
      { text: b.name, side: null },
      { text: " : aplati par " },
      { text: "Otto", side: null },
      { text: " !" },
    ]);
    expect(feed.spot("Partez !")).toEqual([{ text: "Partez !" }]);
    const teams = setup("teams");
    const foe = teams.world.fighters.find((f) => f.camp !== teams.me.camp)!;
    expect(teams.feed.spot(`${foe.name} a le sac`)[0]).toEqual({
      ...{ text: foe.name, side: "them" },
    });
  });

  it("a de quoi varier pour chaque arme et chaque maladresse", () => {
    const all = [...Object.values(HITS), ...Object.values(ALONE)];
    for (const lines of all) {
      expect(lines.length).toBeGreaterThan(1);
    }
    for (const id of Object.keys(ARMS) as (keyof typeof KINDS)[]) {
      expect(HITS[KINDS[id]]).toBeDefined();
    }
  });
});
