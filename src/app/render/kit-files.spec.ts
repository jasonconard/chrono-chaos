import { fetchKit, kitFiles, sheetFile } from "./kit-files";

describe("les fichiers du kit", () => {
  afterEach(() => vi.unstubAllGlobals());
  const [kit, houses] = ["western", "western-houses"].map(
    (name) => `assets/kit/${name}.glb`,
  ) as [string, string];

  it("un par univers, le western d'abord, et ses bâtiments s'il y en a", () => {
    expect(kitFiles(["town"], false)).toEqual([kit]);
    expect(kitFiles(["town"], true)).toEqual([kit, houses]);
    expect(kitFiles(["tower", "tower"], true)).toEqual([
      ...[kit, houses, "assets/kit/tower.glb"],
    ]);
    // (un univers dont le kit n'est pas prêt)
    expect(kitFiles(["planet"], false)).toEqual([kit]);
    expect(sheetFile("town")).toBe("assets/kit/western.webp");
    expect(sheetFile("tower")).toBe("assets/kit/tower.webp");
  });

  it("se suivent, bout à bout", async () => {
    const asked: string[] = [];
    vi.stubGlobal("fetch", async (name: string) => {
      asked.push(name);
      return new Response(Uint8Array.of(asked.length, 0, 0, 0));
    });
    expect(new Uint8Array(await fetchKit([kit, houses]))).toEqual(
      Uint8Array.of(1, 0, 0, 0, 2, 0, 0, 0),
    );
    expect(asked).toEqual([kit, houses]);
    expect((await fetchKit([kit])).byteLength).toBe(4);
  });

  it("dit lequel manque", async () => {
    vi.stubGlobal("fetch", async () => new Response("", { status: 404 }));
    await expect(fetchKit([kit])).rejects.toThrow("404");
  });
});
