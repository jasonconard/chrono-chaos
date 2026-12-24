import { hasMusic } from "./menu-music";

describe("la musique des menus", () => {
  it("accompagne tous les menus, et se tait en partie", () => {
    for (const url of ["/", "/arcade?etape=regles", "/reglages", "/en-ligne"]) {
      expect(hasMusic(url)).toBe(true);
    }
    for (const url of ["/jeu", "/jeu?mode=cibles", "/troupe"]) {
      expect(hasMusic(url)).toBe(false);
    }
  });
});
