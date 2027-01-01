import { CharacterView } from "../character-view";
import { loadBody } from "./body";

describe("le corps d'un combattant", () => {
  it("un garde a sa casquette partout, sauf en service : le jeu la lui pose", async () => {
    const load = vi.spyOn(CharacterView, "load").mockResolvedValue(null!);
    await loadBody({ cast: "ronfle", made: null });
    await loadBody({ cast: "ronfle", made: null }, true);
    await loadBody({ cast: "rosa", made: null }, true);
    expect(load.mock.calls.map(([url]) => url)).toEqual([
      "assets/cast/ronfle.glb",
      "assets/cast/nue/ronfle.glb",
      "assets/cast/rosa.glb",
    ]);
    load.mockRestore();
  });
});
