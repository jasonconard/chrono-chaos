import { TestBed } from "@angular/core/testing";
import { loadLoadout } from "../../game/loadout";
import { FIRST_RULES, type MatchRules } from "../../game/match-rules";
import { loadSettings } from "../../game/settings";
import { RulesStepComponent } from "./rules-step.component";

describe("les règles de la partie", () => {
  it("éteint le radar sans toucher aux soins", async () => {
    const fixture = TestBed.createComponent(RulesStepComponent);
    fixture.componentRef.setInput("rules", FIRST_RULES);
    fixture.componentRef.setInput("settings", loadSettings());
    fixture.componentRef.setInput("loadout", loadLoadout());
    fixture.componentRef.setInput("creations", []);
    const got: MatchRules[] = [];
    fixture.componentInstance.ruled.subscribe((rules) => {
      got.push(rules);
      fixture.componentRef.setInput("rules", rules);
    });
    await fixture.whenStable();
    const buttons: HTMLButtonElement[] = [
      ...fixture.nativeElement.querySelectorAll("[aria-label=Avec] button"),
    ];
    const lit = () => buttons.map((b) => b.getAttribute("aria-pressed"));
    expect(buttons.map((b) => b.textContent!.trim())).toEqual([
      "Soins",
      "Bonus",
      "Radar",
    ]);
    expect(lit()).toEqual(["true", "true", "true"]);
    buttons[2]!.click();
    await fixture.whenStable();
    expect(got.at(-1)).toMatchObject({ radar: false, kits: true });
    expect(lit()).toEqual(["true", "true", "false"]);
  });
});
