import { TestBed } from "@angular/core/testing";
import type { HudState } from "../game/hud-state";
import { WeaponHudComponent } from "./weapon-hud.component";

describe("le haut de l'écran", () => {
  const show = async (state: Partial<HudState>) => {
    const fixture = TestBed.createComponent(WeaponHudComponent);
    fixture.componentRef.setInput("hud", {
      ...{ mode: "solo", goal: 10, score: 3, place: 1, rival: "Rosa" },
      ...{ rivalScore: 2, left: 134, played: 40, alive: false, peril: 0 },
      ...{ ammo: 6, magazine: 6, device: "touch", weapon: "revolver" },
      ...state,
    });
    await fixture.whenStable();
    const page = fixture.nativeElement as HTMLElement;
    const text = (at: string) =>
      page.querySelector(at)?.textContent?.replace(/\s+/g, " ").trim();
    return { page, text };
  };

  it("montre le score, l'objectif et le temps", async () => {
    const { text } = await show({});
    expect(text(".score")).toBe("n° 1 3 / 10");
    expect(text(".clock")).toBe("2:14");
  });

  it("compte les talismans qu'on porte", async () => {
    const { page } = await show({ alive: true, charms: 2 });
    const plate = page.querySelector(".charms")!;
    expect(plate.getAttribute("aria-label")).toBe("2 talismans");
    expect(plate.querySelectorAll("app-icon")).toHaveLength(2);
    const none = await show({ alive: true, charms: 0 });
    expect(none.page.querySelector(".charms")).toBeNull();
  });

  it("raconte les coups, les prénoms à la couleur de leur camp", async () => {
    const parts = [
      { text: "Rosa", side: "them" },
      { text: " a transformé " },
      { text: "Goro", side: "us" },
      { text: " en gruyère" },
    ] as const;
    const line = "Rosa a transformé Goro en gruyère";
    const { page, text } = await show({
      line: { id: 1, parts },
      notice: { id: 2, text: line, parts },
    });
    for (const at of [".line", ".notice"]) {
      expect(text(at)).toBe(line);
      expect(text(`${at} .us`)).toBe("Goro");
      expect(text(`${at} .them`)).toBe("Rosa");
      expect(page.querySelectorAll(`${at} .name`)).toHaveLength(2);
    }
    expect(page.querySelectorAll(".line")).toHaveLength(1);
    expect(page.querySelector(".notice.long")).toBeNull();
    const long = {
      id: 3,
      text: "Vous avez réduit Hortense Croquetout en cendres !",
    };
    const wide = await show({
      notice: { ...long, text: `${long.text} Hors jeu` },
    });
    expect(wide.page.querySelector(".notice.long")).not.toBeNull();
    expect((await show({ line: null })).page.querySelector(".line")).toBeNull();
  });

  it("agrandit une grosse annonce, si elle est courte", async () => {
    const big = { id: 1, text: "Encore 3 victimes !", big: true };
    expect((await show({ notice: big })).text(".big.huge")).toBe(big.text);
    const text = "Vague 12 · Les morts courent ! · Il fait nuit !";
    const wave = await show({ notice: { ...big, text } });
    expect(wave.text(".big:not(.huge)")).toBe(text);
  });

  it("met un nom long sur deux lignes, un court sur une", async () => {
    const long = async (rival: string) => {
      const { page } = await show({ rival });
      const name = page.querySelector(".rival small")!.classList;
      // (et la barre s'élargit)
      const wide = page.querySelector(".top")!.classList.contains("wide");
      return [name.contains("long"), wide];
    };
    expect(await long("Hortense Croquetout")).toEqual([true, true]);
    expect(await long("Sigrun")).toEqual([false, false]);
  });

  it("montre mon chrono en compte à rebours, et s'alarme sous dix secondes", async () => {
    const calm = await show({ mode: "countdown", goal: 100, left: 11 });
    expect(calm.text(".score")).toBe("3 victimes");
    expect(calm.page.querySelector(".top")!.classList).not.toContain("wide");
    expect(calm.page.querySelector(".dire")).toBeNull();
    const late = await show({
      ...{ mode: "countdown", score: 1, left: 10 },
      ...{ rival: "debout", rivalScore: 4 },
    });
    expect(late.text(".score")).toBe("1 victime");
    expect(late.text(".rival")).toBe("4 debout");
    expect(late.text(".dire")).toBe("0:10");
  });

  it("rappelle la touche pour la porte, sauf au doigt", async () => {
    const near = { alive: true, door: "Ouvrir" } as const;
    expect((await show({ ...near, device: "keyboard" })).text(".tip")).toBe(
      "F Ouvrir",
    );
    expect((await show({ ...near, device: "gamepad" })).text(".tip")).toBe(
      "RB Ouvrir",
    );
    expect((await show(near)).text(".tip")).toBeUndefined();
  });

  it("montre la chaleur de la tourelle au lieu des balles", async () => {
    const seated = { alive: true, melee: true, door: "Quitter" } as const;
    const { page, text } = await show({ ...seated, heat: 40 });
    expect(text(".ammo .name")).toBe("Tourelle");
    const meter = page.querySelector(".heat")!;
    expect(meter.getAttribute("aria-valuenow")).toBe("40");
    expect(meter.classList).not.toContain("hot");
    expect(page.querySelector(".spare")).toBeNull();
    const cold = await show({ ...seated, heat: 0 });
    expect(cold.page.querySelector(".heat")).not.toBeNull();
    const stuck = await show({ ...seated, heat: 100 });
    expect(stuck.page.querySelector(".hot")).not.toBeNull();
    const free = await show({ alive: true, heat: null });
    expect(free.page.querySelector(".heat")).toBeNull();
  });

  it("derrière une caméra : sa chaleur, et la touche pour la suivante", async () => {
    const watching: Partial<HudState> = {
      ...({ alive: true, melee: true, door: "Quitter", heat: 30 } as const),
      ...({ device: "keyboard", camera: { at: 1, of: 2 } } as const),
    };
    const { page, text } = await show(watching);
    expect(text(".ammo .name")).toBe("Caméra");
    expect(page.querySelector(".heat")).not.toBeNull();
    expect(text(".other")).toBe("Caméra suivante molette");
    const alone = await show({ ...watching, camera: { at: 1, of: 1 } });
    expect(alone.page.querySelector(".other")).toBeNull();
    const touch = await show({ ...watching, device: "touch" });
    expect(touch.page.querySelector(".other")).toBeNull();
  });

  it("affiche les secondes gagnées ou perdues avec l'annonce", async () => {
    const won = await show({ notice: { id: 1, text: "Touché !", gain: 25 } });
    expect(won.text(".notice")).toBe("Touché ! +25 s");
    const lost = await show({ notice: { id: 2, text: "Aïe", gain: -10 } });
    expect(lost.text(".notice .loss")).toBe("−10 s");
    const plain = await show({ notice: { id: 3, text: "Rien" } });
    expect(plain.text(".notice")).toBe("Rien");
    expect(plain.page.querySelector(".held")).toBeNull();
    const alert = await show({
      notice: { id: 4, text: "Un piège !", held: true },
    });
    expect(alert.text(".notice.held")).toBe("Un piège !");
  });

  it("montre les trois zones, et à qui elles sont", async () => {
    const { page, text } = await show({
      ...{ mode: "zones", goal: 200, score: 40, rival: "Eux", rivalScore: 55 },
      zones: [
        { side: "us", taker: null, taken: 0 },
        { side: "them", taker: "us", taken: 0.5 },
        { side: null, taker: null, taken: 0 },
      ],
    });
    expect(text(".score")).toBe("Nous 40 / 200");
    const zones = [...page.querySelectorAll(".zone")];
    expect(zones.map((z) => z.getAttribute("aria-label"))).toEqual([
      "Zone A : à nous",
      "Zone B : à eux, on la prend",
      "Zone C : libre",
    ]);
  });

  it("compte les sains et les contaminés, et désarme les seconds", async () => {
    const { page, text } = await show({
      ...{ mode: "virus", score: 1, rival: "contaminés", rivalScore: 7 },
      ...{ quest: "Touchez les sains !", sick: true, alive: true, melee: true },
    });
    expect(text(".score")).toBe("1 sain");
    expect(text(".rival")).toBe("7 contaminés");
    expect(text(".quest")).toBe("Touchez les sains !");
    expect(text(".ammo")).toBe("Mains nues");
    expect(page.querySelector(".fever")).not.toBeNull();
  });

  it("en infiltration : la santé, les canettes, et la touche pour lancer", async () => {
    const stealth: HudState["stealth"] & object = {
      ...{ worry: "calm" as const, news: null, place: "Ruelle nord" },
      ...{ step: 0, steps: 5, cans: 1, room: 2, gun: null },
      hand: "fists",
    };
    const tips = (page: HTMLElement) =>
      [...page.querySelectorAll(".tip")].map((one) =>
        one.textContent!.replace(/\s+/g, " ").trim(),
      );
    const { page } = await show({
      ...{ alive: true, health: 80, device: "keyboard", stealth },
    });
    expect(page.querySelector(".top")).toBeNull();
    expect(page.querySelector(".ammo")).toBeNull();
    expect(tips(page)).toEqual(["Clic Frapper", "R Canette"]);
    const held = await show({
      ...{ alive: true, device: "gamepad", other: "fists" },
      stealth: { ...stealth, hand: "can" },
    });
    expect(held.page.querySelector(".other")).toBeNull();
    expect(tips(held.page)).toEqual(["RT Lancer", "X Ranger"]);
    expect(page.querySelectorAll(".state app-icon[name=can]")).toHaveLength(2);
    const none = await show({
      ...{ alive: true, device: "gamepad", stealth: { ...stealth, cans: 0 } },
    });
    expect(tips(none.page)).toEqual(["RT Frapper"]);
    // (le pistolet silencieux en main : ses balles, à côté des canettes)
    const armed = await show({
      ...{ alive: true, device: "keyboard", weapon: "silenced" },
      ...{ ammo: 2, magazine: 3, stealth: { ...stealth, gun: 2, hand: "gun" } },
    });
    expect(tips(armed.page)).toEqual(["Clic Tirer", "R Canette"]);
    expect(armed.page.querySelector(".cans")).not.toBeNull();
    expect(armed.page.querySelectorAll(".ammo > i")).toHaveLength(3);
  });
});
