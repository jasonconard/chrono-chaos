import { DOCUMENT, Injectable, computed, inject, signal } from "@angular/core";
import { NavigationStart, Router } from "@angular/router";
import { Music } from "../audio/music";
import { type TuneId, besideTune, tuneFile, tuneOfId } from "../audio/tunes";
import { loadSettings } from "../game/settings";
import { chosenTune } from "../game/tune-choice";
import { nativeFeel } from "./native-feel";

/** Les pages sans musique : le jeu, à l'écran ou au casque, et l'écoute des voix */
const QUIET = /^\/(jeu|casque|troupe)\b/;

export const hasMusic = (url: string): boolean => !QUIET.test(url);

/**
 * La musique des menus : elle passe d'un écran à l'autre, et s'efface en partie. Le
 * lecteur (pages/music) choisit ici ce qu'elle joue ; après une partie, celle des menus
 * revient.
 */
@Injectable({ providedIn: "root" })
export class MenuMusic {
  private readonly id = signal<TuneId>(chosenTune("menus"));
  readonly tune = computed(() => tuneOfId(this.id()));
  private readonly paused = signal(false);
  /** Un navigateur attend un appui ; l'app Android joue tout de suite */
  private readonly allowed = signal(nativeFeel() !== null);
  readonly playing = computed(() => this.allowed() && !this.paused());
  /** Le lecteur s'est ouvert : à la fin d'un morceau, le suivant */
  private readonly listening = signal(false);
  private readonly repeated = signal(false);
  /** Le morceau tourne sans fin */
  readonly endless = computed(() => !this.listening() || this.repeated());
  private readonly music = new Music(tuneFile(this.id()));
  private readonly page = inject(DOCUMENT);
  private url = "/";
  /** Les menus du casque : la page du jeu, mais pas encore une partie */
  private worn = false;

  constructor() {
    const { page } = this;
    const router = inject(Router);
    this.url = router.url;
    router.events.subscribe((event) => {
      if (event instanceof NavigationStart) {
        this.url = event.url;
        this.refresh();
        if (!hasMusic(this.url)) {
          this.reset();
        }
      }
    });
    this.music.ended = () => this.step(1);
    // (après le bouton ou la jauge : un volume changé compte déjà)
    for (const type of ["click", "keyup", "input", "visibilitychange"]) {
      page.addEventListener(type, () => {
        if (type !== "visibilitychange") {
          this.allowed.set(true);
        }
        this.refresh();
      });
    }
  }

  listen(): void {
    this.listening.set(true);
    this.music.loop(this.endless());
  }

  choose(id: TuneId): void {
    this.id.set(id);
    this.music.tune(tuneFile(id));
    this.pause(false);
  }

  step(by: 1 | -1): void {
    this.choose(besideTune(this.id(), by));
  }

  toggle(): void {
    this.pause(this.playing());
  }

  repeat(): void {
    this.repeated.update((on) => !on);
    this.music.loop(this.endless());
  }

  /** Où en est le morceau (s) */
  at(): number {
    return this.music.at();
  }

  seek(to: number): void {
    this.music.seek(to);
  }

  /** Prend en compte un volume changé, sans attendre l'appui suivant */
  refresh(): void {
    this.music.level(loadSettings());
    // (dans le casque, la page se croit parfois cachée)
    const heard = this.worn || (hasMusic(this.url) && !this.page.hidden);
    this.music.play(this.allowed() && heard);
  }

  /** Au casque : les menus s'ouvrent, ou une partie commence */
  wear(on: boolean): void {
    this.worn = on;
    this.refresh();
  }

  pause(on: boolean): void {
    this.paused.set(on);
    this.music.hold(on);
  }

  private reset(): void {
    this.listening.set(false);
    this.music.loop(this.endless());
    this.choose(chosenTune("menus"));
  }
}
