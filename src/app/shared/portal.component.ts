import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import type { MapId } from "../sim/maps";

const turn = (angle: number, from: number, to: number) => {
  const [x, y] = [Math.sin(angle), -Math.cos(angle)];
  return `M${(x * from).toFixed(1)} ${(y * from).toFixed(1)}L${(x * to).toFixed(1)} ${(y * to).toFixed(1)}`;
};

/** Soixante minutes, les heures plus longues, et la place du XII en haut */
const MINUTES = Array.from({ length: 59 }, (_, i) =>
  turn(((i + 1) * Math.PI) / 30, (i + 1) % 5 ? 91 : 86, 95),
).join("");

/** Éclats autour du cadran : place, taille, et couleur du logo */
const PIXELS = [
  ...[
    [-128, -62, 15, 4, 0],
    [-114, -48, 24, 5, 1],
    [-138, -30, 8, 4, 0],
    [-122, -18, 19, 6, 0],
  ],
  ...[
    [-134, 8, 21, 4, 1],
    [-119, 24, 10, 5, 0],
    [-142, 40, 13, 4, 0],
    [-108, -76, 8, 6, 0],
  ],
  ...[
    [104, -58, 22, 5, 0],
    [118, -42, 13, 4, 1],
    [109, -22, 27, 6, 0],
    [126, -8, 9, 4, 0],
  ],
  ...[
    [112, 14, 20, 4, 1],
    [104, 34, 11, 6, 0],
    [128, 48, 16, 4, 0],
    [98, -78, 12, 4, 0],
  ],
] as const;

/** Une horloge ouverte sur une époque : la carte choisie, ou un mystère */
@Component({
  selector: "app-portal",
  template: `
    <div class="hole">
      @if (map(); as id) {
        <img [src]="'assets/menu/maps/' + id + '.webp'" alt="" />
      } @else {
        <b>?</b>
      }
    </div>
    <svg viewBox="-110 -110 220 220">
      @if (awake()) {
        <g class="slow">
          <path d="M43.7-94.8A104.4 104.4 0 0 1 98.7-34" />
          <path class="violet" d="M-101 26A104.4 104.4 0 0 1-92-49" />
        </g>
        <g class="back">
          <path class="faint" d="M-85 60A104.4 104.4 0 0 0 18 102.8" />
          <path class="fire" d="M88 56A104.4 104.4 0 0 0 103 17" />
        </g>
      }
      <path class="minutes" [attr.d]="minutes" />
      <text y="-83">XII</text>
      @if (awake()) {
        <path class="hand" d="M0-97V-80" />
        @for (p of pixels; track $index) {
          <rect
            [attr.x]="p[0]"
            [attr.y]="p[1]"
            [attr.width]="p[2]"
            [attr.height]="p[3]"
            [class.violet]="p[4]"
            [style.animation-delay.s]="(($index * 7) % 11) * -0.37"
          />
        }
      }
    </svg>
  `,
  styles: `
    :host {
      position: relative;
      display: block;
      aspect-ratio: 1;
      container-type: inline-size;
    }
    .hole {
      position: absolute;
      inset: 6%;
      display: grid;
      place-items: center;
      border: max(2px, 0.9cqw) solid var(--line);
      border-radius: 50%;
      background: conic-gradient(#1290b8, #5b3df5, #04101c, #35e0ff, #1290b8);
      overflow: hidden;
    }
    :host(.awake) .hole {
      border-color: var(--accent);
      box-shadow: 0 0 7cqw #35e0ff99;
    }
    .hole::after {
      content: "";
      position: absolute;
      inset: 0;
      background: radial-gradient(#0000 52%, #030812 70%);
    }
    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    b {
      font-size: 40cqw;
      line-height: 1;
    }
    svg {
      position: absolute;
      inset: 0;
      overflow: visible;
    }
    path {
      fill: none;
      stroke: var(--line);
    }
    :host(.awake) path {
      stroke: var(--accent);
    }
    .minutes {
      stroke-width: 1.4;
    }
    text {
      fill: var(--text);
      font-size: 13px;
      font-weight: 700;
      text-anchor: middle;
      dominant-baseline: middle;
    }
    g path {
      stroke-width: 3;
    }
    .faint {
      opacity: 0.5;
    }
    :host(.awake) .violet {
      stroke: var(--violet);
    }
    :host(.awake) .fire {
      stroke: #ff8a1a;
    }
    .slow {
      animation: turn 40s linear infinite;
    }
    .back {
      animation: turn 26s linear infinite reverse;
    }
    .hand {
      stroke-width: 3;
      animation: turn 60s steps(60) infinite;
    }
    rect {
      fill: var(--accent);
      animation: jump 4.07s steps(1) infinite;
    }
    rect.violet {
      fill: var(--violet);
    }
    @keyframes turn {
      to {
        transform: rotate(1turn);
      }
    }
    @keyframes jump {
      0% {
        opacity: 0.85;
      }
      38% {
        opacity: 0;
      }
      44% {
        opacity: 0.6;
        transform: translateX(7px);
      }
      50% {
        opacity: 0;
      }
      62% {
        opacity: 0.85;
        transform: translateX(-5px);
      }
      68% {
        opacity: 0.85;
        transform: none;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      g,
      .hand,
      rect {
        animation: none;
      }
    }
  `,
  host: { "aria-hidden": "true", "[class.awake]": "awake()" },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PortalComponent {
  /** Nulle : au hasard */
  readonly map = input.required<MapId | null>();
  /** Éclairé et en mouvement */
  readonly awake = input(true);
  protected readonly minutes = MINUTES;
  protected readonly pixels = PIXELS;
}
