import { Manifest, fetchAll, percentOf, printsOf, stepsOf } from "./downloads";

const manifest = (files: Record<string, string>): Manifest => {
  const urls = Object.keys(files).map((url) => `/chrono-chaos/${url}`);
  const cast = urls.filter((url) => url.includes("assets/cast"));
  const game = urls.filter((url) => /assets\/(?!cast)/.test(url));
  return {
    assetGroups: [
      { name: "app", urls: urls.filter((url) => !url.includes("assets/")) },
      { name: "cast", urls: cast },
      { name: "game", urls: game },
    ],
    hashTable: Object.fromEntries(
      Object.entries(files).map(([url, hash]) => [
        `/chrono-chaos/${url}`,
        hash,
      ]),
    ),
  };
};

const FILES = {
  "main-A.js": "moteur",
  "assets/cast/cowboy.glb": "cowboy",
  "assets/weapons/bow.glb": "arc",
  "assets/town/town.glb": "ville",
  "assets/kit/western-houses.glb": "maisons",
  "assets/horizons/castle.glb": "horizon",
  "assets/tower/sight.json": "vue",
  "assets/editor/door.webp": "porte",
  "assets/kit/vie.glb": "vie",
};

describe("les étapes du chargement", () => {
  it("range chaque fichier dans une étape, sauf les personnages", () => {
    const steps = stepsOf(manifest(FILES), new Set());
    expect(steps.map(({ name, urls }) => [name, urls.length])).toEqual([
      ["Le moteur du jeu", 1],
      ["Les armes", 1],
      ["Trou-les-Mouches", 2],
      ["Froidecuisse", 1],
      ["Tour Kurosaki", 1],
      ["L’éditeur de cartes", 2],
    ]);
  });

  it("ne garde, à une mise à jour, que les fichiers changés", () => {
    const have = new Set(printsOf(manifest(FILES)));
    const next = manifest({
      ...FILES,
      ...{ "main-A.js": "moteur", "assets/town/town.glb": "ville 2" },
    });
    expect(stepsOf(manifest(FILES), have)).toEqual([]);
    expect(stepsOf(next, have).map(({ urls }) => urls)).toEqual([
      ["/chrono-chaos/assets/town/town.glb"],
    ]);
  });

  it("avance selon le poids des étapes, et ne dit 100 qu'à la fin", () => {
    const steps = [
      { name: "a", about: "", weight: 1, urls: ["1", "2"] },
      { name: "b", about: "", weight: 3, urls: ["3"] },
    ];
    expect(percentOf(steps, [0, 0])).toBe(0);
    expect(percentOf(steps, [1, 0])).toBe(12);
    expect(percentOf(steps, [2, 0])).toBe(25);
    expect(percentOf(steps, [2, 1])).toBe(100);
  });
});

describe("le téléchargement", () => {
  it("prend plusieurs fichiers à la fois, sans dépasser", async () => {
    let [now, most] = [0, 0];
    const got: string[] = [];
    const get = async () => {
      most = Math.max(most, ++now);
      await new Promise((done) => setTimeout(done, 1));
      now--;
      return true;
    };
    const urls = [..."abcdefgh"];
    expect(
      await fetchAll(
        urls,
        get,
        () => 3,
        (url) => got.push(url),
      ),
    ).toBe(true);
    expect(most).toBe(3);
    expect(got.sort()).toEqual(urls);
  });

  it("finit avec moins de files quand on part jouer", async () => {
    let lanes = 4;
    const got: string[] = [];
    const get = () => Promise.resolve(true);
    await fetchAll(
      [..."abcdefgh"],
      get,
      () => lanes,
      (url) => {
        got.push(url);
        lanes = 1;
      },
    );
    expect(got.length).toBe(8);
  });

  it("redemande une fois un fichier raté, puis s'arrête", async () => {
    let tries = 0;
    const once = () => Promise.resolve(++tries > 1);
    expect(
      await fetchAll(
        ["a"],
        once,
        () => 1,
        () => undefined,
      ),
    ).toBe(true);
    const never = () => Promise.resolve(false);
    expect(
      await fetchAll(
        ["a", "b"],
        never,
        () => 1,
        () => undefined,
      ),
    ).toBe(false);
  });
});
