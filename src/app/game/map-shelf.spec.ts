import type { Blueprint } from "../craft/blueprint";
import { GUSTAVE } from "../craft/sample-small";
import {
  MemoryShelf,
  type SavedMap,
  type Store,
  StoredShelf,
} from "./map-shelf";

const plan: Blueprint = { ...GUSTAVE, name: "Le Bar" };
const map = (id: string, more: Partial<SavedMap> = {}): SavedMap => ({
  ...{ id, name: "Le Bar", plan, photo: "", touched: 1, before: null },
  ...more,
});
/** Un stockage comme celui de l'appareil : il rend des copies, et peut refuser */
class FakeStore implements Store {
  readonly kept = new Map<string, unknown>();
  refuses = false;

  async all() {
    this.check();
    return [...this.kept.values()].map((one) => structuredClone(one));
  }
  async get(id: string) {
    this.check();
    return structuredClone(this.kept.get(id));
  }
  async put(record: { readonly id: string }) {
    this.check();
    this.kept.set(record.id, structuredClone(record));
  }
  async drop(id: string) {
    this.check();
    this.kept.delete(id);
  }
  private check() {
    if (this.refuses) {
      throw new Error("plein");
    }
  }
}

describe("les cartes gardées sur l'appareil", () => {
  it("sortent de la plus récente à la plus ancienne", async () => {
    const shelf = new MemoryShelf();
    expect(await shelf.all()).toEqual([]);
    for (const [id, touched] of [
      ["a", 10],
      ["b", 30],
      ["c", 20],
    ] as const) {
      expect(await shelf.put(map(id, { touched }))).toBe(true);
    }
    expect((await shelf.all()).map(({ id }) => id)).toEqual(["b", "c", "a"]);
    await shelf.put(map("a", { touched: 40, name: "Le Bar", before: plan }));
    expect((await shelf.all()).map(({ id }) => id)).toEqual(["a", "b", "c"]);
    expect(await shelf.find("a")).toEqual(
      map("a", { touched: 40, before: plan }),
    );
    expect(await shelf.drop("b")).toBe(true);
    expect(await shelf.find("b")).toBeNull();
  });

  it("se copient sous un nom libre", async () => {
    const shelf = new MemoryShelf();
    const photo = "data:image/webp;base64,AAAA";
    await shelf.put(map("a", { photo, before: plan }));
    const second = (await shelf.copy("a"))!;
    expect(second.id).not.toBe("a");
    expect(second).toMatchObject({ name: "Le Bar 2", photo, before: null });
    expect(second.plan).toEqual({ ...plan, name: "Le Bar 2" });
    expect(await shelf.find(second.id)).toEqual(second);
    expect((await shelf.copy(second.id))!.name).toBe("Le Bar 3");
    expect(await shelf.all()).toHaveLength(3);
    // Un nom trop long se raccourcit, le numéro reste
    const long = "La Grande Rue des Mines !";
    await shelf.put(map("b", { name: long.slice(0, 24) }));
    const { name } = (await shelf.copy("b"))!;
    expect(name).toBe("La Grande Rue des Mine 2");
    expect(name.length).toBe(24);
    expect(await shelf.copy("partie")).toBeNull();
  });

  it("se souviennent que leur vignette a été prise à la main", async () => {
    const shelf = new MemoryShelf();
    const photo = "data:image/webp;base64,AAAA";
    await shelf.put(map("a", { photo, posed: true }));
    await shelf.put(map("b", { photo }));
    expect((await shelf.find("a"))!.posed).toBe(true);
    expect(await shelf.find("b")).not.toHaveProperty("posed");
    expect((await shelf.copy("a"))!.posed).toBe(true);
    // (sans image, il n'y a rien à garder)
    await shelf.put(map("c", { photo: "ailleurs", posed: true }));
    expect(await shelf.find("c")).not.toHaveProperty("posed");
  });

  it("gardent une carte illisible sans jamais l'abîmer", async () => {
    const store = new FakeStore();
    const later = { version: 2, tours: ["une", "deux"] };
    const record = { ...map("x", { name: "Demain" }), plan: later };
    store.kept.set("x", record);
    const shelf = new StoredShelf(store);
    expect(await shelf.put(map("a"))).toBe(true);
    const odd = (await shelf.find("x"))!;
    expect(odd).toMatchObject({ name: "Demain", plan: null, raw: later });
    expect((await shelf.all()).map(({ id }) => id).sort()).toEqual(["a", "x"]);
    expect(store.kept.get("x")).toEqual(record);
    // Même réécrite telle quelle, elle reste ce qu'elle était
    await shelf.put(odd);
    expect(store.kept.get("x")).toEqual(record);
    expect(await shelf.copy("x")).toBeNull();
    expect(store.kept.size).toBe(2);
  });

  it("supportent un enregistrement abîmé", async () => {
    const store = new FakeStore();
    store.kept.set("vide", { id: "vide" });
    const photo = "https://ailleurs/image.png";
    store.kept.set("x", { ...map("x"), photo, touched: "hier", before: 3 });
    const shelf = new StoredShelf(store);
    expect(await shelf.find("vide")).toMatchObject({
      ...{ id: "vide", name: "Sans nom", plan: null, photo: "", touched: 0 },
    });
    expect(await shelf.find("x")).toEqual(map("x", { touched: 0 }));
  });

  it("disent quand l'appareil refuse, sans rien perdre de la partie en cours", async () => {
    const store = new FakeStore();
    const shelf = new StoredShelf(store);
    await shelf.put(map("a"));
    store.refuses = true;
    const next = map("a", { name: "Le Bar neuf", touched: 5 });
    expect(await shelf.put(next)).toBe(false);
    expect(await shelf.find("a")).toEqual(next);
    expect(await shelf.all()).toEqual([next]);
    expect(await shelf.drop("a")).toBe(false);
    expect(await shelf.copy("a")).toBeNull();
    // L'appareil accepte de nouveau : la dernière version l'emporte
    store.refuses = false;
    expect(await shelf.find("a")).toEqual(next);
    expect(await shelf.put(next)).toBe(true);
    expect(await new StoredShelf(store).find("a")).toEqual(next);
  });
});
