import { TestBed } from "@angular/core/testing";
import type { HudState } from "../game/hud-state";
import type { StealthHud } from "../game/stealth-hud";
import { StealthHudComponent } from "./stealth-hud.component";

describe("les touches de l'infiltration", () => {
  const show = async (state: Partial<HudState>) => {
    const fixture = TestBed.createComponent(StealthHudComponent);
    const stealth: StealthHud = {
      ...{ worry: "calm", news: null, place: "Ruelle nord" },
      ...{ step: 0, steps: 5, cans: 1, room: 2, gun: null, hand: "fists" },
    };
    fixture.componentRef.setInput("stealth", stealth);
    fixture.componentRef.setInput("hud", {
      ...{ score: 1000, played: 0, device: "keyboard", alive: true },
      ...{ stance: "stand", walks: false },
      ...state,
    });
    await fixture.whenStable();
    const page = fixture.nativeElement as HTMLElement;
    return [...page.querySelectorAll(".keys p")].map((one) => ({
      text: one.textContent!.replace(/\s+/g, " ").trim(),
      on: one.classList.contains("on"),
    }));
  };

  it("rappelle au clavier comment marcher et se baisser", async () => {
    expect(await show({})).toEqual([
      { text: "X Marcher", on: false },
      { text: "C Se baisser (tenir)", on: false },
    ]);
  });

  it("dit ce qu'on fait déjà", async () => {
    expect(await show({ walks: true, stance: "crouch" })).toEqual([
      { text: "X Vous marchez : courir", on: true },
      { text: "C Se baisser (tenir)", on: true },
    ]);
  });

  it("se tait au doigt et à la manette", async () => {
    expect(await show({ device: "touch" })).toEqual([]);
    expect(await show({ device: "gamepad" })).toEqual([]);
  });
});
