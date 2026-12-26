import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from "@angular/core";
import type { Death } from "../game/death-show";

/** Une coulée : sa place et sa largeur (%), son retard et sa durée (s) */
interface Drip {
  readonly left: number;
  readonly width: number;
  readonly wait: number;
  readonly time: number;
}

/** Des coulées inégales, toujours les mêmes, qui couvrent toute la largeur */
const pour = (count: number, thick: number, wait: number): Drip[] =>
  Array.from({ length: count }, (_, i) => {
    const odd = (n: number) => (Math.sin((i + 1) * n) + 1) / 2;
    const step = 100 / count;
    return {
      left: i * step - 1.5 + odd(7.1) * step * 0.2,
      width: step * (thick + odd(3.7) * 0.7),
      wait: wait + odd(12.9) * 0.7,
      time: 0.9 + odd(5.3) * 0.8,
    };
  });

/** De fins filets d'abord, puis de larges nappes qui se rejoignent */
const DRIPS: readonly Drip[] = [...pour(17, 0.55, 0.2), ...pour(9, 1.5, 0.85)];

/** Les minutes du cadran qui tourne à l'envers */
const TICKS = Array.from({ length: 12 }, (_, i) => i * 30);

/** Ce que sa propre mort ajoute à l'image, par-dessus le jeu */
@Component({
  selector: "app-death-view",
  template: `
    @switch (death().scene) {
      @case ("eyes") {
        <svg class="lid" viewBox="0 0 100 60" preserveAspectRatio="none">
          <path d="M0 0H100V60Q50 14 0 60Z" opacity=".55" />
          <path d="M0 0H100V56Q50 8 0 56Z" />
        </svg>
        <svg class="lid low" viewBox="0 0 100 60" preserveAspectRatio="none">
          <path d="M0 60H100V0Q50 40 0 0Z" opacity=".55" />
          <path d="M0 60H100V4Q50 46 0 4Z" />
        </svg>
      }
      @case ("blood") {
        <div class="blood" [style.--blood]="death().blood">
          @for (drip of drips; track $index) {
            <i
              [style.left.%]="drip.left"
              [style.width.%]="drip.width"
              [style.animation-delay.s]="drip.wait"
              [style.animation-duration.s]="drip.time"
            ></i>
          }
        </div>
      }
      @case ("tv") {
        <span class="dark"></span>
        <span class="beam"></span>
        <span class="dot"></span>
      }
      @case ("rewind") {
        <span class="lines"></span>
        <svg class="clock" viewBox="-50 -50 100 100">
          <circle r="44" />
          @for (turn of ticks; track turn) {
            <path d="M0 -40V-35" [attr.transform]="'rotate(' + turn + ')'" />
          }
          <path class="hour" d="M0 4V-20" />
          <path class="minute" d="M0 6V-31" />
        </svg>
      }
      @case ("soul") {
        <span class="light"></span>
        <svg class="halo" viewBox="0 0 120 40">
          <ellipse cx="60" cy="20" rx="50" ry="12" />
          <ellipse class="core" cx="60" cy="20" rx="50" ry="12" />
        </svg>
      }
    }
    @if (outside()) {
      <span class="out"></span>
    }
  `,
  styleUrl: "./death-view.component.scss",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "aria-hidden": "true" },
})
export class DeathViewComponent {
  readonly death = input.required<Death>();
  protected readonly drips = DRIPS;
  protected readonly ticks = TICKS;
  /** La caméra est sortie du corps : un fondu avant de revenir */
  protected readonly outside = computed(() =>
    ["third", "head", "soul"].includes(this.death().scene),
  );
}
