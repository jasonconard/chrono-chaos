import { fillPoints } from "../craft/auto";
import type { Blueprint } from "../craft/blueprint";
import { SAMPLES } from "../craft/samples";
import { MemoryShelf, type SavedMap } from "./map-shelf";
import { noted, targetOf } from "./map-scores";
import type { Playable } from "./craft-modes";
import {
  type Parcel,
  creditOf,
  fileNameOf,
  keepParcel,
  pack,
  parcelOf,
  readParcel,
  unpack,
} from "./parcel";

const PHOTO = "data:image/webp;base64,AAAA";
const mapOf = (more: Partial<SavedMap> = {}): Playable =>
  ({
    ...{ id: "carte1", name: "Les Vallons", plan: SAMPLES.vallons },
    ...{ photo: PHOTO, touched: 5, before: null },
    ...more,
  }) as Playable;
const gzip = async (text: string): Promise<Uint8Array> => {
  const gate = new CompressionStream("gzip");
  const writer = gate.writable.getWriter();
  void writer.write(new TextEncoder().encode(text)).then(() => writer.close());
  return new Uint8Array(await new Response(gate.readable).arrayBuffer());
};
const raw = (more: object = {}) =>
  JSON.stringify({
    ...{ game: "chrono-chaos", format: 1, ...parcelOf(mapOf(), "Zoé") },
    ...more,
  });

describe("une carte qui voyage", () => {
  it("arrive telle qu'elle est partie, en moins de 32 Ko", async () => {
    const parcel = parcelOf(mapOf(), "Zoé");
    expect(parcel).toMatchObject({ key: "carte1", by: "Zoé", photo: PHOTO });
    const bytes = await pack(parcel);
    expect(bytes.length).toBeLessThan(32 * 1024);
    expect(await unpack(bytes)).toEqual(parcel);
  });

  it("emporte le meilleur score de son défi", async () => {
    const plan: Blueprint = {
      ...SAMPLES.vallons,
      quest: { kind: "race" },
      marks: [
        { x: 5, z: 5 },
        { x: 9, z: 5 },
      ],
    };
    const { map } = noted(mapOf({ plan }), 42);
    const parcel = parcelOf(map, "Max");
    expect(parcel.score).toEqual({ by: "Max", value: 42 });
    const back = (await unpack(await pack(parcel)))!;
    expect(back).toEqual(parcel);

    const shelf = new MemoryShelf();
    const kept = (await keepParcel(shelf, back))!;
    expect(targetOf(kept)).toEqual({ by: "Max", value: 42 });
    // (Lou la bat, et la renvoie à Max, qui a toujours la sienne)
    const lou = parcelOf(noted(kept, 38).map as Playable, "Lou");
    expect(lou).toMatchObject({
      ...{ key: "carte1", by: "Max", score: { by: "Lou", value: 38 } },
    });
    const home = new MemoryShelf();
    await home.put(map);
    const again = (await keepParcel(home, readParcel(lou)!))!;
    expect(again.id).toBe("carte1");
    expect(targetOf((await home.find("carte1"))!)).toEqual({
      ...{ by: "Lou", value: 38 },
    });
    // (un score impossible s'en va, la carte reste)
    const odd = readParcel({ ...parcel, score: { by: "Max", value: -1 } });
    expect(odd).not.toBeNull();
    expect(odd).not.toHaveProperty("score");
  });

  it("se lit aussi sans compression", async () => {
    const bytes = new TextEncoder().encode(raw());
    expect((await unpack(bytes))?.by).toBe("Zoé");
  });

  it("garde son auteur tant qu'on n'y touche pas", () => {
    const origin = { key: "k9", by: "Max", after: "Lou", changed: false };
    expect(parcelOf(mapOf({ origin }), "Zoé")).toMatchObject({
      ...{ key: "k9", by: "Max", after: "Lou" },
    });
    const mine = parcelOf(
      mapOf({ origin: { ...origin, changed: true } }),
      "Zoé",
    );
    expect(mine).toMatchObject({ key: "carte1", by: "Zoé", after: "Max" });
  });

  it("dit d'où elle vient", () => {
    const origin = { key: "k9", by: "Max", changed: false };
    expect(creditOf(mapOf())).toBe("");
    expect(creditOf(mapOf({ origin }))).toBe("Une carte de Max");
    expect(creditOf(mapOf({ origin: { ...origin, changed: true } }))).toBe(
      "D’après une carte de Max",
    );
  });
});

