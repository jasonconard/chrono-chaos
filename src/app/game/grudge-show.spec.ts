import type { Fighter } from "../sim/fighter";
import { SINK } from "../sim/grudge";
import { createStunt } from "../sim/stunt";
import { GrudgeShow } from "./grudge-show";

function start() {
  const stunt = createStunt("sink", 0);
  const body = { x: 4, y: 0, z: 0 };
  const who = { id: 3, alive: true, stunt, body } as unknown as Fighter;
  const ear = { id: 0, body: { x: 0, y: 0, z: 0 } } as Fighter;
  const log: string[] = [];
  const show = new GrudgeShow({
    ink: ({ x }) => log.push(`encre ${x}`),
    surge: () => log.push("surgit"),
  });
  const at = (since: number | null) => {
    stunt.since = since;
    show.update(0.1, [who], ear);
  };
  return { who, stunt, log, show, at };
}

describe("les plongeons de Dame Rancune", () => {
  it("encre où elle disparaît, puis où elle surgit", () => {
    const { who, log, at } = start();
    at(null);
    at(1);
    Object.assign(who.body, { x: 1 });
    at(SINK.windup + 0.1);
    at(SINK.windup + SINK.pool + 0.1);
    at(null);
    expect(log).toEqual(["encre 4", "encre 1", "surgit"]);
  });

  it("sortie sonnée de sa flaque, elle ne crie pas", () => {
    const { log, at } = start();
    at(SINK.windup + 0.1);
    log.length = 0;
    at(null);
    expect(log).toEqual(["encre 4"]);
  });

  it("baisse les lumières, puis les rend", () => {
    const { show, at } = start();
    for (let i = 0; i < 5; i++) {
      at(1);
    }
    expect(show.gloom).toBeGreaterThan(0.6);
    for (let i = 0; i < 12; i++) {
      at(null);
    }
    expect(show.gloom).toBe(0);
  });
});
