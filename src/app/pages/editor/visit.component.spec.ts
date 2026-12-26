import { Component, input, output } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import type { Blueprint, Hall } from "../../craft/blueprint";
import { buildRoom, shiftOf } from "../../craft/build-room";
import { Lattice } from "../../craft/lattice";
import { Sight } from "../../craft/sight";
import { MemoryShelf, SHELF } from "../../game/map-shelf";
import type { VisitOptions, Visitor, Wish } from "../../game/visit";
import type { Pose } from "../../game/walker";
import { type Free, PlayComponent } from "../play/play.component";
import { DecorState } from "./decor-state";
import { EditorState } from "./editor-state";
import { EraState } from "./era-state";
import { VisitComponent } from "./visit.component";
import { VISITS } from "./visits";

const wall = "wall" as const;
const room: Hall = {
  ...{ x: 4, z: 4, w: 16, d: 12, dress: "saloon" },
  walls: { n: wall, s: wall, e: wall, w: wall },
};
const table = { piece: "table-jeu", x: 12, z: 10 };
const PLAN: Blueprint = {
  ...{ version: 1, name: "Le Bar", spawns: [], arms: [], halls: [room] },
  ...{ ground: { x: 0, z: 0, w: 40, d: 40 }, things: [table] },
};
const HERE: Pose = { x: 1, y: 0, z: 2, yaw: 0.5, pitch: 0 };

/** Une visite qui ne dessine rien */
class FakeVisitor implements Visitor {
  readonly wishes: Wish[] = [];
  roam = vi.fn();
  dispose = vi.fn();
  photo = vi.fn(async () => "data:image/webp;base64,AAAA");
  baked = vi.fn(async () => null);
  constructor(readonly options: VisitOptions) {}
  show(wish: Wish) {
    this.wishes.push(wish);
  }
  pose() {
    return HERE;
  }
  /** Regarde de ce point vers celui-là, en mètres sur la grille */
  look(
    from: readonly [number, number, number],
    to: readonly [number, number, number],
  ) {
    const lattice = new Lattice((this.wishes.at(-1) ?? this.options.wish).seen);
    const { blocks } = buildRoom(lattice.plan, lattice);
    const [dx, dz] = shiftOf(lattice);
    const way = to.map((v, k) => v - from[k]!);
    const long = Math.hypot(...way);
    this.options.onGaze(new Sight(lattice, blocks), {
      ...{ x: from[0] + dx, y: from[1], z: from[2] + dz },
      ...{ dx: way[0]! / long, dy: way[1]! / long, dz: way[2]! / long },
    });
  }
}

@Component({ selector: "app-play", template: "" })
class FakePlay {
  readonly free = input<Free | null>(null);
  readonly quitted = output<void>();
  pose = () => ({ ...HERE, x: 9 });
}

