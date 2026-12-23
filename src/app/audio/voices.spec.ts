import { voiceOf } from "./voices";

describe("souffle", () => {
  it("va avec la voix de chacun", () => {
    const women = (["rosa", "alba", "hana", "juno", "lucienne"] as const).map(
      (cast) => voiceOf(cast).woman,
    );
    const men = (["cowboy", "noel", "lenny", "anselme"] as const).map(
      (cast) => voiceOf(cast).woman,
    );
    expect(women).toEqual([true, true, true, true, true]);
    expect(men).toEqual([false, false, false, false]);
  });
});
