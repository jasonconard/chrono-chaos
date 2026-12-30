import { type ComponentFixture, TestBed } from "@angular/core/testing";
import { Router, provideRouter } from "@angular/router";
import type { Blueprint } from "../../craft/blueprint";
import { type Wish, invent } from "../../craft/invent";
import type { Model, Shown } from "../../craft/model";
import type { Job } from "../../craft/workshop";
import { PAD } from "../../input/gamepad";
import { MemoryShelf, SHELF } from "../../game/map-shelf";
import { ModelMaker } from "../../render/craft-crew";
import type { Orbit } from "../../render/orbit";
import { BOARDS, type Board } from "../editor/board";
import { RandomMapComponent } from "./random-map.component";

/** Toujours une petite carte : l'écran ne regarde que le vœu */
const small = (wish: Wish, seed: number) =>
  invent({ ...wish, extent: 20 }, seed);

/** Un ouvrier qui attend qu'on lui dise de répondre, ou d'échouer */
class Hand {
  onmessage: ((event: { data: unknown }) => void) | null = null;
  onerror: ((event: { message: string }) => void) | null = null;
  readonly jobs: Job[] = [];
  postMessage(job: Job): void {
    this.jobs.push(job);
  }
  terminate = vi.fn();
  /** Fait le dernier travail demandé */
  toil(): void {
    const job = this.jobs.at(-1)!;
    this.onmessage?.({
      data:
        job.type === "invent" ? small(job.wish, job.seed) : { triangles: 9 },
    });
  }
}

/** La vraie file de l'éditeur, devant une maquette qui ne dessine rien */
class FakeBoard implements Board {
  readonly hand = new Hand();
  private readonly maker = new ModelMaker(
    () => this.hand as unknown as Worker,
    async () => new ArrayBuffer(4),
  );
  /** Ce que la maquette a vraiment montré */
  readonly shown: { readonly plan: Blueprint; readonly shown: Shown }[] = [];
  onView = () => undefined;
  ghost = vi.fn();
  picked = vi.fn();
  carry = vi.fn();
  inspect = async () => null;
  repair = async () => null;
  photo = vi.fn(async () => "data:image/webp;base64,AAAA");
  dispose = vi.fn();
  invent = (wish: Wish, seed: number) => this.maker.invent(wish, seed);
  async show(plan: Blueprint, shown: Shown) {
    const made: Model | null = await this.maker.ask(plan, shown);
    if (made) {
      this.shown.push({ plan, shown });
    }
    return made && made.triangles;
  }
}

