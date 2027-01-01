import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from "@angular/core";
import { type HudState, clock } from "../game/hud-state";
import type { StealthHud } from "../game/stealth-hud";
import { IconComponent } from "../shared/icon.component";

const ICONS = {
  calm: "eye",
  curious: "ear",
  search: "search",
  camera: "camera",
  alert: "megaphone",
} as const;

/** L'infiltration en haut de l'écran : ce qu'il reste, le temps, où l'on est, qui s'inquiète */
@Component({
  selector: "app-stealth-hud",
  imports: [IconComponent],
  template: `
    @if (stealth().worry === "alert") {
      <span class="frame"></span>
    }
    <div class="top">
      <p class="score" [attr.aria-label]="'Points : ' + hud().score">
        <app-icon name="eye" />{{ score() }}
      </p>
      <p class="clock" aria-label="Temps écoulé">{{ clock(hud().played) }}</p>
      <p class="place">
        <span>{{ stealth().place }}</span>
        <span class="steps" aria-hidden="true">
          @for (done of steps(); track $index) {
            <i [class.done]="done"></i>
          }
        </span>
      </p>
    </div>
    <div class="news" role="status">
      @if (stealth().news; as news) {
        <p>
          <app-icon [name]="icon()" /><b>{{ news }}</b>
        </p>
      }
    </div>
    @if (hud().device === "keyboard" && hud().alive) {
      <div class="keys">
        <p [class.on]="hud().walks">
          <b>X</b> {{ hud().walks ? "Vous marchez : courir" : "Marcher" }}
        </p>
        <p [class.on]="hud().stance === 'crouch'">
          <b>C</b> Se baisser <small>(tenir)</small>
        </p>
      </div>
    }
  `,
  styleUrl: "./stealth-hud.component.scss",
  host: { "[class]": "stealth().worry" },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StealthHudComponent {
  readonly hud = input.required<HudState>();
  readonly stealth = input.required<StealthHud>();
  protected readonly clock = clock;
  protected readonly score = computed(() =>
    this.hud().score.toLocaleString("fr-FR"),
  );
  protected readonly steps = computed(() => {
    const { step, steps } = this.stealth();
    return Array.from({ length: steps }, (_, i) => i <= step);
  });
  protected readonly icon = computed(() => ICONS[this.stealth().worry]);
}
