import { Haptics, PATTERNS, Step, effort, toWeb } from "./haptics";
import { SHIFT_MS } from "../shared/portal.component";

describe("vibrations", () => {
  // (sous 20 ms, le moteur ne démarre pas : un navigateur ne peut pas forcer le coup)
  it("alterne vibration et silence pour le navigateur", () => {
    const steps = [
      [30, 1],
      [20, 0.5],
      [40, 0],
      [10, 1],
    ] as const;
    expect(toWeb(steps)).toEqual([50, 40, 20]);
  });

  it("commence par un temps nul quand le motif débute par un silence", () => {
    expect(
      toWeb([
        [160, 0],
        [12, 1],
      ]),
    ).toEqual([0, 160, 20]);
  });

  it("se font sentir dans les menus : ni trop brèves, ni trop faibles", () => {
    for (const name of ["press", "choose", "back", "era"] as const) {
      const [ms, force] = PATTERNS[name][0];
      expect(ms).toBeGreaterThanOrEqual(18);
      expect(force).toBeGreaterThanOrEqual(0.6);
    }
  });

  it("suivent le parasite de l'horloge, jusqu'à la nouvelle carte", () => {
    const total = PATTERNS.glitch.reduce((sum, [ms]) => sum + ms, 0);
    expect(total).toBeGreaterThan(SHIFT_MS - 100);
    expect(total).toBeLessThanOrEqual(SHIFT_MS);
  });

  it("finit le rechargement avec l'animation", () => {
    const total = PATTERNS.reload.reduce((sum, [ms]) => sum + ms, 0);
    expect(total).toBeGreaterThan(1170);
    expect(total).toBeLessThan(1500);
  });

  it("se tait quand le réglage est coupé", () => {
    const played: unknown[] = [];
    const haptics = new Haptics((steps) => played.push(steps));
    haptics.play("shot");
    haptics.on = false;
    haptics.play("shot");
    expect(played).toEqual([PATTERNS.shot]);
  });
});

describe("l'effort pour tendre l'arc", () => {
  const BOW = { time: 1, force: 0.8 };
  const lasts = (steps: readonly Step[]) =>
    steps.reduce((sum, [ms]) => sum + ms, 0);
  const setup = () => {
    const played: (readonly Step[])[] = [];
    return { played, haptics: new Haptics((steps) => played.push(steps)) };
  };

  it("serre et force de plus en plus, jusqu'au bout de la tension", () => {
    const steps = effort(0, BOW);
    const pulses = steps.filter(([, force]) => force > 0);
    for (let i = 1; i < pulses.length; i++) {
      expect(pulses[i]![0]).toBeGreaterThanOrEqual(pulses[i - 1]![0]);
      expect(pulses[i]![1]).toBeGreaterThan(pulses[i - 1]![1]);
    }
    expect(pulses[0]![1]).toBeLessThan(0.25);
    expect(pulses.at(-1)![1]).toBeGreaterThan(0.7);
    expect(lasts(steps)).toBeCloseTo(1000, -2);
    // (à moitié tendu, il ne reste que la moitié)
    expect(lasts(effort(0.5, BOW))).toBeCloseTo(500, -2);
  });

  it("tremble plus doucement une fois tendu à fond", () => {
    const held = effort(1, BOW);
    expect(Math.max(...held.map(([, force]) => force))).toBeLessThan(0.5);
    expect(lasts(held)).toBeGreaterThan(500);
  });

  it("ne relance le motif qu'une fois fini, puis s'arrête en détendant", () => {
    const { played, haptics } = setup();
    haptics.pull(0.02, BOW, 0.016);
    haptics.pull(0.04, BOW, 0.016);
    expect(played).toHaveLength(1);
    haptics.pull(1, BOW, 1.1);
    expect(played).toHaveLength(2);
    haptics.pull(0, BOW, 0.016);
    haptics.pull(0, BOW, 0.016);
    expect(played.slice(2)).toEqual([[]]);
  });

  it("laisse finir le coup de la flèche qui part, ou une blessure", () => {
    const { played, haptics } = setup();
    haptics.pull(0.5, BOW, 0.016);
    haptics.play("loose");
    haptics.pull(0, BOW, 0.016);
    expect(played.at(-1)).toEqual(PATTERNS.loose);
    haptics.play("hurt");
    haptics.pull(0.5, BOW, 0.03);
    expect(played.at(-1)).toEqual(PATTERNS.hurt);
    haptics.pull(0.6, BOW, 0.1);
    expect(played.at(-1)).toEqual(effort(0.6, BOW));
  });

  it("se tait quand le réglage est coupé", () => {
    const { played, haptics } = setup();
    haptics.on = false;
    haptics.pull(0.5, BOW, 0.016);
    expect(played).toEqual([]);
  });
});
