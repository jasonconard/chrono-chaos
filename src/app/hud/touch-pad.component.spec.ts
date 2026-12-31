import { TestBed } from "@angular/core/testing";
import { TouchPadComponent } from "./touch-pad.component";

describe("les boutons tactiles", () => {
  const show = async (inputs: Record<string, unknown> = {}) => {
    const fixture = TestBed.createComponent(TouchPadComponent);
    for (const [name, value] of Object.entries(inputs)) {
      fixture.componentRef.setInput(name, value);
    }
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const button = (role: string) =>
      root.querySelector<HTMLElement>(`[data-touch=${role}]`);
    return { pad: fixture.componentInstance, button };
  };

  it("montre l'accroupi, et propose de se relever", async () => {
    const standing = await show();
    expect(standing.button("crouch")!.textContent).toContain("Baissé");
    expect(standing.button("crouch")!.classList).not.toContain("active");
    const low = await show({ stance: "crouch" });
    expect(low.button("crouch")!.textContent).toContain("Debout");
    expect(low.button("crouch")!.classList).toContain("active");
  });

  it("ne montre « Couvert » que près d'un abri, ou à couvert", async () => {
    const hidden = async (inputs: Record<string, unknown>) =>
      (await show(inputs)).button("cover")!.classList.contains("none");
    expect(await hidden({})).toBe(true);
    expect(await hidden({ shelter: true })).toBe(false);
    expect(await hidden({ stance: "cover" })).toBe(false);
  });

  it("ne propose la porte que lorsqu'elle est à portée", async () => {
    expect((await show()).button("use")).toBeNull();
    const near = await show({ door: "Fermer" });
    expect(near.button("use")!.textContent).toContain("Fermer");
    const gun = await show({ door: "Tourelle" });
    expect(gun.button("use")!.textContent).toContain("Tourelle");
  });

  it("derrière une caméra, le bouton d'arme passe à la suivante", async () => {
    expect((await show()).button("swap")).toBeNull();
    const next = (await show({ camera: { at: 1, of: 2 } })).button("swap")!;
    expect(next.textContent!.trim()).toBe("Suivante");
    expect(next.getAttribute("aria-label")).toBe("Caméra suivante");
    // (il n'y en a pas d'autre)
    const alone = await show({ camera: { at: 1, of: 1 } });
    expect(alone.button("swap")).toBeNull();
  });

  it("n'a pas de rechargement avec une arme blanche", async () => {
    expect((await show()).button("reload")).not.toBeNull();
    expect((await show({ melee: true })).button("reload")).toBeNull();
  });

  it("garde l'appui visible un instant, même très bref", async () => {
    const { pad, button } = await show();
    vi.useFakeTimers();
    try {
      const { classList } = button("jump")!;
      pad.press("jump", true);
      pad.press("jump", false);
      expect(classList).toContain("pressed");
      vi.advanceTimersByTime(300);
      expect(classList).not.toContain("pressed");
      // (un nouvel appui n'est pas éteint par la fin du précédent)
      pad.press("jump", true);
      pad.press("jump", false);
      pad.press("jump", true);
      vi.advanceTimersByTime(300);
      expect(classList).toContain("pressed");
    } finally {
      vi.useRealTimers();
    }
  });

  it("en infiltration, on lance des canettes et l'on assomme", async () => {
    const full = (await show({ cans: 2 })).button("fire")!;
    expect(full.textContent).toContain("Lancer");
    expect(full.classList).not.toContain("empty");
    const none = (await show({ cans: 0 })).button("fire")!;
    expect(none.classList).toContain("empty");
    const near = (await show({ door: "Assommer" })).button("use")!;
    expect(near.textContent).toContain("Assommer");
    expect(near.classList).toContain("strike");
  });
});
