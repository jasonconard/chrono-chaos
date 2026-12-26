import { SAMPLES } from "../craft/samples";
import type { Playable } from "../game/craft-modes";
import { type Parcel, pack, parcelOf } from "../game/parcel";
import { createRng } from "../sim/rng";
import { MapBox, MapMail, partsOf } from "./map-mail";
import { Airwaves, MemoryLink } from "./memory-link";

const noise = (size: number) => {
  const random = createRng(3);
  return Uint8Array.from({ length: size }, () => Math.floor(random() * 256));
};
/** (une image qui ne se compresse pas : la carte part en plusieurs morceaux) */
const PHOTO = `data:image/webp;base64,${partsOf(noise(29 * 1024)).join("")}`;
const parcelFor = (name: string, photo = PHOTO): Parcel => {
  const plan = { ...SAMPLES.vallons, name };
  const map = { id: "carte1", name, plan, photo, touched: 5, before: null };
  return parcelOf(map as Playable, "Max");
};
const messagesOf = (stamp: number, parts: readonly string[]) => {
  const sent: (readonly unknown[])[] = [];
  const mail = new MapMail({ send: (_, message) => void sent.push(message) });
  mail.send(stamp, parts);
  return sent;
};
const hand = async (box: MapBox, messages: readonly (readonly unknown[])[]) => {
  const taken = await Promise.all(messages.map((one) => box.take(one)));
  return taken.filter((one) => one !== null);
};

describe("envoyer sa carte", () => {
  it("la coupe en morceaux de 16 Ko au plus, sur la voie sûre", async () => {
    const link = { send: vi.fn() };
    const parts = partsOf(await pack(parcelFor("Les Vallons")));
    expect(parts.length).toBeGreaterThan(1);
    expect(parts.every(({ length }) => length <= 16 * 1024)).toBe(true);
    new MapMail(link).send(1, parts);
    expect(link.send.mock.calls).toEqual(
      parts.map((text, i) => [true, ["map", 1, i, parts.length, text]]),
    );
  });

  it("ne la renvoie que si elle change", () => {
    const link = { send: vi.fn() };
    const mail = new MapMail(link);
    mail.send(1, ["AAAA"]);
    mail.send(1, ["AAAA"]);
    expect(link.send).toHaveBeenCalledTimes(1);
    mail.send(2, ["BBBB"]);
    expect(link.send).toHaveBeenCalledTimes(2);
  });
});

describe("recevoir une carte", () => {
  it("la rend au dernier morceau, telle qu'elle est partie", async () => {
    const parcel = parcelFor("Les Vallons");
    const sent = messagesOf(4, partsOf(await pack(parcel)));
    const box = new MapBox();
    for (const message of sent.slice(0, -1)) {
      expect(await box.take(message)).toBeNull();
    }
    expect(await box.find(4)).toBeNull();
    expect(await box.take(sent.at(-1)!)).toEqual(parcel);
    expect(await box.find(4)).toEqual(parcel);
    expect(await box.find(3)).toBeNull();
  });

  it("se passe de tout ce qui est faux, sans perdre le reste", async () => {
    const parcel = parcelFor("Les Vallons");
    const sent = messagesOf(4, partsOf(await pack(parcel)));
    const [, stamp, , total, text] = sent[0]!;
    const box = new MapBox();
    const odd: (readonly unknown[])[] = [
      ["map"],
      ["map", "4", 0, total, text],
      ["map", NaN, 0, total, text],
      ["map", stamp, -1, total, text],
      ["map", stamp, 0.5, total, text],
      ["map", stamp, total, total, text],
      ["map", stamp, 0, 0, text],
      ["map", stamp, 0, 44, text],
      ["map", stamp, 0, 1e9, text],
      ["map", stamp, 0, total, 12],
      ["map", stamp, 0, total, ""],
      ["map", stamp, 0, total, "<script>"],
      ["map", stamp, 0, total, "A".repeat(16 * 1024 + 4)],
    ];
    const mixed = sent.flatMap((one, i) => [
      ...odd,
      one,
      // (le même deux fois, ou un autre total)
      ["map", 4, i, total, "AAAA"],
      ["map", 4, i, 1, "AAAA"],
    ]);
    expect(await hand(box, mixed)).toEqual([parcel]);
    expect(await box.find(4)).toEqual(parcel);
  });

  it("accepte le plus gros colis permis, refuse ce qui n'est pas une carte", async () => {
    const heavy = partsOf(noise(512 * 1024));
    expect(heavy).toHaveLength(43);
    const box = new MapBox();
    // (tous les morceaux passent ; ce n'est pas une carte pour autant)
    expect(await hand(box, messagesOf(1, heavy))).toEqual([]);
    expect(await box.find(1)).toBeNull();
    const parcel = parcelFor("La suivante");
    const next = messagesOf(2, partsOf(await pack(parcel)));
    expect(await hand(box, next)).toEqual([parcel]);
  });

  it("oublie l'ancienne quand une autre arrive, même en route", async () => {
    const [a, b] = [parcelFor("Une"), parcelFor("Deux", "")];
    const old = messagesOf(1, partsOf(await pack(a)));
    const fresh = messagesOf(2, partsOf(await pack(b)));
    const cut = new MapBox();
    expect(await hand(cut, [...old.slice(0, 2), ...fresh])).toEqual([b]);
    // (un morceau en retard de l'ancienne ne change rien)
    expect(await hand(cut, old)).toEqual([]);
    expect(await cut.find(1)).toBeNull();
    expect(await cut.find(2)).toEqual(b);
    // (relue après coup, l'ancienne ne passe pas pour la bonne)
    const quick = new MapBox();
    expect(await hand(quick, [...old, ...fresh])).toEqual([b]);
  });
});

describe("sur le réseau", () => {
  it("arrive entière au milieu du reste, avant le lancement", async () => {
    // (un tirage fixe : un message de la voie rapide peut sinon arriver après tout le reste)
    const weather = { delay: 0.06, jitter: 0.05, loss: 0.3 };
    const air = new Airwaves(weather, createRng(5));
    const [host, guest] = MemoryLink.pair(air);
    const parcel = parcelFor("Les Vallons");
    const box = new MapBox();
    const heard: unknown[] = [];
    let started: Promise<Parcel | null> | null = null;
    guest.listen((message) => {
      heard.push(message[0]);
      if (message[0] === "map") {
        void box.take(message);
      } else if (message[0] === "start") {
        started = box.find(7);
      }
    });
    host.send(true, ["lobby"]);
    new MapMail(host).send(7, partsOf(await pack(parcel)));
    host.send(false, ["s"]);
    host.send(true, ["face"]);
    host.send(true, ["start"]);
    for (let i = 0; i < 60; i++) {
      air.advance(1 / 60);
    }
    expect(heard.filter((kind) => kind !== "s").at(-1)).toBe("start");
    expect(await started).toEqual(parcel);
  });
});
