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
import { Settings, nextGyro } from "../game/settings";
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
          ZQSD, souris, clic pour tirer, R pour recharger, Espace pour sauter
        </dd>
        <dt>Manette</dt>
        <dd>
          sticks, gâchette droite pour tirer, X pour recharger, A pour sauter
        </dd>
      </dl>
    </div>
  `,
  styleUrl: "./pause-menu.component.scss",
  host: { "(window:keydown.escape)": "resumed.emit()" },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PauseMenuComponent {
  /** Banc d'essai proposé, et personnages ajoutés */
  readonly bench = input(true);
  readonly crowd = input(0);
  readonly settings = input.required<Settings>();
  readonly changed = output<Settings>();
  readonly resumed = output<void>();
  readonly crowded = output<void>();
  protected readonly gyro = hasGyro();
  protected readonly haptics = hasHaptics();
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

  protected turnHaptics() {
    const haptics = !this.settings().haptics;
    this.changed.emit({ ...this.settings(), haptics });
  }
}