describe("une carte au hasard", () => {
  let shelf: MemoryShelf;
  let board: FakeBoard;
  let orbit: Orbit;
  let open: ReturnType<typeof vi.fn>;
  let fixture: ComponentFixture<RandomMapComponent>;
  beforeEach(() => {
    shelf = new MemoryShelf();
    board = new FakeBoard();
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    open = vi.fn(async (_: unknown, view: Orbit) => {
      orbit = view;
      view.resize(375, 374);
      return board;
    });
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: SHELF, useValue: shelf },
        { provide: BOARDS, useValue: { open } },
      ],
    });
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  const settle = async () => {
    for (let k = 0; k < 4; k++) {
      await new Promise((done) => setTimeout(done));
      await fixture.whenStable();
    }
  };
  /** L'ouvrier finit la carte, puis sa maquette */
  const finish = async () => {
    board.hand.toil();
    await settle();
    board.hand.toil();
    await settle();
  };
  const show = async () => {
    const go = vi
      .spyOn(TestBed.inject(Router), "navigate")
      .mockResolvedValue(true);
    fixture = TestBed.createComponent(RandomMapComponent);
    await settle();
    const page = fixture.nativeElement as HTMLElement;
    const button = (name: string) =>
      [...page.querySelectorAll("button")].find(
        (one) =>
          one.textContent!.trim() === name ||
          one.getAttribute("aria-label") === name,
      )!;
    const press = async (name: string) => {
      button(name).click();
      await settle();
    };
    const picked = () =>
      [...page.querySelectorAll("app-choice-row [aria-pressed=true]")].map(
        (one) => one.textContent!.trim(),
      );
    return { page, go, button, press, picked };
  };
  const invents = () => board.hand.jobs.filter(({ type }) => type === "invent");
  const wishes = () =>
    invents().map((job) => (job as Extract<Job, { type: "invent" }>).wish);

  it("en tire une dès l'ouverture, et attend qu'elle soit là", async () => {
    const { page, button, picked } = await show();
    expect(invents()).toHaveLength(1);
    expect(picked()).toHaveLength(3);
    expect(page.querySelector("[role=status]")!.textContent).toContain(
      "se prépare",
    );
    for (const name of ["Modifier", "Jouer"]) {
      expect(button(name).disabled).toBe(true);
    }
    expect(button("Relancer").disabled).toBe(false);
    await finish();
    expect(board.shown).toHaveLength(1);
    expect(page.querySelector("[role=status]")).toBeNull();
    for (const name of ["Modifier", "Jouer"]) {
      expect(button(name).disabled).toBe(false);
    }
    expect(page.querySelector("h1")!.textContent).toContain(
      board.shown[0]!.plan.name,
    );
    // (toute la carte est sous les yeux)
    expect(orbit.bounds).toEqual(board.shown[0]!.plan.ground);
    expect(await shelf.all()).toEqual([]);
  });

  it("en tire une autre à chaque choix changé, et à chaque « Relancer »", async () => {
    const { press, picked } = await show();
    await finish();
    // (le premier vœu est tiré au hasard : on choisit toujours autre chose)
    const [shape, soil, extent] = picked();
    const other = [
      ...[shape === "Vallée" ? "Duel" : "Vallée"],
      ...[soil === "Terre rouge" ? "Sable" : "Terre rouge"],
      ...[extent === "80 m" ? "20 m" : "80 m"],
    ];
    for (const name of other) {
      await press(name);
      await finish();
    }
    expect(picked()).toEqual(other);
    const last = {
      shape: shape === "Vallée" ? "duel" : "valley",
      soil: soil === "Terre rouge" ? "town" : "planet",
      extent: extent === "80 m" ? 20 : 80,
    };
    expect(wishes().at(-1)).toEqual(last);
    await press("Relancer");
    await finish();
    expect(wishes().at(-1)).toEqual(last);
    expect(board.shown).toHaveLength(5);
    const seeds = invents().map((job) => job.type === "invent" && job.seed);
    expect(new Set(seeds).size).toBe(5);
    // (déjà choisi : rien à refaire)
    await press(other[0]!);
    expect(invents()).toHaveLength(5);
    expect(await shelf.all()).toEqual([]);
  });

  it("nomme les sols comme l'éditeur", async () => {
    const { page } = await show();
    const names = (row: string) =>
      [...page.querySelectorAll(`[aria-label='${row}'] button`)].map((one) =>
        one.textContent!.trim(),
      );
    expect(names("Forme")).toEqual([
      ...["Duel", "Arène", "Rue", "Bâtiment", "Vallée"],
    ]);
    expect(names("Sol")).toEqual([
      ...[
        "Sable",
        "Neige",
        "Béton",
        "Bitume",
        "Terre rouge",
        "Mousse",
        "Asphalte",
      ],
    ]);
    expect(names("Taille")).toEqual(["20 m", "40 m", "60 m", "80 m"]);
  });

  it("ne montre que la dernière de dix relances", async () => {
    const { button, press } = await show();
    for (let k = 0; k < 10; k++) {
      button("Relancer").click();
    }
    await settle();
    // (celle de l'ouverture tournait déjà)
    await finish();
    expect(board.shown).toHaveLength(0);
    expect(button("Jouer").disabled).toBe(true);
    await finish();
    expect(board.shown).toHaveLength(1);
    const [first, last] = invents() as Extract<Job, { type: "invent" }>[];
    expect(invents()).toHaveLength(2);
    expect(last!.seed).not.toBe(first!.seed);
    expect(board.shown[0]!.plan).toEqual(small(last!.wish, last!.seed));
    // (relancé pendant que la maquette se fait : elle ne se montre pas)
    await press("Relancer");
    board.hand.toil();
    await settle();
    expect(board.hand.jobs.at(-1)!.type).toBe("model");
    await press("Relancer");
    board.hand.toil();
    await settle();
    expect(board.shown).toHaveLength(1);
    await finish();
    expect(board.shown).toHaveLength(2);
    expect(button("Jouer").disabled).toBe(false);
  });

  it("dit que l'ouvrier a échoué, et laisse relancer", async () => {
    const { page, button, press } = await show();
    board.hand.onerror!({ message: "Aucune place" });
    await settle();
    expect(page.querySelector("[role=alert]")!.textContent).toContain(
      "Relancez",
    );
    expect(button("Jouer").disabled).toBe(true);
    await press("Relancer");
    expect(page.querySelector("[role=alert]")).toBeNull();
    await finish();
    expect(button("Jouer").disabled).toBe(false);
  });

  it("rouvre la maquette si elle n'a pas pu s'ouvrir", async () => {
    open.mockRejectedValueOnce(new Error("Pas de carte graphique"));
    const { page, press } = await show();
    expect(page.querySelector("[role=alert]")).not.toBeNull();
    await press("Relancer");
    await finish();
    expect(open).toHaveBeenCalledTimes(2);
    expect(board.shown).toHaveLength(1);
  });

  it("range la carte en l'ouvrant dans l'éditeur, une seule fois", async () => {
    const { button, go } = await show();
    await finish();
    button("Modifier").click();
    button("Modifier").click();
    await settle();
    const maps = await shelf.all();
    expect(maps).toHaveLength(1);
    const { plan } = board.shown[0]!;
    expect(maps[0]).toMatchObject({ name: plan.name, before: null });
    expect(maps[0]!.plan).toEqual(plan);
    expect(maps[0]!.photo).toMatch(/^data:image/);
    expect(maps[0]!.origin).toBeUndefined();
    expect(go).toHaveBeenCalledTimes(1);
    expect(go).toHaveBeenLastCalledWith(["/editeur"], {
      ...{ queryParams: { id: maps[0]!.id }, replaceUrl: true },
    });
  });

  it("y joue, puis on y revient par l'éditeur", async () => {
    const { press, go } = await show();
    await finish();
    await press("Jouer");
    const [map] = await shelf.all();
    expect(go).toHaveBeenLastCalledWith(["/jeu"], {
      queryParams: { carte: map!.id, retour: "editeur" },
      replaceUrl: true,
    });
  });

  it("dit que l'appareil refuse de la garder, et y va quand même", async () => {
    vi.spyOn(shelf, "put").mockResolvedValue(false);
    const { page, press, go } = await show();
    await finish();
    await press("Jouer");
    expect(go).not.toHaveBeenCalled();
    expect(page.querySelector("[role=alertdialog]")).not.toBeNull();
    await press("Compris");
    expect(go.mock.lastCall![0]).toEqual(["/jeu"]);
  });

  it("tourne au bouton, au clavier et au doigt", async () => {
    const { page, press } = await show();
    await finish();
    const { yaw } = orbit.state;
    await press("Tourner la vue");
    expect(orbit.state.yaw).toBeCloseTo(yaw + Math.PI / 2);
    const key = (name: string) =>
      document.dispatchEvent(
        new KeyboardEvent("keydown", { key: name, bubbles: true }),
      );
    const before = orbit.state.yaw;
    key("e");
    expect(orbit.state.yaw).toBeGreaterThan(before);
    const { far } = orbit.state;
    key("+");
    expect(orbit.state.far).toBeLessThan(far);
    const turned = orbit.state.yaw;
    const canvas = page.querySelector("canvas")!;
    for (const [type, offsetX] of [
      ...([
        ["pointerdown", 100],
        ["pointermove", 200],
        ["pointerup", 200],
      ] as const),
    ]) {
      canvas.dispatchEvent(
        Object.assign(new Event(type), {
          ...{ pointerId: 1, pointerType: "touch", button: 0 },
          ...{ offsetX, offsetY: 100 },
        }),
      );
    }
    expect(orbit.state.yaw).toBeLessThan(turned);
    // (on la fait tourner sur place)
    expect(orbit.state.x).toBeCloseTo(orbit.bounds.x + orbit.bounds.w / 2);
  });

  it("montre les toits, sans en tirer une autre", async () => {
    const { button, press } = await show();
    expect(button("Montrer les toits").disabled).toBe(true);
    await finish();
    await press("Montrer les toits");
    board.hand.toil();
    await settle();
    expect(board.shown.map(({ shown }) => shown.roofs)).toEqual([false, true]);
    expect(invents()).toHaveLength(1);
    // (la photo, elle, se prend sans les toits)
    button("Modifier").click();
    await settle();
    board.hand.toil();
    await settle();
    expect(board.shown.at(-1)!.shown.roofs).toBe(false);
    expect(await shelf.all()).toHaveLength(1);
  });

  it("rend la maquette en partant, même ouverte trop tard", async () => {
    await show();
    fixture.destroy();
    await new Promise((done) => setTimeout(done));
    expect(board.dispose).toHaveBeenCalledTimes(1);
    let give = (): void => undefined;
    const late = new FakeBoard();
    open.mockImplementationOnce(async () => {
      await new Promise<void>((done) => (give = done));
      return late;
    });
    await show();
    fixture.destroy();
    give();
    await new Promise((done) => setTimeout(done));
    expect(late.dispose).toHaveBeenCalledTimes(1);
    expect(late.hand.jobs).toHaveLength(0);
  });

  it("se conduit à la manette : le stick droit tourne la vue, B revient", async () => {
    const { go } = await show();
    await finish();
    const { yaw } = orbit.state;
    const buttons = Array.from({ length: 17 }, () => ({
      ...{ pressed: false, value: 0 },
    }));
    const pad = { connected: true, axes: [0, 0, 1, 0], buttons };
    vi.stubGlobal("navigator", {
      ...{ getGamepads: () => [pad], vibrate: () => true },
    });
    await new Promise((done) => setTimeout(done, 80));
    expect(orbit.state.yaw).toBeGreaterThan(yaw);
    pad.axes = [0, 0, 0, 0];
    buttons[PAD.b] = { pressed: true, value: 1 };
    await new Promise((done) => setTimeout(done, 80));
    expect(go.mock.lastCall![0]).toEqual(["/cartes/nouvelle"]);
  });
});
