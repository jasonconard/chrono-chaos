import { fitScreen } from "./screen-fit";

describe("la place à l'écran", () => {
  const ask = vi.fn(() => Promise.resolve());
  let stop = () => {};
  let full: Element | null = null;
  const start = (installed: boolean, height = 374) => {
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: query.includes("coarse") || installed,
    }));
    const root = document.createElement("div");
    root.getBoundingClientRect = () => ({ height }) as DOMRect;
    stop = fitScreen(root);
  };
  const touch = () => document.dispatchEvent(new Event("pointerup"));

  beforeEach(() => {
    localStorage.clear();
    ask.mockClear();
    full = null;
    Object.assign(document.documentElement, { requestFullscreen: ask });
    Object.defineProperty(document, "fullscreenElement", {
      configurable: true,
      get: () => full,
    });
  });
  afterEach(() => {
    stop();
    vi.unstubAllGlobals();
    document.documentElement.removeAttribute("style");
  });

  it("mesure la hauteur réelle", () => {
    start(false);
    const { style } = document.documentElement;
    expect(style.getPropertyValue("--dvh")).toBe("3.74px");
  });

  it("installé, prend tout l'écran au premier appui, et après en être sorti", () => {
    start(true);
    touch();
    expect(ask).toHaveBeenCalledTimes(1);
    full = document.documentElement;
    touch();
    expect(ask).toHaveBeenCalledTimes(1);
    full = null;
    touch();
    expect(ask).toHaveBeenCalledTimes(2);
  });

  it("ne demande rien si le réglage est éteint", () => {
    localStorage.setItem("fps-settings", '{"fullscreen":false}');
    start(true);
    touch();
    expect(ask).not.toHaveBeenCalled();
  });

  it("laisse un onglet ordinaire tranquille dans les menus", () => {
    start(false);
    touch();
    expect(ask).not.toHaveBeenCalled();
  });
});
