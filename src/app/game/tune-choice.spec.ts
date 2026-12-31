import {
  MatchTune,
  changedTunes,
  chooseTune,
  chosenTune,
  forgetTunes,
} from "./tune-choice";

describe("le choix des musiques", () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  it("sans choix, chaque endroit garde la sienne", () => {
    expect(chosenTune("menus")).toBe("neon");
    expect(chosenTune("alley")).toBe("bourbon");
    expect(changedTunes()).toBe(false);
  });

  it("retient un choix, et l'oublie quand on revient à l'origine", () => {
    chooseTune("alley", "karaoke");
    expect(chosenTune("alley")).toBe("karaoke");
    expect(chosenTune("karaoke")).toBe("karaoke");
    expect(changedTunes()).toBe(true);
    chooseTune("alley", "bourbon");
    expect(changedTunes()).toBe(false);
  });

  it("remet tout d'origine", () => {
    chooseTune("alley", "karaoke");
    chooseTune("menus", "mirage");
    forgetTunes();
    expect(chosenTune("alley")).toBe("bourbon");
    expect(chosenTune("menus")).toBe("neon");
  });

  it("ignore un choix illisible, ou un morceau disparu", () => {
    localStorage.setItem("fps-tunes", "{oups");
    expect(chosenTune("town")).toBe("cowboy");
    localStorage.setItem("fps-tunes", '{"town":"disparu","alley":"mirage"}');
    expect(chosenTune("town")).toBe("cowboy");
    expect(chosenTune("alley")).toBe("mirage");
  });

  describe("en partie", () => {
    it("part du choix de la carte, et retient celui de la pause", () => {
      chooseTune("alley", "karaoke");
      const tune = MatchTune.on("alley")!;
      expect(tune.id).toBe("karaoke");
      tune.step(-1);
      expect(tune.id).toBe("sepulcre");
      expect(chosenTune("alley")).toBe("sepulcre");
    });

    it("sur une carte bâtie, suit son auteur et ne retient rien", () => {
      chooseTune("alley", "karaoke");
      const tune = MatchTune.by("alley")!;
      expect(tune.id).toBe("bourbon");
      tune.step(1);
      expect(tune.id).toBe("mirage");
      expect(chosenTune("alley")).toBe("karaoke");
    });

    it("se tait où il n'y a pas de musique", () => {
      expect(MatchTune.on("training")).toBeNull();
      expect(MatchTune.by(null)).toBeNull();
    });
  });
});
