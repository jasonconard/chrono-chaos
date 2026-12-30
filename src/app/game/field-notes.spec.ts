import { TestBed } from "@angular/core/testing";
import { FieldNotes, whereOf } from "./field-notes";

const note = { image: "data:image/jpeg;base64,AA==", comment: "Un trou ici" };
const pose = { x: 1.234, y: 0, z: -5.678, yaw: Math.PI / 2, pitch: -0.5 };

describe("un retour pris sur place", () => {
  afterEach(() => vi.unstubAllGlobals());
  const desk = (answer: () => Promise<unknown>) => {
    const call =
      vi.fn<(to: string, how?: RequestInit) => Promise<unknown>>(answer);
    vi.stubGlobal("fetch", call);
    return { notes: TestBed.inject(FieldNotes), call };
  };
  const says =
    (body: unknown, ok = true) =>
    async () => ({
      ok,
      json: async () => body,
    });

  it("dit où l'on est, et ce qu'on regarde", () => {
    const where = whereOf("karaoke", pose);
    expect(where).toMatchObject({ map: "karaoke", x: 1.23, y: 0, z: -5.68 });
    expect(where).toMatchObject({ yaw: 90, pitch: -29 });
    // (à 90°, on regarde vers les x négatifs)
    expect(where.look.x).toBeCloseTo(-0.88, 2);
    expect(where.look.y).toBeCloseTo(-0.48, 2);
    expect(where.look.z).toBeCloseTo(0, 2);
  });

  it("un tour complet reste entre 0 et 360°", () => {
    expect(whereOf("town", { ...pose, yaw: -Math.PI / 2 }).yaw).toBe(270);
    expect(whereOf("town", { ...pose, yaw: 5 * Math.PI }).yaw).toBe(180);
  });

  it("n'existe que si le serveur d'essai répond", async () => {
    expect(await desk(says({ retours: true })).notes.open()).toBe(true);
    expect(await desk(says({})).notes.open()).toBe(false);
    expect(await desk(says({ retours: true }, false)).notes.open()).toBe(false);
    // (le site public et l'app rendent une page, ou rien)
    const page = async () => ({
      ok: true,
      json: () => Promise.reject(new SyntaxError()),
    });
    expect(await desk(page).notes.open()).toBe(false);
    const cut = () => Promise.reject(new TypeError());
    expect(await desk(cut).notes.open()).toBe(false);
  });

  it("envoie l'image, le lieu et le commentaire", async () => {
    const { notes, call } = desk(says({ retours: true }));
    const sent = { ...note, where: whereOf("karaoke", pose), stats: null };
    expect(await notes.send(sent)).toBe(true);
    const [to, how] = call.mock.calls[0]!;
    expect(to).toBe("retours");
    expect(how!.method).toBe("POST");
    expect(JSON.parse(how!.body as string)).toEqual(sent);
  });

  it("dit quand ce n'est pas parti", async () => {
    const sent = { ...note, where: whereOf("karaoke", pose), stats: null };
    expect(await desk(says({}, false)).notes.send(sent)).toBe(false);
    const cut = () => Promise.reject(new TypeError());
    expect(await desk(cut).notes.send(sent)).toBe(false);
  });
});
