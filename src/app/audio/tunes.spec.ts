import { MAP_IDS } from "../sim/maps";
import { TUNES, besideTune, homeTune, tuneFile } from "./tunes";

describe("les morceaux du jeu", () => {
  it("en donne un aux menus, et un à chaque carte", () => {
    expect(homeTune("menus").id).toBe("neon");
    const homes = MAP_IDS.map((id) => homeTune(id).home);
    expect(homes).toEqual(MAP_IDS);
    expect(TUNES).toHaveLength(MAP_IDS.length + 1);
  });

  it("dit où est chaque fichier", () => {
    expect(tuneFile("neon")).toBe("assets/music/menu.mp3");
    expect(tuneFile("cowboy")).toBe("assets/music/town.mp3");
  });

  it("passe au suivant, ou au précédent, et fait le tour", () => {
    const { id: first } = TUNES[0]!;
    const { id: last } = TUNES.at(-1)!;
    expect(besideTune(first, 1)).toBe(TUNES[1]!.id);
    expect(besideTune(first, -1)).toBe(last);
    expect(besideTune(last, 1)).toBe(first);
  });
});