describe("un colis reçu", () => {
  it.each([
    ["rien", ""],
    ["du texte", "bonjour"],
    ["un autre jeu", raw({ game: "autre" })],
    ["une version plus récente", raw({ format: 2 })],
    ["un plan abîmé", raw({ plan: { version: 1, name: "x" } })],
    ["sans plan", raw({ plan: null })],
    ["une clé impossible", raw({ key: "<b>" })],
  ])("est refusé : %s", async (_, text) => {
    expect(await unpack(await gzip(text))).toBeNull();
    expect(await unpack(new TextEncoder().encode(text))).toBeNull();
  });

  it("est refusé s'il est coupé, ou trop gros", async () => {
    const bytes = await pack(parcelOf(mapOf(), "Zoé"));
    expect(await unpack(bytes.slice(0, bytes.length / 2))).toBeNull();
    expect(await unpack(new Uint8Array(513 * 1024))).toBeNull();
  });

  it("ne se déplie jamais au-delà de 4 Mo", async () => {
    const bomb = await gzip(raw({ photo: "A".repeat(20 * 1024 * 1024) }));
    expect(bomb.length).toBeLessThan(64 * 1024);
    expect(await unpack(bomb)).toBeNull();
  });

  it("nettoie les noms, et se passe d'une photo douteuse", () => {
    const read = readParcel({
      ...parcelOf(mapOf(), "Zoé"),
      ...{ by: "<i>Max</i> le grand bâtisseur", after: 3 },
      photo: "javascript:alert(1)",
    });
    expect(read).toMatchObject({ by: "iMaxi le grand", photo: "" });
    expect(read).not.toHaveProperty("after");
  });
});

describe("garder une carte reçue", () => {
  const parcel: Parcel = parcelOf(mapOf(), "Max");

  it("la range avec son auteur", async () => {
    const shelf = new MemoryShelf();
    const kept = await keepParcel(shelf, parcel);
    expect(kept).toMatchObject({
      ...{ name: "Les Vallons", photo: PHOTO },
      origin: { key: "carte1", by: "Max", changed: false },
    });
    expect(await shelf.find(kept!.id)).toEqual(kept);
  });

  it("ne la range pas deux fois", async () => {
    const shelf = new MemoryShelf();
    const kept = await keepParcel(shelf, parcel);
    expect((await keepParcel(shelf, parcel))?.id).toBe(kept!.id);
    expect(await shelf.all()).toHaveLength(1);
  });

  it("reconnaît la sienne, revenue d'un ami", async () => {
    const shelf = new MemoryShelf();
    await shelf.put(mapOf());
    expect((await keepParcel(shelf, parcel))?.id).toBe("carte1");
    expect(await shelf.all()).toHaveLength(1);
  });

  it("reconnaît la même, partie en ligne avec ses départs posés", async () => {
    const shelf = new MemoryShelf();
    const bare = { ...parcel, plan: { ...parcel.plan, spawns: [], kits: [] } };
    await keepParcel(shelf, bare);
    const { plan } = fillPoints(bare.plan);
    expect(plan.spawns.length).toBeGreaterThan(0);
    await keepParcel(shelf, { ...parcel, plan });
    expect(await shelf.all()).toHaveLength(1);
    // (un départ déplacé par son auteur, lui, en fait une autre)
    const [first, ...others] = plan.spawns;
    const spawns = [{ ...first!, x: first!.x + 1 }, ...others];
    await keepParcel(shelf, { ...parcel, plan: { ...plan, spawns } });
    expect(await shelf.all()).toHaveLength(2);
  });

  it("met à côté, sous un autre nom, celle qui a changé depuis", async () => {
    const shelf = new MemoryShelf();
    await keepParcel(shelf, parcel);
    const plan: Blueprint = { ...parcel.plan, fences: [] };
    const next = await keepParcel(shelf, { ...parcel, plan });
    expect(next?.name).toBe("Les Vallons 2");
    expect(next?.plan?.name).toBe("Les Vallons 2");
    expect(await shelf.all()).toHaveLength(2);
    // (elle porte toujours la même clé : la revoir ne la range pas une troisième fois)
    await keepParcel(shelf, { ...parcel, plan });
    expect(await shelf.all()).toHaveLength(2);
  });

  it("laisse tranquille celle qu'on a retouchée", async () => {
    const shelf = new MemoryShelf();
    const kept = (await keepParcel(shelf, parcel))!;
    const origin = { ...kept.origin!, changed: true };
    await shelf.put({ ...kept, plan: { ...kept.plan!, fences: [] }, origin });
    await keepParcel(shelf, parcel);
    expect(await shelf.all()).toHaveLength(2);
  });
});

describe("le nom du fichier", () => {
  it.each([
    ["Le Bar du Ravin", "Le Bar du Ravin.chrono"],
    ["Où ça ? À l'étage : ici/là", "Où ça À l'étage icilà.chrono"],
    ["...", "Carte.chrono"],
  ])("%s", (name, file) => {
    expect(fileNameOf(name)).toBe(file);
  });
});
