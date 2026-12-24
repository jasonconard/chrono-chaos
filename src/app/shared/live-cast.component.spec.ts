import { TestBed } from "@angular/core/testing";
import type { CastId } from "../sim/cast";
import type { Look } from "../sim/look";
import { LIVE, LiveCastComponent } from "./live-cast.component";

const LOOK = { body: "femme" } as unknown as Look;

describe("un personnage vivant dans un menu", () => {
  const show = async (opens = true) => {
    const seen: (CastId | Look)[] = [];
    const calls = { gone: 0, hello: 0 };
    const missing = new Set<unknown>();
    const put = (who: CastId | Look) => {
      seen.push(who);
      return missing.has(who)
        ? Promise.reject(new Error("absent"))
        : Promise.resolve(true);
    };
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    TestBed.configureTestingModule({
      providers: [
        {
          provide: LIVE,
          useValue: () =>
            opens
              ? Promise.resolve({
                  ...{ show: put, wear: put },
                  greet: () => void calls.hello++,
                  dispose: () => void calls.gone++,
                })
              : Promise.reject(new Error("sans 3D")),
        },
      ],
    });
    const fixture = TestBed.createComponent(LiveCastComponent);
    const set = async (cast: CastId, look: Look | null = null) => {
      fixture.componentRef.setInput("cast", cast);
      fixture.componentRef.setInput("look", look);
      fixture.componentRef.setInput("image", `${cast}.webp`);
      for (let i = 0; i < 4; i++) {
        await new Promise((resolve) => setTimeout(resolve));
        await fixture.whenStable();
      }
    };
    const page = fixture.nativeElement as HTMLElement;
    const live = () => page.classList.contains("live");
    return { fixture, seen, calls, missing, set, page, live, warn };
  };
  afterEach(() => vi.restoreAllMocks());

  it("remplace l'image une fois chargé, puis suit le choix", async () => {
    const { seen, set, page, live } = await show();
    await set("rosa");
    expect(page.querySelector("img")?.getAttribute("src")).toBe("rosa.webp");
    expect(live()).toBe(true);
    await set("femme" as CastId, LOOK);
    expect(seen).toEqual(["rosa", LOOK]);
  });

  it("garde l'image quand la 3D ou le personnage manque", async () => {
    const { set, live, missing } = await show();
    missing.add("rosa");
    await set("rosa");
    expect(live()).toBe(false);
    await set("goro");
    expect(live()).toBe(true);
    TestBed.resetTestingModule();
    const flat = await show(false);
    await flat.set("rosa");
    expect(flat.live()).toBe(false);
    expect(flat.warn).toHaveBeenCalled();
  });

  it("salue quand on le lui demande, et libère tout en partant", async () => {
    const { fixture, calls, set } = await show();
    fixture.componentRef.setInput("greets", true);
    await set("rosa");
    expect(calls.hello).toBe(1);
    fixture.destroy();
    expect(calls.gone).toBe(1);
  });
});
