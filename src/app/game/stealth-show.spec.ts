import type { Fighter } from "../sim/fighter";
import type { World, WorldEvent } from "../sim/world";
import { type Senses, StealthShow } from "./stealth-show";

const guard = (id: number) => ({
  fighter: { id, alive: true, asleep: false },
  mood: "calm",
});

function stage() {
  const guards = [guard(1), guard(2)];
  const said: string[] = [];
  const quiet = vi.fn();
  const senses: Senses = {
    ...{ from: quiet, lens: quiet, play: quiet, buzz: quiet, fall: quiet },
    say: (who, line) => said.push(`${who.id} ${line}`),
  };
  const world = { stealth: { lunge: null, alarm: false }, watch: { guards } };
  const show = new StealthShow(world as unknown as World, senses, () => 0.5);
  const run = (time: number) => {
    for (let t = 0; t < time; t += 0.1) {
      show.update(0.1);
    }
  };
  const on = (event: object) => show.on(event as WorldEvent);
  const who = (i: number) => guards[i]!.fighter as unknown as Fighter;
  return { guards, said, run, on, who };
}

describe("la voix des gardes", () => {
  it("doute, cherche, puis soupire", () => {
    const { said, run, on, who } = stage();
    on({ type: "mood", who: who(0), mood: "curious", from: "calm" });
    run(1);
    on({ type: "mood", who: who(0), mood: "search", from: "curious" });
    run(1);
    on({ type: "mood", who: who(0), mood: "calm", from: "search" });
    expect(said).toEqual(["1 doubt", "1 seek", "1 relief"]);
  });

  it("crie quand il voit, puis appelle à la radio", () => {
    const { said, on, who } = stage();
    on({ type: "mood", who: who(0), mood: "alert", from: "calm" });
    on({ type: "radio", by: who(0) });
    expect(said).toEqual(["1 spotted", "1 radio"]);
  });

  it("assommé, se tait, puis ronfle jusqu'à son réveil", () => {
    const { guards, said, run, on, who } = stage();
    Object.assign(guards[0]!.fighter, { alive: false, asleep: true });
    on({ type: "knock", who: who(0), by: who(1) });
    expect(said).toEqual(["1 null"]);
    run(5.5);
    expect(said).toEqual(["1 null", "1 snore", "1 snore"]);
    Object.assign(guards[0]!.fighter, { alive: true, asleep: false });
    on({ type: "wake", who: who(0) });
    run(5);
    expect(said.slice(3)).toEqual(["1 wake"]);
  });

  it("mort, ne dit plus rien", () => {
    const { guards, said, run } = stage();
    guards.forEach(({ fighter }) => (fighter.alive = false));
    run(40);
    expect(said).toEqual([]);
  });

  it("fredonne de temps en temps, tant qu'il est tranquille", () => {
    const { guards, said, run } = stage();
    guards[1]!.mood = "search";
    run(7);
    expect(said).toEqual([]);
    run(30);
    expect(new Set(said)).toEqual(new Set(["1 round"]));
    expect(said.length).toBe(2);
  });
});
