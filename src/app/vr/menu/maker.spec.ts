import {
  type Creation,
  MOST_CREATIONS,
  loadCreations,
  putCreation,
} from "../../game/creations";
import { loadLoadout } from "../../game/loadout";
import { LOOK, catalogFor } from "../../game/look.testing";
import type { BodyId, Look } from "../../sim/look";
import { Maker, type Mirror } from "./maker";
import { type Button, SIZE } from "./sheet";

const ZOE: Creation = {
  ...{ id: "zoe", name: "Zoé", voice: "ada", look: LOOK, portrait: "" },
};
const PORTRAIT = "data:image/webp;base64,abcd";

const open = async (made: Creation | null, mirror: Partial<Mirror> = {}) => {
  const worn: Look[] = [];
  const glass = {
    catalog: (body: BodyId) => Promise.resolve(catalogFor(body)),
    wear: (look: Look) => Promise.resolve(worn.push(look) > 0),
    portrait: vi.fn(() => Promise.resolve(PORTRAIT)),
    ...{ live: vi.fn(), run: vi.fn(), frame: vi.fn() },
    ...{ say: vi.fn(), close: vi.fn() },
    ...mirror,
  };
  const leave = vi.fn();
  const maker = new Maker(glass, leave);
  maker.open(made);
  const buttons = () =>
    maker
      .sheet()
      .items.filter((item): item is Button => item.kind === "button");
  const asked = () => (maker.sheet().title === "Liste pleine" ? 1 : 0);
  const find = (label: string) =>
    buttons().find((one) => one.label.startsWith(label));
  const press = (label: string) => {
    const found = find(label);
    expect(found, `${label} (${maker.sheet().title})`).toBeDefined();
    expect(found!.off ?? false, label).toBe(false);
    found!.press();
  };
  await vi.waitFor(() => expect(buttons().length + asked()).toBeGreaterThan(1));
  return { maker, glass, leave, worn, press, find, buttons };
};

describe("le créateur de personnage au casque", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
  });

  it("crée un personnage, le garde et le choisit", async () => {
    const { press, leave, glass } = await open(null);
    press("Homme");
    press("Vêtements");
    press("Haut");
    press("haut trois");
    press("Enregistrer");
    await vi.waitFor(() => expect(leave).toHaveBeenCalled());
    const [made] = loadCreations();
    expect(made!.look).toMatchObject({
      body: "homme",
      pieces: { haut: "haut-trois" },
    });
    expect(made!.portrait).toBe(PORTRAIT);
    expect(made!.name).not.toBe("");
    expect(loadLoadout().made).toBe(made!.id);
    expect(glass.close).toHaveBeenCalled();
  });

  it("chaque page tient dans le panneau, sans boutons l'un sur l'autre", async () => {
    const { press, buttons, maker } = await open(ZOE);
    const check = (page: string) => {
      const all = buttons().map(({ at }) => at);
      for (const a of all) {
        expect(a.y + a.h, page).toBeLessThanOrEqual(SIZE.h);
        expect(a.x + a.w, page).toBeLessThanOrEqual(SIZE.w);
        const over = all.filter(
          (b) =>
            b !== a &&
            a.x < b.x + b.w - 0.1 &&
            b.x < a.x + a.w - 0.1 &&
            a.y < b.y + b.h - 0.1 &&
            b.y < a.y + a.h - 0.1,
        );
        expect(over, page).toEqual([]);
      }
    };
    for (const tab of ["Corps", "Visage", "Coiffe", "Vêtements", "Attitude"]) {
      press(tab);
      const parts = buttons()
        .filter(({ at }) => at.y === 212)
        .map(({ label }) => label);
      for (const part of parts.length ? parts : [tab]) {
        press(part);
        check(part);
        if (buttons().some(({ label }) => label === "Libre")) {
          press("Libre");
          check(`${part}, couleur libre`);
        }
      }
    }
    expect(maker.sheet().title).toBe("Zoé");
  });

  it("recoud pour une couleur, pas pour une pose, et sait défaire", async () => {
    const { press, worn, glass, buttons, find } = await open(ZOE);
    press("Visage");
    const skin = buttons().find(({ color, on }) => color && !on)!;
    skin.press();
    expect(worn).toHaveLength(2);
    expect(worn[1]!.colors.peau).toBe(skin.color);
    press("Attitude");
    press("›");
    expect(worn).toHaveLength(2);
    expect(glass.live).toHaveBeenLastCalledWith("fiere", "neutre");
    press("Annuler");
    press("Annuler");
    expect(worn.at(-1)!.colors.peau).toBe(LOOK.colors.peau);
    expect(find("Annuler")!.off).toBe(true);
    press("Rétablir");
    expect(worn.at(-1)!.colors.peau).toBe(skin.color);
  });

  it("demande avant de perdre un changement, ou de supprimer", async () => {
    putCreation(ZOE);
    const { maker, press, leave } = await open(ZOE);
    press("Un nom au hasard");
    maker.back();
    press("Rester");
    expect(leave).not.toHaveBeenCalled();
    press("Supprimer");
    press("Garder");
    expect(loadCreations()).toHaveLength(1);
    press("Supprimer");
    press("Supprimer");
    expect(loadCreations()).toEqual([]);
    expect(leave).toHaveBeenCalledOnce();
  });

  it("prévient quand la liste est pleine, et garde ce qu'on a fait", async () => {
    for (let i = 0; i < MOST_CREATIONS; i++) {
      putCreation({ ...ZOE, id: `zoe${i}` });
    }
    const { maker, press } = await open(null);
    expect(maker.sheet().title).toBe("Liste pleine");
    press("Compris");
    press("Enregistrer");
    expect(maker.sheet().title).toBe("Liste pleine");
    expect(loadCreations()).toHaveLength(MOST_CREATIONS);
  });

  it("sans ses pièces, propose de réessayer ; une photo ratée n'empêche rien", async () => {
    let lost = true;
    const { press, leave, find } = await open(null, {
      catalog: (body) =>
        lost
          ? Promise.reject(new Error("coupé"))
          : Promise.resolve(catalogFor(body)),
      portrait: () => Promise.reject(new Error("sans image")),
    });
    await vi.waitFor(() => expect(find("Réessayer")).toBeDefined());
    lost = false;
    press("Réessayer");
    await vi.waitFor(() => expect(find("Enregistrer")).toBeDefined());
    press("Enregistrer");
    await vi.waitFor(() => expect(leave).toHaveBeenCalled());
    expect(loadCreations()).toHaveLength(1);
  });

  it("parti avant la fin de la photo, il n'enregistre rien", async () => {
    let shoot: (image: string) => void = () => undefined;
    const { maker, press } = await open(null, {
      portrait: () => new Promise((resolve) => (shoot = resolve)),
    });
    press("Enregistrer");
    maker.close();
    shoot(PORTRAIT);
    await Promise.resolve();
    expect(loadCreations()).toEqual([]);
  });
});
