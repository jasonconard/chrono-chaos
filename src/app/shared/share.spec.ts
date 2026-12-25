import { shareFile } from "./share";

const BYTES = new Uint8Array([1, 2, 255]);

describe("passer un fichier à une autre app", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });
  const saves = () => {
    const names: string[] = [];
    vi.stubGlobal("URL", {
      ...{ createObjectURL: () => "blob:carte", revokeObjectURL: vi.fn() },
    });
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      names.push(`${this.download} ${this.href}`);
    });
    return names;
  };

  it("passe par l'app Android quand on y est", async () => {
    const send = vi.fn();
    vi.stubGlobal("FpsFeel", { shareFile: send });
    expect(await shareFile("Le Bar.chrono", BYTES)).toBe("shared");
    expect(send).toHaveBeenCalledWith("Le Bar.chrono", "AQL/");
  });

  it("sinon par le partage du système", async () => {
    const send = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { share: send, canShare: (): boolean => true });
    expect(await shareFile("Le Bar.chrono", BYTES)).toBe("shared");
    const { files } = send.mock.lastCall![0] as { files: File[] };
    expect(files[0]!.name).toBe("Le Bar.chrono");
  });

  it("n'enregistre rien quand on referme la fenêtre de partage", async () => {
    const names = saves();
    const send = vi.fn().mockRejectedValue(new DOMException("", "AbortError"));
    vi.stubGlobal("navigator", { share: send, canShare: (): boolean => true });
    expect(await shareFile("Le Bar.chrono", BYTES)).toBe("shared");
    expect(names).toEqual([]);
  });

  it.each([
    ["ne partage pas", {}],
    ["refuse ce fichier", { share: vi.fn(), canShare: (): boolean => false }],
    [
      "le refuse au dernier moment",
      {
        share: (): Promise<void> =>
          Promise.reject(new DOMException("", "NotAllowedError")),
        canShare: (): boolean => true,
      },
    ],
  ])("l'enregistre si le système %s", async (_, navigator) => {
    const names = saves();
    vi.stubGlobal("navigator", navigator);
    expect(await shareFile("Le Bar.chrono", BYTES)).toBe("saved");
    expect(names).toEqual(["Le Bar.chrono blob:carte"]);
  });
});
