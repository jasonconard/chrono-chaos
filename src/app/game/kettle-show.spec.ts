import { KARAOKE } from "../sim/karaoke";
import { annoy } from "../sim/kettle";
import { createWorld } from "../sim/world";
import { KettleShow } from "./kettle-show";

function setup(z: number) {
  const world = createWorld(KARAOKE, { bots: ["rosa"] });
  const [me, foe] = world.fighters;
  Object.assign(me!.body, { x: 10, y: -0.12, z });
  const log: string[] = [];
  let lasts = () => false;
  const show = new KettleShow(world, {
    alert: (text, on) => {
      log.push(text);
      lasts = on;
    },
    say: (text) => log.push(text),
    hear: (_, name) => log.push(name),
    jolt: () => log.push("jolt"),
  });
  const wake = () => {
    annoy(world.kettle!, foe!);
    show.growl(foe!);
    show.update();
  };
  return { world, me: me!, foe: foe!, log, show, wake, on: () => lasts() };
}

describe("KettleShow", () => {
  it("alerte celui qui est sur la chaussée, tant qu'il y reste", () => {
    const { me, log, wake, on } = setup(0);
    wake();
    expect(log).toEqual(["roar", "jolt", "Vapeur ! Quittez la chaussée"]);
    expect(on()).toBe(true);
    me.body.z = 4.4;
    expect(on()).toBe(false);
  });

  it("aux autres, dit seulement qui l'a réveillée", () => {
    const { foe, log, wake } = setup(4.4);
    wake();
    expect(log).toEqual(["roar", `${foe.name} a réveillé la pieuvre`]);
  });

  it("alerte aussi celui qui arrive pendant qu'elle gronde, une seule fois", () => {
    const { me, log, show, wake } = setup(4.4);
    wake();
    me.body.z = 0;
    show.update();
    show.update();
    expect(log.filter((line) => line.startsWith("Vapeur"))).toHaveLength(1);
  });

  it("siffle quand le jet part, une seule fois", () => {
    const { world, log, show, wake } = setup(4.4);
    wake();
    world.kettle!.mode = "blow";
    show.update();
    show.update();
    expect(log.filter((line) => line === "geyser")).toHaveLength(1);
  });
});
