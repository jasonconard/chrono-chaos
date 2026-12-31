import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  booleanAttribute,
  computed,
  inject,
  input,
  output,
  signal,
} from "@angular/core";
import { RouterLink } from "@angular/router";
import { Sounds } from "../audio/sounds";
import { SAMPLES } from "../craft/samples";
import { loadLoadout } from "../game/loadout";
import {
  DEFAULTS,
  MAX_EYES,
  MAX_GYRO,
  START_GYRO,
  Settings,
  aimGain,
  gyroGain,
} from "../game/settings";
import { hasHaptics } from "../haptics/haptics";
import { hasGyro } from "../input/motion-sensors";
import { allowGyro, gyroAccess } from "../shared/gyro-access";
import { IconComponent } from "../shared/icon.component";
import { MAPS, MAP_IDS } from "../sim/maps";
import {
  canFill,
  canImmerse,
  fillScreen,
  goImmersive,
  isFilled,
  leaveImmersive,
} from "../shared/immersive";
import { nativeFeel } from "../shared/native-feel";
import { PadMenuDirective } from "../shared/pad-menu.directive";
import { SideBySide } from "../shared/side-by-side";
import { RELEASE_NOTES, dayOf } from "../shared/release-notes";
import { hasHeadset } from "../vr/support";

