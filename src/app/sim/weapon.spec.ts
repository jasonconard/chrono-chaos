import { BOW, REVOLVER, createWeapon, stepWeapon } from "./weapon";

const DT = 1 / 60;
const setup = () => {
  const w = createWeapon(REVOLVER);
  const events: string[] = [];
  const go = (steps: number, fire = false, reload = false) => {
    for (let i = 0; i < steps; i++) {
      const event = stepWeapon(w, fire, reload && i === 0, DT);
      if (event) {
        events.push(event);
      }
    }
  };
  return { w, go, events };
};
const steps = (seconds: number) => Math.ceil(seconds / DT) + 1;

describe("stepWeapon", () => {
  it("tire dès l'appui, puis à sa cadence tant que c'est tenu", () => {
    const { w, go, events } = setup();
    go(1, true);
    expect(events).toEqual(["shot"]);
    go(steps(REVOLVER.interval), true);
    expect(events).toEqual(["shot", "shot"]);
    expect(w.ammo).toBe(4);
  });

  it("recharge tout seul une fois vide", () => {
    const { w, go, events } = setup();
    go(steps(REVOLVER.interval) * 6, true);
    expect(events.slice(0, 7)).toEqual([...Array(6).fill("shot"), "reload"]);
    go(steps(REVOLVER.reload));
    expect(events.at(-1)).toBe("loaded");
    expect(w.ammo).toBe(6);
  });

  it("ne tire pas pendant le rechargement", () => {
    const { go, events } = setup();
    go(1, true);
    go(steps(REVOLVER.interval));
    go(1, false, true);
    go(20, true);
    expect(events).toEqual(["shot", "reload"]);
  });

  it("n'oublie pas un rechargement demandé juste après un tir", () => {
    const { go, events } = setup();
    go(1, true);
    go(1, false, true);
    go(steps(REVOLVER.interval));
    expect(events).toEqual(["shot", "reload"]);
  });

  it("ne recharge pas un barillet plein", () => {
    const { go, events } = setup();
    go(30, false, true);
    expect(events).toEqual([]);
  });

  it("de vraies mains tendent la corde : jamais plus qu'elles, ni plus vite", () => {
    const bow = createWeapon(BOW);
    for (let i = 0; i < 120; i++) {
      stepWeapon(bow, true, false, 1 / 60, 0.4);
    }
    expect(bow.drawn).toBeCloseTo(0.4);
    stepWeapon(bow, true, false, 1 / 60, 1);
    expect(bow.drawn).toBeLessThan(0.45);
    expect(stepWeapon(bow, false, false, 1 / 60, 0)).toBe("shot");
    expect(bow.power).toBeGreaterThan(0.4);
  });
});
