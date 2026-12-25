import { TestBed } from "@angular/core/testing";
import { fillPoints } from "../craft/auto";
import { SAMPLES } from "../craft/samples";
import type { Playable } from "../game/craft-modes";
import { SHELF, StoredShelf, type Store } from "../game/map-shelf";
import { creditOf, parcelOf } from "../game/parcel";
import { KeeperService } from "./keeper.service";

const mapOf = (id: string, plan = SAMPLES.petite as Playable["plan"]) =>
  ({
    ...{ id, name: plan.name, plan, photo: "" },
    ...{ touched: 5, before: null },
  }) as Playable;
const parcel = parcelOf(mapOf("carte1"), "Max");

describe("garder la carte d'un ami", () => {
  let full: boolean;
  let shelf: StoredShelf;
  let keeper: KeeperService;

  beforeEach(() => {
    full = false;
    const kept = new Map<string, unknown>();
    const store: Store = {
      all: async () => [...kept.values()],
      get: async (id) => kept.get(id),
      put: async (one) => {
        if (full) {
          throw new Error("Plein");
        }
        kept.set(one.id, one);
      },
      drop: async (id) => void kept.delete(id),
    };
    shelf = new StoredShelf(store);
    TestBed.configureTestingModule({
      providers: [{ provide: SHELF, useValue: shelf }],
    });
    keeper = TestBed.inject(KeeperService);
  });

  it("le propose, puis dit qu'elle y est", async () => {
    expect(keeper.state()).toBeNull();
    await keeper.look(parcel);
    expect(keeper.state()).toBe("free");
    await keeper.keep();
    expect(keeper.state()).toBe("kept");
    expect((await shelf.all())[0]).toMatchObject({ origin: { by: "Max" } });
    // (de l'écran du salon à celui des scores)
    await keeper.look(parcel);
    expect(keeper.state()).toBe("kept");
    await keeper.look(null);
    expect(keeper.state()).toBeNull();
  });

  it("ne la range qu'une fois, même appuyé deux fois", async () => {
    await keeper.look(parcel);
    await Promise.all([keeper.keep(), keeper.keep()]);
    await keeper.keep();
    expect(await shelf.all()).toHaveLength(1);
  });

  it("reconnaît la sienne, même revenue avec ses départs posés", async () => {
    await shelf.put(mapOf("carte1"));
    const { plan } = fillPoints(SAMPLES.petite);
    expect(plan.spawns.length).toBeGreaterThan(0);
    const back = parcelOf(mapOf("carte1", { ...plan, spawns: [] }), "Zoé");
    await keeper.look({ ...back, plan });
    expect(keeper.state()).toBe("kept");
  });

  it("le dit quand l'appareil refuse, et réessaie vraiment", async () => {
    full = true;
    await keeper.look(parcel);
    await keeper.keep();
    expect(keeper.state()).toBe("refused");
    // (elle est en mémoire, pas sur l'appareil : rien n'est gagné, même à un autre salon)
    await keeper.look(null);
    await keeper.look({ ...parcel });
    expect(keeper.state()).toBe("refused");
    await keeper.keep();
    expect(keeper.state()).toBe("refused");
    full = false;
    await keeper.keep();
    expect(keeper.state()).toBe("kept");
    expect(await shelf.all()).toHaveLength(1);
  });

  it("range une carte inventée ici comme une des siennes", async () => {
    await shelf.put(mapOf("autre"));
    const { plan } = parcel;
    const mine = { key: "neuve", by: "", plan, photo: "" };
    await keeper.look(mine);
    expect(keeper.state()).toBe("free");
    await Promise.all([keeper.keep(), keeper.keep()]);
    expect(keeper.state()).toBe("kept");
    const maps = await shelf.all();
    expect(maps).toHaveLength(2);
    const [kept] = maps;
    expect(kept).toMatchObject({ id: "neuve", name: `${plan.name} 2` });
    expect(kept!.origin).toBeUndefined();
    expect(creditOf(kept!)).toBe("");
    // (la suivante, elle, est encore à prendre)
    await keeper.look({ ...mine, key: "suivante" });
    expect(keeper.state()).toBe("free");
  });

  it("oublie une carte remplacée pendant qu'on la cherchait", async () => {
    await shelf.put(mapOf("carte1"));
    const other = parcelOf(mapOf("carte2", SAMPLES.moyenne), "Max");
    await Promise.all([keeper.look(parcel), keeper.look(other)]);
    expect(keeper.state()).toBe("free");
  });
});
