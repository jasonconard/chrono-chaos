import { TestBed } from "@angular/core/testing";
import { Router, provideRouter } from "@angular/router";
import { Component } from "@angular/core";
import { chooseTune } from "../game/tune-choice";
import { MenuMusic, hasMusic } from "./menu-music";

@Component({ template: "" })
class BlankComponent {}

describe("la musique des menus", () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  it("accompagne tous les menus, et se tait en partie", () => {
    for (const url of ["/", "/arcade?etape=regles", "/reglages", "/en-ligne"]) {
      expect(hasMusic(url)).toBe(true);
    }
    for (const url of [
      "/jeu",
      "/jeu?mode=cibles",
      "/casque?partie=town",
      "/troupe",
    ]) {
      expect(hasMusic(url)).toBe(false);
    }
  });

  const start = () => {
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: "**", component: BlankComponent }])],
    });
    const music = TestBed.inject(MenuMusic);
    document.body.click();
    return music;
  };

  it("commence par « Chrono Chaos », sans fin tant qu'on n'ouvre pas le lecteur", () => {
    const music = start();
    expect(music.tune().title).toBe("Chrono Chaos");
    expect(music.playing()).toBe(true);
    expect(music.endless()).toBe(true);
    music.listen();
    expect(music.endless()).toBe(false);
    music.repeat();
    expect(music.endless()).toBe(true);
  });

  it("joue le morceau choisi, et repart si l'on était en pause", () => {
    const music = start();
    music.toggle();
    expect(music.playing()).toBe(false);
    music.choose("mirage");
    expect(music.tune().title).toBe("Mirage");
    expect(music.playing()).toBe(true);
    music.step(-1);
    expect(music.tune().title).toBe("Bourbon");
  });

  it("garde le morceau d'un menu à l'autre, et l'oublie après une partie", async () => {
    const music = start();
    const router = TestBed.inject(Router);
    music.listen();
    music.choose("mirage");
    music.toggle();
    await router.navigateByUrl("/reglages");
    expect(music.tune().title).toBe("Mirage");
    expect(music.playing()).toBe(false);
    await router.navigateByUrl("/jeu");
    expect(music.tune().title).toBe("Chrono Chaos");
    expect(music.playing()).toBe(true);
    expect(music.endless()).toBe(true);
    await router.navigateByUrl("/");
    chooseTune("menus", "bourbon");
    await router.navigateByUrl("/jeu");
    expect(music.tune().title).toBe("Bourbon");
  });
});
