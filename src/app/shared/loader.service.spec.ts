import { TestBed } from "@angular/core/testing";
import { Router } from "@angular/router";
import { SwUpdate, VersionEvent } from "@angular/service-worker";
import { Subject } from "rxjs";
import { LoaderService } from "./loader.service";

const MANIFEST = {
  assetGroups: [
    { name: "app", urls: ["/main.js"] },
    { name: "game", urls: ["/assets/town/town.glb", "/assets/music/a.mp3"] },
  ],
  hashTable: {
    "/main.js": "1",
    "/assets/town/town.glb": "2",
    "/assets/music/a.mp3": "3",
  },
};

const NEWS = [{ version: "9.0.0", date: "2027-01-01", notes: ["Neuf."] }];

describe("le chargement du départ", () => {
  let events: Subject<VersionEvent>;
  let answer: (ready: boolean) => void;
  let asked: string[];
  let online: boolean;
  const restart = vi.fn();
  const router = { url: "/" };

  const setup = (isEnabled = true) => {
    events = new Subject();
    const check = new Promise<boolean>((resolve) => (answer = resolve));
    TestBed.configureTestingModule({
      providers: [
        {
          provide: SwUpdate,
          useValue: {
            ...{ isEnabled, versionUpdates: events },
            checkForUpdate: () => check,
          },
        },
        { provide: Router, useValue: router },
      ],
    });
    const loader = TestBed.inject(LoaderService);
    (loader as unknown as { restart: () => void }).restart = restart;
    return loader;
  };

  beforeEach(() => {
    localStorage.clear();
    asked = [];
    online = true;
    router.url = "/";
    restart.mockClear();
    vi.stubGlobal("fetch", (url: string) => {
      asked.push(url);
      return online || /json$/.test(url)
        ? Promise.resolve(
            new Response(
              JSON.stringify(url === "notes.json" ? NEWS : MANIFEST),
            ),
          )
        : Promise.reject(new Error("coupé"));
    });
    vi.stubGlobal("caches", {
      keys: () => Promise.resolve(["ngsw:/:neuve:assets:game:cache"]),
      open: () =>
        Promise.resolve({
          keys: () =>
            Promise.resolve([{ url: "http://x/assets/town/town.glb" }]),
        }),
    });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it("ne montre rien sans hors-ligne (développement, app Android)", async () => {
    const loader = setup(false);
    await loader.start();
    expect([loader.phase(), asked]).toEqual(["none", []]);
  });

  it("prend tout à la première visite, puis s'ouvre", async () => {
    const loader = setup();
    const over = loader.start();
    expect(loader.phase()).toBe("first");
    answer(false);
    await over;
    expect(asked).toEqual(["ngsw.json", ...Object.keys(MANIFEST.hashTable)]);
    expect([loader.phase(), loader.percent()]).toEqual(["none", 100]);
    expect(restart).not.toHaveBeenCalled();
  });

  it("ne redemande rien à la visite suivante", async () => {
    localStorage.setItem("fps-files", "1 2 3");
    const loader = setup();
    const over = loader.start();
    expect(loader.phase()).toBe("none");
    answer(false);
    await over;
    expect(asked).toEqual([]);
  });

  it("montre les seuls fichiers changés d'une mise à jour, puis relance", async () => {
    localStorage.setItem("fps-files", "1 3");
    const loader = setup();
    const over = loader.start();
    events.next({
      type: "VERSION_DETECTED",
      version: { hash: "neuve" },
    });
    await vi.waitFor(() => expect(loader.percent()).toBe(100));
    expect(loader.phase()).toBe("update");
    expect(loader.steps().map(({ urls }) => urls)).toEqual([
      ["/assets/town/town.glb"],
    ]);
    expect(loader.notes()[0]!.version).toBe("9.0.0");
    answer(true);
    await over;
    expect(asked).toEqual(["ngsw.json", "notes.json"]);
    expect(restart).toHaveBeenCalledOnce();
    expect(localStorage.getItem("fps-files")).toBe("1 2 3");
  });

  it("ne dérange pas une partie pour une mise à jour", async () => {
    localStorage.setItem("fps-files", "1 3");
    router.url = "/jeu";
    const loader = setup();
    const over = loader.start();
    events.next({ type: "VERSION_DETECTED", version: { hash: "neuve" } });
    await vi.waitFor(() => expect(loader.steps().length).toBe(1));
    expect(loader.phase()).toBe("none");
    answer(true);
    await over;
    expect(restart).not.toHaveBeenCalled();
  });

  it("dit que le réseau est coupé, et recommencera", async () => {
    const loader = setup();
    online = false;
    const over = loader.start();
    answer(false);
    await over;
    expect(loader.phase()).toBe("cut");
    expect(localStorage.getItem("fps-files")).toBeNull();
  });
});