describe("l'écran de visite", () => {
  let visitors: FakeVisitor[];
  let grounded = true;
  const show = async (touch = true, floor = true) => {
    grounded = floor;
    visitors = [];
    const shelf = new MemoryShelf();
    await shelf.put({
      ...{ id: "a", name: "Le Bar", plan: PLAN, photo: "", touched: 1 },
      before: null,
    });
    vi.stubGlobal("matchMedia", () => ({ matches: touch }));
    TestBed.configureTestingModule({
      providers: [
        ...[
          EditorState,
          EraState,
          DecorState,
          { provide: SHELF, useValue: shelf },
        ],
        {
          provide: VISITS,
          useValue: {
            start: async (options: VisitOptions) => {
              if (!grounded) {
                return null;
              }
              visitors.push(new FakeVisitor(options));
              return visitors.at(-1)!;
            },
          },
        },
      ],
    }).overrideComponent(VisitComponent, {
      remove: { imports: [PlayComponent] },
      add: { imports: [FakePlay] },
    });
    const state = TestBed.inject(EditorState);
    await state.open("a");
    const fixture = TestBed.createComponent(VisitComponent);
    fixture.componentRef.setInput("id", "a");
    fixture.componentRef.setInput("from", { x: 12, z: 14, level: 0, yaw: 0 });
    document.body.appendChild(fixture.nativeElement);
    const settle = async () => {
      await fixture.whenStable();
      await new Promise((done) => setTimeout(done));
      await fixture.whenStable();
    };
    await settle();
    const page = fixture.nativeElement as HTMLElement;
    const names = () =>
      [...page.querySelectorAll(".actions button")].map((one) =>
        one.firstElementChild!.nextSibling!.textContent!.trim(),
      );
    const press = async (name: string) => {
      [...page.querySelectorAll("button")]
        .find(
          (one) =>
            one.textContent!.trim().startsWith(name) ||
            one.getAttribute("aria-label") === name,
        )!
        .click();
      await settle();
    };
    const look = async (...way: Parameters<FakeVisitor["look"]>) => {
      visitors.at(-1)!.look(...way);
      await settle();
    };
    const things = () => state.plan().things ?? [];
    return { fixture, page, press, look, names, settle, state, shelf, things };
  };
  afterEach(() => vi.unstubAllGlobals());

  it("n'offre que « Ajouter » quand rien n'est visé", async () => {
    const { look, names, page } = await show();
    expect(names()).toEqual(["Ajouter"]);
    await look([12, 1.6, 14], [12, 0.7, 10]);
    expect(page.querySelector(".what")!.textContent).toContain("Visé, à");
    expect(names()).toEqual([
      ...["Déplacer", "Tourner", "Remplacer"],
      ...["Copier", "Supprimer", "Ajouter"],
    ]);
  });

  it("prend, promène et pose, et la visite le montre à part", async () => {
    const { press, look, names, things } = await show();
    await look([12, 1.6, 14], [12, 0.7, 10]);
    await press("Déplacer");
    expect(names()).toEqual(["Tourner", "Aimant", "Annuler", "Poser"]);
    const wish = visitors[0]!.wishes.at(-1)!;
    expect(wish.seen.things).toEqual([]);
    expect(wish.held).toMatchObject([{ piece: "table-jeu" }]);
    expect(wish.saved.things).toEqual([table]);
    await look([12, 1.6, 14], [8, 0, 13]);
    await press("Poser");
    expect(things()[0]!.x).toBeLessThan(10);
    await press("Défaire");
    expect(things()).toEqual([table]);
  });

  it("choisit dans la bande, sans marcher pendant ce temps", async () => {
    const { page, press, look, settle, things } = await show();
    await look([12, 1.6, 14], [8, 0, 12]);
    await press("Ajouter");
    expect(visitors[0]!.roam).toHaveBeenLastCalledWith(false);
    expect(page.querySelector(".band")).not.toBeNull();
    await press("Fermer");
    expect(visitors[0]!.roam).toHaveBeenLastCalledWith(true);
    await press("Ajouter");
    await press("Meubles");
    page.querySelector<HTMLElement>(".goods button:not(.now)")!.click();
    await settle();
    expect(page.querySelector(".band")).toBeNull();
    await press("Poser");
    expect(things()).toHaveLength(2);
  });

  it("obéit aux touches et à la manette, écrites sur les boutons", async () => {
    const { page, look, settle, things } = await show(false);
    const { options } = visitors[0]!;
    options.onDevice("keyboard", false);
    await settle();
    expect(page.textContent).toContain("Cliquez pour viser");
    // (en arrivant, aucun bouton n'est choisi)
    expect(page.contains(document.activeElement)).toBe(false);
    options.onDevice("keyboard", true);
    await look([12, 1.6, 14], [12, 0.7, 10]);
    expect(page.querySelector(".actions")!.textContent).toContain("Suppr");
    const key = async (name: string) => {
      const event = { key: name, code: name, bubbles: true };
      document.dispatchEvent(new KeyboardEvent("keydown", event));
      await settle();
    };
    await key("Delete");
    expect(things()).toEqual([]);
    options.onOrder("undo");
    expect(things()).toHaveLength(1);
    // Dans la bande, on arrive sur un objet, pas sur la croix
    options.onOrder("add");
    await settle();
    expect(document.activeElement!.closest(".goods")).not.toBeNull();
    await key("Escape");
    // Les boutons du haut prennent la main, puis la rendent
    options.onOrder("menu");
    await settle();
    expect(visitors[0]!.roam).toHaveBeenLastCalledWith(false);
    expect(document.activeElement!.textContent).toContain("Au plan");
    await key("Delete");
    expect(things()).toHaveLength(1);
    await key("Escape");
    expect(visitors[0]!.roam).toHaveBeenLastCalledWith(true);
  });

  it("prend une photo qui devient la vignette", async () => {
    const { press, shelf } = await show();
    await press("Photographier");
    expect(await shelf.find("a")).toMatchObject({
      ...{ photo: "data:image/webp;base64,AAAA", posed: true },
    });
  });

  it("invite cinq bots là où l'on est, puis y revient seul", async () => {
    const { fixture, page, press, look } = await show();
    await look([12, 1.6, 14], [12, 0.7, 10]);
    await press("Déplacer");
    await press("Avec 5 bots");
    expect(visitors[0]!.dispose).toHaveBeenCalled();
    const play = fixture.debugElement.query(
      (one) => one.componentInstance instanceof FakePlay,
    ).componentInstance as FakePlay;
    expect(play.free()!.pose).toEqual(HERE);
    // (la table est retournée à sa place, et la carte a de quoi se battre)
    expect(play.free()!.craft.plan.things).toHaveLength(1);
    expect(play.free()!.craft.plan.spawns.length).toBeGreaterThan(5);
    expect(page.querySelector(".actions")).toBeNull();
    await press("Seul");
    expect(visitors).toHaveLength(2);
    expect(visitors[1]!.options.from).toEqual({ pose: { ...HERE, x: 9 } });
  });

  it("remonte aussitôt, et dit pourquoi, quand il n'y a aucun sol", async () => {
    const { page, state } = await show(true, false);
    expect(visitors).toHaveLength(0);
    expect(page.querySelector(".actions")).toBeNull();
    expect(state.notice()).toContain("aucun sol");
  });

  it("remonte sans rien garder en main", async () => {
    const { fixture, press, look, state, things } = await show();
    const left = vi.fn();
    fixture.componentInstance.left.subscribe(left);
    await look([12, 1.6, 14], [12, 0.7, 10]);
    await press("Déplacer");
    await press("Au plan");
    expect(left).toHaveBeenCalled();
    fixture.destroy();
    expect(visitors[0]!.dispose).toHaveBeenCalled();
    expect(state.picked()).toBeNull();
    expect(things()).toEqual([table]);
  });
});