interface Choice {
  readonly key:
    | "haptics"
    | "level"
    | "gore"
    | "fullscreen"
    | "stereo"
    | "debug"
    | "fps"
    | "unlock";
  readonly label: string;
  /** Une petite ligne d'aide */
  readonly hint?: string;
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
          @if (lab() && settings().debug) {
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
              class="notched"
              [style.--steps]="20"
              [value]="settings().aim"
              [style.--at]="(settings().aim + 10) * 5 + '%'"
              (input)="slide('aim', $event)"
            />
            <output>×{{ speed() }}</output>
          </label>
          @if (gyro && access() !== "granted") {
            <div class="row" role="group" aria-label="Gyroscope">
              <span>
                Gyroscope
                <small aria-live="polite">
                  @if (access() === "ask") {
                    Viser en bougeant l’appareil
                  } @else {
                    Refusé. Fermez le jeu et rouvrez-le pour changer d’avis.
                  }
                </small>
              </span>
              @if (access() === "ask") {
                <div class="options">
                  <button class="slant" type="button" (click)="allow()">
                    Activer
                  </button>
                </div>
              }
            </div>
          } @else if (gyro) {
            <label>
              Gyroscope
              <input
                type="range"
                min="0"
                [max]="most"
                step="1"
                class="notched"
                [style.--steps]="most"
                [value]="settings().gyro"
                [style.--at]="(settings().gyro / most) * 100 + '%'"
                (input)="slide('gyro', $event)"
              />
              <output>{{ turn() }}</output>
            </label>
          }
          @if (fillable) {
            <div class="row" role="group" aria-label="Plein écran">
              <span>Plein écran<small>Échap pour en sortir</small></span>
              <div class="options">
                <button
                  class="slant"
                  type="button"
                  [attr.aria-pressed]="!filled()"
                  (click)="fill(false)"
                >
                  Non
                </button>
                <button
                  class="slant"
                  type="button"
                  [attr.aria-pressed]="filled()"
                  (click)="fill(true)"
                >
                  Oui
                </button>
              </div>
            </div>
          }
          @for (choice of choices(); track choice.key) {
            <div class="row" role="group" [attr.aria-label]="choice.label">
              <span>
                {{ choice.label }}
                @if (choice.hint) {
                  <small>{{ choice.hint }}</small>
                }
              </span>
              <div class="options">
                @for (option of choice.options; track option[0]) {
                  <button
                    class="slant"
                    type="button"
                    [attr.aria-pressed]="settings()[choice.key] === option[0]"
                    [attr.data-cue]="
                      choice.key === 'haptics' && option[0] ? 'rumble' : null
                    "
                    (click)="pick(choice.key, option[0])"
                  >
                    {{ option[1] }}
                  </button>
                }
              </div>
            </div>
            @if (choice.key === "stereo" && settings().stereo) {
              <label>
                Écart des yeux
                <input
                  type="range"
                  min="0"
                  [max]="widest"
                  step="0.5"
                  [value]="settings().eyes"
                  [style.--at]="(settings().eyes / widest) * 100 + '%'"
                  (input)="slide('eyes', $event)"
                />
                <output>{{ gap() }}</output>
              </label>
            }
          }
        </section>
      </div>
      @if (lab()) {
        <section class="card visit" aria-label="Nouveautés">
          <h2>Version {{ news.version }}, {{ day(news) }}</h2>
          @for (line of news.notes; track line) {
            <p>{{ line }}</p>
          }
        </section>
      }
      @if (lab() && headset()) {
        <section class="card visit">
          <h2>Casque VR : tirer au revolver (essai)</h2>
          <nav aria-label="Tir en VR">
            <a
              class="button"
              routerLink="/casque"
              [queryParams]="{ carte: 'entrainement' }"
            >
              Stand de tir
            </a>
          </nav>
          <h2>Casque VR : jouer contre cinq bots, au revolver (essai)</h2>
          <nav aria-label="Partie en VR">
            @for (id of places; track id) {
              <a
                class="button"
                routerLink="/casque"
                [queryParams]="{ partie: id }"
              >
                {{ maps[id].name }}
              </a>
            }
          </nav>
          <h2>Casque VR : se promener dans une carte (essai)</h2>
          <nav aria-label="Visite en VR">
            @for (id of places; track id) {
              <a
                class="button"
                routerLink="/casque"
                [queryParams]="{ carte: id }"
              >
                {{ maps[id].name }}
              </a>
            }
          </nav>
        </section>
      }
      @if (lab() && settings().debug) {
        <section class="card visit">
          <h2>Debug : se balader seul dans une carte</h2>
          <nav aria-label="Balade">
            @for (id of places; track id) {
              <a
                class="button"
                routerLink="/jeu"
                [queryParams]="{ balade: id }"
              >
                {{ maps[id].name }}
              </a>
            }
          </nav>
          <h2>Debug : cartes faites de modules (essai, contre des bots)</h2>
          <nav aria-label="Cartes d’essai">
            @for (sample of samples; track sample.id) {
              <a
                class="button"
                routerLink="/jeu"
                [queryParams]="{ essai: sample.id }"
              >
                {{ sample.name }}
              </a>
            }
          </nav>
        </section>
      }
    </div>
  `,
  styleUrls: ["../shared/gauge.scss", "./settings-panel.component.scss"],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SettingsPanelComponent {
  readonly settings = input.required<Settings>();
  /** En ligne, seul l'hôte règle les bots */
  readonly versus = input(true);
  /** Mène aussi aux cartes à visiter, et à la page de test avec les mesures */
  readonly lab = input(false, { transform: booleanAttribute });
  readonly changed = output<Settings>();
  readonly closed = output<void>();
  /** La version qui tourne, et ce qu'elle apporte */
  protected readonly news = RELEASE_NOTES[0]!;
  protected readonly day = dayOf;
  /** Cet appareil a un casque */
  protected readonly headset = signal(false);
  protected readonly places = MAP_IDS;
  protected readonly maps = MAPS;
  protected readonly samples = Object.entries(SAMPLES).map(
    ([id, { name }]) => ({
      ...{ id, name },
    }),
  );
  protected readonly levels = [
    { key: "volume", label: "Volume" },
    { key: "effects", label: "Tirs et bruits" },
    { key: "cries", label: "Cris" },
    { key: "ambience", label: "Ambiance" },
    { key: "music", label: "Musique" },
  ] as const;
  protected readonly speed = computed(() =>
    aimGain(this.settings().aim).toLocaleString("fr-FR", {
      maximumFractionDigits: 1,
    }),
  );
  protected readonly gyro = hasGyro();
  protected readonly access = gyroAccess;
  protected readonly most = MAX_GYRO;
  /** Sur ordinateur, le plein écran n'est pas un réglage gardé : on le voit tel qu'il est */
  protected readonly fillable = canFill();
  protected readonly filled = isFilled;
  protected readonly widest = MAX_EYES;
  protected readonly gap = computed(
    () => `${this.settings().eyes.toLocaleString("fr-FR")} cm`,
  );
  private readonly view = inject(SideBySide);
  /** Combien de fois plus que le téléphone le regard tourne */
  protected readonly turn = computed(() => {
    const { gyro } = this.settings();
    return gyro ? `×${gyroGain(gyro).toLocaleString("fr-FR")}` : "Non";
  });
  protected readonly choices = computed(() => {
    const list: (Choice | false)[] = [
      hasHaptics() && {
        ...{ key: "haptics", label: "Vibrations", options: YES_NO },
        // (Chrome ne vibre pas en silencieux, et n'en dit rien)
        ...(nativeFeel() ? {} : { hint: "Coupées en silencieux" }),
      },
      canImmerse() && {
        ...{ key: "fullscreen", label: "Plein écran", options: YES_NO },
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
      {
        ...{ key: "stereo", label: "Télé 3D", options: YES_NO },
        hint: "Côte à côte (side by side)",
      },
      { key: "gore", label: "Mode gore", options: YES_NO },
      { key: "debug", label: "Debug", options: YES_NO },
      this.settings().debug && {
        ...{ key: "fps", label: "Afficher les FPS", options: YES_NO },
      },
      // (pour les essais : épreuves et récompenses)
      this.lab() &&
        this.settings().debug && {
          ...{ key: "unlock", label: "Tout débloquer", options: YES_NO },
        },
    ];
    return list.filter((choice) => choice !== false);
  });
  private sounds: Sounds | null = null;

  constructor() {
    void hasHeadset().then((found) => this.headset.set(found));
    inject(DestroyRef).onDestroy(() => this.sounds?.dispose());
  }

  protected slide(
    key: (typeof this.levels)[number]["key"] | "aim" | "gyro" | "eyes",
    event: Event,
  ) {
    this.save({ [key]: (event.target as HTMLInputElement).valueAsNumber });
  }

  protected pick(key: Choice["key"], value: string | boolean) {
    // (sans « Debug », rien d'invisible ne reste allumé)
    const off = key === "debug" && !value ? { fps: false, unlock: false } : {};
    this.save({ [key]: value, ...off });
    if (key === "fullscreen") {
      void (value ? goImmersive() : leaveImmersive());
    }
  }

  protected fill(on: boolean) {
    if (on !== this.filled()) {
      void (on ? fillScreen() : leaveImmersive());
    }
  }

  /** Un navigateur ne demande l'accord que lors d'un vrai appui, pas d'un glissement */
  protected async allow() {
    const yes = await allowGyro();
    this.save({ gyro: yes ? this.settings().gyro || START_GYRO : 0 });
  }

  protected reset() {
    this.changed.emit(DEFAULTS);
    this.view.want(DEFAULTS.stereo);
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
    this.view.want(next.stereo);
    this.sounds?.level(next);
  }
}
