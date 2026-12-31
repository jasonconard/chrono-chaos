import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from "@angular/core";
import { Router } from "@angular/router";
import { type Place, TUNES, homeTune, tuneOfId } from "../../audio/tunes";
import {
  changedTunes,
  chooseTune,
  chosenTune,
  forgetTunes,
} from "../../game/tune-choice";
import { clock } from "../../game/hud-state";
import {
  DEFAULTS,
  type Settings,
  loadSettings,
  saveSettings,
} from "../../game/settings";
import { BackdropComponent } from "../../shared/backdrop.component";
import { IconComponent } from "../../shared/icon.component";
import { MenuMusic } from "../../shared/menu-music";
import { PadMenuDirective } from "../../shared/pad-menu.directive";
import { MAPS } from "../../sim/maps";

/** Le temps affiché suit le morceau à ce rythme (ms) */
const TICK = 250;

const placeName = (place: Place): string =>
  place === "menus" ? "Menus" : MAPS[place].name;

const readChoices = () => ({
  tunes: TUNES.map(({ home }) => [home, chosenTune(home)] as const),
  changed: changedTunes(),
});

/** Le lecteur : tous les morceaux du jeu, et celui qui joue */
@Component({
  selector: "app-music",
  imports: [BackdropComponent, IconComponent, PadMenuDirective],
  templateUrl: "./music.component.html",
  styleUrls: ["../../shared/gauge.scss", "./music.component.scss"],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MusicComponent {
  protected readonly music = inject(MenuMusic);
  private readonly router = inject(Router);
  protected readonly tunes = TUNES.map((tune) => ({
    ...tune,
    place: placeName(tune.home),
  }));
  protected readonly now = computed(() => {
    const { id } = this.music.tune();
    return this.tunes.find((tune) => tune.id === id)!;
  });
  protected readonly clock = clock;
  protected readonly end = computed(() => Math.floor(this.now().length));
  protected readonly at = signal(this.music.at());
  protected readonly settings = signal(loadSettings());
  protected readonly muted = computed(
    () => !this.settings().music || !this.settings().volume,
  );

  /** On choisit où entendre le morceau en cours */
  protected readonly picking = signal(false);
  private readonly choices = signal(readChoices());
  protected readonly changed = computed(() => this.choices().changed);
  protected readonly places = computed(() =>
    this.choices().tunes.map(([id, tune]) => ({
      ...{ id, name: id === "menus" ? "Les menus" : placeName(id) },
      ...{ title: tuneOfId(tune).title, on: tune === this.now().id },
    })),
  );

  constructor() {
    this.music.listen();
    const timer = setInterval(() => this.follow(), TICK);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }

  protected back() {
    if (this.picking()) {
      this.picking.set(false);
      return;
    }
    void this.router.navigate(["/"]);
  }

  protected seek(event: Event) {
    this.music.seek((event.target as HTMLInputElement).valueAsNumber);
    this.follow();
  }

  protected loud(event: Event) {
    this.save({ music: (event.target as HTMLInputElement).valueAsNumber });
  }

  protected unmute() {
    const { music, volume } = this.settings();
    this.save({
      music: music || DEFAULTS.music,
      volume: volume || DEFAULTS.volume,
    });
    this.music.pause(false);
  }

  /** Déjà là : cet endroit retrouve sa musique d'origine */
  protected use(place: Place) {
    const { id } = this.now();
    const used = chosenTune(place) === id;
    chooseTune(place, used ? homeTune(place).id : id);
    this.choices.set(readChoices());
  }

  protected forget() {
    forgetTunes();
    this.choices.set(readChoices());
  }

  private follow() {
    this.at.set(Math.min(Math.floor(this.music.at()), this.end()));
  }

  private save(change: Partial<Settings>) {
    const settings = { ...loadSettings(), ...change };
    saveSettings(settings);
    this.settings.set(settings);
    this.music.refresh();
  }
}
