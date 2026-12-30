import { type Filmed, aimCamera } from "./vantage";

const spot = (x: number) => ({ x, y: 1, z: 0 });
const setup = () => {
  const seen: string[] = [];
  const stage = {
    look: (x: number) => void seen.push(`look ${x}`),
    watch: ({ x }: { x: number }, _: unknown, roll = 0) =>
      void seen.push(`watch ${x} ${roll}`),
  };
  const mine = { ...spot(1), yaw: 0, pitch: 0, roll: 0 };
  return { seen, stage, mine };
};

describe("d'où l'image est prise", () => {
  it("par ses propres yeux tant qu'on joue", () => {
    const { seen, stage, mine } = setup();
    aimCamera(stage, mine, null, null);
    expect(seen).toEqual(["look 1"]);
  });

  it("chez le survivant que l'on suit, et plus là où l'on est tombé", () => {
    const { seen, stage, mine } = setup();
    const other: Filmed = { eye: spot(20), aim: spot(23) };
    aimCamera(stage, mine, other, null);
    expect(seen.at(-1)).toBe("watch 20 0");
  });

  it("là où sa mort est filmée, l'image penchée comme elle", () => {
    const { seen, stage, mine } = setup();
    const death = { eye: spot(5), aim: spot(1), roll: 0.4 };
    aimCamera(stage, mine, null, { ...death, camera: "watch" });
    expect(seen.at(-1)).toBe("watch 5 0.4");
    aimCamera(stage, mine, null, { ...death, camera: "player" });
    expect(seen.at(-1)).toBe("look 1");
  });
});
