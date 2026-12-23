import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  booleanAttribute,
  computed,
  inject,
  input,
  output,
} from "@angular/core";
import { RouterLink } from "@angular/router";
import { Sounds } from "../audio/sounds";
import { loadLoadout } from "../game/loadout";
import { DEFAULTS, Settings, aimGain } from "../game/settings";
import { hasHaptics } from "../haptics/haptics";
import { allowGyro, hasGyro } from "../input/motion-sensors";
import { IconComponent } from "../shared/icon.component";
import { PadMenuDirective } from "../shared/pad-menu.directive";

interface Choice {
  readonly key: "gyro" | "haptics" | "level" | "gore" | "fps";
  readonly label: string;
  readonly options: readonly (readonly [
    value: string | boolean,
    label: string,
  ])[];
}

const YES_NO = [
  [false, "Non"],
  [true, "Oui"],
] as const;

/** Tous les réglages : la page du menu, et la pause */
@Component({
  selector: "app-settings-panel",
  imports: [IconComponent, PadMenuDirective, RouterLink],
  template: `
    <div class="sheet" appPadMenu (back)="closed.emit()">
      <header class="sheet-top">
        <button class="button" type="button" (click)="closed.emit()">
          <app-icon name="back" />Retour
        </button>
        <h1>Réglages</h1>
        <button class="button button-quiet" type="button" (click)="reset()">
          <app-icon name="reset" />Par défaut
        </button>
      </header>
      <div class="columns">
        <section class="card">
          <h2>Son</h2>
          @for (level of levels; track level.key) {
            <label>
              {{ level.label }}
              <input
                type="range"
                min="0"
                max="100"
                step="5"
                [value]="settings()[level.key]"
                [style.--at]="settings()[level.key] + '%'"
                (input)="slide(level.key, $event)"
              />
              <output>{{ settings()[level.key] }}</output>
            </label>
          }
          <button class="button" type="button" (click)="listen()">
            <app-icon name="sound" />Écouter
          </button>
          @if (lab() && settings().fps) {
            <a class="button button-quiet" routerLink="/troupe">
              <app-icon name="person" />Personnages et voix
            </a>
          }
        </section>
        <section class="card">
          <h2>Jeu</h2>
          <label>
            Vitesse de visée
            <input
              type="range"
              min="-10"
              max="10"
              step="1"
              [value]="settings().aim"
              [style.--at]="(settings().aim + 10) * 5 + '%'"
              (input)="slide('aim', $event)"
            />
            <output>×{{ speed() }}</output>
          </label>
          @for (choice of choices(); track choice.key) {
            <div class="row" role="group" [attr.aria-label]="choice.label">
              {{ choice.label }}
              <div class="options">
                @for (option of choice.options; track option[0]) {
                  <button
                    class="slant"
                    type="button"
                    [attr.aria-pressed]="settings()[choice.key] === option[0]"
                    (click)="pick(choice.key, option[0])"
                  >
                    {{ option[1] }}
                  </button>
                }
              </div>
            </div>
          }
        </section>
      </div>
    </div>
  `,
  styleUrl: "./settings-panel.component.scss",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SettingsPanelComponent {
  readonly settings = input.required<Settings>();
  /** En ligne, seul l'hôte règle les bots */
  readonly versus = input(true);
  /** Mène aussi à la page de test, quand les mesures sont affichées */
  readonly lab = input(false, { transform: booleanAttribute });
  readonly changed = output<Settings>();
  readonly closed = output<void>();
  protected readonly levels = [
    { key: "volume", label: "Volume" },
    { key: "effects", label: "Tirs et bruits" },
    { key: "cries", label: "Cris" },
    { key: "ambience", label: "Ambiance" },
  ] as const;
  protected readonly speed = computed(() =>
    aimGain(this.settings().aim).toLocaleString("fr-FR", {
      maximumFractionDigits: 1,
    }),
  );
  protected readonly choices = computed(() => {
    const list: (Choice | false)[] = [
      hasGyro() && {
        ...{ key: "gyro", label: "Gyroscope" },
        options: [
          ...([
            ["off", "Non"],
            ["soft", "Doux"],
          ] as const),
          ...([
            ["normal", "Normal"],
            ["fast", "Vif"],
          ] as const),
        ],
      },
      hasHaptics() && {
        ...{ key: "haptics", label: "Vibrations", options: YES_NO },
      },
      this.versus() && {
        ...{ key: "level", label: "Bots" },
        options: [
          ...([
            ["easy", "Facile"],
            ["normal", "Normal"],
          ] as const),
          ...([["hard", "Difficile"]] as const),
        ],
      },
      { key: "gore", label: "Mode gore", options: YES_NO },
      { key: "fps", label: "Afficher les FPS", options: YES_NO },
    ];
    return list.filter((choice) => choice !== false);
  });
  private sounds: Sounds | null = null;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.sounds?.dispose());
  }

  protected slide(
    key: "volume" | "effects" | "cries" | "ambience" | "aim",
    event: Event,
  ) {
    this.save({ [key]: (event.target as HTMLInputElement).valueAsNumber });
  }

  protected async pick(key: Choice["key"], value: string | boolean) {
    // (un navigateur demande d'abord la permission)
    if (key !== "gyro" || value === "off" || (await allowGyro())) {
      this.save({ [key]: value });
    }
  }

  protected reset() {
    this.changed.emit(DEFAULTS);
    this.sounds?.level(DEFAULTS);
  }

  protected listen() {
    this.sounds ??= new Sounds();
    this.sounds.level(this.settings());
    void this.sounds.sample(loadLoadout().cast ?? "cowboy");
  }

  private save(change: Partial<Settings>) {
    const next = { ...this.settings(), ...change };
    this.changed.emit(next);
    this.sounds?.level(next);
  }
}
