import { waveLine } from "./horde-news";

describe("l'annonce d'une vague", () => {
  const wave = { type: "wave", wave: 5, line: "La crypte s'ouvre" } as const;

  it("dit par où elle vient", () => {
    expect(waveLine({ ...wave, perks: [] })).toBe(
      "Vague 5 · La crypte s'ouvre !",
    );
  });

  it("prévient d'un nouvel atout", () => {
    expect(waveLine({ ...wave, perks: ["acid"] })).toBe(
      "Vague 5 · La crypte s'ouvre ! · Ils crachent de l'acide !",
    );
  });
});
