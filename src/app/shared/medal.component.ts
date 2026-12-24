import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from "@angular/core";
import { MEDAL_NAMES, Medal } from "../game/medals";

type Point = readonly [x: number, y: number];

const at = (radius: number, turn: number): Point => [
  32 + radius * Math.sin(turn * 2 * Math.PI),
  32 - radius * Math.cos(turn * 2 * Math.PI),
];
const shape = (points: readonly Point[]): string =>
  `M${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}Z`;

/** Un engrenage : chaque dent monte, s'arrête, puis redescend */
const cog = (teeth: number, out: number, deep: number): string =>
  shape(
    Array.from({ length: teeth }, (_, i) => [
      at(deep, (i + 0.08) / teeth),
      at(out, (i + 0.22) / teeth),
      at(out, (i + 0.62) / teeth),
      at(deep, (i + 0.76) / teeth),
    ]).flat(),
  );
const burst = (rays: number, out: number, deep: number): string =>
  shape(
    Array.from({ length: rays * 2 }, (_, i) =>
      at(i % 2 ? deep : out, i / rays / 2),
    ),
  );

const COG = cog(9, 29, 23);
const SUN = burst(12, 31, 23.5);
const SHIELD = "M32 3 57 12V34C57 47 47 56 32 62 17 56 7 47 7 34V12Z";
const TICKS = Array.from({ length: 12 }, (_, i) => {
  const [a, b] = [at(i % 3 ? 14.2 : 12.8, i / 12), at(16.5, i / 12)];
  return `M${a.join(" ")}L${b.join(" ")}`;
}).join("");

/**
 * Une médaille, en pièces d'horlogerie : un engrenage, une montre sur un écu, un soleil
 * autour d'un sablier. Chacune a sa silhouette, sans compter sur la couleur.
 */
@Component({
  selector: "app-medal",
  template: `
    <svg viewBox="0 0 64 64" [class]="medal() ?? 'none'">
      @switch (medal()) {
        @case ("bronze") {
          <path class="dark" [attr.d]="COG" transform="translate(0 2)" />
          <path class="main" [attr.d]="COG" />
          <circle class="dark" cx="32" cy="32" r="16" />
          <circle class="light" cx="32" cy="33" r="14" />
          <circle class="main" cx="32" cy="32" r="13.5" />
          <path
            class="light"
            d="M32 22 34.6 28.6 41.6 29 36.2 33.4 38 40.2 32 36.4 26 40.2 27.8 33.4 22.4 29 29.4 28.6Z"
          />
        }
        @case ("silver") {
          <path class="dark" [attr.d]="SHIELD" />
          <path class="main" d="M32 6 54 14V34C54 45 45 53 32 58.5Z" />
          <path class="light" d="M32 6 10 14V34C10 45 19 53 32 58.5Z" />
          <circle class="dark" cx="32" cy="31" r="19" />
          <circle class="face" cx="32" cy="31" r="17" />
          <path class="line" [attr.d]="TICKS" transform="translate(0 -1)" />
          <path class="line hands" d="M32 31 24.5 24.5M32 31 41 24" />
          <circle class="dark" cx="32" cy="31" r="2.2" />
        }
        @case ("gold") {
          <path class="dark" [attr.d]="SUN" transform="rotate(15 32 32)" />
          <path class="main" [attr.d]="SUN" />
          <circle class="dark" cx="32" cy="32" r="18.5" />
          <circle class="light" cx="32" cy="32" r="16.8" />
          <path
            class="dark"
            d="M22.5 19H41.5V22.5H39.8C39.8 27.5 36.5 30 34 32 36.5 34 39.8 36.5 39.8 41.5H41.5V45H22.5V41.5H24.2C24.2 36.5 27.5 34 30 32 27.5 30 24.2 27.5 24.2 22.5H22.5Z"
          />
          <path
            class="sand"
            d="M28 25.5H36L32 30.4ZM27.4 41.5 32 35 36.6 41.5Z"
          />
        }
        @case ("platinum") {
          <path
            class="wing"
            d="M20 24 1 12 6 24 2 25 9 33 6 35 19 42ZM44 24 63 12 58 24 62 25 55 33 58 35 45 42Z"
          />
          <path class="dark" d="M20 10H44L55 25 32 60 9 25Z" />
          <path class="main" d="M21 12.5H43L52.5 25 32 57 11.5 25Z" />
          <path class="light" d="M21 12.5 26 25H11.5ZM43 12.5 32 12.5 38 25Z" />
          <path class="glow" d="M32 12.5 26 25H38ZM26 25 32 57 11.5 25Z" />
          <path class="deep" d="M38 25H52.5L32 57Z" />
          <path
            class="star"
            d="M50 3 51.8 8.2 57 10 51.8 11.8 50 17 48.2 11.8 43 10 48.2 8.2Z"
          />
        }
        @default {
          <circle class="hole" cx="32" cy="32" r="25" />
          <path class="hole" d="M32 20V32L39 38" />
        }
      }
    </svg>
  `,
  styles: `
    :host {
      display: inline-grid;
      flex: none;
      width: 1.6em;
      height: 1.6em;
    }
    svg {
      width: 100%;
      height: 100%;
      overflow: visible;
    }
    .bronze {
      --dark: #6b2f12;
      --main: #c9743a;
      --light: #f2b27a;
    }
    .silver {
      --dark: #44566b;
      --main: #a9bccd;
      --light: #e8f3fa;
    }
    .gold {
      --dark: #9a5200;
      --main: #ffb81f;
      --light: #ffe88a;
    }
    .platinum {
      --dark: #2b1a66;
      --main: #8fe9ff;
      --light: #f4feff;
      filter: drop-shadow(0 0 0.12em #9ff3ff);
    }
    .dark {
      fill: var(--dark);
    }
    .main {
      fill: var(--main);
    }
    .light {
      fill: var(--light);
    }
    .face {
      fill: #f7fcff;
    }
    .sand {
      fill: #fff6c9;
    }
    .wing {
      fill: #d9ccff;
      stroke: #2b1a66;
      stroke-width: 1.6;
      stroke-linejoin: round;
    }
    .glow {
      fill: #c9f6ff;
    }
    .deep {
      fill: #a78bff;
    }
    .star {
      fill: #fff;
    }
    .line {
      fill: none;
      stroke: var(--dark);
      stroke-width: 1.6;
      stroke-linecap: round;
    }
    .hands {
      stroke-width: 3;
    }
    .hole {
      fill: none;
      stroke: #3d7c95;
      stroke-width: 3;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    circle.hole {
      stroke-dasharray: 7 6.1;
    }
  `,
  host: { role: "img", "[attr.aria-label]": "label()" },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MedalComponent {
  /** Nulle : l'emplacement, encore vide */
  readonly medal = input.required<Medal | null>();
  protected readonly label = computed(() => {
    const medal = this.medal();
    return medal ? `Médaille : ${MEDAL_NAMES[medal]}` : "Pas de médaille";
  });
  protected readonly COG = COG;
  protected readonly SUN = SUN;
  protected readonly SHIELD = SHIELD;
  protected readonly TICKS = TICKS;
}
