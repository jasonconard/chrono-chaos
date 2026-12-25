import { TestBed } from "@angular/core/testing";
import { Router, provideRouter } from "@angular/router";
import { Component } from "@angular/core";
import { SAMPLES } from "../craft/samples";
import { Inbox } from "../game/inbox";
import { pack } from "../game/parcel";
import { IncomingFiles } from "./incoming";

@Component({ template: "" })
class Page {}

describe("un fichier ouvert depuis une autre app", () => {
  const waiting: string[] = [];
  const base64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));
  const map = async () =>
    base64(
      await pack({ key: "k1", by: "Max", plan: SAMPLES.petite, photo: "" }),
    );
  const start = async () => {
    vi.stubGlobal("FpsFeel", { takeFile: () => waiting.shift() ?? "" });
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: "**", component: Page }])],
    });
    const router = TestBed.inject(Router);
    const go = async (url: string) => {
      await router.navigateByUrl(url);
    };
    await go("/");
    TestBed.inject(IncomingFiles);
    return { router, go, inbox: TestBed.inject(Inbox) };
  };
  afterEach(() => {
    waiting.length = 0;
    vi.unstubAllGlobals();
  });

  it("s'ouvre au démarrage, puis à chaque nouveau fichier", async () => {
    waiting.push(await map());
    const { router, go, inbox } = await start();
    await vi.waitFor(() => expect(router.url).toBe("/cartes/recue"));
    expect(inbox.parcel()?.by).toBe("Max");
    await go("/");
    waiting.push(await map());
    window.dispatchEvent(new Event("chrono-fichier"));
    await vi.waitFor(() => expect(router.url).toBe("/cartes/recue"));
  });

  it("attend la fin de la partie", async () => {
    const { router, go, inbox } = await start();
    await go("/jeu?carte=a");
    waiting.push(await map());
    window.dispatchEvent(new Event("chrono-fichier"));
    await vi.waitFor(() => expect(inbox.parcel()).not.toBeNull());
    expect(router.url).toBe("/jeu?carte=a");
    await go("/arcade");
    await vi.waitFor(() => expect(router.url).toBe("/cartes/recue"));
  });

  it("montre aussi un fichier qui n'est pas une carte", async () => {
    waiting.push(btoa("bonjour"));
    const { router, inbox } = await start();
    await vi.waitFor(() => expect(router.url).toBe("/cartes/recue"));
    expect(inbox.parcel()).toBeNull();
    expect(inbox.failed()).toBe(true);
  });
});
