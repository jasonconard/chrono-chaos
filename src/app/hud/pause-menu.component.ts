import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  input,
  output,
  viewChild,
} from "@angular/core";
import { RouterLink } from "@angular/router";
import { LEVEL_NAMES, Settings, nextGyro, nextLevel } from "../game/settings";
import { hasHaptics } from "../haptics/haptics";
import { allowGyro, hasGyro } from "../input/motion-sensors";
import { PadMenuDirective } from "../shared/pad-menu.directive";

@Component({
  selector: "app-pause-menu",
  imports: [PadMenuDirective, RouterLink],
  template: `
    <div class="panel" appPadMenu (back)="resumed.emit()">
      <h1>Pause</h1>
      <button
        #first
        class="button button-main"
        type="button"
        (click)="resumed.emit()"
      >
        Reprendre
      </button>
      <div class="settings">
        @if (versus()) {
          <button class="button" type="button" (click)="turnLevel()">
            Bots : {{ levels[settings().level] }}
          </button>
        }
        @if (gyro) {
          <button class="button" type="button" (click)="turnGyro()">
            Gyroscope : {{ speeds[settings().gyro] }}
          </button>
        }
        @if (haptics) {
          <button class="button" type="button" (click)="turnHaptics()">
            Vibrations : {{ settings().haptics ? "oui" : "non" }}
          </button>
        }
      </div>
      @if (bench()) {
        <button class="button" type="button" (click)="crowded.emit()">
          + 10 cow-boys
          @if (crowd() > 0) {
            ({{ crowd() }})
          }
        </button>
      }
      <a class="button" routerLink="/">Quitter</a>
      <dl>
        <dt>Tactile</dt>
        <dd>pouce gauche pour bouger, pouce droit pour viser</dd>
        <dt>Clavier</dt>
        <dd>
          ZQSD, souris, clic pour tirer, R recharger, Espace sauter, C se
          baisser, E ou clic droit se couvrir
        </dd>
        <dt>Manette</dt>
        <dd>
          sticks, gâchette droite pour tirer, gauche pour se couvrir, X
          recharger, A sauter, B se baisser
        </dd>
        <dt>Baissé</dt>
        <dd>tenu en courant : glisser</dd>
        <dt>Couvert</dt>
        <dd>
          près d'une caisse ou d'un coin : tenu pour se cacher, relâché pour
          viser
        </dd>
      </dl>
    </div>
  `,
  styleUrl: "./pause-menu.component.scss",
  host: { "(window:keydown.escape)": "resumed.emit()" },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PauseMenuComponent {
  /** Montre le banc d'essai */
  readonly bench = input(true);
  /** Contre des bots, et non à l'entraînement */
  readonly versus = input(true);
  /** Banc d'essai : personnages ajoutés */
  readonly crowd = input(0);
  readonly settings = input.required<Settings>();
  readonly changed = output<Settings>();
  readonly resumed = output<void>();
  readonly crowded = output<void>();
  protected readonly gyro = hasGyro();
  protected readonly haptics = hasHaptics();
  protected readonly levels = LEVEL_NAMES;
  protected readonly speeds = {
    off: "non",
    soft: "doux",
    normal: "normal",
    fast: "vif",
  };
  private readonly first =
    viewChild.required<ElementRef<HTMLButtonElement>>("first");

  constructor() {
    afterNextRender(() => this.first().nativeElement.focus());
  }

  protected async turnGyro() {
    const gyro = nextGyro(this.settings().gyro);
    if (gyro === "off" || (await allowGyro())) {
      this.changed.emit({ ...this.settings(), gyro });
    }
  }

  protected turnLevel() {
    const level = nextLevel(this.settings().level);
    this.changed.emit({ ...this.settings(), level });
  }

  protected turnHaptics() {
    const haptics = !this.settings().haptics;
    this.changed.emit({ ...this.settings(), haptics });
  }
}
