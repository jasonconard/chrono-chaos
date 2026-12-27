import { emblemOf } from "./emblem";
import { PRIZES } from "./ligue";
import { loadProfile } from "./profile";

describe("l'emblème du joueur", () => {
  beforeEach(() => localStorage.clear());

  it("est celui qu'il a choisi, sinon le plus joué, sinon celui d'Arcade", () => {
    const played = { ...loadProfile(), casts: { rosa: 2, goro: 5, efface: 9 } };
    expect(emblemOf({ ...played, emblem: "hana" }).id).toBe("hana");
    expect(emblemOf(played).id).toBe("goro");
    localStorage.setItem("fps-loadout", '{"cast":"rosa"}');
    expect(emblemOf(loadProfile()).id).toBe("rosa");
  });

  it("revient au plus joué, quand le sien est effacé ou à débloquer", () => {
    const played = { ...loadProfile(), casts: { goro: 1 } };
    expect(emblemOf({ ...played, emblem: "efface" }).id).toBe("goro");
    expect(emblemOf({ ...played, emblem: PRIZES[0]! }).id).toBe("goro");
  });
});
